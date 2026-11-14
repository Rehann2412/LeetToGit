/**
 * LeetToGit - Dedicated Insights & Analytics Dashboard
 */
(function () {
  'use strict';

  // Elements
  const userBadge = document.getElementById('user-badge');
  const userName = document.getElementById('user-name');
  const userRepo = document.getElementById('user-repo');
  const btnExportInsights = document.getElementById('btn-export-insights');
  const btnRefresh = document.getElementById('btn-refresh');

  const valTotalSolved = document.getElementById('val-total-solved');
  const valCurrentStreak = document.getElementById('val-current-streak');
  const valLongestStreak = document.getElementById('val-longest-streak');
  const streakSubText = document.getElementById('streak-sub-text');
  const val30dSolved = document.getElementById('val-30d-solved');
  const val30dRate = document.getElementById('val-30d-rate');

  const heatmapGrid = document.getElementById('heatmap-grid');
  const heatmapTooltip = document.getElementById('heatmap-tooltip');

  const platformDistributionBar = document.getElementById('platform-distribution-bar');
  const platformGrid = document.getElementById('platform-grid');

  const countDiffEasy = document.getElementById('count-diff-easy');
  const countDiffMedium = document.getElementById('count-diff-medium');
  const countDiffHard = document.getElementById('count-diff-hard');
  const barDiffEasy = document.getElementById('bar-diff-easy');
  const barDiffMedium = document.getElementById('bar-diff-medium');
  const barDiffHard = document.getElementById('bar-diff-hard');

  const topTopicsCloud = document.getElementById('top-topics-cloud');
  const languagesList = document.getElementById('languages-list');

  const logSearch = document.getElementById('log-search');
  const logPlatformFilter = document.getElementById('log-platform-filter');
  const logDiffFilter = document.getElementById('log-diff-filter');
  const solutionsTableBody = document.getElementById('solutions-table-body');

  let cachedHistory = [];
  let cachedStats = {};
  let cachedUser = null;
  let cachedRepo = null;

  // Format relative time helper
  function formatTimeAgo(timestamp) {
    if (!timestamp) return 'Recently';
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  }

  // Load and render all data
  async function loadData() {
    const data = await chrome.storage.local.get([
      self.STORAGE_KEYS.GITHUB_USER,
      self.STORAGE_KEYS.TARGET_REPO,
      self.STORAGE_KEYS.STATS,
      self.STORAGE_KEYS.UPLOAD_HISTORY
    ]);

    cachedUser = data[self.STORAGE_KEYS.GITHUB_USER] || null;
    cachedRepo = data[self.STORAGE_KEYS.TARGET_REPO] || null;
    cachedStats = data[self.STORAGE_KEYS.STATS] || {};
    cachedHistory = data[self.STORAGE_KEYS.UPLOAD_HISTORY] || [];

    renderHeader();
    renderMetricsAndHeatmap();
    renderPlatformShare();
    renderVelocityAndTopics();
    renderSolutionsTable();
  }

  // Render Header User Info
  function renderHeader() {
    if (cachedUser) {
      userBadge.classList.remove('hidden');
      userName.textContent = cachedUser.login;
      userRepo.textContent = cachedRepo ? '· ' + cachedRepo.name : '';
    } else {
      userBadge.classList.add('hidden');
    }
  }

  // Render 4 Hero Metrics & Contribution Heatmap
  function renderMetricsAndHeatmap() {
    const dailyMap = cachedStats.dailyActivity || {};
    const streaks = (typeof self.calculateStreaks === 'function')
      ? self.calculateStreaks(dailyMap)
      : { currentStreak: 0, longestStreak: 0 };

    const totalSolved = cachedStats.totalSolved || 0;
    valTotalSolved.textContent = totalSolved;

    valCurrentStreak.textContent = streaks.currentStreak + 'd';
    valLongestStreak.textContent = streaks.longestStreak + 'd';

    if (streaks.currentStreak > 0) {
      streakSubText.textContent = '🔥 Active coding streak running!';
    } else {
      streakSubText.textContent = 'Solve a problem today to start a streak!';
    }

    // 30 Days calculation
    const last30Days = (typeof self.getLastNDaysKeys === 'function')
      ? self.getLastNDaysKeys(30)
      : [];

    let solves30d = 0;
    let activeDays30d = 0;
    const dayData = [];

    last30Days.forEach(function (dateStr) {
      const count = dailyMap[dateStr] || 0;
      if (count > 0) {
        solves30d += count;
        activeDays30d++;
      }
      dayData.push({ date: dateStr, count: count });
    });

    val30dSolved.textContent = solves30d;
    const avgRate = activeDays30d > 0 ? (solves30d / activeDays30d).toFixed(1) : '0.0';
    val30dRate.textContent = avgRate + ' solves / active day (' + activeDays30d + ' active days)';

    // Heatmap grid
    heatmapGrid.innerHTML = '';
    dayData.forEach(function (item) {
      const cell = document.createElement('div');
      let level = 0;
      if (item.count === 1) level = 1;
      else if (item.count === 2) level = 2;
      else if (item.count === 3) level = 3;
      else if (item.count >= 4) level = 4;

      cell.className = 'heat-cell level-' + level;
      cell.setAttribute('data-date', item.date);
      cell.setAttribute('data-count', item.count);

      cell.addEventListener('mouseenter', function () {
        const d = new Date(item.date + 'T00:00:00');
        const formattedDate = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const solvesText = item.count === 1 ? '1 solution solved' : item.count + ' solutions solved';
        heatmapTooltip.innerHTML = '<strong>' + formattedDate + '</strong>: ' + solvesText;
      });

      heatmapGrid.appendChild(cell);
    });
  }

  // Render Platform Distribution (9 Platforms)
  function renderPlatformShare() {
    platformDistributionBar.innerHTML = '';
    platformGrid.innerHTML = '';

    const platSolves = cachedStats.platformSolves || {};
    const platforms = self.PLATFORMS || [
      'leetcode', 'geeksforgeeks', 'codeforces', 'hackerrank',
      'codechef', 'atcoder', 'hackerearth', 'neetcode', 'interviewbit'
    ];
    const totalSolved = cachedStats.totalSolved || 0;

    let totalActive = 0;
    platforms.forEach(function (p) {
      totalActive += (platSolves[p] || 0);
    });

    // Compute 30-day submissions per platform from cachedHistory
    const thirtyDaysAgo = Date.now() - (30 * 86400 * 1000);
    const plat30d = {};
    platforms.forEach(function (p) { plat30d[p] = 0; });
    cachedHistory.forEach(function (s) {
      const p = (s.platform || '').toLowerCase();
      const t = s.uploadedAt || s.timestamp || 0;
      if (t >= thirtyDaysAgo && plat30d[p] !== undefined) {
        plat30d[p]++;
      }
    });

    platforms.forEach(function (p) {
      const metaMap = (self.CONSTANTS && self.CONSTANTS.PLATFORM_META) || self.PLATFORM_META || {};
      const meta = metaMap[p] || null;
      const name = meta ? meta.name : p;
      const color = meta ? meta.color : '#6366f1';
      const count = platSolves[p] || 0;
      const count30 = plat30d[p] || 0;
      const has30d = count30 > 0;
      const pct = totalActive > 0 ? ((count / totalActive) * 100) : 0;
      const logoHtml = (meta && meta.logoImg)
        ? ('<img src="../' + meta.logoImg + '" class="plat-detail-img" alt="' + name + '">')
        : (meta && meta.logoSvg ? meta.logoSvg : ('<span class="plat-badge-dot" style="background:' + color + '"></span>'));

      // Segment in progress bar
      if (count > 0) {
        const seg = document.createElement('div');
        seg.className = 'multi-seg';
        seg.style.width = pct.toFixed(1) + '%';
        seg.style.backgroundColor = color;
        seg.title = name + ': ' + count + ' total, ' + count30 + ' in 30d (' + pct.toFixed(1) + '%)';
        platformDistributionBar.appendChild(seg);
      }

      // Card in 9-platform grid
      const card = document.createElement('div');
      card.className = 'plat-detail-card' + (has30d ? ' has-30d' : '');
      card.title = name + ': ' + count + ' total · ' + count30 + ' submitted in last 30 days';
      card.innerHTML = 
        '<div class="plat-detail-left">' +
          '<span class="plat-detail-logo-wrap" title="' + name + '">' + logoHtml + '</span>' +
          '<span class="plat-detail-name">' + name + '</span>' +
        '</div>' +
        '<div class="plat-detail-right">' +
          '<span class="plat-detail-val">' + count + '</span>' +
          '<span class="plat-detail-30d ' + (has30d ? 'active' : '') + '">' + (has30d ? '🔥 ' + count30 + ' 30d' : '0 30d') + '</span>' +
        '</div>';
      platformGrid.appendChild(card);
    });
  }

  // Render Difficulty Velocity & DSA Topics & Languages
  function renderVelocityAndTopics() {
    const thirtyDaysAgo = Date.now() - (30 * 86400 * 1000);
    const recentSubmissions = cachedHistory.filter(function (s) {
      return s.timestamp >= thirtyDaysAgo;
    });

    let easy = 0, medium = 0, hard = 0;
    const topicCounts = {};
    const langCounts = {};

    recentSubmissions.forEach(function (sub) {
      // Difficulty
      const diff = (sub.difficulty || '').toLowerCase();
      if (diff === 'easy') easy++;
      else if (diff === 'medium') medium++;
      else if (diff === 'hard') hard++;

      // Topics
      if (Array.isArray(sub.topics)) {
        sub.topics.forEach(function (t) {
          if (t && t.trim()) {
            const topic = t.trim();
            topicCounts[topic] = (topicCounts[topic] || 0) + 1;
          }
        });
      }

      // Languages
      if (sub.language) {
        const lang = sub.language.toLowerCase();
        langCounts[lang] = (langCounts[lang] || 0) + 1;
      }
    });

    // Difficulty UI
    countDiffEasy.textContent = easy;
    countDiffMedium.textContent = medium;
    countDiffHard.textContent = hard;

    const totalDiff = easy + medium + hard;
    barDiffEasy.style.width = totalDiff > 0 ? ((easy / totalDiff) * 100) + '%' : '0%';
    barDiffMedium.style.width = totalDiff > 0 ? ((medium / totalDiff) * 100) + '%' : '0%';
    barDiffHard.style.width = totalDiff > 0 ? ((hard / totalDiff) * 100) + '%' : '0%';

    // Top Topics Cloud
    topTopicsCloud.innerHTML = '';
    const sortedTopics = Object.entries(topicCounts).sort(function (a, b) {
      return b[1] - a[1];
    });

    if (sortedTopics.length === 0) {
      topTopicsCloud.innerHTML = '<span class="empty-state">No topic tags recorded in the last 30 days</span>';
    } else {
      sortedTopics.slice(0, 16).forEach(function (entry) {
        const pill = document.createElement('span');
        pill.className = 'topic-pill';
        pill.innerHTML = entry[0] + ' <span class="topic-pill-count">' + entry[1] + '</span>';
        topTopicsCloud.appendChild(pill);
      });
    }

    // Languages List
    languagesList.innerHTML = '';
    const sortedLangs = Object.entries(langCounts).sort(function (a, b) {
      return b[1] - a[1];
    });

    if (sortedLangs.length === 0) {
      languagesList.innerHTML = '<span class="empty-state">No language data recorded in the last 30 days</span>';
    } else {
      sortedLangs.forEach(function (entry) {
        const row = document.createElement('div');
        row.className = 'lang-row-lg';
        row.innerHTML = 
          '<div class="lang-left">' +
            '<span class="lang-dot"></span>' +
            '<span class="lang-name">' + entry[0] + '</span>' +
          '</div>' +
          '<span class="lang-stats">' + entry[1] + ' solves</span>';
        languagesList.appendChild(row);
      });
    }
  }

  // Render Solutions Table Log
  function renderSolutionsTable() {
    solutionsTableBody.innerHTML = '';

    const query = (logSearch.value || '').toLowerCase().trim();
    const platFilter = logPlatformFilter.value;
    const diffFilter = logDiffFilter.value;

    const filtered = cachedHistory.filter(function (s) {
      // Platform filter
      if (platFilter !== 'all' && (s.platform || 'leetcode').toLowerCase() !== platFilter) {
        return false;
      }
      // Difficulty filter
      if (diffFilter !== 'all' && (s.difficulty || '').toLowerCase() !== diffFilter) {
        return false;
      }
      // Query search
      if (query) {
        const matchTitle = (s.problemTitle || '').toLowerCase().includes(query);
        const matchLang = (s.language || '').toLowerCase().includes(query);
        const matchDiff = (s.difficulty || '').toLowerCase().includes(query);
        const matchTopic = Array.isArray(s.topics) && s.topics.some(function (t) {
          return t.toLowerCase().includes(query);
        });
        if (!matchTitle && !matchLang && !matchDiff && !matchTopic) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      solutionsTableBody.innerHTML = '<tr><td colspan="7" class="table-empty">No matching solutions found.</td></tr>';
      return;
    }

    filtered.slice(0, 100).forEach(function (item) {
      const tr = document.createElement('tr');
      const platformKey = (item.platform || 'leetcode').toLowerCase();
      const meta = self.PLATFORM_META ? self.PLATFORM_META[platformKey] : null;
      const platName = meta ? meta.name : platformKey;
      const platColor = meta ? meta.color : '#6366f1';

      const diff = (item.difficulty || 'Medium').toLowerCase();
      const diffClass = (diff === 'easy' || diff === 'hard') ? diff : 'medium';

      let statsText = '-';
      if (item.runtime || item.memory) {
        statsText = (item.runtime || '') + (item.runtime && item.memory ? ' · ' : '') + (item.memory || '');
      }

      let linkHtml = '-';
      if (cachedRepo && item.codePath) {
        const url = 'https://github.com/' + cachedRepo.fullName + '/blob/' + (cachedRepo.defaultBranch || 'main') + '/' + item.codePath;
        linkHtml = '<a href="' + url + '" target="_blank" class="table-link">View File ↗</a>';
      }

      const logoIcon = (meta && meta.logoImg) ? ('<img src="../' + meta.logoImg + '" class="badge-plat-icon" alt="">') : '';
      tr.innerHTML = 
        '<td><span class="table-plat-badge" style="background:rgba(255,255,255,0.06); border:1px solid ' + platColor + '; color:' + platColor + '">' + logoIcon + platName + '</span></td>' +
        '<td class="table-problem-title">' + (item.problemTitle || 'Untitled') + '</td>' +
        '<td><span class="badge-diff ' + diffClass + '">' + (item.difficulty || 'Medium') + '</span></td>' +
        '<td>' + (item.language || 'Code') + '</td>' +
        '<td>' + statsText + '</td>' +
        '<td>' + formatTimeAgo(item.timestamp) + '</td>' +
        '<td>' + linkHtml + '</td>';

      solutionsTableBody.appendChild(tr);
    });
  }

  // Export JSON
  function exportHistoryJSON() {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(cachedHistory, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = 'leettogit-solutions-' + new Date().toISOString().split('T')[0] + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Event Listeners
  btnRefresh.addEventListener('click', loadData);
  btnExportInsights.addEventListener('click', exportHistoryJSON);
  logSearch.addEventListener('input', renderSolutionsTable);
  logPlatformFilter.addEventListener('change', renderSolutionsTable);
  logDiffFilter.addEventListener('change', renderSolutionsTable);

  // Auto reload when storage changes
  chrome.storage.onChanged.addListener(function (changes, namespace) {
    if (namespace === 'local') {
      loadData();
    }
  });

  // Open external links reliably in a new Chrome tab
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[target="_blank"]');
    if (link && link.href && link.href.startsWith('http')) {
      e.preventDefault();
      chrome.tabs.create({ url: link.href });
    }
  });

  // Initial Load
  loadData();
})();
