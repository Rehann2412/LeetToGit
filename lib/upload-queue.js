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
        ext: norm.ext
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
      const stats = await this.getStats();
      const norm = root.normalizeLanguage ? root.normalizeLanguage(submission.language, submission.code) : { ext: 'cpp', name: 'C++' };
      const probSlug = root.slugify(submission.problemTitle);
      const probBaseKey = (submission.platform || 'lc') + '_' + (submission.problemId && /^\d+$/.test(submission.problemId) ? submission.problemId : probSlug);
      const probLangKey = probBaseKey + '_' + (norm.ext || 'cpp');

      // Rule: Once a problem is submitted in this language, subsequent submits do NOT commit again (unless forced via manual sync)
      if (!options.force && stats.solvedSubmissions && stats.solvedSubmissions[probLangKey]) {
        console.log('LeetToGit: Problem ' + probLangKey + ' is already pushed. Skipping re-commit.');
        return {
          queued: false,
          reason: 'already_solved',
          message: 'Solution for ' + (norm.name || 'this language') + ' already committed to GitHub'
        };
      }

      const queue = await this.getQueue();
      const codeHash = root.hashCode(submission.code || '');

      // Check if already queued
      const existingIdx = queue.findIndex(function (item) {
        return (
          item.platform === submission.platform &&
          item.problemTitle === submission.problemTitle &&
          item.status !== 'failed'
        );
      });

      if (existingIdx !== -1) {
        return { queued: false, reason: 'duplicate_queued', item: queue[existingIdx] };
      }

      const item = {
        id: 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        platform: submission.platform || 'leetcode',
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
        nextRetryTime: 0
      };

      queue.push(item);
      await this.saveQueue(queue);

      return { queued: true, item: item };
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

        let queue = await this.getQueue();
        const now = Date.now();

        for (let i = 0; i < queue.length; i++) {
          const item = queue[i];
          if (item.status === 'success') continue;
          if (item.status === 'failed' && item.retryCount >= 5) continue;
          if (item.nextRetryTime && item.nextRetryTime > now) continue;

          item.status = 'uploading';
          await this.saveQueue(queue);

          try {
            await this._uploadItem(gh, owner, repo, branch, item, settings);

            item.status = 'success';
            item.lastError = null;
            item.uploadedAt = Date.now();

            const norm = root.normalizeLanguage ? root.normalizeLanguage(item.language, item.code) : { ext: 'cpp', name: 'C++' };
            item.language = norm.name;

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
              uploadedAt: item.uploadedAt
            });
            await this.saveHistory(history);
            await this.updateStats(item);

          } catch (err) {
            console.error('LeetToGit upload failed:', err);
            item.retryCount = (item.retryCount || 0) + 1;
            var rawErr = err.message || String(err);
            if (token) rawErr = rawErr.split(token).join('[REDACTED_TOKEN]');
            item.lastError = rawErr
              .replace(/ghp_[A-Za-z0-9_]{20,}/g, '[REDACTED_TOKEN]')
              .replace(/github_pat_[A-Za-z0-9_]{50,}/g, '[REDACTED_TOKEN]');

            if (item.retryCount >= 5) {
              item.status = 'failed';
            } else {
              item.status = 'queued';
              const delay = Math.pow(2, item.retryCount) * 1000;
              item.nextRetryTime = Date.now() + delay;
            }
          }

          await this.saveQueue(queue);
        }

        // Remove successes older than 1 hour
        queue = queue.filter(function (item) {
          if (item.status === 'success' && item.uploadedAt && (Date.now() - item.uploadedAt > 3600000)) {
            return false;
          }
          return true;
        });
        await this.saveQueue(queue);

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

      // Rule: If already exists in repo, do not create duplicate commits
      if (existingFile && existingFile.sha) {
        console.log('LeetToGit: File already exists in repo at ' + solutionPath + '. Skipping re-commit.');
        return;
      }

      // Prepare solution code with header
      const header = root.formatFileHeader(item);
      const fullCode = header + (item.code || '');
      const codeBase64 = root.utf8ToBase64(fullCode);

      // Commit message
      const commitMsg = root.generateCommitMessage(settings.commitTemplate, item);

      await gh.createOrUpdateFile(owner, repo, solutionPath, codeBase64, commitMsg, null, branch);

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
    }

    async retryFailed() {
      const queue = await this.getQueue();
      let changed = false;
      for (let i = 0; i < queue.length; i++) {
        if (queue[i].status === 'failed') {
          queue[i].status = 'queued';
          queue[i].retryCount = 0;
          queue[i].nextRetryTime = 0;
          changed = true;
        }
      }
      if (changed) {
        await this.saveQueue(queue);
        await this.processQueue();
      }
    }

    async clearCompleted() {
      let queue = await this.getQueue();
      queue = queue.filter(function (item) { return item.status !== 'success'; });
      await this.saveQueue(queue);
    }
  }

  if (typeof root !== 'undefined') {
    root.UploadQueue = UploadQueue;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);