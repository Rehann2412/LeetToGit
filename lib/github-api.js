/**
 * LeetToGit - GitHub API Client
 * Zero-backend client communicating directly with api.github.com using user PAT.
 */

(function (root) {
  'use strict';

  const API_BASE = 'https://api.github.com';

  class GitHubAPI {
    constructor(token) {
      this.token = token ? token.trim() : '';
      this.rateLimit = {
        remaining: 5000,
        resetTime: 0
      };
    }

    setToken(token) {
      this.token = token ? token.trim() : '';
    }

    _scrub(text) {
      if (!text || typeof text !== 'string') return text;
      var scrubbed = text;
      if (this.token) {
        scrubbed = scrubbed.split(this.token).join('[REDACTED_TOKEN]');
      }
      return scrubbed
        .replace(/ghp_[A-Za-z0-9_]{20,}/g, '[REDACTED_TOKEN]')
        .replace(/github_pat_[A-Za-z0-9_]{50,}/g, '[REDACTED_TOKEN]');
    }

    _encodePath(filePath) {
      if (!filePath) return '';
      return String(filePath)
        .replace(/\\/g, '/')
        .split('/')
        .map(function (seg) { return seg.trim(); })
        .filter(function (seg) { return seg && seg !== '.' && seg !== '..'; })
        .map(encodeURIComponent)
        .join('/');
    }

    _getHeaders(extraHeaders) {
      const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'LeetToGit-Extension'
      };
      if (this.token) {
        headers['Authorization'] = 'Bearer ' + this.token;
      }
      return Object.assign(headers, extraHeaders || {});
    }

    _updateRateLimit(response) {
      const remaining = response.headers.get('x-ratelimit-remaining');
      const reset = response.headers.get('x-ratelimit-reset');
      if (remaining !== null) {
        this.rateLimit.remaining = parseInt(remaining, 10);
      }
      if (reset !== null) {
        this.rateLimit.resetTime = parseInt(reset, 10) * 1000;
      }
    }

    async _request(endpoint, options) {
      options = options || {};
      const url = endpoint.startsWith('http') ? endpoint : (API_BASE + endpoint);
      const fetchOpts = {
        method: options.method || 'GET',
        headers: this._getHeaders(options.headers)
      };

      if (options.body) {
        fetchOpts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      }

      let res;
      try {
        res = await fetch(url, fetchOpts);
      } catch (netErr) {
        throw new Error(this._scrub(netErr.message || 'Network request failed'));
      }
      this._updateRateLimit(res);

      if (res.status === 401) {
        throw new Error('GitHub token is invalid or expired. Please check your Personal Access Token in settings.');
      }

      if (res.status === 403) {
        if (this.rateLimit.remaining === 0) {
          const resetMinutes = Math.max(1, Math.round((this.rateLimit.resetTime - Date.now()) / 60000));
          throw new Error('GitHub API rate limit exceeded. Resets in ' + resetMinutes + ' minute(s).');
        }
        throw new Error('Access forbidden. Make sure your GitHub token has the "repo" scope enabled.');
      }

      return res;
    }

    async getUser() {
      const res = await this._request('/user');
      if (!res.ok) {
        const err = await res.json().catch(function () { return {}; });
        throw new Error(this._scrub(err.message || ('Failed to fetch user (HTTP ' + res.status + ')')));
      }
      return await res.json();
    }

    async listRepos() {
      const allRepos = [];
      for (let page = 1; page <= 5; page++) {
        const res = await this._request('/user/repos?sort=updated&per_page=100&type=all&page=' + page);
        if (!res.ok) {
          const err = await res.json().catch(function () { return {}; });
          throw new Error(this._scrub(err.message || ('Failed to list repositories (HTTP ' + res.status + ')')));
        }
        const batch = await res.json();
        if (!Array.isArray(batch) || batch.length === 0) break;
        allRepos.push.apply(allRepos, batch);
        if (batch.length < 100) break;
      }
      return allRepos;
    }

    async getRepo(owner, repo) {
      const res = await this._request('/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo));
      if (res.status === 404) return null;
      if (!res.ok) {
        const err = await res.json().catch(function () { return {}; });
        throw new Error(this._scrub(err.message || ('Failed to fetch repository (HTTP ' + res.status + ')')));
      }
      return await res.json();
    }

    async createRepo(name, isPrivate, description) {
      const res = await this._request('/user/repos', {
        method: 'POST',
        body: {
          name: name.trim(),
          private: !!isPrivate,
          auto_init: true,
          description: description || 'Coding solutions synced with LeetToGit'
        }
      });
      if (!res.ok) {
        const err = await res.json().catch(function () { return {}; });
        throw new Error(this._scrub(err.message || ('Failed to create repository (HTTP ' + res.status + ')')));
      }
      return await res.json();
    }

    async getFile(owner, repo, path, branch) {
      const safePath = this._encodePath(path);
      let endpoint = '/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo) + '/contents/' + safePath;
      if (branch) {
        endpoint += '?ref=' + encodeURIComponent(branch);
      }
      const res = await this._request(endpoint);
      if (res.status === 404) return null;
      if (!res.ok) {
        const err = await res.json().catch(function () { return {}; });
        throw new Error(this._scrub(err.message || ('Failed to get file (HTTP ' + res.status + ')')));
      }
      return await res.json();
    }

    async createOrUpdateFile(owner, repo, path, contentBase64, commitMessage, sha, branch) {
      const safePath = this._encodePath(path);
      const endpoint = '/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo) + '/contents/' + safePath;
      const payload = {
        message: commitMessage || 'Update ' + safePath,
        content: contentBase64
      };
      if (sha) payload.sha = sha;
      if (branch) payload.branch = branch;

      let res = await this._request(endpoint, {
        method: 'PUT',
        body: payload
      });

      // Handle 409 Conflict: file was updated concurrently. Re-fetch current sha and retry once!
      if (res.status === 409) {
        const currentFile = await this.getFile(owner, repo, path, branch);
        if (currentFile && currentFile.sha) {
          payload.sha = currentFile.sha;
          res = await this._request(endpoint, {
            method: 'PUT',
            body: payload
          });
        }
      }

      if (!res.ok) {
        const err = await res.json().catch(function () { return {}; });
        throw new Error(this._scrub(err.message || ('Failed to write file to GitHub (HTTP ' + res.status + ')')));
      }
      return await res.json();
    }

    async ensureDefaultBranch(owner, repo, preferredBranch) {
      if (preferredBranch) return preferredBranch;
      const r = await this.getRepo(owner, repo);
      return (r && r.default_branch) ? r.default_branch : 'main';
    }
  }

  if (typeof root !== 'undefined') {
    root.GitHubAPI = GitHubAPI;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);