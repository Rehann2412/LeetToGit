/**
 * LeetToGit - AtCoder Content Script
 * Monitors AtCoder contest tasks and submissions for AC (Accepted) verdicts.
 * Extracts task metadata, description, and solution code.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_AC_INJECTED__) return;
  window.__LEETTOGIT_AC_INJECTED__ = true;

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
    else toast.style.backgroundColor = '#00D2FF'; // AtCoder Cyan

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

  function getTaskId() {
    const match = window.location.pathname.match(/\/tasks\/([^\/]+)/);
    return match ? match[1] : '';
  }

  function extractProblemMetadata() {
    const taskId = getTaskId();
    let title = '';
    let descriptionHtml = '';

    const titleEl = document.querySelector('.h2, h2, span.h2');
    if (titleEl) {
      title = (titleEl.textContent || '').trim();
    }
    if (!title && taskId) {
      title = taskId;
    }

    const descEl = document.querySelector('#task-statement, .lang-en');
    if (descEl) {
      descriptionHtml = descEl.innerHTML;
    }

    return {
      problemId: taskId,
      problemTitle: title || taskId,
      problemSlug: taskId,
      problemUrl: window.location.href.split('?')[0],
      difficulty: 'Medium',
      topics: ['Competitive Programming'],
      description: descriptionHtml
    };
  }

  function extractCode() {
    // 1. Check submission detail page (pre#submission-code)
    const subCode = document.querySelector('#submission-code, pre.linenums, pre code');
    if (subCode && subCode.textContent && subCode.textContent.trim().length > 5) {
      return subCode.textContent;
    }

    // 2. CodeMirror on task page
    const cmLines = document.querySelectorAll('.CodeMirror-line');
    if (cmLines && cmLines.length > 0) {
      const lines = [];
      cmLines.forEach(function (l) { lines.push(l.textContent || ''); });
      const full = lines.join('\n');
      if (full.trim().length > 5) return full;
    }

    // 3. Textarea fallback
    const textarea = document.querySelector('textarea[name="sourceCode"]');
    if (textarea && textarea.value && textarea.value.trim().length > 5) {
      return textarea.value;
    }

    return '';
  }

  function extractLanguage(code) {
    const langSelect = document.querySelector('select[name="data.LanguageId"], select[name*="Language"]');
    if (langSelect && langSelect.options && langSelect.selectedIndex >= 0) {
      const selected = langSelect.options[langSelect.selectedIndex].text.toLowerCase();
      if (selected.includes('c++')) return 'cpp';
      if (selected.includes('java')) return 'java';
      if (selected.includes('python') || selected.includes('pypy')) return 'py';
      if (selected.includes('rust')) return 'rs';
    }

    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.ext) return norm.ext;
    }
    return 'cpp';
  }

  function isAcceptedSubmission() {
    // AtCoder displays green badge with text "AC"
    const acLabels = document.querySelectorAll('.label-success, span[class*="label-success"]');
    for (let i = 0; i < acLabels.length; i++) {
      if ((acLabels[i].textContent || '').trim() === 'AC') {
        return true;
      }
    }
    return false;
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

      showToast('LeetToGit: AtCoder AC! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'atcoder',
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
          showToast('LeetToGit: AtCoder solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit AC check error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_ac) clearTimeout(window._leettogit_debounce_ac);
    window._leettogit_debounce_ac = setTimeout(checkAcceptedSubmission, 800);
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
          platform: 'atcoder',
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

  console.log('LeetToGit: AtCoder content script active.');
})();
