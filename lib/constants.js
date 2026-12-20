/**
 * LeetToGit - Shared Constants
 * Zero-privacy-leak auto-sync for 9 competitive programming platforms
 */

(function (root) {
  'use strict';

  const PLATFORMS = {
    LEETCODE: 'leetcode',
    GEEKSFORGEEKS: 'geeksforgeeks',
    CODEFORCES: 'codeforces',
    HACKERRANK: 'hackerrank',
    CODECHEF: 'codechef',
    ATCODER: 'atcoder',
    HACKEREARTH: 'hackerearth',
    NEETCODE: 'neetcode',
    INTERVIEWBIT: 'interviewbit'
  };

  const PLATFORM_META = {
    leetcode: {
      name: 'LeetCode',
      short: 'LC',
      color: '#FFA116',
      badge: 'https://img.shields.io/badge/Platform-LeetCode-FFA116?style=flat-square',
      logoImg: 'Plateform Logos/LeetCode_logo_black.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#B3B1B0" d="M13.48 0a1.37 1.37 0 0 0-.96.44L7.12 6.23l-3.86 4.12a5.27 5.27 0 0 0-1.2 2.11 5.35 5.35 0 0 0-.13.51 5.53 5.53 0 0 0 .06 2.36 5.83 5.83 0 0 0 .35 1.02 5.94 5.94 0 0 0 4.82 3.65c.3.03.6.04.9.03a6 6 0 0 0 3.22-1.17l3.7-3.41a1.41 1.41 0 0 0 .01-2 1.41 1.41 0 0 0-2-.01l-3.7 3.41a3.18 3.18 0 0 1-1.7.62 3.16 3.16 0 0 1-2.56-1.93 3.01 3.01 0 0 1-.18-.54 2.92 2.92 0 0 1-.04-1.25 2.78 2.78 0 0 1 .64-1.11l3.86-4.13L17.2 3.78a1.37 1.37 0 0 0-.97-2.35z"/><path fill="#FFA116" d="M10.84 12.02a1.38 1.38 0 0 0 0 2.76h8.33a1.38 1.38 0 0 0 0-2.76z"/><path fill="#FFA116" d="M13.48 24a1.37 1.37 0 0 1-.96-.44L7.12 17.77l-3.86-4.12a5.27 5.27 0 0 1-1.2-2.11 5.35 5.35 0 0 1-.13-.51 5.53 5.53 0 0 1 .06-2.36 5.83 5.83 0 0 1 .35-1.02 5.94 5.94 0 0 1 4.82-3.65c.3-.03.6-.04.9-.03a6 6 0 0 1 3.22 1.17l3.7 3.41a1.41 1.41 0 0 1 .01 2 1.41 1.41 0 0 1-2 .01l-3.7-3.41a3.18 3.18 0 0 0-1.7-.62 3.16 3.16 0 0 0-2.56 1.93 3.01 3.01 0 0 0-.18.54 2.92 2.92 0 0 0-.04 1.25 2.78 2.78 0 0 0 .64 1.11l3.86 4.13 4.4 4.7a1.37 1.37 0 0 1-.97 2.36z"/></svg>'
    },
    geeksforgeeks: {
      name: 'GeeksforGeeks',
      short: 'GFG',
      color: '#2F8D46',
      badge: 'https://img.shields.io/badge/Platform-GeeksforGeeks-2F8D46?style=flat-square',
      logoImg: 'Plateform Logos/GeeksForGeeks_logo.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect width="24" height="24" rx="5" fill="#2F8D46"/><path d="M7 8.5c.6 0 1-.4 1-1s-.4-1-1-1-2 1-2 3v1.5c0 .6-.4 1-1 1 .6 0 1 .4 1 1V15c0 2 1 3 2 3s1-.4 1-1-.4-1-1-1c-.6 0-1-.4-1-1v-2c0-.7-.5-1.3-1.2-1.5.7-.2 1.2-.8 1.2-1.5V9.5c0-.6.4-1 1-1zm10 0c-.6 0-1-.4-1-1s.4-1 1-1 2 1 2 3v1.5c0 .6.4 1 1 1-.6 0-1 .4-1 1V15c0 2-1 3-2 3s-1-.4-1-1 .4-1 1-1c.6 0 1-.4 1-1v-2c0-.7.5-1.3 1.2-1.5-.7-.2 1.2-.8 1.2-1.5V9.5c0-.6-.4-1-1-1z" fill="#FFFFFF"/></svg>'
    },
    codeforces: {
      name: 'Codeforces',
      short: 'CF',
      color: '#318CE7',
      badge: 'https://img.shields.io/badge/Platform-Codeforces-318CE7?style=flat-square',
      logoImg: 'Plateform Logos/Codeforces.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="2" y="10" width="5" height="12" rx="1.5" fill="#318CE7"/><rect x="9.5" y="4" width="5" height="18" rx="1.5" fill="#FCD116"/><rect x="17" y="14" width="5" height="8" rx="1.5" fill="#EF3939"/></svg>'
    },
    hackerrank: {
      name: 'HackerRank',
      short: 'HR',
      color: '#00EA64',
      badge: 'https://img.shields.io/badge/Platform-HackerRank-00EA64?style=flat-square',
      logoImg: 'Plateform Logos/HackerRank_logo.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 0L1.6 6v12L12 24l10.4-6V6L12 0z" fill="#00EA64"/><path d="M9.5 7h1.8v3.8h1.4V7h1.8v10h-1.8v-4.4h-1.4V17H9.5V7z" fill="#0B1320"/></svg>'
    },
    codechef: {
      name: 'CodeChef',
      short: 'CC',
      color: '#9D7155',
      badge: 'https://img.shields.io/badge/Platform-CodeChef-9D7155?style=flat-square',
      logoImg: 'Plateform Logos/CodeChef.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M18.5 9c-.2 0-.4 0-.6.1-1-1.9-3-3.1-5.4-3.1-2.4 0-4.4 1.2-5.4 3.1-.2-.1-.4-.1-.6-.1-2.5 0-4.5 2-4.5 4.5S4 18 6.5 18h11c2.5 0 4.5-2 4.5-4.5S20 9 18.5 9z" fill="#9D7155"/><rect x="6" y="18.5" width="12" height="2.5" rx="1" fill="#7A563F"/></svg>'
    },
    atcoder: {
      name: 'AtCoder',
      short: 'AC',
      color: '#00D2FF',
      badge: 'https://img.shields.io/badge/Platform-AtCoder-00D2FF?style=flat-square',
      logoImg: 'Plateform Logos/AtCoder.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect width="24" height="24" rx="5" fill="#1A1E24"/><path d="M12 3L3.5 20.5h4.2l2.1-4.6h4.4l2.1 4.6h4.2L12 3zm0 6.3l1.4 3.1h-2.8L12 9.3z" fill="#00D2FF"/></svg>'
    },
    hackerearth: {
      name: 'HackerEarth',
      short: 'HE',
      color: '#3B82F6',
      badge: 'https://img.shields.io/badge/Platform-HackerEarth-3B82F6?style=flat-square',
      logoImg: 'Plateform Logos/HackerEarth_logo.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect width="24" height="24" rx="5" fill="#3B82F6"/><path d="M6.5 6.5h2.2v4.4h2.6V6.5h2.2v11h-2.2v-4.6H8.7v4.6H6.5v-11zm8 0h3.2v2h-3.2v2.5h2.8v2h-2.8v2.5h3.2v2h-5.4v-11z" fill="#FFFFFF"/></svg>'
    },
    neetcode: {
      name: 'NeetCode',
      short: 'NC',
      color: '#9333EA',
      badge: 'https://img.shields.io/badge/Platform-NeetCode-9333EA?style=flat-square',
      logoImg: 'Plateform Logos/neetcode-icon-filled-256.webp',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect width="24" height="24" rx="5" fill="#9333EA"/><path d="M8 12l3.5-3.5 1.2 1.2L10.4 12l2.3 2.3-1.2 1.2L8 12zm8 0l-3.5 3.5-1.2-1.2 2.3-2.3-2.3-2.3 1.2-1.2 3.5 3.5z" fill="#FFFFFF"/></svg>'
    },
    interviewbit: {
      name: 'InterviewBit',
      short: 'IB',
      color: '#6366F1',
      badge: 'https://img.shields.io/badge/Platform-InterviewBit-6366F1?style=flat-square',
      logoImg: 'Plateform Logos/InterviewBit.png',
      logoSvg: '<svg viewBox="0 0 24 24" width="16" height="16"><rect width="24" height="24" rx="5" fill="#6366F1"/><path d="M7 6.5h2v11H7v-11zm3.8 0h3.2c1.3 0 2.2.9 2.2 2.1 0 .8-.4 1.5-1.1 1.8.9.3 1.5 1.1 1.5 2.1 0 1.4-1.1 2.4-2.5 2.4h-3.3v-11zm1.9 1.6v2.1h1.1c.5 0 .8-.3.8-.8s-.3-.8-.8-.8h-1.1zm0 3.7v2.3h1.3c.5 0 .9-.4.9-.9s-.4-.9-.9-.9h-1.3z" fill="#FFFFFF"/></svg>'
    }
  };

  const STORAGE_KEYS = {
    AUTH_TOKEN: 'leettogit_token',
    GITHUB_USER: 'leettogit_user',
    TARGET_REPO: 'leettogit_repo',
    TARGET_BRANCH: 'leettogit_branch',
    SETTINGS: 'leettogit_settings',
    STATS: 'leettogit_stats',
    UPLOAD_QUEUE: 'leettogit_queue',
    UPLOAD_HISTORY: 'leettogit_history'
  };

  const DEFAULT_SETTINGS = {
    enableLeetCode: true,
    enableGeeksforGeeks: true,
    enableCodeforces: true,
    enableHackerRank: true,
    enableCodeChef: true,
    enableAtCoder: true,
    enableHackerEarth: true,
    enableNeetCode: true,
    enableInterviewBit: true,
    directoryStructure: 'default', // 'default' | 'difficulty' | 'topic' | 'flat' | 'platform'
    commitTemplate: 'Solved {title} ({difficulty}) [{platform}] - {stats}',
    autoCreateReadme: true,
    syncDifficultyBadge: true,
    skipAlreadySubmitted: true, // Never re-commit a problem that has already been pushed
    updateOnCodeChange: false // Optional: update existing GitHub file when solution codeHash changes
  };

  const GITHUB_API_BASE = 'https://api.github.com';

  const QUEUE_STATUS = {
    QUEUED: 'queued',
    UPLOADING: 'uploading',
    SUCCESS: 'success',
    FAILED: 'failed'
  };

  const LANGUAGE_MAP = {
    'c++': { ext: 'cpp', name: 'C++', comment: '//' },
    'cpp': { ext: 'cpp', name: 'C++', comment: '//' },
    'g++': { ext: 'cpp', name: 'C++', comment: '//' },
    'c': { ext: 'c', name: 'C', comment: '//' },
    'java': { ext: 'java', name: 'Java', comment: '//' },
    'python': { ext: 'py', name: 'Python', comment: '#' },
    'python3': { ext: 'py', name: 'Python3', comment: '#' },
    'py': { ext: 'py', name: 'Python', comment: '#' },
    'c#': { ext: 'cs', name: 'C#', comment: '//' },
    'csharp': { ext: 'cs', name: 'C#', comment: '//' },
    'javascript': { ext: 'js', name: 'JavaScript', comment: '//' },
    'js': { ext: 'js', name: 'JavaScript', comment: '//' },
    'typescript': { ext: 'ts', name: 'TypeScript', comment: '//' },
    'ts': { ext: 'ts', name: 'TypeScript', comment: '//' },
    'php': { ext: 'php', name: 'PHP', comment: '//' },
    'swift': { ext: 'swift', name: 'Swift', comment: '//' },
    'kotlin': { ext: 'kt', name: 'Kotlin', comment: '//' },
    'dart': { ext: 'dart', name: 'Dart', comment: '//' },
    'golang': { ext: 'go', name: 'Go', comment: '//' },
    'go': { ext: 'go', name: 'Go', comment: '//' },
    'ruby': { ext: 'rb', name: 'Ruby', comment: '#' },
    'scala': { ext: 'scala', name: 'Scala', comment: '//' },
    'rust': { ext: 'rs', name: 'Rust', comment: '//' },
    'racket': { ext: 'rkt', name: 'Racket', comment: ';' },
    'erlang': { ext: 'erl', name: 'Erlang', comment: '%' },
    'elixir': { ext: 'ex', name: 'Elixir', comment: '#' },
    'mysql': { ext: 'sql', name: 'MySQL', comment: '--' },
    'sql': { ext: 'sql', name: 'SQL', comment: '--' },
    'mssql': { ext: 'sql', name: 'MS SQL Server', comment: '--' },
    'oraclesql': { ext: 'sql', name: 'Oracle SQL', comment: '--' },
    'postgresql': { ext: 'sql', name: 'PostgreSQL', comment: '--' },
    'pythondata': { ext: 'py', name: 'Pandas', comment: '#' },
    'bash': { ext: 'sh', name: 'Bash', comment: '#' }
  };

  const CONSTANTS = {
    PLATFORMS,
    PLATFORM_META,
    STORAGE_KEYS,
    DEFAULT_SETTINGS,
    GITHUB_API_BASE,
    QUEUE_STATUS,
    LANGUAGE_MAP
  };

  if (typeof root !== 'undefined') {
    root.CONSTANTS = CONSTANTS;
    root.PLATFORMS = PLATFORMS;
    root.PLATFORM_META = PLATFORM_META;
    root.STORAGE_KEYS = STORAGE_KEYS;
    root.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
    root.GITHUB_API_BASE = GITHUB_API_BASE;
    root.QUEUE_STATUS = QUEUE_STATUS;
    root.LANGUAGE_MAP = LANGUAGE_MAP;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);