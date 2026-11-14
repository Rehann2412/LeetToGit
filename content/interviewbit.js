/**
 * LeetToGit - InterviewBit Content Script
 * Monitors InterviewBit problem pages for accepted submissions ("Correct Answer").
 * Extracts problem metadata, difficulty, description, and Ace editor code.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_IB_INJECTED__) return;
  window.__LEETTOGIT_IB_INJECTED__ = true;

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
    else toast.style.backgroundColor = '#6366F1'; // InterviewBit Indigo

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

  function getProblemSlug() {
    const match = window.location.pathname.match(/\/problems\/([^\/]+)/);
    return match ? match[1] : '';
  }

  function extractProblemMetadata() {
    const slug = getProblemSlug();
    let title = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    const titleEl = document.querySelector('h1.problem_title, .problem-title, h1');
    if (titleEl) {
      title = (titleEl.textContent || '').trim();
    }
    if (!title && slug) {
      title = slug.replace(/-/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    }

    // Difficulty
    const diffEl = document.querySelector('[class*="difficulty"], .difficulty-badge');
    if (diffEl) {
      const d = (diffEl.textContent || '').trim().toLowerCase();
      if (d.includes('easy')) difficulty = 'Easy';
      else if (d.includes('medium')) difficulty = 'Medium';
      else if (d.includes('hard')) difficulty = 'Hard';
    }

    // Tags
    const tags = document.querySelectorAll('a[href*="/topics/"], .tag');
    tags.forEach(function (tag) {
      const t = (tag.textContent || '').trim();
      if (t && !topics.includes(t)) topics.push(t);
    });

    const descEl = document.querySelector('.problem-description, #problem-description');
    if (descEl) {
      descriptionHtml = descEl.innerHTML;
    }

    return {
      problemId: slug,
      problemTitle: title || 'InterviewBit Problem',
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
      const codeLines = [];
      aceLines.forEach(function (l) { codeLines.push(l.textContent || ''); });
      const full = codeLines.join('\n');
      if (full.trim().length > 5) return full;
    }
    return '';
  }

  function extractLanguage(code) {
    const langSelect = document.querySelector('select[class*="language"], select#language');
    if (langSelect) {
      const text = (langSelect.textContent || langSelect.value || '').trim().toLowerCase();
      if (text.includes('c++') || text.includes('cpp')) return 'cpp';
      if (text.includes('java')) return 'java';
      if (text.includes('python')) return 'py';
      if (text.includes('javascript') || text.includes('js')) return 'js';
    }

    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.ext) return norm.ext;
    }
    return 'cpp';
  }

  function isAcceptedSubmission() {
    const text = document.body ? (document.body.innerText || '') : '';
    // Must be full submission (Correct Answer / points awarded)
    return text.includes('Correct Answer') || (text.includes('Accepted') && text.includes('points'));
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

      showToast('LeetToGit: InterviewBit Solved! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'interviewbit',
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
          showToast('LeetToGit: InterviewBit solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit IB check error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_ib) clearTimeout(window._leettogit_debounce_ib);
    window._leettogit_debounce_ib = setTimeout(checkAcceptedSubmission, 800);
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
          platform: 'interviewbit',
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

  console.log('LeetToGit: InterviewBit content script active.');
})();
