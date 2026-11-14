# LeetToGit 🚀

<p align="center">
  <img src="icons/icon-128.png" alt="LeetToGit Logo" width="96"/>
</p>

<p align="center">
  <b>Automatically sync your solutions from LeetCode, GeeksforGeeks, Codeforces, HackerRank, CodeChef, AtCoder, HackerEarth, NeetCode, and InterviewBit directly to your personal GitHub repository – with zero privacy risk.</b>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci" target="_blank">
    <img src="https://img.shields.io/badge/Chrome_Web_Store-Add_to_Chrome-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Add to Chrome" />
  </a>
  <a href="https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci" target="_blank">
    <img src="https://img.shields.io/chrome-web-store/v/hbahleecmmifncfpheljgegdiolnnmci?style=for-the-badge&logo=googlechrome&logoColor=white&label=Version" alt="Chrome Web Store Version" />
  </a>
  <a href="https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci" target="_blank">
    <img src="https://img.shields.io/chrome-web-store/users/hbahleecmmifncfpheljgegdiolnnmci?style=for-the-badge&logo=googlechrome&logoColor=white&label=Active%20Users" alt="Active Users" />
  </a>
  <img src="https://img.shields.io/badge/Manifest-V3-orange?style=for-the-badge" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/License-MIT-success?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci">
    📦 <b>Install LeetToGit from Chrome Web Store (1-Click Install) ↗</b>
  </a>
</p>

---

## 📖 About LeetToGit

**LeetToGit** is a modern, privacy-first Manifest V3 Chrome extension designed to automatically sync your accepted coding solutions from top competitive programming and technical interview platforms directly to your personal GitHub repository.

Building a consistent, public portfolio of your problem-solving journey shouldn't require manual copying and pasting. LeetToGit bridges the gap between practice platforms and your GitHub profile with zero friction, zero tracking, and zero backend servers.

### 💡 Why LeetToGit?

- 🔒 **100% Client-Side Privacy**: Unlike legacy tools that route your sensitive GitHub tokens through third-party Heroku or Gatekeeper proxy servers, LeetToGit communicates directly from your browser to `api.github.com`. Your token never leaves your device.
- 🔁 **Automatic Conflict Recovery**: Submitting multiple problems in quick succession often causes Git 409 conflict errors. LeetToGit's serial upload queue automatically re-fetches the latest branch SHA and retries until your commit is cleanly merged.
- 📁 **Clean Portfolio Architecture**: Every solution is neatly organized with Shields.io badges, problem difficulty, category tags, runtime stats, and multi-language support (C++, Python, Java, etc. coexist in the same problem folder).
- 📊 **Insightful Progress Tracking**: Includes a full 30-day contribution heatmap, streak counter, platform distribution charts, and topic analysis directly in the extension popup and analytics dashboard.

---

## ✨ Features

- 🌐 **9 Major Platforms Supported:**
  - 🟡 **LeetCode** (`leetcode.com`) – full testsuite verification (isolated from sample runs)
  - 🟢 **GeeksforGeeks** (`geeksforgeeks.org`) – practice & contest problems
  - 🔴 **Codeforces** (`codeforces.com`) – problemset & contest submissions
  - 🟢 **HackerRank** (`hackerrank.com`) – challenges & interview prep kits
  - 🟤 **CodeChef** (`codechef.com`) – practice problems & contest contests
  - ⚪ **AtCoder** (`atcoder.jp`) – tasks & beginner/regular contests
  - 🔵 **HackerEarth** (`hackerearth.com`) – practice challenges
  - 🟢 **NeetCode** (`neetcode.io`) – Roadmap & NeetCode 150/75 problems
  - 🟣 **InterviewBit** (`interviewbit.com`) – programming & interview questions
- 📊 **30-Day Activity Heatmap & Streaks:**
  - Interactive GitHub-style **30-day contribution heatmap** with 5 activity density levels.
  - Live **Current Streak** and **Longest Streak** calculation with active milestone fire badges (`🔥`).
  - 30-day velocity metric and daily solve pacing.
- 🧠 **Deep Analytics & Insights:**
  - **Platform Distribution:** Proportional share across all 9 competitive platforms.
  - **Difficulty Breakdown:** Easy / Medium / Hard distribution.
  - **Top DSA Topics:** Auto-extracted tags (Arrays, Dynamic Programming, Graphs, Trees, etc.).
  - **Languages Used:** C++, Python, Java, JavaScript, TypeScript, Go, Rust, and more.
- 🔒 **Zero-Backend Guarantee:** 100% client-side architecture. Your GitHub token stays on your device in local storage and only communicates directly with `api.github.com`. No third-party proxy servers, no telemetry, no leaks.
- 🔁 **Serial Queue with 409 Conflict Resolution:** Prevents Git tree conflicts and race conditions when submitting multiple solutions rapidly. Automatic SHA re-fetch and retry.
- 📁 **Multi-Language Solution Coexistence:** Multiple languages for the same problem coexist cleanly (e.g. `two-sum.py`, `two-sum.cpp`, `two-sum.java`).
- ⚡ **Context-Aware Manual Sync:** Detects which of the 9 platforms you are currently viewing and enables an instant one-click sync directly from your editor.
- 🎨 **Configurable Directory Layouts:**
  - **Platform-First:** `{Platform}/{Difficulty}/{number}-{slug}/{slug}.{ext}`
  - **Default:** `{number}-{slug}/{slug}.{ext}`
  - **By Difficulty:** `{difficulty}/{number}-{slug}/{slug}.{ext}`
  - **By Topic:** `{topic}/{number}-{slug}/{slug}.{ext}`
  - **Flat:** `{number}-{slug}.{ext}`
