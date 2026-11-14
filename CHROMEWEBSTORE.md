# Chrome Web Store Listing: LeetToGit

*Single Source of Truth for Chrome Web Store Developer Dashboard*

## 📋 1. Listing Metadata (Copy & Paste)

- **Extension Name:** `LeetToGit - Multi-Platform Coding to GitHub` (43 chars)
- **Store URL:** `https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci`
- **Extension ID:** `hbahleecmmifncfpheljgegdiolnnmci`
- **Version:** `1.1.1`
- **Summary / Short Description:** `Automatically sync accepted coding solutions from competitive programming platforms directly to your personal GitHub repository.` (128 chars – strictly under the 132 character limit)
- **Category:** `Developer Tools`
- **Primary Language:** `English`

---

## 📝 2. Detailed Store Description

Automatically push your accepted coding solutions from competitive programming and technical interview platforms directly to your personal GitHub repository – with 100% privacy and zero intermediary servers.

LeetToGit streamlines your daily coding workflow by committing your code, runtime statistics, and formatted problem documentation straight to GitHub as soon as your solution passes all test cases.

### 🚀 Key Features:
- 🌐 **Multi-Platform Integration:** Seamlessly detects accepted submissions across your favorite competitive programming and interview preparation websites.
- 📊 **30-Day Activity Heatmap & Streak Tracking:** Interactive GitHub-style contribution heatmap, live streak counter (current & longest), velocity, and daily pacing.
- 🧠 **Deep Analytics & Insights:** Real-time difficulty breakdown (Easy, Medium, Hard), topic distribution, and overall solution statistics.
- 🔒 **Zero Backend Architecture:** Operates entirely inside your browser. Your GitHub Personal Access Token is saved in local browser sandbox storage and communicates directly with the official GitHub API.
- 🎯 **Resilient Upload Queue:** Built-in serial queue handles rate limits and offline network disconnections, automatically retrying commits once back online.
- 📁 **Multi-Language Coexistence:** Solutions solved in different languages (C++, Python, Java, JavaScript, etc.) coexist cleanly within the same problem folder without overwriting each other.
- 📝 **Automatic Problem Documentation:** Generates clean markdown READMEs containing problem descriptions, topic tags, difficulty badges, and problem links.
- ⚡ **Context-Aware Manual Sync:** Quick one-click sync button available from the popup when viewing an active problem.
- 🛠️ **Flexible Directory Organization:** Organize repository folders by platform, difficulty level, topic category, or flat hierarchy.
- ⚙️ **Granular Settings:** Toggle synchronization on or off for individual platforms with customizable commit message templates.

### 🏁 Quick Setup Guide:
1. Install LeetToGit.
2. Click the extension icon and provide a GitHub Personal Access Token (classic or fine-grained) with `repo` permissions.
3. Select your repository or create a new one in 1 click.
4. Solve problems – your accepted solutions sync to your GitHub profile automatically!

---

## 🛡️ 3. Permissions Justification (Developer Dashboard Form)

Review teams require a specific, plain-English justification for each permission:

| Permission / Host | Dashboard Justification (Copy & Paste) |
|---|---|
| `storage` | Required to store the user's GitHub Personal Access Token, repository selection, settings toggles, and local problem statistics directly in the browser's local sandbox storage (`chrome.storage.local`). |
| `alarms` | Required to schedule periodic checks for the local upload queue so that submissions queued during network interruptions are automatically retried in the background. |
| `activeTab` | Required to inspect the active tab URL to detect the active coding platform and enable the context-aware "Manual Sync" feature when the user opens the popup. |
| `https://leetcode.com/*`, `https://*.leetcode.com/*` | Required to inject the content script to detect accepted LeetCode submissions and scrape problem details and code. |
| `https://*.geeksforgeeks.org/*` | Required to inject the content script to detect passed test cases on GeeksforGeeks and read editor code. |
| `https://codeforces.com/*`, `https://*.codeforces.com/*`, `https://codeforces.net/*`, `https://*.codeforces.net/*` | Required to inject content script to detect accepted Codeforces submissions and fetch problem code. |
| `https://*.hackerrank.com/*` | Required to inject content script to detect passed HackerRank challenge submissions. |
| `https://*.codechef.com/*` | Required to inject content script to detect accepted CodeChef problem submissions. |
| `https://atcoder.jp/*` | Required to inject content script to detect accepted AtCoder contest and task submissions. |
| `https://*.hackerearth.com/*` | Required to inject content script to detect accepted HackerEarth practice challenges. |
| `https://neetcode.io/*` | Required to inject content script to detect accepted NeetCode problems and fetch code. |
| `https://*.interviewbit.com/*` | Required to inject content script to detect accepted InterviewBit solutions. |
| `https://api.github.com/*` | Required to make direct REST API requests to GitHub to create/update repository files and problem READMEs without third-party proxies. |

