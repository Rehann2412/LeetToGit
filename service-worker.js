/**
 * LeetToGit - Background Service Worker (Manifest V3)
 * Coordinates submission queue processing, Git commits, and badge state.
 */

// Synchronously import dependencies
importScripts('lib/constants.js', 'lib/utils.js', 'lib/github-api.js', 'lib/upload-queue.js');

const uploadQueue = new self.UploadQueue();

// --- Badge Helpers ---
async function setBadge(text, color) {
  try {
    await chrome.action.setBadgeText({ text: text || '' });
    if (color) {
      await chrome.action.setBadgeBackgroundColor({ color: color });
    }
  } catch (err) {
    console.warn('Failed to update badge:', err);
  }
}

async function showBadgeNotification(text, color, durationMs) {
  await setBadge(text, color);
  if (durationMs) {
    try {
      await chrome.alarms.clear('leettogit_clear_badge');
      chrome.alarms.create('leettogit_clear_badge', {
        delayInMinutes: Math.max(0.1, durationMs / 60000)
      });
    } catch (err) {
      console.warn('Failed to schedule badge clear alarm:', err);
    }
  }
}

// --- Lifecycle Handlers ---
chrome.runtime.onInstalled.addListener(async function (details) {
  console.log('LeetToGit installed/updated:', details.reason);

  const existingSettings = await chrome.storage.local.get(self.STORAGE_KEYS.SETTINGS);
  if (!existingSettings[self.STORAGE_KEYS.SETTINGS]) {
    await chrome.storage.local.set({
      [self.STORAGE_KEYS.SETTINGS]: self.DEFAULT_SETTINGS
    });
  }

  // Create recurring alarm for queue processing and retry handling
  chrome.alarms.create('leettogit_queue_alarm', {
    periodInMinutes: 1
  });
});

// Alarm Listener
chrome.alarms.onAlarm.addListener(async function (alarm) {
  if (alarm.name === 'leettogit_clear_badge') {
    await setBadge('', '');
    return;
  }

  if (alarm.name === 'leettogit_queue_alarm') {
    try {
      const queue = await uploadQueue.getQueue();
      const hasPending = queue.some(function (item) {
        return item.status === 'queued' || (item.status === 'failed' && item.retryCount < 5);
      });
      if (hasPending) {
        await uploadQueue.processQueue();
      }
    } catch (err) {
      console.warn('LeetToGit alarm error:', err);
    }
  }
});

