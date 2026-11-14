/**
 * LeetToGit - GeeksforGeeks Content Script
 * Monitors GFG problem pages for accepted submissions and extracts metadata & code.
 * Rock-solid submit detection: ONLY fires when full submission passes all test cases.
 * NEVER fires on "Compile & Run" / sample testcases.
 */

(function () {
  'use strict';

  // Prevent duplicate injection
  if (window.__LEETTOGIT_GFG_INJECTED__) return;
  window.__LEETTOGIT_GFG_INJECTED__ = true;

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

    if (type === 'success') {
      toast.style.backgroundColor = '#10B981'; // emerald
    } else if (type === 'error') {
      toast.style.backgroundColor = '#EF4444'; // red
    } else {
      toast.style.backgroundColor = '#2563EB'; // blue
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
    let problemTitle = '';
    let difficulty = 'Medium';
    let topics = [];
    let descriptionHtml = '';

    // 1. Problem Title
    const titleCandidates = document.querySelectorAll(
      'h3[class*="problem-title"], h3[class*="title"], [class*="problems_header_content__"] h3, h2, h1'
    );
    for (let i = 0; i < titleCandidates.length; i++) {
      const text = (titleCandidates[i].textContent || '').trim();
      if (text && text.length > 2 && text !== 'Problem Solved Successfully' && !text.includes('GeeksforGeeks')) {
        problemTitle = text;
        break;
      }
    }

    if (!problemTitle) {
      problemTitle = slug ? slug.replace(/-/g, ' ') : 'GFG Problem';
    }

    // 2. Difficulty
    const diffCandidates = document.querySelectorAll(
      '[class*="difficulty"], [class*="badge"], [class*="problems_header_content"] span'
    );
    const knownDiffs = ['school', 'basic', 'easy', 'medium', 'hard'];
    for (let i = 0; i < diffCandidates.length; i++) {
      const text = (diffCandidates[i].textContent || '').trim().toLowerCase();
      if (knownDiffs.indexOf(text) !== -1) {
        difficulty = text.charAt(0).toUpperCase() + text.slice(1);
        break;
      }
    }

    // 3. Topics
    const topicNodes = document.querySelectorAll(
      'a[href*="/explore?category"], [class*="topicTag"], [class*="tag"], a[href*="/tags/"]'
    );
    topicNodes.forEach(function (node) {
      const t = (node.textContent || '').trim();
      if (t && topics.indexOf(t) === -1 && t.length < 30) {
        topics.push(t);
      }
    });

    // 4. Description Content
    const descNode = document.querySelector(
      '[class*="problem-statement"], [class*="problems_problem_content"], [class*="problemDescription"]'
    );
    if (descNode) {
      descriptionHtml = descNode.innerHTML;
    }

    return {
      problemId: '',
      problemTitle: problemTitle,
      problemSlug: slug,
      problemUrl: window.location.href.split('?')[0],
      difficulty: difficulty,
      topics: topics,
      description: descriptionHtml
    };
  }

  function extractLanguage(code) {
    const KNOWN_LANGUAGES = [
      'c++', 'cpp', 'g++', 'java', 'python3', 'python', 'c', 'c#', 'csharp',
      'javascript', 'typescript', 'golang', 'go', 'rust', 'kotlin', 'php'
    ];

    // Priority 1: Language dropdown / select
    const langSelect = document.querySelector(
      'select[class*="language"], [class*="language-select"], [class*="lang-dropdown"], button[class*="language"], [class*="selected-language"]'
    );
    if (langSelect) {
      const text = (langSelect.value || langSelect.textContent || '').trim().toLowerCase();
      for (const lang of KNOWN_LANGUAGES) {
        if (text.includes(lang)) {
          return lang;
        }
      }
    }

    // Priority 2: Active tab
    const activeTab = document.querySelector('[class*="tab"][class*="active"], [class*="langTab"]');
    if (activeTab) {
      const text = (activeTab.textContent || '').trim().toLowerCase();
      for (const lang of KNOWN_LANGUAGES) {
        if (text.includes(lang)) {
          return lang;
        }
      }
    }

    // Priority 3: Monaco / Ace editor mode
    const editor = document.querySelector('.monaco-editor[data-mode-id], [data-mode-id]');
    if (editor) {
      const mode = (editor.getAttribute('data-mode-id') || '').trim().toLowerCase();
      if (mode && mode !== 'plaintext') return mode;
    }

    // Priority 4: Code syntax heuristic
    if (code && window.UTILS && window.UTILS.normalizeLanguage) {
      const norm = window.UTILS.normalizeLanguage('', code);
      if (norm && norm.name) return norm.name.toLowerCase();
    }

    return 'cpp';
  }

  function extractCode() {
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

    const aceLines = document.querySelectorAll('.ace_editor .ace_line');
    if (aceLines && aceLines.length > 0) {
      const lines = [];
      aceLines.forEach(function (line) {
        lines.push(line.textContent || '');
      });
      const code = lines.join('\n');
      if (code.trim().length > 0) {
        return code;
      }
    }

    const cmLines = document.querySelectorAll('.CodeMirror-line');
    if (cmLines && cmLines.length > 0) {
      const lines = [];
      cmLines.forEach(function (line) {
        lines.push(line.textContent || '');
      });
      const code = lines.join('\n');
      if (code.trim().length > 0) {
        return code;
      }
    }

    const preNodes = document.querySelectorAll('pre code, [class*="editor"] pre');
    for (let i = 0; i < preNodes.length; i++) {
      const text = preNodes[i].textContent;
      if (text && text.trim().length > 10) {
        return text;
      }
    }

    return '';
  }

  function extractStats() {
    let runtime = '';
    let memory = '';

    const textNodes = document.querySelectorAll('[class*="result"], [class*="output"], [class*="stat"]');
    textNodes.forEach(function (node) {
      const text = (node.textContent || '').trim();
      if (!runtime && text.match(/\d+(\.\d+)?\s*(sec|s|ms)/i)) {
        runtime = text;
      }
      if (!memory && text.match(/\d+(\.\d+)?\s*(MB|KB)/i)) {
        memory = text;
      }
    });

    return { runtime: runtime, memory: memory };
  }

  /**
   * Verify if the GFG page represents a full SUBMISSION (not a "Compile & Run").
   *
   * On GFG:
   * 1. A full submit displays "Problem Solved Successfully".
   * 2. It shows "Total Test Cases Passed" or points scored.
   * 3. Compile & Run ONLY shows "Compilation Completed" or sample outputs.
   */
  function isRealGfgSubmissionAccepted() {
    const pageText = document.body.innerText || '';

    // Must strictly contain "Problem Solved Successfully"
    const hasSolvedText = pageText.includes('Problem Solved Successfully');

    // And must have test cases passed or points scored proof
    const hasTestCasesProof = /test cases passed/i.test(pageText) || /points scored/i.test(pageText) || /total points/i.test(pageText);

    return hasSolvedText && hasTestCasesProof;
  }

  function checkAcceptedSubmission() {
    if (isChecking) return;
    isChecking = true;

    try {
      // Step 1: Strictly verify full SUBMIT
      if (!isRealGfgSubmissionAccepted()) {
        isChecking = false;
        return;
      }

      const now = Date.now();
      const slug = getProblemSlug();
      const code = extractCode();

      if (!code || code.trim().length < 5) {
        isChecking = false;
        return;
      }

      // Step 2: Deduplication by problem + code hash + time window
      const codeHash = (window.UTILS && window.UTILS.hashCode) ? window.UTILS.hashCode(code) : code.length;
      const submissionKey = slug + '_' + codeHash;

      if (submissionKey === lastProcessedKey && (now - lastProcessedTime < 30000)) {
        isChecking = false;
        return;
      }

      const meta = extractProblemMetadata();
      const language = extractLanguage(code);
      const stats = extractStats();

      lastProcessedKey = submissionKey;
      lastProcessedTime = now;

      showToast('LeetToGit: GeeksforGeeks submission verified! Pushing to GitHub...', 'info');

      const payload = {
        platform: 'geeksforgeeks',
        problemId: meta.problemSlug || 'gfg',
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
            showToast('LeetToGit: GFG solution pushed to GitHub! 🎉', 'success');
          } else if (response && (response.reason === 'already_solved' || response.reason === 'duplicate_queued')) {
            showToast('LeetToGit: Problem already submitted on GitHub! Skipped duplicate commit 👍', 'info');
          } else {
            showToast('LeetToGit: ' + ((response && response.error) || 'Queued'), 'info');
          }
        }
      );

    } finally {
      isChecking = false;
    }
  }

  let observer = new MutationObserver(function () {
    if (window._leettogit_debounce_gfg) clearTimeout(window._leettogit_debounce_gfg);
    window._leettogit_debounce_gfg = setTimeout(checkAcceptedSubmission, 500);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.type === 'GET_PROBLEM_DATA') {
      const meta = extractProblemMetadata();
      const code = extractCode();
      const language = extractLanguage(code);
      const stats = extractStats();

      sendResponse({
        success: true,
        data: {
          platform: 'geeksforgeeks',
          problemId: meta.problemSlug || 'gfg',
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

  console.log('LeetToGit: GeeksforGeeks content script active (Full Submit verification enabled).');
})();