---

## 🔒 4. Privacy & Data Use Declarations

Fill out the **Privacy practices** tab in the Chrome Developer Dashboard as follows:

1. **Single Purpose Description:**
   > Synchronize accepted coding submissions from 9 competitive programming platforms directly to the user's personal GitHub repository with zero intermediary servers.
2. **Permission Justification:**
   Check the box certifying that you adhere to the **Limited Use Policy**.
3. **Data Collection Questions:**
   - *Do you collect personally identifiable information (PII)?* **No**
   - *Do you collect health information?* **No**
   - *Do you collect financial and payment information?* **No**
   - *Do you collect authentication information?*
     - If asked about GitHub tokens: Declare that authentication tokens (GitHub PAT) are stored strictly locally in client-side storage (`chrome.storage.local`) and transmitted only to the official GitHub API (`api.github.com`).
   - *Do you collect personal communications?* **No**
   - *Do you collect location?* **No**
   - *Do you collect web history?* **No**
   - *Do you collect user activity?* **No**
   - *Do you collect website content?* **Yes** (Code submissions & problem metadata on the 9 explicitly declared host domains only, solely to commit to the user's chosen GitHub repository).
4. **Certification Checkboxes:**
   - [x] I do not sell or transfer user data to third parties.
   - [x] I do not use or transfer user data for purposes unrelated to the extension's core functionality.
   - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.
5. **Privacy Policy URL:**
   - Host `privacy-policy.md` on GitHub Pages, GitHub repository raw/rendered URL, or your personal website (e.g. `https://rehan.hindimea.com/privacy-policy` or GitHub repo link).

---

## 🎨 5. Store Graphics Checklist

- **Store Icon:** 128×128 PNG (Ready at `icons/icon-128.png`).
- **Screenshots:** (Minimum 1 required, 1280×800 or 640×400 pixels):
  - **Screenshot 1:** Popup Dashboard showing GitHub connection, streak counter, and 30-day heatmap.
  - **Screenshot 2:** Analytics & Insights view showing 9-platform breakdown and DSA topic distribution.
  - **Screenshot 3:** Settings view showing the 9 official platform logos and directory layout options.
- **Small Promo Tile (Optional):** 440×280 PNG.

---

## 📦 6. Packaging & Release Verification

The production distribution archive is generated using `node package-extension.js`:

- **Package File:** `LeetToGit-v1.1.1.zip`
- **Size:** ~469 KB (Excludes 59.5 MB diagnostic videos, test suites, and internal docs)
- **Manifest:** Manifest V3 compliant (`manifest_version: 3`)
- **Root Files:** `manifest.json`, `service-worker.js`, `popup/`, `content/`, `lib/`, `icons/`, `Plateform Logos/`

To re-package at any time:
```powershell
node package-extension.js
```

---

## 🚀 7. Step-by-Step Submission Instructions

1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Click on the **LeetToGit** extension item.
3. In the left navigation, click **Package** and upload the new package `LeetToGit-v1.1.1.zip` (located at `c:\Users\Lenovo\Downloads\LeetToGit\LeetToGit-v1.1.1.zip`).
4. In the left navigation, click **Store listing** and paste the updated, clean Detailed Description from Section 2 (which eliminates all keyword spamming / Yellow Argon flags).
5. In the left navigation, click **Privacy practices**, verify the justifications, and tick the 3 certification checkboxes at the bottom.
6. Click **Save draft** and then **Submit for review**.

---

## 📜 8. Version History

- **v1.1.0 (September 2026):**
  - Integrated official high-resolution platform logos from `Plateform Logos` across Settings, Dashboard Platform Matrix, Recent Activity, and Full History/Insights.
  - Added developer attribution to Rehan (`https://rehan.hindimea.com/`) and community links to AI Community (`https://news.glyiq.com/`).
  - Shortened manifest description to 119 characters to strictly satisfy Chrome Web Store's 132-character limit.
  - Added automated build & packaging pipeline (`package-extension.js`) producing clean 469 KB submission archive (excluding heavy diagnostic files).
  - Expanded platform support to 9 platforms (LeetCode, GFG, Codeforces, HackerRank, CodeChef, AtCoder, HackerEarth, NeetCode, InterviewBit).
  - Added GitHub-style 30-day contribution heatmap and streak tracking.
- **v1.0.0 (September 2026):**
  - Initial release with LeetCode and GeeksforGeeks support.