// --- Message Router ---
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  // 1. Strict extension boundary validation: ensure message comes from this extension
  if (!sender || sender.id !== chrome.runtime.id) {
    console.warn('LeetToGit: Rejected message from unauthorized sender:', sender);
    return false;
  }

  if (!message || !message.type) return false;

  (async function () {
    try {
      switch (message.type) {
        case 'SUBMISSION_DETECTED': {
          // 2. Tab URL origin validation: ensure content script submissions come only from permitted hosts
          if (sender.tab && sender.tab.url) {
            const isAllowedDomain = /^https:\/\/(?:[a-zA-Z0-9-]+\.)*(?:leetcode\.com|geeksforgeeks\.org|codeforces\.com|codeforces\.net|hackerrank\.com|codechef\.com|atcoder\.jp|hackerearth\.com|neetcode\.io|interviewbit\.com)\//i.test(sender.tab.url);
            if (!isAllowedDomain) {
              console.warn('LeetToGit: Rejected submission from untrusted URL:', sender.tab.url);
              sendResponse({ success: false, error: 'Unauthorized submission origin' });
              return;
            }
          }

          const payload = message.payload;
          const settingsObj = await chrome.storage.local.get(self.STORAGE_KEYS.SETTINGS);
          const settings = settingsObj[self.STORAGE_KEYS.SETTINGS] || self.DEFAULT_SETTINGS;

          // Check if platform enabled
          const platformSettingMap = {
            leetcode: 'enableLeetCode',
            geeksforgeeks: 'enableGeeksforGeeks',
            codeforces: 'enableCodeforces',
            hackerrank: 'enableHackerRank',
            codechef: 'enableCodeChef',
            atcoder: 'enableAtCoder',
            hackerearth: 'enableHackerEarth',
            neetcode: 'enableNeetCode',
            interviewbit: 'enableInterviewBit'
          };
          const settingKey = platformSettingMap[payload.platform];
          if (settingKey && settings[settingKey] === false) {
            sendResponse({ success: false, reason: 'platform_disabled' });
            return;
          }

          await setBadge('SYNC', '#3B82F6'); // blue
          const enqueueResult = await uploadQueue.enqueue(payload);

          if (!enqueueResult.queued) {
            await setBadge('', '');
            sendResponse({ success: false, reason: enqueueResult.reason });
            return;
          }

          // Process immediately in background
          uploadQueue.processQueue().then(async function () {
            const queue = await uploadQueue.getQueue();
            const latestItem = queue.find(function (it) { return it.id === enqueueResult.item.id; });
            if (latestItem && latestItem.status === 'success') {
              await showBadgeNotification('OK', '#10B981', 4000); // emerald green
            } else if (latestItem && latestItem.status === 'failed') {
              await showBadgeNotification('ERR', '#EF4444', 4000); // red
            } else {
              await setBadge('', '');
            }
          }).catch(async function (err) {
            console.error('Queue processing error:', err);
            await showBadgeNotification('ERR', '#EF4444', 4000);
          });

          sendResponse({ success: true, item: enqueueResult.item });
          break;
        }

        case 'MANUAL_SUBMIT': {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tab || !tab.id) {
            sendResponse({ success: false, error: 'No active tab found' });
            return;
          }

          // Request problem data from content script in active tab
          const tabResponse = await new Promise(function (resolve) {
            chrome.tabs.sendMessage(tab.id, { type: 'GET_PROBLEM_DATA' }, function (res) {
              if (chrome.runtime.lastError) {
                resolve({ error: chrome.runtime.lastError.message });
              } else {
                resolve(res || {});
              }
            });
          });

          if (!tabResponse || tabResponse.error || !tabResponse.data) {
            sendResponse({
              success: false,
              error: 'Could not detect problem on this page. Make sure you are on a supported coding platform problem page.'
            });
            return;
          }

          const data = tabResponse.data;
          if (!data.code || data.code.trim().length < 5) {
            sendResponse({ success: false, error: 'No code found in editor to submit.' });
            return;
          }

          await setBadge('SYNC', '#3B82F6');
          const enqueueResult = await uploadQueue.enqueue(data, { force: true });
          if (!enqueueResult.queued) {
            await setBadge('', '');
            sendResponse({ success: false, reason: enqueueResult.reason, message: enqueueResult.message || 'Already queued or synced' });
            return;
          }

          try {
            await uploadQueue.processQueue();
            const queue = await uploadQueue.getQueue();
            const latestItem = queue.find(function (it) { return it.id === enqueueResult.item.id; });
            if (latestItem && latestItem.status === 'failed') {
              await showBadgeNotification('ERR', '#EF4444', 4000);
              sendResponse({ success: false, error: latestItem.lastError || 'Failed to upload to GitHub' });
            } else {
              await showBadgeNotification('OK', '#10B981', 3000);
              sendResponse({ success: true, item: enqueueResult.item });
            }
          } catch (procErr) {
            console.error('Manual submit queue processing error:', procErr);
            await showBadgeNotification('ERR', '#EF4444', 4000);
            sendResponse({ success: false, error: procErr.message || 'Upload failed' });
          }
          break;
        }

        case 'RETRY_FAILED': {
          await setBadge('SYNC', '#3B82F6');
          await uploadQueue.retryFailed();
          await setBadge('', '');
          sendResponse({ success: true });
          break;
        }

        case 'CLEAR_COMPLETED': {
          await uploadQueue.clearCompleted();
          sendResponse({ success: true });
          break;
        }

        case 'GET_STATUS': {
          const queue = await uploadQueue.getQueue();
          const history = await uploadQueue.getHistory();
          const stats = await uploadQueue.getStats();
          const stored = await chrome.storage.local.get([
            self.STORAGE_KEYS.AUTH_TOKEN,
            self.STORAGE_KEYS.GITHUB_USER,
            self.STORAGE_KEYS.TARGET_REPO,
            self.STORAGE_KEYS.TARGET_BRANCH,
            self.STORAGE_KEYS.SETTINGS
          ]);

          sendResponse({
            success: true,
            hasToken: !!stored[self.STORAGE_KEYS.AUTH_TOKEN],
            user: stored[self.STORAGE_KEYS.GITHUB_USER] || null,
            repo: stored[self.STORAGE_KEYS.TARGET_REPO] || null,
            branch: stored[self.STORAGE_KEYS.TARGET_BRANCH] || null,
            settings: stored[self.STORAGE_KEYS.SETTINGS] || self.DEFAULT_SETTINGS,
            queue: queue,
            history: history,
            stats: stats
          });
          break;
        }

        default:
          sendResponse({ error: 'Unknown message type: ' + message.type });
      }
    } catch (error) {
      console.error('Service worker message handling error:', error);
      sendResponse({ success: false, error: error.message || String(error) });
    }
  })();

  return true; // Keep channel open for async response
});