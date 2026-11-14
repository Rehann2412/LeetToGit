/**
 * LeetToGit - LeetCode Content Script
 * Monitors LeetCode SPA for accepted submissions and extracts problem metadata & code.
 * Rock-solid submit detection: ONLY fires when full submission passes all test cases.
 * NEVER fires on "Run" / sample testcases.
 */

(function () {
  'use strict';

  // Prevent duplicate injection
  if (window.__LEETTOGIT_LC_INJECTED__) return;
  window.__LEETTOGIT_LC_INJECTED__ = true;

  let lastProcessedKey = '';
  let lastProcessedTime = 0;
  let isChecking = false;

  // Visual feedback toast on the page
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

    if (type === 'success') {
      toast.style.backgroundColor = '#10B981'; // emerald
    } else if (type === 'error') {
      toast.style.backgroundColor = '#EF4444'; // red
    } else {
      toast.style.backgroundColor = '#2563EB'; // blue / info
    }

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
    let problemId = '';
    let problemTitle = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    // 1. Problem Title and ID
    const titleCandidates = document.querySelectorAll(
      'div[class*="text-title-large"], a[href*="/problems/"][class*="title"], h4, [data-cy="question-title"]'
    );
    for (let i = 0; i < titleCandidates.length; i++) {
      const text = (titleCandidates[i].textContent || '').trim();
      const match = text.match(/^(\d+)\.\s*(.+)$/);
      if (match) {
        problemId = match[1];
        problemTitle = match[2].trim();
        break;
      }
    }

    if (!problemTitle) {
      const titleMatch = document.title.match(/^(\d+)\.\s*([^-|]+)/);
      if (titleMatch) {
        problemId = titleMatch[1];
        problemTitle = titleMatch[2].trim();
      } else {
        const simpleMatch = document.title.match(/^([^-|]+)/);
        problemTitle = simpleMatch ? simpleMatch[1].trim() : (slug ? slug.replace(/-/g, ' ') : 'Problem');
      }
    }

    // 2. Difficulty
    const diffCandidates = document.querySelectorAll(
      'div[class*="text-difficulty"], [class*="text-easy"], [class*="text-medium"], [class*="text-hard"], [class*="text-olive"], [class*="text-yellow"], [class*="text-pink"]'
    );
    for (let i = 0; i < diffCandidates.length; i++) {
      const text = (diffCandidates[i].textContent || '').trim().toLowerCase();
      if (text === 'easy' || text === 'medium' || text === 'hard') {
        difficulty = text.charAt(0).toUpperCase() + text.slice(1);
        break;
      }
    }

    // 3. Topics
    const topicNodes = document.querySelectorAll('a[href*="/tag/"]');
    topicNodes.forEach(function (node) {
      const t = (node.textContent || '').trim();
      if (t && topics.indexOf(t) === -1) {
        topics.push(t);
      }
    });

    // 4. Description Content
    const descNode = document.querySelector(
      '[data-track-load="description_content"], [class*="description__"], [class*="question-content"]'
    );
    if (descNode) {
      descriptionHtml = descNode.innerHTML;
    }

    return {
      problemId: problemId,
      problemTitle: problemTitle,
      problemSlug: slug,
      problemUrl: window.location.origin + '/problems/' + slug + '/',
      difficulty: difficulty,
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractLanguage(code) {
    const KNOWN_LANGUAGES = [
      'c++', 'cpp', 'java', 'python3', 'python', 'c#', 'csharp', 'c',
      'javascript', 'typescript', 'golang', 'go', 'rust', 'kotlin',
      'swift', 'php', 'ruby', 'scala', 'racket', 'erlang', 'elixir', 'dart'
    ];

    // Priority 1: Monaco Editor data-mode-id (LeetCode's internal language mode)
    const monacoEl = document.querySelector('.monaco-editor[data-mode-id], [data-mode-id]');
    if (monacoEl) {
      const mode = (monacoEl.getAttribute('data-mode-id') || '').trim().toLowerCase();
      if (mode && mode !== 'plaintext') {
        return mode;
      }
    }

    // Priority 2: Buttons in editor header / toolbar that explicitly match a known language
    const editorButtons = document.querySelectorAll(
      'div[class*="editor"] button, [data-cy="lang-select"], button[id*="headlessui-listbox-button"], [class*="tools"] button, button'
    );
    for (let i = 0; i < editorButtons.length; i++) {
      const raw = (editorButtons[i].textContent || '').trim().toLowerCase();
      for (const lang of KNOWN_LANGUAGES) {
        if (raw === lang || raw.startsWith(lang + ' ') || raw.startsWith(lang + '\n') || raw.startsWith(lang + '\r') || raw.startsWith(lang + '\t')) {
          return lang;
        }
      }
    }

    // Priority 3: Check localStorage
    try {
      const stored = localStorage.getItem('global_lang');
      if (stored && stored.trim()) {
        return stored.trim().toLowerCase();
      }
    } catch (e) {}

    // Priority 4: Code syntax heuristic
    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.name) return norm.name.toLowerCase();
    }

    return 'cpp';
  }

  function extractCode() {
    // Priority 1: Accepted Submission Code block (in the submission details panel)
    const codeBlocks = document.querySelectorAll(
      '[class*="submission-"] pre, [class*="result-"] pre, pre code, code'
    );
    for (let i = 0; i < codeBlocks.length; i++) {
      const text = codeBlocks[i].textContent;
      if (text && text.trim().length > 15 && (text.includes('class Solution') || text.includes('def ') || text.includes('return') || text.includes('function') || text.includes('#include') || text.includes('vector<'))) {
        return text;
      }
    }

    // Priority 2: Monaco Editor content lines
    const monacoLines = document.querySelectorAll('.monaco-editor .view-line');
    if (monacoLines && monacoLines.length > 0) {
      const lines = [];
      monacoLines.forEach(function (line) {
        lines.push(line.textContent || '');
      });
      const code = lines.join('\n');
      if (code.trim().length > 0) {
        return code;
      }
    }

    return '';
  }

  function extractStats() {
    let runtime = '';
    let memory = '';

    // Search specifically in the left submission details pane
    const subContainer = document.querySelector('[class*="submission-detail"], [class*="detail-"]');
    const container = subContainer || document.body;

    const textNodes = container.querySelectorAll('div, span, p');
    for (let i = 0; i < textNodes.length; i++) {
      const text = (textNodes[i].textContent || '').trim();
      if (!runtime && text.match(/\d+(\.\d+)?\s*(ms|s)/i) && !text.includes('0 ms')) {
        const m = text.match(/(\d+(\.\d+)?\s*(ms|s))/i);
        if (m) runtime = m[1];
      }
      if (!memory && text.match(/\d+(\.\d+)?\s*(MB|KB)/i)) {
        const m = text.match(/(\d+(\.\d+)?\s*(MB|KB))/i);
        if (m) memory = m[1];
      }
      if (runtime && memory) break;
    }

    return { runtime: runtime, memory: memory };
  }

  /**
   * Deterministic verification of a real full SUBMISSION.
   *
   * On LeetCode:
   * - A real SUBMISSION ALWAYS runs all testcases and displays:
   *   "X / Y testcases passed" (e.g. "316 / 316 testcases passed") in the Submission panel.
   * - A real SUBMISSION displays a percentile ranking: "Beats XX.XX%".
   * - A real SUBMISSION opens the Submission Detail tab and updates the URL to include `/submissions/<id>/`.
   *
   * A "RUN" (play button) ONLY tests sample cases (Case 1, Case 2, Case 3) in the console:
   * - It shows "Accepted Runtime: 0 ms" inside the Test Result tab.
   * - It NEVER has "testcases passed" with full test suites or "Beats XX%".
   * - It NEVER creates a `/submissions/<id>/` URL or opens the left Submissions pane.
   */
  function isRealSubmissionAccepted() {
    try {
      if (!document || !document.body) return false;

      const path = window.location.pathname || '';
      const isSubmissionsUrl = /\/problems\/[^\/]+\/submissions\/\d+/i.test(path);

      // 1. Strictly locate genuine submission panels (NOT the Run/Test Result console)
      const submissionPanel = document.querySelector(
        '[data-e2e-locator="submission-result"], [class*="submission-detail"], [class*="submissionDetail"], [class*="status-column"]'
      );

      // 2. Reject if the match is coming from the Run/Test Result bottom panel
      const testResultConsole = document.querySelector('[class*="test-result"], [data-layout-path*="testcase"]');
      if (testResultConsole && !submissionPanel && !isSubmissionsUrl) {
        return false;
      }

      // 3. Inspect only dedicated submission elements if not on submissions URL
      let panelText = '';
      if (submissionPanel) {
        panelText = submissionPanel.innerText || submissionPanel.textContent || '';
      } else if (isSubmissionsUrl) {
        panelText = document.body.innerText || '';
      } else {
        // Fallback: look for accepted result banner outside the test console
        const candidatePanels = document.querySelectorAll('[class*="result-state"], [data-cy="submission-result"]');
        for (let i = 0; i < candidatePanels.length; i++) {
          const panel = candidatePanels[i];
          if (testResultConsole && testResultConsole.contains(panel)) {
            continue; // Skip! This is inside the Run/Testcase console
          }
          const text = panel.innerText || panel.textContent || '';
          if (text.includes('Accepted')) {
            panelText = text;
            break;
          }
        }
      }

      if (!panelText || !panelText.includes('Accepted')) {
        return false;
      }

      // Proof 1: "\d+ / \d+ testcases passed"
      const testcaseMatch = panelText.match(/\b(\d+)\s*\/\s*(\d+)\s*testcases passed\b/i);
      const hasFullTestcasesPassed = testcaseMatch && parseInt(testcaseMatch[1], 10) > 3 && (testcaseMatch[1] === testcaseMatch[2]);

      // Proof 2: "Beats XX.XX%"
      const hasBeatsPercentile = /\bBeats\s+\d+(\.\d+)?%/i.test(panelText);

      // Proof 3: Active submission detail panel visible
      const hasActiveSubmissionDetail = !!document.querySelector('[class*="submission-detail"], [data-e2e-locator="submission-result"]');

      // Strict Acceptance: Full testcases passed AND (Beats percentile OR submissions URL OR submission panel)
      if (hasFullTestcasesPassed && (hasBeatsPercentile || isSubmissionsUrl || hasActiveSubmissionDetail)) {
        return true;
      }

      if (isSubmissionsUrl && (hasFullTestcasesPassed || hasBeatsPercentile)) {
        return true;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  function checkAcceptedSubmission() {
    if (isChecking) return;
    isChecking = true;

    try {
      // Check if extension context is still valid
      if (!chrome.runtime || !chrome.runtime.id) {
        if (observer) observer.disconnect();
        return;
      }

      // Step 1: Strictly verify this is a real SUBMIT (not a RUN)
      if (!isRealSubmissionAccepted()) {
        return;
      }

      const now = Date.now();
      const slug = getProblemSlug();
      const code = extractCode();

      if (!code || code.trim().length < 5) {
        return;
      }

      // Step 2: Deduplication by problem + code hash + time window
      const codeHash = (window.UTILS && window.UTILS.hashCode) ? window.UTILS.hashCode(code) : code.length;
      const submissionKey = slug + '_' + codeHash;

      // Prevent duplicate syncing of the same solution within 30 seconds
      if (submissionKey === lastProcessedKey && (now - lastProcessedTime < 30000)) {
        return;
      }

      const meta = extractProblemMetadata();
      const language = extractLanguage(code);
      const stats = extractStats();

      lastProcessedKey = submissionKey;
      lastProcessedTime = now;

      showToast('LeetToGit: Accepted submission verified! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'leetcode',
        problemId: meta.problemId,
        problemTitle: meta.problemTitle,
        problemSlug: meta.problemSlug,
        problemUrl: window.location.href.split('?')[0],
        difficulty: meta.difficulty,
        topics: meta.topics,
        description: meta.description,
        language: language,
        code: code,
        runtime: stats.runtime,
        memory: stats.memory,
        timestamp: now
      };

      chrome.runtime.sendMessage(
        { type: 'SUBMISSION_DETECTED', payload: payload },
        function (response) {
          if (chrome.runtime.lastError) {
            console.warn('LeetToGit error:', chrome.runtime.lastError.message);
            showToast('LeetToGit: Service worker error', 'error');
            return;
          }
          if (response && response.success) {
            showToast('LeetToGit: Solution pushed to GitHub! 🎉', 'success');
          } else if (response && (response.reason === 'already_solved' || response.reason === 'duplicate_queued')) {
            showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
          } else {
            showToast('LeetToGit: ' + ((response && response.error) || 'Queued'), 'info');
          }
        }
      );

    } catch (err) {
      console.debug('LeetToGit check error:', err);
    } finally {
      isChecking = false;
    }
  }

  // Observe DOM for submission results safely
  let observer = null;

  function initObserver() {
    if (!document || !document.body) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initObserver);
      }
      return;
    }

    try {
      observer = new MutationObserver(function () {
        if (!chrome.runtime || !chrome.runtime.id) {
          if (observer) observer.disconnect();
          return;
        }
        if (window._leettogit_debounce) clearTimeout(window._leettogit_debounce);
        window._leettogit_debounce = setTimeout(checkAcceptedSubmission, 500);
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    } catch (e) {
      console.debug('LeetToGit observer init error:', e);
    }
  }

  initObserver();

  // Manual sync support
  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'GET_PROBLEM_DATA') {
      const meta = extractProblemMetadata();
      const code = extractCode();
      const language = extractLanguage(code);
      const stats = extractStats();

      sendResponse({
        success: true,
        data: {
          platform: 'leetcode',
          problemId: meta.problemId,
          problemTitle: meta.problemTitle,
          problemSlug: meta.problemSlug,
          problemUrl: meta.problemUrl,
          difficulty: meta.difficulty,
          topics: meta.topics,
          description: meta.description,
          language: language,
          code: code,
          runtime: stats.runtime,
          memory: stats.memory,
          timestamp: Date.now()
        }
      });
      return true;
    }
  });

  console.log('LeetToGit: LeetCode content script active (Dual-Proof Submit Verification).');
})();