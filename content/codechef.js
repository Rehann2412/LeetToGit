/**
 * LeetToGit - CodeChef Content Script
 * Monitors CodeChef problem pages for 100% Accepted submissions ("Correct Answer").
 * Extracts problem metadata, tags, and solution code from Monaco/Ace editor.
 */

(function () {
  'use strict';

  if (window.__LEETTOGIT_CC_INJECTED__) return;
  window.__LEETTOGIT_CC_INJECTED__ = true;

  let lastProcessedKey = '';
  let lastProcessedTime = 0;
  let isChecking = false;

  function showToast(message, type) {
    if (window.UTILS && window.UTILS.showToast) {
      window.UTILS.showToast(message, type, '#9D7155');
    }
  }

  function getProblemCode() {
    const match = window.location.pathname.match(/\/problems\/([^\/]+)/);
    return match ? match[1] : '';
  }

  function extractProblemMetadata() {
    const code = getProblemCode();
    let title = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    const titleEl = document.querySelector('h1[class*="title"], h1, .problem-title');
    if (titleEl) {
      title = (titleEl.textContent || '').trim();
    }
    if (!title && code) {
      title = code;
    }

    // Difficulty
    const diffEl = document.querySelector('[class*="difficulty"], [class*="diffRating"]');
    if (diffEl) {
      difficulty = (diffEl.textContent || '').trim();
    }

    // Tags
    const tagEls = document.querySelectorAll('a[href*="/tags/problems/"], [class*="tag"]');
    tagEls.forEach(function (tag) {
      const text = (tag.textContent || '').trim();
      if (text && !topics.includes(text) && text.length < 30) topics.push(text);
    });

    const descEl = document.querySelector('#problem-statement, [class*="problem-statement"]');
    if (descEl) {
      descriptionHtml = descEl.innerHTML;
    }

    return {
      problemId: code,
      problemTitle: title || code,
      problemSlug: code,
      problemUrl: window.location.href.split('?')[0],
      difficulty: difficulty || 'Medium',
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractCode() {
    const lines = document.querySelectorAll('.monaco-editor .view-line, .ace_line');
    if (lines && lines.length > 0) {
      const codeLines = [];
      lines.forEach(function (l) { codeLines.push(l.textContent || ''); });
      const full = codeLines.join('\n');
      if (full.trim().length > 5) return full;
    }

    const pre = document.querySelector('pre#program-source, pre code');
    if (pre && pre.textContent && pre.textContent.trim().length > 5) {
      return pre.textContent;
    }

    return '';
  }

  function extractLanguage(code) {
    const langSelect = document.querySelector('select[id*="language"], [class*="languageSelect"]');
    if (langSelect) {
      const text = (langSelect.textContent || langSelect.value || '').trim().toLowerCase();
      if (text.includes('c++') || text.includes('g++')) return 'cpp';
      if (text.includes('java')) return 'java';
      if (text.includes('python') || text.includes('py')) return 'py';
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
    // Must be real submission (Correct Answer 100/100 points)
    return text.includes('Correct Answer') && (text.includes('100/100') || text.includes('100 pts') || text.includes('Score 100'));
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

      showToast('LeetToGit: CodeChef Correct Answer! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'codechef',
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
          showToast('LeetToGit: CodeChef solution pushed to GitHub! 🎉', 'success');
        } else if (res && res.reason === 'already_solved') {
          showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
        }
      });
    } catch (e) {
      console.debug('LeetToGit CC check error:', e);
    } finally {
      isChecking = false;
    }
  }

  const observer = new MutationObserver(function () {
    if (window._leettogit_debounce_cc) clearTimeout(window._leettogit_debounce_cc);
    window._leettogit_debounce_cc = setTimeout(checkAcceptedSubmission, 800);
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
          platform: 'codechef',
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

  console.log('LeetToGit: CodeChef content script active.');
})();
