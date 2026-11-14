/**
 * LeetToGit - HackerEarth Content Script
 * Monitors HackerEarth challenge pages for 100% Accepted submissions.
 * Extracts challenge metadata, difficulty, description, and Ace editor code.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_HE_INJECTED__) return;
  window.__LEETTOGIT_HE_INJECTED__ = true;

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
    else toast.style.backgroundColor = '#3B82F6'; // HackerEarth Blue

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

  function extractProblemMetadata() {
    let title = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    const titleEl = document.querySelector('.problem-title, h1, .problem-header h1');
    if (titleEl) {
      title = (titleEl.textContent || '').trim();
    }

    const diffEl = document.querySelector('[class*="difficulty"], .problem-difficulty');
    if (diffEl) {
      const dText = (diffEl.textContent || '').trim().toLowerCase();
      if (dText.includes('easy')) difficulty = 'Easy';
      else if (dText.includes('medium')) difficulty = 'Medium';
      else if (dText.includes('hard')) difficulty = 'Hard';
    }

    const tagEls = document.querySelectorAll('a[href*="/tags/"], .tag');
    tagEls.forEach(function (tag) {
      const t = (tag.textContent || '').trim();
      if (t && !topics.includes(t)) topics.push(t);
    });

    const descEl = document.querySelector('.problem-description, .statement, [class*="problem-desc"]');
    if (descEl) {
      descriptionHtml = descEl.innerHTML;
    }

    const slug = (window.UTILS && window.UTILS.slugify) ? window.UTILS.slugify(title || 'hackerearth-challenge') : 'hackerearth-challenge';

    return {
      problemId: slug,
      problemTitle: title || 'HackerEarth Challenge',
      problemSlug: slug,
      problemUrl: window.location.href.split('?')[0],
      difficulty: difficulty,
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractCode() {
    const aceLines = document.querySelectorAll('.ace_line, .view-line');
    if (aceLines && aceLines.length > 0) {
      const lines = [];
      aceLines.forEach(function (l) { lines.push(l.textContent || ''); });
      const full = lines.join('\n');
      if (full.trim().length > 5) return full;
    }

    const pre = document.querySelector('pre#program-source, pre code');
    if (pre && pre.textContent && pre.textContent.trim().length > 5) {
      return pre.textContent;
    }

    return '';
  }

  function extractLanguage(code) {
    const langBtn = document.querySelector('.select-language, [class*="language-select"]');
    if (langBtn) {
      const text = (langBtn.textContent || langBtn.value || '').trim().toLowerCase();
      if (text.includes('c++') || text.includes('cpp')) return 'cpp';
      if (text.includes('java')) return 'java';
      if (text.includes('python')) return 'py';
      if (text.includes('rust')) return 'rs';
    }

    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.ext) return norm.ext;
    }
    return 'cpp';
  }

  function isAcceptedSubmission() {
    const text = document.body ? (document.body.innerText || '') : '';
    // Must be real submission (Accepted 100/100)
    return text.includes('Accepted') && (text.includes('100/100') || text.includes('Score: 100') || text.includes('Score 100'));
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

      showToast('LeetToGit: HackerEarth Accepted! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'hackerearth',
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
          showToast('LeetToGit: HackerEarth solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit HE check error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_he) clearTimeout(window._leettogit_debounce_he);
    window._leettogit_debounce_he = setTimeout(checkAcceptedSubmission, 800);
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
          platform: 'hackerearth',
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

  console.log('LeetToGit: HackerEarth content script active.');
})();
