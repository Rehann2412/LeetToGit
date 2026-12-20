/**
 * Automated Verification Suite for LeetToGit Multi-Platform & Analytics Engine
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Mock browser globals for Node.js environment
global.chrome = {
  storage: {
    local: {
      _data: {},
      get: async function (keys) {
        if (typeof keys === 'string') return { [keys]: this._data[keys] };
        if (Array.isArray(keys)) {
          const res = {};
          keys.forEach(k => { res[k] = this._data[k]; });
          return res;
        }
        return { ...this._data };
      },
      set: async function (obj) {
        Object.assign(this._data, obj);
      }
    }
  }
};

// Load dependencies
require('../lib/constants.js');
require('../lib/utils.js');
require('../lib/github-api.js');
require('../lib/upload-queue.js');

const { CONSTANTS, UTILS, GitHubAPI, UploadQueue } = global;

console.log('--- Test 1: Verify All 9 Platforms Defined ---');
const expectedPlatforms = [
  'leetcode', 'geeksforgeeks', 'codeforces', 'hackerrank',
  'codechef', 'atcoder', 'hackerearth', 'neetcode', 'interviewbit'
];

expectedPlatforms.forEach(p => {
  assert(CONSTANTS.PLATFORMS[p.toUpperCase()] === p, `PLATFORMS.${p.toUpperCase()} must equal ${p}`);
  const meta = CONSTANTS.PLATFORM_META[p];
  assert(meta, `PLATFORM_META[${p}] must exist`);
  assert(meta.name, `Platform ${p} must have name`);
  assert(meta.short, `Platform ${p} must have short code`);
  assert(meta.color && meta.color.startsWith('#'), `Platform ${p} must have hex color`);
  assert(meta.badge && meta.badge.includes('img.shields.io'), `Platform ${p} must have shields badge`);
  assert(meta.logoImg, `Platform ${p} must have logoImg`);
  const fullLogoPath = path.join(__dirname, '..', meta.logoImg);
  assert(fs.existsSync(fullLogoPath), `Logo file must exist on disk: ${fullLogoPath}`);
});
console.log('✅ All 9 platforms validated successfully with verified logo image assets.');

console.log('--- Test 2: Verify Date Keys & Last 30 Days ---');
const todayKey = UTILS.formatDateKey(Date.now());
assert(/^\d{4}-\d{2}-\d{2}$/.test(todayKey), 'todayKey must be YYYY-MM-DD');

const last30 = UTILS.getLastNDaysKeys(30);
assert.strictEqual(last30.length, 30, 'Must produce exactly 30 keys');
assert.strictEqual(last30[last30.length - 1], todayKey, 'Last key must be today');
console.log('✅ 30-day key generator validated.');

console.log('--- Test 3: Verify Streak Calculations ---');
const mockDaily = {};
mockDaily[todayKey] = 2;
const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
mockDaily[UTILS.formatDateKey(yesterday.getTime())] = 3;
const dayBefore = new Date();
dayBefore.setDate(dayBefore.getDate() - 2);
mockDaily[UTILS.formatDateKey(dayBefore.getTime())] = 1;

const streakRes = UTILS.calculateStreaks(mockDaily);
assert.strictEqual(streakRes.currentStreak, 3, 'Current streak should be 3');
assert.strictEqual(streakRes.longestStreak, 3, 'Longest streak should be 3');
assert.strictEqual(streakRes.activeDays30, 3, 'Active days should be 3');
assert.strictEqual(streakRes.totalSolves30, 6, 'Total solves should be 6');
console.log('✅ Streak calculation validated.');

console.log('--- Test 4: Verify Multi-Platform Commit Messages & Paths ---');
expectedPlatforms.forEach(p => {
  const sub = {
    platform: p,
    problemId: '123',
    problemTitle: 'Sample Problem',
    difficulty: 'Medium',
    language: 'cpp',
    code: '#include <iostream>\nint main() { return 0; }'
  };
  const commit = UTILS.generateCommitMessage(null, sub);
  assert(commit.includes('Sample Problem'), `Commit must include problem title for ${p}`);

  const defPath = UTILS.buildSolutionPath('default', sub);
  assert(defPath.endsWith('.cpp'), `Path must end with .cpp for ${p}`);

  const platPath = UTILS.buildSolutionPath('platform', sub);
  const meta = CONSTANTS.PLATFORM_META[p];
  const expectedFolder = UTILS.slugify(meta.name);
  assert(platPath.startsWith(expectedFolder + '/'), `Platform path must start with ${expectedFolder}/ for ${p}`);
});
console.log('✅ Multi-platform commit messages and folder paths validated.');

(async function () {
  console.log('--- Test 5: Verify UploadQueue Stats Tracking ---');
  const uq = new UploadQueue();
  const initialStats = await uq.getStats();
  assert(initialStats.platforms, 'Stats must include platforms object');
  expectedPlatforms.forEach(p => {
    assert(typeof initialStats.platforms[p] === 'number', `platforms.${p} must be a number`);
  });

  await uq.updateStats({
    platform: 'codeforces',
    problemId: '1941D',
    problemTitle: 'Rudolf and the Ball Game',
    difficulty: '1300',
    language: 'cpp',
    code: '#include <vector>\nint main() {}',
    timestamp: Date.now()
  });

  const updatedStats = await uq.getStats();
  assert.strictEqual(updatedStats.total, 1, 'Total must be 1');
  assert.strictEqual(updatedStats.platforms.codeforces, 1, 'Codeforces count must be 1');
  assert(updatedStats.dailyActivity[todayKey] >= 1, 'Today daily activity must be at least 1');
  console.log('✅ UploadQueue stats and dailyActivity verified.');

  console.log('--- Test 6: Verify Multi-Language Queue Deduplication & Concurrency ---');
  global.chrome.storage.local._data = {};
  const uq2 = new UploadQueue();
  const [resCpp, resPy, resCppDup] = await Promise.all([
    uq2.enqueue({
      platform: 'leetcode',
      problemId: '1',
      problemTitle: 'Two Sum',
      language: 'cpp',
      code: 'class Solution {};'
    }),
    uq2.enqueue({
      platform: 'leetcode',
      problemId: '1',
      problemTitle: 'Two Sum',
      language: 'python3',
      code: 'class Solution: pass'
    }),
    uq2.enqueue({
      platform: 'leetcode',
      problemId: '1',
      problemTitle: 'Two Sum',
      language: 'cpp',
      code: 'class Solution {};'
    })
  ]);

  assert.strictEqual(resCpp.queued, true, 'C++ Two Sum must queue');
  assert.strictEqual(resPy.queued, true, 'Python3 Two Sum must queue alongside C++');
  assert.strictEqual(resCppDup.queued, false, 'Duplicate C++ Two Sum in queue must be rejected');
  assert.strictEqual(resCppDup.reason, 'duplicate_queued');
  const queueAfter = await uq2.getQueue();
  assert.strictEqual(queueAfter.length, 2, 'Both C++ and Python3 items must be preserved under concurrent enqueue');
  console.log('✅ Multi-language deduplication and concurrent enqueue verified.');

  console.log('--- Test 7: Verify updateOnCodeChange Toggle ---');
  global.chrome.storage.local._data = {};
  const uq3 = new UploadQueue();
  const firstSub = {
    platform: 'leetcode',
    problemId: '1',
    problemTitle: 'Two Sum',
    language: 'cpp',
    code: 'class Solution { int a = 1; };'
  };
  await uq3.updateStats(firstSub);

  // Default updateOnCodeChange = false -> skip
  const skipRes = await uq3.enqueue({
    platform: 'leetcode',
    problemId: '1',
    problemTitle: 'Two Sum',
    language: 'cpp',
    code: 'class Solution { int a = 2; };'
  });
  assert.strictEqual(skipRes.queued, false, 'Should skip when updateOnCodeChange is false');

  // Enable updateOnCodeChange = true -> allow when codeHash differs
  await global.chrome.storage.local.set({
    [CONSTANTS.STORAGE_KEYS.SETTINGS]: Object.assign({}, CONSTANTS.DEFAULT_SETTINGS, { updateOnCodeChange: true })
  });
  const updateRes = await uq3.enqueue({
    platform: 'leetcode',
    problemId: '1',
    problemTitle: 'Two Sum',
    language: 'cpp',
    code: 'class Solution { int a = 2; };'
  });
  assert.strictEqual(updateRes.queued, true, 'Should queue when updateOnCodeChange is true and codeHash changed');
  console.log('✅ updateOnCodeChange behavior verified.');

  console.log('--- Test 8: Verify GitHubAPI._scrub() Token Redaction ---');
  const gh = new GitHubAPI('my_secret_token_value');
  const scrubbed = gh._scrub('Failed with my_secret_token_value and ghp_1234567890abcdefghij12345');
  assert(!scrubbed.includes('my_secret_token_value'), 'Must redact instance token');
  assert(!scrubbed.includes('ghp_1234567890'), 'Must redact ghp_ token pattern');
  assert(scrubbed.includes('[REDACTED_TOKEN]'), 'Must include redaction placeholder');
  console.log('✅ GitHubAPI token scrubbing verified.');

  console.log('🎉 ALL AUTOMATED TESTS PASSED SUCCESSFULLY!');
})();
