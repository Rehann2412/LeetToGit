/**
 * LeetToGit - Codeforces Content Script
 * Monitors Codeforces problem and submission pages for Accepted verdicts.
 * Extracts problem metadata, difficulty rating, tags, and solution code.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_CF_INJECTED__) return;
  window.__LEETTOGIT_CF_INJECTED__ = true;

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
    else toast.style.backgroundColor = '#318CE7'; // Codeforces Blue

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
    let contestId = '';
    let problemIndex = '';
    let problemTitle = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    const path = window.location.pathname;
    const contestMatch = path.match(/\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/i);
    const problemsetMatch = path.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i);

    if (contestMatch) {
      contestId = contestMatch[1];
      problemIndex = contestMatch[2].toUpperCase();
    } else if (problemsetMatch) {
      contestId = problemsetMatch[1];
      problemIndex = problemsetMatch[2].toUpperCase();
    }

    const titleEl = document.querySelector('.problem-statement .header .title, .title');
    if (titleEl) {
      problemTitle = (titleEl.textContent || '').trim();
    }
    if (!problemTitle && problemIndex) {
      problemTitle = 'Problem ' + problemIndex;
    }

    // Rating / Difficulty from tags sidebar
    const tagBoxes = document.querySelectorAll('.tag-box');
    tagBoxes.forEach(function (tag) {
      const text = (tag.textContent || '').trim();
      if (text.startsWith('*')) {
        difficulty = text; // e.g. *1400
      } else if (text && !topics.includes(text)) {
        topics.push(text);
      }
    });

    const statementEl = document.querySelector('.problem-statement');
    if (statementEl) {
      descriptionHtml = statementEl.innerHTML;
    }

    const problemId = contestId ? (contestId + problemIndex) : problemIndex;
    const problemUrl = window.location.href.split('?')[0];

    return {
      problemId: problemId || 'cf',
      problemTitle: problemTitle || ('Codeforces ' + problemId),
      problemSlug: (window.UTILS && window.UTILS.slugify) ? window.UTILS.slugify(problemTitle || problemId) : 'codeforces-problem',
      problemUrl: problemUrl,
      difficulty: difficulty,
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractCode() {
    const codeEl = document.querySelector('pre#program-source-text, #program-source-text, pre.program-source, pre code');
    if (codeEl && codeEl.textContent && codeEl.textContent.trim().length > 10) {
      return codeEl.textContent;
    }

    const viewLines = document.querySelectorAll('.view-line, .ace_line');
    if (viewLines && viewLines.length > 0) {
      const lines = [];
      viewLines.forEach(function (l) { lines.push(l.textContent || ''); });
      const text = lines.join('\n');
      if (text.trim().length > 10) return text;
    }

    const textarea = document.querySelector('textarea#sourceCodeTextarea, textarea[name="source"]');
    if (textarea && textarea.value && textarea.value.trim().length > 10) {
      return textarea.value;
    }

    return '';
  }

  function extractLanguage(code) {
    const langSelect = document.querySelector('select[name="programTypeId"]');
    if (langSelect && langSelect.options && langSelect.selectedIndex >= 0) {
      const selected = langSelect.options[langSelect.selectedIndex].text.toLowerCase();
      if (selected.includes('c++') || selected.includes('g++')) return 'cpp';
      if (selected.includes('java')) return 'java';
      if (selected.includes('python') || selected.includes('pypy')) return 'py';
      if (selected.includes('rust')) return 'rs';
      if (selected.includes('kotlin')) return 'kt';
      if (selected.includes('c#')) return 'cs';
    }

    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.ext) return norm.ext;
    }
    return 'cpp';
  }

  function checkAcceptedSubmission() {
    if (isChecking) return;
    isChecking = true;

    try {
      if (!chrome.runtime || !chrome.runtime.id) return;

      const acceptedNodes = document.querySelectorAll('span.verdict-accepted, .verdict-accepted');
      if (!acceptedNodes || acceptedNodes.length === 0) return;

      const code = extractCode();
      if (!code || code.trim().length < 5) return;

      const meta = extractProblemMetadata();
      const language = extractLanguage(code);
      const now = Date.now();

      const codeHash = (window.UTILS && window.UTILS.hashCode) ? window.UTILS.hashCode(code) : code.length;
      const submissionKey = meta.problemId + '_' + codeHash;

      if (submissionKey === lastProcessedKey && (now - lastProcessedTime < 30000)) return;

      lastProcessedKey = submissionKey;
      lastProcessedTime = now;

      showToast('LeetToGit: Codeforces Accepted! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'codeforces',
        problemId: meta.problemId,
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
          showToast('LeetToGit: Codeforces solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit CF check error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_cf) clearTimeout(window._leettogit_debounce_cf);
    window._leettogit_debounce_cf = setTimeout(checkAcceptedSubmission, 800);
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
          platform: 'codeforces',
          problemId: meta.problemId,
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

  console.log('LeetToGit: Codeforces content script active.');
})();
