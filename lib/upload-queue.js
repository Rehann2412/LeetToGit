/**
 * LeetToGit - Persistent Upload Queue
 * Manages reliable, serial Git commits with deduplication and exponential backoff retry.
 * Prevents re-committing already solved problems.
 */

(function (root) {
  'use strict';

  class UploadQueue {
    constructor() {
      this.isProcessing = false;
      this._queueLock = Promise.resolve();
    }

    _withQueueLock(fn) {
      const next = this._queueLock.then(fn, fn);
      this._queueLock = next.catch(function () {});
      return next;
    }

    async _mutateQueue(mutator) {
      const self = this;
      return this._withQueueLock(async function () {
        const queue = await self.getQueue();
        const result = await mutator(queue);
        const updatedQueue = (result && Array.isArray(result.queue)) ? result.queue : queue;
        await self.saveQueue(updatedQueue);
        return result && result.value !== undefined ? result.value : updatedQueue;
      });
    }

    async getQueue() {
      const data = await chrome.storage.local.get((root.STORAGE_KEYS || {}).UPLOAD_QUEUE || 'leettogit_queue');
      return data[(root.STORAGE_KEYS || {}).UPLOAD_QUEUE || 'leettogit_queue'] || [];
    }

    async saveQueue(queue) {
      const key = (root.STORAGE_KEYS || {}).UPLOAD_QUEUE || 'leettogit_queue';
      await chrome.storage.local.set({ [key]: queue });
    }

    async getHistory() {
      const key = (root.STORAGE_KEYS || {}).UPLOAD_HISTORY || 'leettogit_history';
      const data = await chrome.storage.local.get(key);
      return data[key] || [];
    }

    async saveHistory(history) {
      const key = (root.STORAGE_KEYS || {}).UPLOAD_HISTORY || 'leettogit_history';
      await chrome.storage.local.set({ [key]: history.slice(0, 500) });
    }

    async getStats() {
      const key = (root.STORAGE_KEYS || {}).STATS || 'leettogit_stats';
      const data = await chrome.storage.local.get(key);
      const raw = data[key] || {};
      
      const stats = Object.assign({
        total: 0,
        leetcode: 0,
        geeksforgeeks: 0,
        codeforces: 0,
        hackerrank: 0,
        codechef: 0,
        atcoder: 0,
        hackerearth: 0,
        neetcode: 0,
        interviewbit: 0,
        easy: 0,
        medium: 0,
        hard: 0,
        other: 0,
        platforms: {},
        dailyActivity: {},
        solvedProblems: {},
        solvedSubmissions: {}
      }, raw);

      if (!stats.platforms) stats.platforms = {};
      const knownPlatforms = ['leetcode', 'geeksforgeeks', 'codeforces', 'hackerrank', 'codechef', 'atcoder', 'hackerearth', 'neetcode', 'interviewbit'];
      knownPlatforms.forEach(function (p) {
        if (typeof stats.platforms[p] !== 'number') {
          stats.platforms[p] = stats[p] || 0;
        }
      });

      if (!stats.dailyActivity) stats.dailyActivity = {};
      return stats;
    }

    async updateStats(submission) {
      const stats = await this.getStats();
      const norm = root.normalizeLanguage ? root.normalizeLanguage(submission.language, submission.code) : { ext: 'cpp', name: 'C++' };
      const probSlug = root.slugify(submission.problemTitle);
      const platKey = (submission.platform || 'leetcode').toLowerCase();
      const probBaseKey = platKey + '_' + (submission.problemId && /^\d+$/.test(submission.problemId) ? submission.problemId : probSlug);
      const probLangKey = probBaseKey + '_' + (norm.ext || 'cpp');

      const isNewProblem = !stats.solvedProblems || !stats.solvedProblems[probBaseKey];
      if (!stats.solvedProblems) stats.solvedProblems = {};
      if (!stats.solvedSubmissions) stats.solvedSubmissions = {};
      if (!stats.platforms) stats.platforms = {};
      if (!stats.dailyActivity) stats.dailyActivity = {};

      stats.solvedSubmissions[probLangKey] = {
        date: new Date().toISOString(),
        platform: platKey,
        difficulty: submission.difficulty,
        language: norm.name,
        ext: norm.ext,
        codeHash: submission.codeHash || (root.hashCode ? root.hashCode(submission.code || '') : '')
      };

      stats.solvedProblems[probBaseKey] = {
        date: new Date().toISOString(),
        platform: platKey,
        difficulty: submission.difficulty
      };

      // Record daily activity for streak and heatmap
      const dateKey = root.formatDateKey ? root.formatDateKey(submission.timestamp || Date.now()) : new Date().toISOString().split('T')[0];
      stats.dailyActivity[dateKey] = (stats.dailyActivity[dateKey] || 0) + 1;

      if (isNewProblem) {
        stats.total = (stats.total || 0) + 1;
        stats[platKey] = (stats[platKey] || 0) + 1;
        stats.platforms[platKey] = (stats.platforms[platKey] || 0) + 1;

        const diff = (submission.difficulty || '').toLowerCase();
        if (diff === 'easy' || diff === 'basic' || diff === 'school') {
          stats.easy = (stats.easy || 0) + 1;
        } else if (diff === 'medium') {
          stats.medium = (stats.medium || 0) + 1;
        } else if (diff === 'hard') {
          stats.hard = (stats.hard || 0) + 1;
        } else {
          stats.other = (stats.other || 0) + 1;
        }
      }

      const key = (root.STORAGE_KEYS || {}).STATS || 'leettogit_stats';
      await chrome.storage.local.set({ [key]: stats });
      return stats;
    }

    async enqueue(submission, options) {
      options = options || {};
      const settingsKey = (root.STORAGE_KEYS || {}).SETTINGS || 'leettogit_settings';
      const settingsData = await chrome.storage.local.get(settingsKey);
      const settings = settingsData[settingsKey] || root.DEFAULT_SETTINGS || {};

      const stats = await this.getStats();
      const norm = root.normalizeLanguage ? root.normalizeLanguage(submission.language, submission.code) : { ext: 'cpp', name: 'C++' };
      const probSlug = root.slugify(submission.problemTitle);
      const platKey = (submission.platform || 'leetcode').toLowerCase();
      const probBaseKey = platKey + '_' + (submission.problemId && /^\d+$/.test(submission.problemId) ? submission.problemId : probSlug);
      const probLangKey = probBaseKey + '_' + (norm.ext || 'cpp');
      const codeHash = root.hashCode(submission.code || '');

      // Rule: Skip if already pushed in this language, unless forced or updateOnCodeChange sees a different codeHash
      const prevSolved = stats.solvedSubmissions && stats.solvedSubmissions[probLangKey];
      if (!options.force && prevSolved) {
        const allowUpdate = settings.updateOnCodeChange === true && prevSolved.codeHash && prevSolved.codeHash !== codeHash;
        if (!allowUpdate) {
          console.log('LeetToGit: Problem ' + probLangKey + ' is already pushed. Skipping re-commit.');
          return {
            queued: false,
            reason: 'already_solved',
            message: 'Solution for ' + (norm.name || 'this language') + ' already committed to GitHub'
          };
        }
      }

      return await this._mutateQueue(function (queue) {
        // Check if already queued for the same platform, problem, and language
        const existingIdx = queue.findIndex(function (item) {
          const itemNorm = root.normalizeLanguage ? root.normalizeLanguage(item.language, item.code) : { ext: 'cpp' };
          return (
            (item.platform || 'leetcode').toLowerCase() === platKey &&
            item.problemTitle === submission.problemTitle &&
            (itemNorm.ext || 'cpp') === (norm.ext || 'cpp') &&
            item.status !== 'failed'
          );
        });

        if (existingIdx !== -1) {
          return {
            queue: queue,
            value: { queued: false, reason: 'duplicate_queued', item: queue[existingIdx] }
          };
        }

        const item = {
          id: 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
          platform: platKey,
          problemId: submission.problemId || '',
          problemTitle: submission.problemTitle || 'Unknown Problem',
          problemUrl: submission.problemUrl || '',
          difficulty: submission.difficulty || 'Unknown',
          topics: submission.topics || [],
          language: submission.language || 'cpp',
          code: submission.code || '',
          codeHash: codeHash,
          description: submission.description || '',
          runtime: submission.runtime || '',
          memory: submission.memory || '',
          timestamp: submission.timestamp || Date.now(),
          status: 'queued',
          retryCount: 0,
          lastError: null,
          nextRetryTime: 0,
          forceUpdate: !!options.force
        };

        queue.push(item);
        return {
          queue: queue,
          value: { queued: true, item: item }
        };
      });
    }

    async processQueue() {
      if (this.isProcessing) return;
      this.isProcessing = true;

      try {
        const stored = await chrome.storage.local.get([
          (root.STORAGE_KEYS || {}).AUTH_TOKEN || 'leettogit_token',
          (root.STORAGE_KEYS || {}).TARGET_REPO || 'leettogit_repo',
          (root.STORAGE_KEYS || {}).TARGET_BRANCH || 'leettogit_branch',
          (root.STORAGE_KEYS || {}).SETTINGS || 'leettogit_settings'
        ]);

        const token = stored[(root.STORAGE_KEYS || {}).AUTH_TOKEN || 'leettogit_token'];
        const targetRepo = stored[(root.STORAGE_KEYS || {}).TARGET_REPO || 'leettogit_repo'];
        const preferredBranch = stored[(root.STORAGE_KEYS || {}).TARGET_BRANCH || 'leettogit_branch'];
        const settings = stored[(root.STORAGE_KEYS || {}).SETTINGS || 'leettogit_settings'] || root.DEFAULT_SETTINGS || {};

        if (!token || !targetRepo) {
          this.isProcessing = false;
          return;
        }

        const [owner, repo] = targetRepo.split('/');
        if (!owner || !repo) {
          this.isProcessing = false;
          return;
        }

        const gh = new root.GitHubAPI(token);
        const branch = await gh.ensureDefaultBranch(owner, repo, preferredBranch);

        const snapshot = await this.getQueue();
        const now = Date.now();
        const pendingIds = snapshot
          .filter(function (item) {
            if (item.status === 'success') return false;
            if (item.status === 'failed' && item.retryCount >= 5) return false;
            if (item.nextRetryTime && item.nextRetryTime > now) return false;
            return true;
          })
          .map(function (item) { return item.id; });

        for (let i = 0; i < pendingIds.length; i++) {
          const itemId = pendingIds[i];
          const item = await this._mutateQueue(function (q) {
            const found = q.find(function (it) { return it.id === itemId; });
            if (!found) return { queue: q, value: null };
            found.status = 'uploading';
            return { queue: q, value: Object.assign({}, found) };
          });

          if (!item) continue;

          try {
            const uploadResult = await this._uploadItem(gh, owner, repo, branch, item, settings);

            const uploadedAt = Date.now();
            const norm = root.normalizeLanguage ? root.normalizeLanguage(item.language, item.code) : { ext: 'cpp', name: 'C++' };
            item.language = norm.name;

            await this._mutateQueue(function (q) {
              const found = q.find(function (it) { return it.id === itemId; });
              if (found) {
                found.status = 'success';
                found.lastError = null;
                found.uploadedAt = uploadedAt;
                found.language = norm.name;
              }
              return { queue: q };
            });

            if (!uploadResult || !uploadResult.skipped) {
              const history = await this.getHistory();
              const solutionPath = root.buildSolutionPath(settings.directoryStructure || 'default', item);
              const githubUrl = 'https://github.com/' + owner + '/' + repo + '/blob/' + branch + '/' + solutionPath;

              history.unshift({
                id: item.id,
                problemTitle: item.problemTitle,
                problemId: item.problemId,
                platform: item.platform,
                difficulty: item.difficulty,
                language: norm.name || item.language,
                runtime: item.runtime || '',
                memory: item.memory || '',
                problemUrl: item.problemUrl || '',
                filePath: solutionPath,
                githubUrl: githubUrl,
                topics: item.topics || [],
                uploadedAt: uploadedAt
              });
              await this.saveHistory(history);
              await this.updateStats(item);
            }

          } catch (err) {
            console.error('LeetToGit upload failed:', err);
            const nextRetryCount = (item.retryCount || 0) + 1;
            var rawErr = err.message || String(err);
            if (token) rawErr = rawErr.split(token).join('[REDACTED_TOKEN]');
            const scrubbedErr = rawErr
              .replace(/ghp_[A-Za-z0-9_]{20,}/g, '[REDACTED_TOKEN]')
              .replace(/github_pat_[A-Za-z0-9_]{50,}/g, '[REDACTED_TOKEN]');

            await this._mutateQueue(function (q) {
              const found = q.find(function (it) { return it.id === itemId; });
              if (found) {
                found.retryCount = nextRetryCount;
                found.lastError = scrubbedErr;
                if (nextRetryCount >= 5) {
                  found.status = 'failed';
                } else {
                  found.status = 'queued';
                  const delay = Math.pow(2, nextRetryCount) * 1000;
                  found.nextRetryTime = Date.now() + delay;
                }
              }
              return { queue: q };
            });
          }
        }

        // Remove successes older than 1 hour
        await this._mutateQueue(function (q) {
          const filtered = q.filter(function (item) {
            if (item.status === 'success' && item.uploadedAt && (Date.now() - item.uploadedAt > 3600000)) {
              return false;
            }
            return true;
          });
          return { queue: filtered };
        });

      } finally {
        this.isProcessing = false;
      }
    }

    async _uploadItem(gh, owner, repo, branch, item, settings) {
      const norm = root.normalizeLanguage ? root.normalizeLanguage(item.language, item.code) : { ext: 'cpp', name: 'C++' };
      item.language = norm.name;

      const dirStructure = settings.directoryStructure || 'default';
      const solutionPath = root.buildSolutionPath(dirStructure, item);
      const readmePath = root.buildReadmePath(dirStructure, item);

      // Check if solution file already exists in repository
      const existingFile = await gh.getFile(owner, repo, solutionPath, branch);
      let existingSha = null;

      if (existingFile && existingFile.sha) {
        if (settings.updateOnCodeChange === true || item.forceUpdate) {
          existingSha = existingFile.sha;
        } else {
          console.log('LeetToGit: File already exists in repo at ' + solutionPath + '. Skipping re-commit.');
          return { skipped: true };
        }
      }

      // Prepare solution code with header
      const header = root.formatFileHeader(item);
      const fullCode = header + (item.code || '');
      const codeBase64 = root.utf8ToBase64(fullCode);

      // Commit message
      const commitMsg = root.generateCommitMessage(settings.commitTemplate, item);

      await gh.createOrUpdateFile(owner, repo, solutionPath, codeBase64, commitMsg, existingSha, branch);

      // Create problem README if enabled
      if (settings.autoCreateReadme !== false && item.description) {
        const existingReadme = await gh.getFile(owner, repo, readmePath, branch);
        if (!existingReadme) {
          const readmeContent = root.generateProblemReadme(item);
          const readmeBase64 = root.utf8ToBase64(readmeContent);
          await gh.createOrUpdateFile(
            owner,
            repo,
            readmePath,
            readmeBase64,
            'Add README for ' + (item.problemTitle || 'problem'),
            null,
            branch
          );
        }
      }
      return { skipped: false };
    }

    async retryFailed() {
      const changed = await this._mutateQueue(function (queue) {
        let anyChanged = false;
        for (let i = 0; i < queue.length; i++) {
          if (queue[i].status === 'failed') {
            queue[i].status = 'queued';
            queue[i].retryCount = 0;
            queue[i].nextRetryTime = 0;
            anyChanged = true;
          }
        }
        return { queue: queue, value: anyChanged };
      });
      if (changed) {
        await this.processQueue();
      }
    }

    async clearCompleted() {
      await this._mutateQueue(function (queue) {
        return {
          queue: queue.filter(function (item) { return item.status !== 'success'; })
        };
      });
    }
  }

  if (typeof root !== 'undefined') {
    root.UploadQueue = UploadQueue;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);