- 📝 **Automatic Problem READMEs:** Auto-generates clean Markdown documentation with Shields.io badges, problem links, topic tags, and full problem descriptions.
- ⚙️ **Per-Platform Toggles:** Toggle auto-sync on or off independently for any of the 9 platforms in Settings.

---

## 🛠️ Installation

### 🌐 Option 1: Chrome Web Store (Recommended - 1 Click)

The quickest and easiest way to use LeetToGit is directly from the official Chrome Web Store:

<p align="left">
  <a href="https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci" target="_blank">
    <img src="https://img.shields.io/badge/Chrome_Web_Store-Install_Now-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install from Chrome Web Store" />
  </a>
</p>

👉 **[Download & Add to Chrome on Chrome Web Store ↗](https://chromewebstore.google.com/detail/leettogit-multi-platform/hbahleecmmifncfpheljgegdiolnnmci)**

Works seamlessly on Google Chrome, Brave, Arc, Microsoft Edge, and all Chromium browsers.

---

### 💻 Option 2: Developer Mode (Load Unpacked from Source)

1. Open Google Chrome (or any Chromium browser like Brave, Edge).
2. Navigate to `chrome://extensions/`.
3. Toggle on **Developer mode** in the top right corner.
4. Click **Load unpacked** in the top left corner.
5. Select the project folder.
6. Click the extension puzzle icon in Chrome and pin **LeetToGit** to your toolbar!

---

## 🔑 Quick Setup (30 seconds)

1. Click the **LeetToGit** icon in your toolbar.
2. Under "Connect with GitHub", click **Generate token on GitHub ↗** (or visit [GitHub Token Settings](https://github.com/settings/tokens/new?description=LeetToGit&scopes=repo)).
3. Ensure the **`repo`** scope is checked and generate your token.
4. Paste your token into LeetToGit and click **Verify & Connect**.
5. Select an existing repository from the dropdown, or choose "Create New" to have LeetToGit create a private repository (e.g., `coding-solutions`).
6. Done! 🎉 Now solve problems on any supported platform – your code syncs automatically upon acceptance.

---

## 🛡️ Privacy & Security Comparison

| Feature | LeetHub v2 | LeetToGit (This Extension) |
|---|---|---|
| **Supported Platforms** | Only LeetCode (1 platform) | **9 Platforms** (LeetCode, GFG, Codeforces, HackerRank, CodeChef, AtCoder, HackerEarth, NeetCode, InterviewBit) |
| **Authentication Flow** | Routes OAuth through 3rd-party proxy (Heroku/Gatekeeper) | **Direct Client-to-GitHub** via Personal Access Token |
| **Data Logging Risk** | High (3rd-party proxy can log tokens) | **Zero** (no backend servers exist) |
| **30-Day Activity & Streaks** | ❌ No | ✅ Interactive 30-day heatmap & streak tracking |
| **Git 409 Conflict Recovery** | ❌ Fails / stuck spinner | ✅ Automatic SHA re-fetch & retry |
| **Multi-Language Solutions** | ⚠️ Overwrites previous file | ✅ Multi-language files coexist cleanly |
| **False-Positive Run Prevention** | ❌ Pushes on sample run | ✅ Strict isolation of submit vs run |
| **Service Worker Lifetime** | ⚠️ Suspends & drops sync | ✅ Persistent queue in `chrome.storage` |
| **Telemetry / Analytics** | May include analytics | **Zero telemetry, zero tracking** |

---

## 📂 Project Structure

```
LeetToGit/
├── manifest.json            # Manifest V3 configuration (9 platforms)
├── service-worker.js        # Background coordinator, origin validation, queue runner
├── popup/
│   ├── popup.html           # Compact popup UI (Setup, Repo, Dashboard, Queue, History, Settings)
│   ├── popup.css            # Pixel-perfect 400px dark mode UI, 9-platform matrix
│   ├── popup.js             # UI controller, GitHub API client, quick sync
│   ├── insights.html        # Dedicated full-page 30-Day Insights & Analytics dashboard
│   ├── insights.css         # Full-page responsive analytics styling & heatmap grid
│   └── insights.js          # Analytics engine, streaks, velocity, and solutions table
├── content/
│   ├── leetcode.js          # DOM observer for leetcode.com (robust submit detection)
│   ├── geeksforgeeks.js     # DOM observer for geeksforgeeks.org
│   ├── codeforces.js        # DOM observer for codeforces.com
│   ├── hackerrank.js        # DOM observer for hackerrank.com
│   ├── codechef.js          # DOM observer for codechef.com
│   ├── atcoder.js           # DOM observer for atcoder.jp
│   ├── hackerearth.js       # DOM observer for hackerearth.com
│   ├── neetcode.js          # DOM observer for neetcode.io
│   └── interviewbit.js      # DOM observer for interviewbit.com
├── lib/
│   ├── constants.js         # Platform metadata, 9 platforms, default configs
│   ├── utils.js             # Base64, streak calculations, 30-day keys, pathing
│   ├── github-api.js        # Zero-backend GitHub REST client
│   └── upload-queue.js      # Persistent serial queue with 30-day stats tracking
├── icons/
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── privacy-policy.md        # Complete privacy policy
├── CHROMEWEBSTORE.md        # Chrome Web Store submission metadata & checklist
└── README.md                # Project documentation
```

---

## 📄 License

MIT License – free for personal and open source use.