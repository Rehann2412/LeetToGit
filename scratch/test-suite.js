/**
 * Automated Verification Suite for LeetToGit Multi-Platform & Analytics Engine
 */

const assert = require('assert');
const fs = require('fs');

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
require('../lib/upload-queue.js');

const { CONSTANTS, UTILS, UploadQueue } = global;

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
  const path = require('path');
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
// Today solved 2
mockDaily[todayKey] = 2;
// Yesterday solved 3
const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayKey = UTILS.formatDateKey(yesterday.getTime());
mockDaily[yesterdayKey] = 3;
// Day before yesterday solved 1
const dayBefore = new Date();
dayBefore.setDate(dayBefore.getDate() - 2);
const dayBeforeKey = UTILS.formatDateKey(dayBefore.getTime());
mockDaily[dayBeforeKey] = 1;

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

console.log('--- Test 5: Verify UploadQueue Stats Tracking ---');
(async function () {
  const uq = new UploadQueue();
  const initialStats = await uq.getStats();
  assert(initialStats.platforms, 'Stats must include platforms object');
  expectedPlatforms.forEach(p => {
    assert(typeof initialStats.platforms[p] === 'number', `platforms.${p} must be a number`);
  });

  // Simulate updating stats for Codeforces submission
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
  console.log('🎉 ALL AUTOMATED TESTS PASSED SUCCESSFULLY!');
})();
