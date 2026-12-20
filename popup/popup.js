/**
 * LeetToGit - Popup Controller
 * Manages UI interactions, repository selection, manual sync, and settings.
 */

(function () {
  'use strict';

  // State
  let currentTab = 'dashboard';
  let githubUser = null;
  let authToken = null;
  let targetRepo = null;
  let targetBranch = null;

  // DOM Elements
  const headerUserStatus = document.getElementById('header-user-status');
  const connectionIndicator = document.getElementById('connection-indicator');
  const headerStatusText = document.getElementById('header-status-text');
  const appNav = document.getElementById('app-nav');
  const queueCountBadge = document.getElementById('queue-count-badge');
  const popupAlert = document.getElementById('popup-alert');

  // Views
  const viewSetup = document.getElementById('view-setup');
  const viewRepoSelect = document.getElementById('view-repo-select');
  const viewDashboard = document.getElementById('view-dashboard');
  const viewHistory = document.getElementById('view-history');
  const viewQueue = document.getElementById('view-queue');
  const viewSettings = document.getElementById('view-settings');

  // History Tab Elements
  const historyCountBadge = document.getElementById('history-count-badge');
  const historySearch = document.getElementById('history-search');
  const historyPlatformFilter = document.getElementById('history-platform-filter');
  const historyDiffFilter = document.getElementById('history-diff-filter');
  const historySummaryText = document.getElementById('history-summary-text');
  const btnExportHistory = document.getElementById('btn-export-history');
  const fullHistoryList = document.getElementById('full-history-list');

  // Setup Form
  const inputToken = document.getElementById('input-token');
  const btnToggleToken = document.getElementById('btn-toggle-token-visibility');
  const btnVerifyToken = document.getElementById('btn-verify-token');

  // Repo Select Form
  const pillExisting = document.getElementById('pill-existing-repo');
  const pillNew = document.getElementById('pill-new-repo');
  const sectionExisting = document.getElementById('section-existing-repo');
  const sectionNew = document.getElementById('section-new-repo');
  const selectRepo = document.getElementById('select-repo');
  const inputManualRepo = document.getElementById('input-manual-repo');
  const inputNewRepoName = document.getElementById('input-new-repo-name');
  const checkRepoPrivate = document.getElementById('check-repo-private');
  const btnConfirmRepo = document.getElementById('btn-confirm-repo');

  // Dashboard Elements
  const dashboardRepoLink = document.getElementById('dashboard-repo-link');
  const btnQuickSync = document.getElementById('btn-quick-sync');
  const statTotal = document.getElementById('stat-total');
  const heroStreakTag = document.getElementById('hero-streak-tag');
  const hero30dTag = document.getElementById('hero-30d-tag');
  const platformMatrix = document.getElementById('platform-matrix');
  const platformMatrixHeader = document.getElementById('platform-matrix-header');
  const platFoldChevron = document.getElementById('plat-fold-chevron');
  const platFoldHint = document.getElementById('plat-fold-hint');
  const statEasyCount = document.getElementById('stat-easy-count');
  const statMediumCount = document.getElementById('stat-medium-count');
  const statHardCount = document.getElementById('stat-hard-count');
  const barEasy = document.getElementById('bar-easy');
  const barMedium = document.getElementById('bar-medium');
  const barHard = document.getElementById('bar-hard');
  const historyList = document.getElementById('history-list');
  const btnRefreshDashboard = document.getElementById('btn-refresh-dashboard');

  // Foldable Promotion (Dashboard only)
  const promoCard = document.getElementById('promo-card');
  const btnTogglePromo = document.getElementById('btn-toggle-promo');

  // Queue
  const queueList = document.getElementById('queue-list');
  const btnRetryFailed = document.getElementById('btn-retry-failed');
  const btnClearCompleted = document.getElementById('btn-clear-completed');

  // Settings
  const settingsRepoSelect = document.getElementById('settings-repo-select');
  const settingsManualRepo = document.getElementById('settings-manual-repo');
  const settingsBranchInput = document.getElementById('settings-branch-input');
  const selectDirStructure = document.getElementById('select-dir-structure');
  const inputCommitTemplate = document.getElementById('input-commit-template');
  const checkAutoReadme = document.getElementById('check-auto-readme');
  const checkUpdateOnChange = document.getElementById('check-update-on-change');
  
  // Platform switches for all 9 platforms
  const checkEnableLeetCode = document.getElementById('check-enable-leetcode');
  const checkEnableGfg = document.getElementById('check-enable-gfg');
  const checkEnableCodeforces = document.getElementById('check-enable-codeforces');
  const checkEnableHackerRank = document.getElementById('check-enable-hackerrank');
  const checkEnableCodeChef = document.getElementById('check-enable-codechef');
  const checkEnableAtCoder = document.getElementById('check-enable-atcoder');
  const checkEnableHackerEarth = document.getElementById('check-enable-hackerearth');
  const checkEnableNeetCode = document.getElementById('check-enable-neetcode');
  const checkEnableInterviewBit = document.getElementById('check-enable-interviewbit');
  const btnDisconnect = document.getElementById('btn-disconnect');
  let active30dPlatformCount = 0;

  // Helper: Show Alert
  function showAlert(message, type, durationMs) {
    popupAlert.className = 'popup-alert ' + (type || 'info');
    popupAlert.textContent = message;
    popupAlert.classList.remove('hidden');

    setTimeout(function () {
      popupAlert.classList.add('hidden');
    }, durationMs || 3500);
  }

  // Open Full Insights Page
  function openInsightsPage() {
    chrome.tabs.create({ url: chrome.runtime.getURL('popup/insights.html') });
  }

  // Switch Active View
  function showView(viewId) {
    [viewSetup, viewRepoSelect, viewDashboard, viewHistory, viewQueue, viewSettings].forEach(function (v) {
      if (v) v.classList.add('hidden');
    });

    const activeView = document.getElementById(viewId);
    if (activeView) activeView.classList.remove('hidden');

    // Show nav on dashboard, history, queue, or settings
    if (viewId === 'view-dashboard' || viewId === 'view-history' || viewId === 'view-queue' || viewId === 'view-settings') {
      appNav.classList.remove('hidden');
    } else {
      appNav.classList.add('hidden');
    }
  }

  // Update Navigation Active State
  function updateNav(tabName) {
    if (tabName === 'insights' || tabName === 'analytics') {
      openInsightsPage();
      return;
    }

    currentTab = tabName;
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach(function (t) {
      if (t.getAttribute('data-tab') === tabName) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    if (tabName === 'dashboard') {
      showView('view-dashboard');
      renderDashboard();
    } else if (tabName === 'history') {
      showView('view-history');
      renderFullHistory();
    } else if (tabName === 'queue') {
      showView('view-queue');
    } else if (tabName === 'settings') {
      showView('view-settings');
    }
  }

  // Format Relative Time
  function formatRelativeTime(timestamp) {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  }

  // Refresh & Render Dashboard
  async function renderDashboard() {
    const data = await chrome.storage.local.get([
      self.STORAGE_KEYS.GITHUB_USER,
      self.STORAGE_KEYS.TARGET_REPO,
      self.STORAGE_KEYS.STATS,
      self.STORAGE_KEYS.UPLOAD_HISTORY,
      self.STORAGE_KEYS.UPLOAD_QUEUE
    ]);

    const user = data[self.STORAGE_KEYS.GITHUB_USER];
    const repo = data[self.STORAGE_KEYS.TARGET_REPO];
    const stats = data[self.STORAGE_KEYS.STATS] || {};
    const history = data[self.STORAGE_KEYS.UPLOAD_HISTORY] || [];
    const queue = data[self.STORAGE_KEYS.UPLOAD_QUEUE] || [];

    // Header connection status
    if (user && repo) {
      connectionIndicator.className = 'status-dot online';
      headerStatusText.textContent = user.login || 'Connected';
      dashboardRepoLink.textContent = repo;
      const safeRepoPath = repo.split('/').map(encodeURIComponent).join('/');
      dashboardRepoLink.href = 'https://github.com/' + safeRepoPath;
    } else {
      connectionIndicator.className = 'status-dot offline';
      headerStatusText.textContent = 'Offline';
    }

    // Stats & Streaks
    const total = stats.total || 0;
    if (statTotal) statTotal.textContent = total;

    const streaks = (self.UTILS && self.UTILS.calculateStreaks)
      ? self.UTILS.calculateStreaks(stats.dailyActivity)
      : { currentStreak: 0, longestStreak: 0, activeDays30: 0, totalSolves30: 0 };

    if (heroStreakTag) heroStreakTag.textContent = '🔥 ' + streaks.currentStreak + 'd streak';
    if (hero30dTag) hero30dTag.textContent = '30d: ' + streaks.totalSolves30;

    // Populate 9-Platform Matrix
    if (platformMatrix) {
      platformMatrix.innerHTML = '';
      const metaMap = (self.CONSTANTS && self.CONSTANTS.PLATFORM_META) || {};
      const known = Object.keys(metaMap);
      const platStats = stats.platforms || {};

      // Compute 30-day submission counts per platform from history
      const now = Date.now();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      const plat30d = {};
      known.forEach(function (k) { plat30d[k] = 0; });

      history.forEach(function (item) {
        const p = (item.platform || '').toLowerCase();
        const t = item.uploadedAt || item.timestamp || 0;
        if (now - t <= thirtyDaysMs && plat30d[p] !== undefined) {
          plat30d[p]++;
        }
      });

      active30dPlatformCount = known.filter(function (k) { return plat30d[k] > 0; }).length;

      // Update fold hint text
      if (platFoldHint) {
        const isFolded = platformMatrix.classList.contains('is-collapsed');
        if (isFolded) {
          platFoldHint.textContent = active30dPlatformCount > 0
            ? ('Click to expand · ' + active30dPlatformCount + ' active (30d)')
            : 'Click to expand';
        } else {
          platFoldHint.textContent = active30dPlatformCount > 0
            ? (active30dPlatformCount + ' active in 30d')
            : 'Click card to filter';
        }
      }

      known.forEach(function (pKey) {
        const meta = metaMap[pKey] || { name: pKey, short: pKey.toUpperCase().slice(0, 3), color: '#6366f1' };
        const count = platStats[pKey] || stats[pKey] || 0;
        const count30 = plat30d[pKey] || 0;
        const has30d = count30 > 0;

        const card = document.createElement('div');
        card.className = 'plat-matrix-card' + (has30d ? ' has-30d-activity' : '');
        card.title = `${meta.name}: ${count} total · ${count30} submitted in last 30 days (Click to filter)`;

        const logoHtml = meta.logoImg
          ? `<img src="../${meta.logoImg}" class="plat-matrix-img" alt="${escapeHtml(meta.name)}">`
          : (meta.logoSvg || `<span class="plat-matrix-dot" style="background:${meta.color};"></span>`);

        card.innerHTML = `
          <div class="plat-matrix-left">
            <span class="plat-matrix-logo-wrap" title="${escapeHtml(meta.name)}">${logoHtml}</span>
            <span class="plat-matrix-name">${escapeHtml(meta.short)}</span>
          </div>
          <div class="plat-matrix-right">
            <span class="plat-matrix-val">${count}</span>
            <span class="plat-matrix-30d ${has30d ? 'active' : ''}">${has30d ? '🔥 ' + count30 : '0 30d'}</span>
          </div>
        `;
        card.addEventListener('click', function () {
          if (historyPlatformFilter) {
            historyPlatformFilter.value = pKey;
            updateNav('history');
          }
        });
        platformMatrix.appendChild(card);
      });
    }

    // Context-Aware Quick Sync Button
    if (chrome.tabs && chrome.tabs.query && btnQuickSync) {
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        if (tabs && tabs[0] && tabs[0].url) {
          const url = tabs[0].url.toLowerCase();
          let detectedName = '';
          if (url.includes('leetcode.com')) detectedName = 'LeetCode';
          else if (url.includes('geeksforgeeks.org')) detectedName = 'GFG';
          else if (url.includes('codeforces.com') || url.includes('codeforces.net')) detectedName = 'Codeforces';
          else if (url.includes('hackerrank.com')) detectedName = 'HackerRank';
          else if (url.includes('codechef.com')) detectedName = 'CodeChef';
          else if (url.includes('atcoder.jp')) detectedName = 'AtCoder';
          else if (url.includes('hackerearth.com')) detectedName = 'HackerEarth';
          else if (url.includes('neetcode.io')) detectedName = 'NeetCode';
          else if (url.includes('interviewbit.com')) detectedName = 'InterviewBit';

          const btnSpan = btnQuickSync.querySelector('span');
          if (btnSpan) {
            btnSpan.textContent = detectedName ? ('Sync ' + detectedName) : 'Manual Sync';
          }
        }
      });
    }

    const easy = stats.easy || 0;
    const medium = stats.medium || 0;
    const hard = stats.hard || 0;

    statEasyCount.textContent = easy;
    statMediumCount.textContent = medium;
    statHardCount.textContent = hard;

    if (total > 0) {
      barEasy.style.width = Math.min(100, Math.round((easy / total) * 100)) + '%';
      barMedium.style.width = Math.min(100, Math.round((medium / total) * 100)) + '%';
      barHard.style.width = Math.min(100, Math.round((hard / total) * 100)) + '%';
    } else {
      barEasy.style.width = '0%';
      barMedium.style.width = '0%';
      barHard.style.width = '0%';
    }

    // History
    if (!history || history.length === 0) {
      historyList.innerHTML = '<div class="empty-state">No submissions synced yet. Solve a problem on any supported platform to get started!</div>';
    } else {
      historyList.innerHTML = '';
      const metaMap = (self.CONSTANTS && self.CONSTANTS.PLATFORM_META) || {};
      history.slice(0, 4).forEach(function (item) {
        const row = document.createElement('div');
        row.className = 'history-item';

        const pMeta = metaMap[item.platform] || { short: (item.platform || 'CODE').toUpperCase().slice(0, 3), color: '#6366f1' };
        const logoIcon = pMeta.logoImg ? `<img src="../${pMeta.logoImg}" class="badge-plat-icon" alt="">` : '';
        const langBadge = item.language ? `<span class="lang-pill">${escapeHtml(item.language)}</span>` : '';
        const safeTitle = escapeHtml(item.problemTitle || 'Problem');

        row.innerHTML = `
          <div class="history-item-left">
            <span class="plat-badge" style="background:${pMeta.color}22; color:${pMeta.color}; border: 1px solid ${pMeta.color}44;">${logoIcon}${escapeHtml(pMeta.short)}</span>
            ${langBadge}
            <span class="history-item-title" title="${safeTitle}">${safeTitle}</span>
          </div>
          <span class="history-item-time">${formatRelativeTime(item.uploadedAt || Date.now())}</span>
        `;
        historyList.appendChild(row);
      });
    }

    // History Badge
    if (historyCountBadge) {
      historyCountBadge.textContent = history.length;
    }

    // Queue Badge
    const pendingCount = queue.filter(function (it) {
      return it.status === 'queued' || it.status === 'uploading' || it.status === 'failed';
    }).length;

    if (pendingCount > 0) {
      queueCountBadge.textContent = pendingCount;
      queueCountBadge.classList.remove('hidden');
    } else {
      queueCountBadge.classList.add('hidden');
    }

    renderQueueList(queue);
  }

  // Refresh & Render Analytics View (30-Day Insights & Heatmap)
  // Helper: Escape HTML
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Helper: Sanitize URL to prevent javascript: or malformed URI execution
  function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  // Render Queue View
  function renderQueueList(queue) {
    if (!queue || queue.length === 0) {
      queueList.innerHTML = '<div class="empty-state">Queue is empty. Everything is synced! 🚀</div>';
      return;
    }

    queueList.innerHTML = '';
    queue.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'queue-item';

      const rawStatus = item.status || 'queued';
      const status = escapeHtml(rawStatus);
      let statusHtml = `<span class="queue-item-status ${status}">${status}</span>`;
      let errorHtml = item.lastError ? `<div class="queue-item-error">Error: ${escapeHtml(item.lastError)}</div>` : '';
      const safeTitle = escapeHtml(item.problemTitle || 'Problem');
      const safeLang = escapeHtml(item.language || 'Code');
      const platformName = item.platform === 'geeksforgeeks' ? 'GeeksforGeeks' : 'LeetCode';

      card.innerHTML = `
        <div class="queue-item-header">
          <span>${safeTitle}</span>
          ${statusHtml}
        </div>
        <div style="font-size: 11px; color: var(--text-muted);">
          ${escapeHtml(platformName)} • ${safeLang} • Retries: ${parseInt(item.retryCount || 0, 10)}/5
        </div>
        ${errorHtml}
      `;
      queueList.appendChild(card);
    });
  }

  // Render Full History View
  async function renderFullHistory() {
    const data = await chrome.storage.local.get([
      self.STORAGE_KEYS.UPLOAD_HISTORY,
      self.STORAGE_KEYS.TARGET_REPO,
      self.STORAGE_KEYS.TARGET_BRANCH
    ]);

    const history = data[self.STORAGE_KEYS.UPLOAD_HISTORY] || [];
    const currentRepo = data[self.STORAGE_KEYS.TARGET_REPO] || targetRepo;
    const currentBranch = data[self.STORAGE_KEYS.TARGET_BRANCH] || targetBranch || 'main';

    if (historyCountBadge) {
      historyCountBadge.textContent = history.length;
    }

    const searchQuery = (historySearch ? historySearch.value : '').trim().toLowerCase();
    const platformFilter = historyPlatformFilter ? historyPlatformFilter.value : 'all';
    const diffFilter = historyDiffFilter ? historyDiffFilter.value : 'all';

    const filtered = history.filter(function (item) {
      // Platform filter
      if (platformFilter !== 'all' && item.platform !== platformFilter) {
        return false;
      }
      // Difficulty filter
      if (diffFilter !== 'all') {
        const itemDiff = (item.difficulty || '').toLowerCase();
        if (itemDiff !== diffFilter) return false;
      }
      // Search query
      if (searchQuery) {
        const title = (item.problemTitle || '').toLowerCase();
        const id = (item.problemId || '').toLowerCase();
        const lang = (item.language || '').toLowerCase();
        const tags = (item.topics || []).join(' ').toLowerCase();
        if (!title.includes(searchQuery) && !id.includes(searchQuery) && !lang.includes(searchQuery) && !tags.includes(searchQuery)) {
          return false;
        }
      }
      return true;
    });

    if (historySummaryText) {
      historySummaryText.textContent = `Showing ${filtered.length} of ${history.length} solutions`;
    }

    if (!filtered || filtered.length === 0) {
      if (history.length === 0) {
        fullHistoryList.innerHTML = '<div class="empty-state">No submissions synced yet. Solve a problem on LeetCode or GeeksforGeeks to get started!</div>';
      } else {
        fullHistoryList.innerHTML = '<div class="empty-state">No matching solutions found. Try adjusting your search or filters.</div>';
      }
      return;
    }

    fullHistoryList.innerHTML = '';
    filtered.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'detail-card';

      const metaMap = (self.CONSTANTS && self.CONSTANTS.PLATFORM_META) || {};
      const pMeta = metaMap[item.platform] || { name: (item.platform || 'Platform'), color: '#6366f1' };
      const logoIcon = pMeta.logoImg ? `<img src="../${pMeta.logoImg}" class="badge-plat-icon" alt="">` : '';
      const platBadgeHtml = `<span class="plat-badge" style="background:${pMeta.color}22; color:${pMeta.color}; border:1px solid ${pMeta.color}44;">${logoIcon}${escapeHtml(pMeta.name)}</span>`;

      const diff = (item.difficulty || 'Easy').toLowerCase();
      const diffClass = diff === 'hard' ? 'hard' : (diff === 'medium' ? 'medium' : 'easy');
      const diffLabel = diff.charAt(0).toUpperCase() + diff.slice(1);

      let runtimeHtml = item.runtime ? `<span class="meta-item"><strong>⚡ Runtime:</strong> ${escapeHtml(item.runtime)}</span>` : '';
      let memoryHtml = item.memory ? `<span class="meta-item"><strong>💾 Memory:</strong> ${escapeHtml(item.memory)}</span>` : '';
      let timeHtml = `<span class="meta-item"><strong>🕒 Synced:</strong> ${formatRelativeTime(item.uploadedAt || Date.now())}</span>`;

      let tagsHtml = '';
      if (item.topics && item.topics.length > 0) {
        tagsHtml = '<div class="detail-card-tags">' +
          item.topics.map(function (t) {
            return `<span class="detail-tag">${escapeHtml(t)}</span>`;
          }).join('') +
          '</div>';
      }

      let probUrl = sanitizeUrl(item.problemUrl);
      let ghUrl = sanitizeUrl(item.githubUrl);
      if (!ghUrl && item.filePath && currentRepo) {
        const safeRepo = currentRepo.split('/').map(encodeURIComponent).join('/');
        const safeBranch = encodeURIComponent(currentBranch);
        const safePath = item.filePath.split('/').map(encodeURIComponent).join('/');
        ghUrl = 'https://github.com/' + safeRepo + '/blob/' + safeBranch + '/' + safePath;
      }

      let problemLinkHtml = probUrl
        ? `<a href="${escapeHtml(probUrl)}" target="_blank" rel="noopener noreferrer" class="action-link">View Problem ↗</a>`
        : '<span></span>';

      let ghLinkHtml = ghUrl
        ? `<a href="${escapeHtml(ghUrl)}" target="_blank" rel="noopener noreferrer" class="action-link github-link">View on GitHub 🐙</a>`
        : '<span></span>';

      card.innerHTML = `
        <div class="detail-card-header">
          <div class="detail-card-title">${escapeHtml(item.problemTitle || 'Problem')}</div>
          <div class="detail-card-badges">
            ${platBadgeHtml}
            <span class="badge-diff ${diffClass}">${diffLabel}</span>
          </div>
        </div>
        <div class="detail-card-meta">
          <span class="meta-item"><strong>Lang:</strong> ${escapeHtml(item.language || 'Code')}</span>
          ${runtimeHtml}
          ${memoryHtml}
          ${timeHtml}
        </div>
        ${tagsHtml}
        <div class="detail-card-actions">
          ${problemLinkHtml}
          ${ghLinkHtml}
        </div>
      `;

      fullHistoryList.appendChild(card);
    });
  }

  // Populate Repositories in Dropdowns
  async function loadUserRepositories(gh) {
    try {
      const repos = await gh.listRepos();
      selectRepo.innerHTML = '<option value="" disabled selected>Select a repository...</option>';
      settingsRepoSelect.innerHTML = '';

      repos.forEach(function (r) {
        const opt = document.createElement('option');
        opt.value = r.full_name;
        opt.textContent = r.full_name + (r.private ? ' 🔒 (private)' : ' (public)');
        selectRepo.appendChild(opt);

        const optSettings = opt.cloneNode(true);
        settingsRepoSelect.appendChild(optSettings);
      });

      if (targetRepo) {
        selectRepo.value = targetRepo;
        settingsRepoSelect.value = targetRepo;
        const inDropdown = Array.prototype.some.call(settingsRepoSelect.options, function (opt) {
          return opt.value === targetRepo;
        });
        if (!inDropdown) {
          if (settingsManualRepo) settingsManualRepo.value = targetRepo;
          if (inputManualRepo) inputManualRepo.value = targetRepo;
        }
      }
    } catch (err) {
      console.error('Failed to load repos:', err);
      showAlert('Failed to load GitHub repositories: ' + err.message, 'error');
    }
  }

  // --- Event Listeners ---

  // Navigation
  appNav.addEventListener('click', function (e) {
    const tabBtn = e.target.closest('.nav-tab');
    if (tabBtn) {
      const tabName = tabBtn.getAttribute('data-tab');
      updateNav(tabName);
    }
  });

  // Open Full Insights Page Actions
  const btnOpenInsights = document.getElementById('btn-open-insights');
  if (btnOpenInsights) {
    btnOpenInsights.addEventListener('click', openInsightsPage);
  }
  if (heroStreakTag) {
    heroStreakTag.style.cursor = 'pointer';
    heroStreakTag.title = 'Click to open 30-Day Insights & Analytics';
    heroStreakTag.addEventListener('click', openInsightsPage);
  }
  if (hero30dTag) {
    hero30dTag.style.cursor = 'pointer';
    hero30dTag.title = 'Click to open 30-Day Insights & Analytics';
    hero30dTag.addEventListener('click', openInsightsPage);
  }

  // Toggle Token Visibility
  btnToggleToken.addEventListener('click', function () {
    if (inputToken.type === 'password') {
      inputToken.type = 'text';
      btnToggleToken.textContent = '🔒';
    } else {
      inputToken.type = 'password';
      btnToggleToken.textContent = '👁️';
    }
  });

  // Verify & Save Token
  btnVerifyToken.addEventListener('click', async function () {
    const token = inputToken.value.trim();
    if (!token) {
      showAlert('Please enter your GitHub Personal Access Token.', 'error');
      return;
    }

    const btnText = btnVerifyToken.querySelector('.btn-text');
    const btnSpinner = btnVerifyToken.querySelector('.btn-spinner');
    btnText.textContent = 'Verifying...';
    btnSpinner.classList.remove('hidden');
    btnVerifyToken.disabled = true;

    try {
      const gh = new self.GitHubAPI(token);
      const user = await gh.getUser();

      authToken = token;
      githubUser = user;

      await chrome.storage.local.set({
        [self.STORAGE_KEYS.AUTH_TOKEN]: token,
        [self.STORAGE_KEYS.GITHUB_USER]: user
      });

      showAlert('Connected as @' + user.login + '! Now select a repository.', 'success');

      // Move to Repo Select view
      showView('view-repo-select');
      await loadUserRepositories(gh);

    } catch (err) {
      showAlert(err.message || 'Token verification failed. Please check token permissions.', 'error');
    } finally {
      btnText.textContent = 'Verify & Connect';
      btnSpinner.classList.add('hidden');
      btnVerifyToken.disabled = false;
    }
  });

  // Repository Pill Switching
  pillExisting.addEventListener('click', function () {
    pillExisting.classList.add('active');
    pillNew.classList.remove('active');
    sectionExisting.classList.remove('hidden');
    sectionNew.classList.add('hidden');
  });

  pillNew.addEventListener('click', function () {
    pillNew.classList.add('active');
    pillExisting.classList.remove('active');
    sectionNew.classList.remove('hidden');
    sectionExisting.classList.add('hidden');
  });

  // Confirm Repository
  btnConfirmRepo.addEventListener('click', async function () {
    const isNew = pillNew.classList.contains('active');
    const gh = new self.GitHubAPI(authToken);

    const btnText = btnConfirmRepo.querySelector('.btn-text');
    const btnSpinner = btnConfirmRepo.querySelector('.btn-spinner');
    btnText.textContent = 'Configuring...';
    btnSpinner.classList.remove('hidden');
    btnConfirmRepo.disabled = true;

    try {
      let finalRepo = '';
      let branch = 'main';

      if (isNew) {
        const repoName = inputNewRepoName.value.trim();
        if (!repoName) {
          showAlert('Please provide a name for your new repository.', 'error');
          return;
        }
        const isPrivate = checkRepoPrivate.checked;
        const created = await gh.createRepo(repoName, isPrivate, 'Coding solutions synced with LeetToGit');
        finalRepo = created.full_name;
        branch = created.default_branch || 'main';
      } else {
        const manualVal = inputManualRepo ? inputManualRepo.value.trim() : '';
        if (manualVal) {
          if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(manualVal)) {
            showAlert('Please enter a valid repository in owner/repo format.', 'error');
            return;
          }
          finalRepo = manualVal;
        } else {
          finalRepo = selectRepo.value;
        }
        if (!finalRepo) {
          showAlert('Please select an existing repository or enter owner/repo manually.', 'error');
          return;
        }
        const [o, r] = finalRepo.split('/');
        branch = await gh.ensureDefaultBranch(o, r, null);
      }

      targetRepo = finalRepo;
      targetBranch = branch;

      await chrome.storage.local.set({
        [self.STORAGE_KEYS.TARGET_REPO]: finalRepo,
        [self.STORAGE_KEYS.TARGET_BRANCH]: branch
      });

      showAlert('Repository configured! Sync is now active.', 'success');
      showView('view-dashboard');
      updateNav('dashboard');
      await renderDashboard();

    } catch (err) {
      showAlert('Failed to configure repo: ' + err.message, 'error');
    } finally {
      btnText.textContent = 'Confirm & Get Started';
      btnSpinner.classList.add('hidden');
      btnConfirmRepo.disabled = false;
    }
  });

  // Manual Quick Sync Current Tab
  btnQuickSync.addEventListener('click', function () {
    btnQuickSync.textContent = '⏳ Syncing...';
    btnQuickSync.disabled = true;

    chrome.runtime.sendMessage({ type: 'MANUAL_SUBMIT' }, function (res) {
      btnQuickSync.textContent = '⚡ Manual Sync';
      btnQuickSync.disabled = false;

      if (chrome.runtime.lastError) {
        showAlert('Extension error: ' + chrome.runtime.lastError.message, 'error');
        return;
      }
      if (res && res.success) {
        showAlert('Solution queued & synced successfully! 🎉', 'success');
        renderDashboard();
      } else {
        showAlert(res ? (res.error || res.message || 'Could not sync') : 'Sync failed', 'error');
      }
    });
  });

  // Refresh Dashboard
  btnRefreshDashboard.addEventListener('click', function () {
    renderDashboard();
    showAlert('Dashboard refreshed', 'info', 1500);
  });

  // Queue Actions
  btnRetryFailed.addEventListener('click', function () {
    btnRetryFailed.disabled = true;
    chrome.runtime.sendMessage({ type: 'RETRY_FAILED' }, function () {
      btnRetryFailed.disabled = false;
      showAlert('Retrying failed syncs...', 'info');
      setTimeout(renderDashboard, 1000);
    });
  });

  btnClearCompleted.addEventListener('click', function () {
    chrome.runtime.sendMessage({ type: 'CLEAR_COMPLETED' }, function () {
      showAlert('Cleared finished items', 'info');
      renderDashboard();
    });
  });

  // History Tab Listeners
  if (historySearch) {
    historySearch.addEventListener('input', renderFullHistory);
  }
  if (historyPlatformFilter) {
    historyPlatformFilter.addEventListener('change', renderFullHistory);
  }
  if (historyDiffFilter) {
    historyDiffFilter.addEventListener('change', renderFullHistory);
  }

  if (btnExportHistory) {
    btnExportHistory.addEventListener('click', async function () {
      const data = await chrome.storage.local.get([self.STORAGE_KEYS.UPLOAD_HISTORY]);
      const history = data[self.STORAGE_KEYS.UPLOAD_HISTORY] || [];

      if (history.length === 0) {
        showAlert('No history to export.', 'info');
        return;
      }

      try {
        const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leettogit-history-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showAlert('History exported successfully! 📁', 'success');
      } catch (err) {
        console.error('Export error:', err);
        showAlert('Failed to export history: ' + err.message, 'error');
      }
    });
  }

  // Open external links reliably in a new Chrome tab
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[target="_blank"]');
    if (link && link.href && link.href.startsWith('http')) {
      e.preventDefault();
      chrome.tabs.create({ url: link.href });
    }
  });

  // Foldable Promotion Controller (Dashboard only)
  function updatePromoFoldState(isFolded) {
    if (!promoCard) return;
    if (isFolded) {
      promoCard.classList.add('is-collapsed');
      if (btnTogglePromo) btnTogglePromo.title = 'Expand BrainPex Promo';
    } else {
      promoCard.classList.remove('is-collapsed');
      if (btnTogglePromo) btnTogglePromo.title = 'Minimize BrainPex Promo';
    }
  }

  if (btnTogglePromo) {
    btnTogglePromo.addEventListener('click', async function (e) {
      e.stopPropagation();
      const isFolded = promoCard.classList.toggle('is-collapsed');
      updatePromoFoldState(isFolded);
      await chrome.storage.local.set({ leettogit_promo_folded: isFolded });
    });
  }

  // Clicking the slim collapsed bar (outside links/buttons) unfolds it
  if (promoCard) {
    promoCard.addEventListener('click', async function (e) {
      if (!promoCard.classList.contains('is-collapsed')) return;
      if (e.target.closest('a') || e.target.closest('button')) return;
      updatePromoFoldState(false);
      await chrome.storage.local.set({ leettogit_promo_folded: false });
    });
  }

  // Foldable 9-Platform Matrix Controller (Dashboard)
  function updatePlatformFoldState(isFolded) {
    if (!platformMatrix) return;
    if (isFolded) {
      platformMatrix.classList.add('is-collapsed');
      if (platformMatrixHeader) platformMatrixHeader.classList.add('is-collapsed');
      if (platFoldChevron) platFoldChevron.textContent = '▼';
      if (platFoldHint) {
        platFoldHint.textContent = active30dPlatformCount > 0
          ? ('Click to expand · ' + active30dPlatformCount + ' active (30d)')
          : 'Click to expand';
      }
    } else {
      platformMatrix.classList.remove('is-collapsed');
      if (platformMatrixHeader) platformMatrixHeader.classList.remove('is-collapsed');
      if (platFoldChevron) platFoldChevron.textContent = '▲';
      if (platFoldHint) {
        platFoldHint.textContent = active30dPlatformCount > 0
          ? (active30dPlatformCount + ' active in 30d')
          : 'Click card to filter';
      }
    }
  }

  if (platformMatrixHeader) {
    platformMatrixHeader.addEventListener('click', async function () {
      const isCurrentlyFolded = platformMatrix && platformMatrix.classList.contains('is-collapsed');
      const nextFolded = !isCurrentlyFolded;
      updatePlatformFoldState(nextFolded);
      await chrome.storage.local.set({ leettogit_platforms_folded: nextFolded });
    });
  }

  // Variable Chips Click
  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      const variable = chip.getAttribute('data-var');
      inputCommitTemplate.value += ' ' + variable;
      saveSettings();
    });
  });

  // Save Settings Changes
  async function saveSettings() {
    const manualRepo = settingsManualRepo ? settingsManualRepo.value.trim() : '';
    let chosenRepo = settingsRepoSelect.value;
    if (manualRepo) {
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(manualRepo)) {
        showAlert('Invalid manual repository format. Use owner/repo.', 'error');
        return;
      }
      chosenRepo = manualRepo;
    }

    const settings = {
      directoryStructure: selectDirStructure.value,
      commitTemplate: inputCommitTemplate.value,
      autoCreateReadme: checkAutoReadme.checked,
      updateOnCodeChange: checkUpdateOnChange ? checkUpdateOnChange.checked : false,
      enableLeetCode: checkEnableLeetCode ? checkEnableLeetCode.checked : true,
      enableGeeksforGeeks: checkEnableGfg ? checkEnableGfg.checked : true,
      enableCodeforces: checkEnableCodeforces ? checkEnableCodeforces.checked : true,
      enableHackerRank: checkEnableHackerRank ? checkEnableHackerRank.checked : true,
      enableCodeChef: checkEnableCodeChef ? checkEnableCodeChef.checked : true,
      enableAtCoder: checkEnableAtCoder ? checkEnableAtCoder.checked : true,
      enableHackerEarth: checkEnableHackerEarth ? checkEnableHackerEarth.checked : true,
      enableNeetCode: checkEnableNeetCode ? checkEnableNeetCode.checked : true,
      enableInterviewBit: checkEnableInterviewBit ? checkEnableInterviewBit.checked : true
    };

    await chrome.storage.local.set({
      [self.STORAGE_KEYS.SETTINGS]: settings,
      [self.STORAGE_KEYS.TARGET_REPO]: chosenRepo,
      [self.STORAGE_KEYS.TARGET_BRANCH]: settingsBranchInput.value.trim() || 'main'
    });

    targetRepo = chosenRepo;
    targetBranch = settingsBranchInput.value.trim() || 'main';
    showAlert('Settings saved.', 'success', 2000);
  }

  if (settingsRepoSelect && settingsManualRepo) {
    settingsRepoSelect.addEventListener('change', function () {
      settingsManualRepo.value = '';
    });
  }

  const settingsInputs = [
    selectDirStructure, inputCommitTemplate, checkAutoReadme, checkUpdateOnChange,
    checkEnableLeetCode, checkEnableGfg, checkEnableCodeforces,
    checkEnableHackerRank, checkEnableCodeChef, checkEnableAtCoder,
    checkEnableHackerEarth, checkEnableNeetCode, checkEnableInterviewBit,
    settingsRepoSelect, settingsManualRepo, settingsBranchInput
  ];
  settingsInputs.forEach(function (el) {
    if (el) el.addEventListener('change', saveSettings);
  });

  // Disconnect GitHub
  btnDisconnect.addEventListener('click', async function () {
    if (confirm('Are you sure you want to disconnect? Your token will be wiped from this browser.')) {
      await chrome.storage.local.remove([
        self.STORAGE_KEYS.AUTH_TOKEN,
        self.STORAGE_KEYS.GITHUB_USER,
        self.STORAGE_KEYS.TARGET_REPO,
        self.STORAGE_KEYS.TARGET_BRANCH
      ]);

      authToken = null;
      githubUser = null;
      targetRepo = null;
      targetBranch = null;

      showAlert('Disconnected from GitHub.', 'info');
      showView('view-setup');
      connectionIndicator.className = 'status-dot offline';
      headerStatusText.textContent = 'Offline';
    }
  });

  // --- App Initialization ---
  async function init() {
    const stored = await chrome.storage.local.get([
      self.STORAGE_KEYS.AUTH_TOKEN,
      self.STORAGE_KEYS.GITHUB_USER,
      self.STORAGE_KEYS.TARGET_REPO,
      self.STORAGE_KEYS.TARGET_BRANCH,
      self.STORAGE_KEYS.SETTINGS,
      'leettogit_promo_folded'
    ]);

    authToken = stored[self.STORAGE_KEYS.AUTH_TOKEN] || null;
    githubUser = stored[self.STORAGE_KEYS.GITHUB_USER] || null;
    targetRepo = stored[self.STORAGE_KEYS.TARGET_REPO] || null;
    targetBranch = stored[self.STORAGE_KEYS.TARGET_BRANCH] || 'main';

    // Restore Foldable Promo State (Dashboard only)
    updatePromoFoldState(stored.leettogit_promo_folded === true);

    // Restore Foldable Platform Matrix State (Dashboard)
    updatePlatformFoldState(stored.leettogit_platforms_folded === true);

    const settings = stored[self.STORAGE_KEYS.SETTINGS] || self.DEFAULT_SETTINGS || {};

    // Restore Settings Form
    if (settings.directoryStructure) selectDirStructure.value = settings.directoryStructure;
    if (settings.commitTemplate) inputCommitTemplate.value = settings.commitTemplate;
    checkAutoReadme.checked = settings.autoCreateReadme !== false;
    if (checkUpdateOnChange) checkUpdateOnChange.checked = settings.updateOnCodeChange === true;
    
    if (checkEnableLeetCode) checkEnableLeetCode.checked = settings.enableLeetCode !== false;
    if (checkEnableGfg) checkEnableGfg.checked = settings.enableGeeksforGeeks !== false;
    if (checkEnableCodeforces) checkEnableCodeforces.checked = settings.enableCodeforces !== false;
    if (checkEnableHackerRank) checkEnableHackerRank.checked = settings.enableHackerRank !== false;
    if (checkEnableCodeChef) checkEnableCodeChef.checked = settings.enableCodeChef !== false;
    if (checkEnableAtCoder) checkEnableAtCoder.checked = settings.enableAtCoder !== false;
    if (checkEnableHackerEarth) checkEnableHackerEarth.checked = settings.enableHackerEarth !== false;
    if (checkEnableNeetCode) checkEnableNeetCode.checked = settings.enableNeetCode !== false;
    if (checkEnableInterviewBit) checkEnableInterviewBit.checked = settings.enableInterviewBit !== false;
    
    if (targetBranch) settingsBranchInput.value = targetBranch;

    if (!authToken) {
      showView('view-setup');
    } else if (!targetRepo) {
      showView('view-repo-select');
      const gh = new self.GitHubAPI(authToken);
      await loadUserRepositories(gh);
    } else {
      showView('view-dashboard');
      updateNav('dashboard');
      await renderDashboard();

      // Load repos for settings tab in background
      const gh = new self.GitHubAPI(authToken);
      loadUserRepositories(gh).catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();