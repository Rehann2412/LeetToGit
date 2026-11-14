# Privacy Policy for LeetToGit

*Last updated: September 13, 2026*

**LeetToGit** is a privacy-first browser extension designed to automatically sync your accepted coding solutions from LeetCode, GeeksforGeeks, Codeforces, HackerRank, CodeChef, AtCoder, HackerEarth, NeetCode, and InterviewBit to your personal GitHub repository.

## 1. Zero Backend Architecture (Our Core Privacy Principle)

Unlike legacy sync extensions that route authorization codes and access tokens through third-party proxy servers (such as Heroku "gatekeeper" apps), **LeetToGit operates with strictly zero intermediary servers**:

- All network requests originate directly from your browser.
- The only remote API endpoint contacted by this extension is GitHub's official REST API (`https://api.github.com`).
- No proxy server, backend database, or serverless function ever receives or handles your data.

## 2. What Data We Collect

**We collect zero personal data, analytics, or telemetry.**

- **No Analytics / Telemetry:** We do not track page views, button clicks, usage counts, IP addresses, or browser footprints.
- **No Third-Party SDKs:** No Google Analytics, Mixpanel, Sentry, or advertising libraries are embedded.
- **No Browsing History:** We do not inspect, log, or track your browsing activity outside of detecting code submissions on the 9 supported coding platforms.

## 3. How Credentials & Data Are Stored

- **GitHub Personal Access Token (PAT):** When you provide your GitHub token, it is saved exclusively in your browser's local sandbox storage (`chrome.storage.local`). It never leaves your device except in standard `Authorization: Bearer <token>` headers sent directly to `api.github.com`.
- **Submission History, Heatmap & Statistics:** Your problem counts, daily activity timestamps, and local solution history are stored strictly within `chrome.storage.local` on your device.
- **Data Deletion:** You can completely wipe your token, repository configuration, and history at any time by clicking the "Disconnect GitHub Account" button in the extension's Settings tab, or by uninstalling the extension.

## 4. Permissions & Justification

| Permission | Purpose |
|---|---|
| `storage` | Stores your Personal Access Token, target repository settings, platform toggles, and local 30-day statistics locally on your device. |
| `alarms` | Periodically resumes background retry queue processing in case of temporary network disconnections. |
| `activeTab` | Reads the active tab URL to identify when you are on a supported problem page and enable the context-aware "Manual Sync" button. |
| Host: `https://leetcode.com/*` | Injects the content script to detect accepted submissions and retrieve problem descriptions. |
| Host: `https://*.geeksforgeeks.org/*` | Injects the content script to detect accepted GFG submissions and retrieve code from the editor. |
| Host: `https://codeforces.com/*`, `https://*.codeforces.com/*` | Injects content script to detect accepted Codeforces submissions. |
| Host: `https://*.hackerrank.com/*` | Injects content script to detect accepted HackerRank submissions. |
| Host: `https://*.codechef.com/*` | Injects content script to detect accepted CodeChef submissions. |
| Host: `https://atcoder.jp/*` | Injects content script to detect accepted AtCoder submissions. |
| Host: `https://*.hackerearth.com/*` | Injects content script to detect accepted HackerEarth submissions. |
| Host: `https://neetcode.io/*` | Injects content script to detect accepted NeetCode submissions. |
| Host: `https://*.interviewbit.com/*` | Injects content script to detect accepted InterviewBit submissions. |
| Host: `https://api.github.com/*` | Enables direct Git commits and file operations to your personal GitHub repository. |

## 5. Third-Party Services

The only third-party service interacted with is:
- **GitHub API** ([GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement))

## 6. Open Source Transparency

The complete source code of LeetToGit is open, readable, and auditable. Anyone can inspect `manifest.json`, `service-worker.js`, and the content scripts to verify that zero external network connections occur.

## 7. Contact & Inquiries

For questions or security audits regarding this privacy policy, open an issue on our GitHub repository or contact the project maintainers.