/**
 * LeetToGit - Shared Utilities
 * Robust helper functions for string formatting, encoding, and path resolution.
 */

(function (root) {
  'use strict';

  function slugify(text) {
    if (!text) return 'problem';
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function padZero(num, size) {
    size = size || 4;
    var s = String(num || '0');
    while (s.length < size) s = '0' + s;
    return s;
  }

  function utf8ToBase64(str) {
    if (typeof str !== 'string') str = String(str);
    try {
      var bytes = new TextEncoder().encode(str);
      var binary = '';
      for (var i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    } catch (e) {
      return btoa(unescape(encodeURIComponent(str)));
    }
  }

  function base64ToUtf8(b64) {
    try {
      var binary = atob(b64.replace(/\s/g, ''));
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    } catch (e) {
      return decodeURIComponent(escape(atob(b64.replace(/\s/g, ''))));
    }
  }

  function hashCode(str) {
    var hash = 0;
    if (!str || str.length === 0) return '0';
    for (var i = 0; i < str.length; i++) {
      var char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return (hash >>> 0).toString(16);
  }

  /**
   * Smart language detector & normalizer.
   * Prioritizes code syntax inspection to ensure DSA solutions written in
   * C++, Java, or Python are NEVER falsely labeled as JavaScript (.js) or text (.txt).
   */
  function normalizeLanguage(lang, code) {
    var l = (lang || '').trim().toLowerCase();
    var c = code || '';

    // 1. High-Precision Code Syntax Heuristics (ALWAYS takes precedence over wrong DOM tags)
    if (c) {
      // Unmistakable Java markers:
      var isJava = (
        /\bpublic\s+class\b|\bpublic\s+static\s+void\b/i.test(c) ||
        /\bSystem\.(?:out|err)\.print/i.test(c) ||
        /\b(?:ArrayList|HashMap|HashSet|LinkedList)\s*</i.test(c) ||
        /\bpublic\s+(?:int|boolean|void|String|List|int\[\]|long|double)\s+\w+\s*\(/i.test(c) ||
        /\bString\[\]\s+args\b/i.test(c)
      ) && !/::/.test(c) && !/\bpublic\s*:/i.test(c);

      if (isJava) return { ext: 'java', name: 'Java', comment: '//' };

      // Unmistakable C++ markers (cannot exist in JS/Python/Java):
      var isCpp = (
        /#include\s*<[a-z0-9_.]+>/i.test(c) ||
        /\bstd::/i.test(c) ||
        /\b(?:vector|unordered_map|unordered_set|priority_queue)\s*</i.test(c) ||
        /\bcout\s*<<|\bcin\s*>>/i.test(c) ||
        /\bpublic\s*:/i.test(c) ||
        /\bnullptr\b/i.test(c) ||
        /\b(?:TreeNode|ListNode)\s*\*\s*/i.test(c) ||
        /\bpair\s*<\s*[\w\s,*]+\s*>/i.test(c) ||
        (/\b(?:int|void|bool|double|float|char|long\s+long|auto)\s+\w+\s*\([^)]*\)\s*\{[\s\S]*?(?:;|return)/i.test(c) && !/var |let |const |function/i.test(c))
      );

      if (isCpp) return { ext: 'cpp', name: 'C++', comment: '//' };

      // Unmistakable Python markers:
      var isPy = (
        /^\s*def\s+\w+\s*\([^)]*\)\s*(?:->\s*[^:]+)?\s*:/m.test(c) ||
        /^\s*class\s+\w+(?:\([^)]*\))?\s*:/m.test(c) ||
        /\bself\.\w+/i.test(c) ||
        /\belif\s+.*:/i.test(c) ||
        /^\s*(?:from\s+\w+\s+import|import\s+\w+)/m.test(c) ||
        /\bdef\s+\w+\s*\(self/i.test(c)
      );

      if (isPy) return { ext: 'py', name: 'Python', comment: '#' };

      // Unmistakable C# markers:
      var isCs = /\busing\s+System\b/i.test(c) || /\bConsole\.WriteLine\b/i.test(c);
      if (isCs) return { ext: 'cs', name: 'C#', comment: '//' };

      // Unmistakable C markers:
      var isC = /#include\s*<stdio\.h>|#include\s*<stdlib\.h>/i.test(c) || /\bprintf\s*\(|\bscanf\s*\(/i.test(c);
      if (isC) return { ext: 'c', name: 'C', comment: '//' };
    }

    // 2. Declared text matching against known names and aliases
    if (l.includes('c++') || l.includes('cpp') || l.includes('g++') || l === 'cxx') {
      return { ext: 'cpp', name: 'C++', comment: '//' };
    }
    if (l.includes('java') && !l.includes('script')) {
      return { ext: 'java', name: 'Java', comment: '//' };
    }
    if (l.includes('python') || l.includes('py3') || l.includes('pypy') || l === 'py') {
      return { ext: 'py', name: 'Python', comment: '#' };
    }
    if (l.includes('javascript') || l.includes('js') || l.includes('node')) {
      return { ext: 'js', name: 'JavaScript', comment: '//' };
    }
    if (l.includes('typescript') || l.includes('ts')) {
      return { ext: 'ts', name: 'TypeScript', comment: '//' };
    }
    if (l.includes('c#') || l.includes('csharp') || l.includes('cs')) {
      return { ext: 'cs', name: 'C#', comment: '//' };
    }
    if (l === 'c' || l.startsWith('c ') || l.includes('gcc')) {
      return { ext: 'c', name: 'C', comment: '//' };
    }
    if (l.includes('rust') || l.includes('rs')) {
      return { ext: 'rs', name: 'Rust', comment: '//' };
    }
    if (l.includes('golang') || l.includes('go')) {
      return { ext: 'go', name: 'Go', comment: '//' };
    }
    if (l.includes('kotlin') || l.includes('kt')) {
      return { ext: 'kt', name: 'Kotlin', comment: '//' };
    }
    if (l.includes('swift')) {
      return { ext: 'swift', name: 'Swift', comment: '//' };
    }
    if (l.includes('php')) {
      return { ext: 'php', name: 'PHP', comment: '//' };
    }
    if (l.includes('ruby') || l.includes('rb')) {
      return { ext: 'rb', name: 'Ruby', comment: '#' };
    }
    if (l.includes('sql')) {
      return { ext: 'sql', name: 'SQL', comment: '--' };
    }

    // 3. Fallback for DSA: C++ (.cpp)
    return { ext: 'cpp', name: 'C++', comment: '//' };
  }

  function cleanHtmlToMarkdown(html) {
    if (!html) return '';
    var md = html;

    md = md.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    md = md.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    md = md.replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');

    md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '\n# $1\n');
    md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '\n## $1\n');
    md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '\n### $1\n');
    md = md.replace(/<h4[^>]*>(.*?)<\/h4>/gi, '\n#### $1\n');

    md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, function (m, p1) {
      return '\n```\n' + p1.trim() + '\n```\n';
    });
    md = md.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, function (m, p1) {
      return '\n```\n' + p1.trim() + '\n```\n';
    });
    md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');

    md = md.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
    md = md.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');

    md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
    md = md.replace(/<ul[^>]*>/gi, '\n');
    md = md.replace(/<\/ul>/gi, '\n');
    md = md.replace(/<ol[^>]*>/gi, '\n');
    md = md.replace(/<\/ol>/gi, '\n');

    md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n');
    md = md.replace(/<br\s*\/?>/gi, '\n');

    md = md.replace(/<a\s+(?:[^>]*?\s+)?href=(["\'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi, '[$3]($2)');

    md = md.replace(/<[^>]+>/g, '');

    md = md
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&le;/g, '<=')
      .replace(/&ge;/g, '>=');

    md = md.replace(/\n{3,}/g, '\n\n').trim();
    return md;
  }

  function getCommentPrefix(langKey, code) {
    var norm = normalizeLanguage(langKey, code);
    return norm.comment || '//';
  }

  function formatDateKey(timestamp) {
    var d = timestamp ? new Date(timestamp) : new Date();
    var year = d.getFullYear();
    var month = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function getLastNDaysKeys(n) {
    n = n || 30;
    var keys = [];
    var now = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(now);
      d.setDate(d.getDate() - i);
      var year = d.getFullYear();
      var month = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      keys.push(year + '-' + month + '-' + day);
    }
    return keys;
  }

  function calculateStreaks(dailyMap) {
    dailyMap = dailyMap || {};
    var todayKey = formatDateKey(Date.now());
    var yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    var yesterdayKey = formatDateKey(yesterday.getTime());

    // Calculate current streak
    var currentStreak = 0;
    var checkDate = new Date();
    var checkKey = formatDateKey(checkDate.getTime());

    if (!dailyMap[checkKey] || dailyMap[checkKey] <= 0) {
      // If nothing solved today yet, check if solved yesterday
      checkDate.setDate(checkDate.getDate() - 1);
      checkKey = formatDateKey(checkDate.getTime());
    }

    while (dailyMap[checkKey] && dailyMap[checkKey] > 0) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkKey = formatDateKey(checkDate.getTime());
    }

    // Calculate longest streak across all recorded dates
    var sortedDates = Object.keys(dailyMap)
      .filter(function (k) { return dailyMap[k] > 0; })
      .sort();

    var longestStreak = 0;
    var tempStreak = 0;
    var prevTime = 0;

    for (var i = 0; i < sortedDates.length; i++) {
      var dParts = sortedDates[i].split('-');
      var currTime = new Date(parseInt(dParts[0], 10), parseInt(dParts[1], 10) - 1, parseInt(dParts[2], 10)).getTime();

      if (prevTime === 0) {
        tempStreak = 1;
      } else {
        var diffDays = Math.round((currTime - prevTime) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      }
      prevTime = currTime;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
    }

    if (currentStreak > longestStreak) longestStreak = currentStreak;

    // 30 days metrics
    var last30 = getLastNDaysKeys(30);
    var totalSolves30 = 0;
    var activeDays30 = 0;
    for (var j = 0; j < last30.length; j++) {
      var count = dailyMap[last30[j]] || 0;
      if (count > 0) {
        totalSolves30 += count;
        activeDays30++;
      }
    }

    return {
      currentStreak: currentStreak,
      longestStreak: longestStreak,
      activeDays30: activeDays30,
      totalSolves30: totalSolves30
    };
  }

  function getPlatformMeta(platformKey) {
    var metaMap = (root.CONSTANTS && root.CONSTANTS.PLATFORM_META) ? root.CONSTANTS.PLATFORM_META : (root.PLATFORM_META || {});
    var key = (platformKey || 'leetcode').toLowerCase();
    return metaMap[key] || {
      name: key.charAt(0).toUpperCase() + key.slice(1),
      short: key.slice(0, 3).toUpperCase(),
      color: '#3B82F6',
      badge: 'https://img.shields.io/badge/Platform-' + encodeURIComponent(key) + '-3B82F6?style=flat-square'
    };
  }

  function formatFileHeader(submission) {
    var norm = normalizeLanguage(submission.language, submission.code);
    var prefix = norm.comment || '//';
    var dateStr = new Date(submission.timestamp || Date.now()).toISOString().split('T')[0];
    var statsArr = [];
    if (submission.runtime) statsArr.push('Runtime: ' + submission.runtime);
    if (submission.memory) statsArr.push('Memory: ' + submission.memory);
    var statsStr = statsArr.join(' | ');
    var meta = getPlatformMeta(submission.platform);

    var lines = [
      prefix + ' Problem: ' + (submission.problemId && /^\d+$/.test(submission.problemId) ? '#' + submission.problemId + ' - ' : '') + submission.problemTitle,
      prefix + ' Platform: ' + meta.name,
      prefix + ' Difficulty: ' + (submission.difficulty || 'Unknown')
    ];
    if (submission.problemUrl) lines.push(prefix + ' URL: ' + submission.problemUrl);
    if (statsStr) lines.push(prefix + ' ' + statsStr);
    lines.push(prefix + ' Solved on: ' + dateStr);
    lines.push('');

    return lines.join('\n');
  }

  function generateCommitMessage(arg1, arg2) {
    var template = typeof arg1 === 'string' ? arg1 : (typeof arg2 === 'string' ? arg2 : null);
    var submission = (arg1 && typeof arg1 === 'object') ? arg1 : ((arg2 && typeof arg2 === 'object') ? arg2 : {});
    var tpl = template || 'Solved {title} ({difficulty}) [{platform}] - {stats}';
    var statsArr = [];
    if (submission.runtime) statsArr.push(submission.runtime);
    if (submission.memory) statsArr.push(submission.memory);
    var stats = statsArr.join(', ') || 'Accepted';
    var dateStr = new Date(submission.timestamp || Date.now()).toISOString().split('T')[0];
    var meta = getPlatformMeta(submission.platform);

    return tpl
      .replace(/{title}/g, submission.problemTitle || 'Problem')
      .replace(/{number}/g, submission.problemId || '')
      .replace(/{difficulty}/g, submission.difficulty || 'Solved')
      .replace(/{language}/g, submission.language || 'Code')
      .replace(/{runtime}/g, submission.runtime || '')
      .replace(/{memory}/g, submission.memory || '')
      .replace(/{platform}/g, meta.short || meta.name)
      .replace(/{date}/g, dateStr)
      .replace(/{stats}/g, stats)
      .trim();
  }

  /**
   * Sanitizes a file path to completely prevent directory traversal.
   * Strips any '..' segments, replaces backslashes with slashes,
   * removes illegal filename characters, and ensures no leading/trailing slashes.
   */
  function sanitizePath(filePath) {
    if (!filePath || typeof filePath !== 'string') return '';
    return filePath
      .replace(/\\/g, '/')
      .split('/')
      .map(function (seg) {
        return seg.replace(/[^a-zA-Z0-9._-]/g, '').trim();
      })
      .filter(function (seg) {
        return seg && seg !== '.' && seg !== '..';
      })
      .join('/');
  }

  function buildProblemDirectory(directoryStructure, submission) {
    var slug = slugify(submission.problemTitle);
    var folderName = slug;
    if (submission.problemId && /^\d+$/.test(submission.problemId)) {
      folderName = padZero(submission.problemId, 4) + '-' + slug;
    }

    // Strict difficulty sanitization against path traversal
    var rawDiff = (submission.difficulty || 'Other').trim().toLowerCase();
    var diff = 'Other';
    if (rawDiff === 'easy' || rawDiff === 'basic' || rawDiff === 'school') diff = 'Easy';
    else if (rawDiff === 'medium') diff = 'Medium';
    else if (rawDiff === 'hard') diff = 'Hard';
    else diff = slugify(rawDiff) || 'Other';

    var primaryTopic = (submission.topics && submission.topics.length > 0) ? slugify(submission.topics[0]) : 'general';
    var meta = getPlatformMeta(submission.platform);
    var platformFolder = slugify(meta.name);

    var folder = folderName;
    switch (directoryStructure) {
      case 'difficulty':
        folder = diff + '/' + folderName;
        break;
      case 'topic':
        folder = primaryTopic + '/' + folderName;
        break;
      case 'platform':
        folder = platformFolder + '/' + diff + '/' + folderName;
        break;
      case 'flat':
        return '';
      case 'default':
      default:
        folder = folderName;
        break;
    }
    return sanitizePath(folder);
  }

  function buildSolutionPath(directoryStructure, submission) {
    var slug = slugify(submission.problemTitle);
    var norm = normalizeLanguage(submission.language, submission.code);
    var ext = (norm.ext || 'cpp').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'cpp';
    var folder = buildProblemDirectory(directoryStructure, submission);

    var resPath;
    if (directoryStructure === 'flat' || !folder) {
      var prefix = (submission.problemId && /^\d+$/.test(submission.problemId)) ? padZero(submission.problemId, 4) + '-' : '';
      resPath = prefix + slug + '.' + ext;
    } else {
      resPath = folder + '/' + slug + '.' + ext;
    }
    return sanitizePath(resPath);
  }

  function buildReadmePath(directoryStructure, submission) {
    var slug = slugify(submission.problemTitle);
    var folder = buildProblemDirectory(directoryStructure, submission);

    var resPath;
    if (directoryStructure === 'flat' || !folder) {
      var prefix = (submission.problemId && /^\d+$/.test(submission.problemId)) ? padZero(submission.problemId, 4) + '-' : '';
      resPath = prefix + slug + '-README.md';
    } else {
      resPath = folder + '/README.md';
    }
    return sanitizePath(resPath);
  }

  function generateProblemReadme(submission) {
    var title = submission.problemTitle || 'Problem';
    var num = (submission.problemId && /^\d+$/.test(submission.problemId)) ? ('#' + submission.problemId + ' ') : '';
    var diff = submission.difficulty || 'Unknown';
    var diffLower = diff.toLowerCase();
    var diffColor = diffLower === 'easy' ? 'brightgreen' : diffLower === 'medium' ? 'orange' : diffLower === 'hard' ? 'red' : 'blue';
    var meta = getPlatformMeta(submission.platform);
    var platformBadge = meta.badge || 'https://img.shields.io/badge/Platform-' + encodeURIComponent(meta.name) + '-FFA116?style=flat-square';

    var desc = submission.description ? cleanHtmlToMarkdown(submission.description) : 'No problem description recorded.';
    var tags = (submission.topics || []).map(function (t) { return '`' + t + '`'; }).join(' ');

    var lines = [
      '# ' + num + title,
      '',
      '![Difficulty: ' + diff + '](https://img.shields.io/badge/Difficulty-' + diff + '-' + diffColor + '?style=flat-square) ![Platform](' + platformBadge + ')',
      ''
    ];
    if (submission.problemUrl) {
      lines.push('[View Problem on ' + meta.name + '](' + submission.problemUrl + ')');
      lines.push('');
    }
    if (tags) {
      lines.push('**Tags:** ' + tags);
      lines.push('');
    }
    lines.push('## Problem Description');
    lines.push('');
    lines.push(desc);
    lines.push('');
    lines.push('---');
    lines.push('*Synced automatically with [LeetToGit](https://github.com/)*');

    return lines.join('\n');
  }

  /**
   * Shared in-page toast notification for content scripts.
   */
  function showToast(message, type, infoColor) {
    if (typeof document === 'undefined' || !document.body) return;
    let toast = document.getElementById('leettogit-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'leettogit-toast';
      toast.style.cssText = [
        'position: fixed',
        'bottom: 24px',
        'right: 24px',
        'z-index: 999999',
        'padding: 12px 18px',
        'border-radius: 8px',
        'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        'font-size: 13px',
        'font-weight: 500',
        'color: #ffffff',
        'box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25)',
        'transition: all 0.3s ease',
        'display: flex',
        'align-items: center',
        'gap: 8px',
        'pointer-events: none'
      ].join(';');
      document.body.appendChild(toast);
    }

    if (type === 'success') {
      toast.style.backgroundColor = '#10B981';
    } else if (type === 'error') {
      toast.style.backgroundColor = '#EF4444';
    } else {
      toast.style.backgroundColor = infoColor || '#2563EB';
    }

    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    clearTimeout(toast.__ltgTimer);
    toast.__ltgTimer = setTimeout(function () {
      if (toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
      }
    }, 4000);
  }

  var UTILS = {
    slugify: slugify,
    padZero: padZero,
    utf8ToBase64: utf8ToBase64,
    base64ToUtf8: base64ToUtf8,
    hashCode: hashCode,
    normalizeLanguage: normalizeLanguage,
    cleanHtmlToMarkdown: cleanHtmlToMarkdown,
    getCommentPrefix: getCommentPrefix,
    formatFileHeader: formatFileHeader,
    generateCommitMessage: generateCommitMessage,
    buildProblemDirectory: buildProblemDirectory,
    buildSolutionPath: buildSolutionPath,
    buildReadmePath: buildReadmePath,
    generateProblemReadme: generateProblemReadme,
    sanitizePath: sanitizePath,
    formatDateKey: formatDateKey,
    getLastNDaysKeys: getLastNDaysKeys,
    calculateStreaks: calculateStreaks,
    getPlatformMeta: getPlatformMeta,
    showToast: showToast
  };

  if (typeof root !== 'undefined') {
    root.UTILS = UTILS;
    for (var k in UTILS) {
      if (UTILS.hasOwnProperty(k)) {
        root[k] = UTILS[k];
      }
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UTILS;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);