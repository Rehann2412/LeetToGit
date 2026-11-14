/**
 * LeetToGit - HackerRank Content Script
 * Monitors HackerRank challenge pages for accepted submissions.
 * Extracts challenge metadata, difficulty, description, and Monaco editor code.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_HR_INJECTED__) return;
  window.__LEETTOGIT_HR_INJECTED__ = true;

  let lastProcessedKey = '';
  let lastProcessedTime = 0;
  let isChecking = false;

  function showToast(message, type) {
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

    if (type === 'success') toast.style.backgroundColor = '#10B981';
    else if (type === 'error') toast.style.backgroundColor = '#EF4444';
    else toast.style.backgroundColor = '#00EA64'; // HackerRank Green

    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    setTimeout(function () {
      if (toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
      }
    }, 4000);
  }

  function getChallengeSlug() {
    const match = window.location.pathname.match(/\/challenges\/([^\/]+)/);
    return match ? match[1] : '';
  }

  function extractProblemMetadata() {
    const slug = getChallengeSlug();
    let title = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    const titleEl = document.querySelector('h1.ui-icon-label-page, h1[class*="title"], .bcs-title');
    if (titleEl) {
      title = (titleEl.textContent || '').trim();
    }
    if (!title && slug) {
      title = slug.replace(/-/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    }

    // Difficulty from sidebar badge
    const diffEl = document.querySelector('[class*="difficulty"], .difficulty-badge, .badge-difficulty');
    if (diffEl) {
      const dText = (diffEl.textContent || '').trim().toLowerCase();
      if (dText.includes('easy')) difficulty = 'Easy';
      else if (dText.includes('medium')) difficulty = 'Medium';
      else if (dText.includes('hard')) difficulty = 'Hard';
    }

    // Breadcrumb topics
    const breadcrumbs = document.querySelectorAll('.breadcrumb-item-text, a[href*="/domains/"]');
    breadcrumbs.forEach(function (bc) {
      const t = (bc.textContent || '').trim();
      if (t && !topics.includes(t) && t.toLowerCase() !== 'practice') topics.push(t);
    });

    const descEl = document.querySelector('.challenge-body-html, .challenge_problem_statement, .problem-statement');
    if (descEl) {
      descriptionHtml = descEl.innerHTML;
    }

    return {
      problemId: slug,
      problemTitle: title || 'HackerRank Challenge',
      problemSlug: slug,
      problemUrl: window.location.href.split('?')[0],
      difficulty: difficulty,
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractCode() {
    // Monaco editor view lines
    const lines = document.querySelectorAll('.monaco-editor .view-line');
    if (lines && lines.length > 0) {
      const codeLines = [];
      lines.forEach(function (l) { codeLines.push(l.textContent || ''); });
      const full = codeLines.join('\n');
      if (full.trim().length > 5) return full;
    }

    // Fallback: CodeMirror
    const cmLines = document.querySelectorAll('.CodeMirror-line');
    if (cmLines && cmLines.length > 0) {
      const codeLines = [];
      cmLines.forEach(function (l) { codeLines.push(l.textContent || ''); });
      const full = codeLines.join('\n');
      if (full.trim().length > 5) return full;
    }

    return '';
  }

  function extractLanguage(code) {
    const langBtn = document.querySelector('.select-language, [data-analytics="LanguageSelector"], .language-select');
    if (langBtn) {
      const text = (langBtn.textContent || langBtn.value || '').trim().toLowerCase();
      if (text.includes('c++') || text.includes('cpp')) return 'cpp';
      if (text.includes('java')) return 'java';
      if (text.includes('python')) return 'py';
      if (text.includes('c#')) return 'cs';
      if (text.includes('javascript') || text.includes('node')) return 'js';
      if (text.includes('ruby')) return 'rb';
      if (text.includes('go')) return 'go';
    }

    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.ext) return norm.ext;
    }
    return 'cpp';
  }

  function isAcceptedSubmission() {
    const text = document.body ? (document.body.innerText || '') : '';
    // Must be real submission (not sample Run Code)
    const hasCongratulations = text.includes('Congratulations!') || text.includes('You have solved this challenge') || text.includes('All test cases passed!');
    const hasSampleOnly = text.includes('Sample Testcase') && !text.includes('Congratulations!');
    return hasCongratulations && !hasSampleOnly;
  }

  function checkAcceptedSubmission() {
    if (isChecking) return;
    isChecking = true;

    try {
      if (!chrome.runtime || !chrome.runtime.id) return;
      if (!isAcceptedSubmission()) return;

      const code = extractCode();
      if (!code || code.trim().length < 5) return;

      const meta = extractProblemMetadata();
      const language = extractLanguage(code);
      const now = Date.now();

      const codeHash = (window.UTILS && window.UTILS.hashCode) ? window.UTILS.hashCode(code) : code.length;
      const submissionKey = meta.problemSlug + '_' + codeHash;

      if (submissionKey === lastProcessedKey && (now - lastProcessedTime < 30000)) return;

      lastProcessedKey = submissionKey;
      lastProcessedTime = now;

      showToast('LeetToGit: HackerRank Solved! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'hackerrank',
        problemId: meta.problemSlug,
        problemTitle: meta.problemTitle,
        problemSlug: meta.problemSlug,
        problemUrl: meta.problemUrl,
        difficulty: meta.difficulty,
        topics: meta.topics,
        description: meta.description,
        language: language,
        code: code,
        runtime: '',
        memory: '',
        timestamp: now
      };

      chrome.runtime.sendMessage({ type: 'SUBMISSION_DETECTED', payload: payload }, function (res) {
        if (res && res.success) {
          showToast('LeetToGit: HackerRank solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit HR error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_hr) clearTimeout(window._leettogit_debounce_hr);
    window._leettogit_debounce_hr = setTimeout(checkAcceptedSubmission, 800);
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'GET_PROBLEM_DATA') {
      const meta = extractProblemMetadata();
      const code = extractCode();
      const language = extractLanguage(code);

      sendResponse({
        success: true,
        data: {
          platform: 'hackerrank',
          problemId: meta.problemSlug,
          problemTitle: meta.problemTitle,
          problemSlug: meta.problemSlug,
          problemUrl: meta.problemUrl,
          difficulty: meta.difficulty,
          topics: meta.topics,
          description: meta.description,
          language: language,
          code: code,
          runtime: '',
          memory: '',
          timestamp: Date.now()
        }
      });
      return true;
    }
  });

  console.log('LeetToGit: HackerRank content script active.');
})();
