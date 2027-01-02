<p align="center">
  English · <a href="./README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://cybergems.org/apps/cyberlauncher/">
    <img src="https://cybergems.org/banners/cyberlauncher.png" alt="Find and launch anything on your PC" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/CyberGems/CyberLauncher/releases/latest"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCyberGems%2FCyberLauncher%2Fmain%2Fpackage.json&query=%24.version&prefix=%20Download%20v&suffix=%20&style=for-the-badge&label=&labelColor=0891B2&color=0891B2" alt="Download Latest Release" /><img src="https://img.shields.io/badge/Windows_10%2F11_(64--bit)-2563EB?style=for-the-badge" alt="Windows 10/11 (64-bit)" /></a>
  &nbsp;<a href="https://github.com/CyberGems/CyberLauncher/releases"><img src="https://img.shields.io/badge/All_releases-30363D?style=for-the-badge&logo=github&logoColor=white" alt="All Releases" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-GPL--3.0-1F2428.svg?style=flat-square&color=334155" alt="License" />&nbsp;
  <img src="https://img.shields.io/badge/Platform-Windows_10%2F11-1F2428.svg?style=flat-square&color=334155" alt="Platform" />&nbsp;
  <img src="https://img.shields.io/badge/Electron-42-1F2428.svg?style=flat-square&logo=electron&logoColor=white&color=334155" alt="Electron" />&nbsp;
  <a href="https://github.com/CyberGems/CyberLauncher/wiki"><img src="https://img.shields.io/badge/Wiki-Documentation-1F2428?style=flat-square&logo=gitbook&logoColor=white&color=334155" alt="Wiki" /></a>&nbsp;
  <a href="https://github.com/CyberGems/CyberLauncher/releases"><img src="https://img.shields.io/badge/Changelog-475569?style=flat-square" alt="Changelog" /></a>
</p>

---

<div align="center">

### Shortcuts, files, commands and a real terminal one hotkey away, with system stats alongside.

</div>

<p align="center">
  <a href="https://cybergems.org/apps/cyberlauncher/">
    <img src="https://cybergems.org/featured/cyberlauncher-en.webp" alt="CyberLauncher featured desktop preview" width="840" />
  </a>
</p>

---

## 📑 Table of Contents

- [👋 Introduction](#-introduction)
- [🖼️ Screenshots](#️-screenshots)
- [🚀 Why CyberLauncher?](#-why-cyberlauncher)
- [✨ Key Features](#-key-features)
- [⬇️ Installation](#️-installation)
- [🧭 Using the App](#-using-the-app)
- [🛠️ Tech Stack & Architecture](#️-tech-stack--architecture)
- [⌨️ Keyboard Shortcuts](#️-keyboard-shortcuts)
- [⭐ Give CyberLauncher a Star](#-give-cyberlauncher-a-star)
- [❤️ Donate](#️-donate)
- [📄 License](#-license)
- [❓ FAQ](#-faq)
- [🔗 See also](#-see-also)

<details>
<summary><strong>🔗 Related links (outside this README)</strong></summary>

- 🌐 [CyberLauncher on the web](https://cybergems.org/apps/cyberlauncher/) — overview, download and SmartScreen guide
- 📚 [Documentation & FAQ — Wiki](https://github.com/CyberGems/CyberLauncher/wiki) — troubleshooting and deep-dives
- 💾 [Releases](https://github.com/CyberGems/CyberLauncher/releases) — installers, portable builds and changelog
- 🟣 [CyberGems suite](https://github.com/CyberGems) — all open-source apps

</details>

---

## 👋 Introduction

The Start menu was never built to find things: it searches a subset of your apps, ignores your files and buries everything three clicks deep. CyberLauncher opens full-screen on a hotkey and searches apps, shortcuts, Microsoft Store apps and files across every drive as you type. Press `Ctrl+J` and the same panel becomes a real PowerShell or CMD session; schedule launches and commands with countdown alerts; keep RAM and disk in the top bar, check every drive's free space in the Storage HUD, and let CyberBot narrate what is happening from the corner. Portable mode, per-app shortcuts and automatic configuration backups round it out. Built with **Electron + React + TypeScript**.

*Free and open source (GPL-3.0-only): no ads, no tracking, no telemetry and no analytics SDK. Just enjoy it.*


- **Privacy:** see [PRIVACY.md](PRIVACY.md). CyberLauncher does not send your data anywhere by itself. The only automatic connections are listed there, and none of them carries personal data.

> 🌐 The interface supports multiple languages. See [Languages and localization](https://github.com/CyberGems/CyberLauncher/wiki/Languages-and-Localization) for the current list and how to switch.

---

## 🖼️ Screenshots

![CyberLauncher full-screen workspace showing categories, favorites bar, shortcut grid, most used and recent panels, system telemetry, and CyberBot](docs/screenshots/main-en.png)

*Full-screen workspace with color-coded categories, quick-access dock, usage rankings, system gauges, and CyberBot.*

![CyberLauncher embedded Cyber Terminal running PowerShell commands and tests inside the launcher workspace](docs/screenshots/terminal-en.png)

*Integrated Cyber Terminal (`Ctrl+J`) with persistent PowerShell/CMD sessions inside the launcher.*

![CyberLauncher Settings panel with searchable tabs for General, Appearance, System, CyberBot Assistant, Backup and Indexer](docs/screenshots/settings-general-en.png)

*Searchable Settings (`Ctrl+,`) with per-tab sections for language, shortcuts, appearance, system, CyberBot Assistant, backup and indexer.*

See the full screenshot gallery on [cybergems.org](https://cybergems.org/apps/cyberlauncher#screenshots).

---

## 🚀 Why CyberLauncher?

CyberLauncher streamlines app launching from the ground up: **type to search, hotkey to summon, click to launch**. No more digging through nested folders or scrolling through cluttered menus.

| Need | Solution |
|---|---|
| Rapid app launching | Full-screen, keyboard-driven launcher with instant fuzzy search |
| Find anything on your PC | Hybrid indexing engine: Everything-grade file search across all drives |
| Stay organized | Color-coded categories, favorites bar, drag-to-reorder, taskbar pins |
| Launch from anywhere | Global hotkey, hot corners, per-app custom shortcuts |
| Track your workflow | Execution history, scheduled launches, console command runner |
| Keep an eye on the PC | RAM and disk in the top bar, the System HUD for processor and uptime details, a Storage HUD for every drive, and a power hub for shutdown, restart, sleep or lock |
| Make it yours | Background images, gradients, glass effects, opacity, card scale, and Default/Gray/Light surfaces |

---

## ✨ Key Features

### 🔍 Launch & Search
- **Instant Launch**: Open any app, folder, file/document, shortcut (.lnk), script, or URL with a single click or Enter
- **Fuzzy Search**: Start typing to instantly filter your shortcut library (`All Items` or active category, no exact match needed)
- **Command Palette**: Press `Ctrl+K` for instant launcher command execution and quick navigation
- **System-Wide File Search**: Hybrid indexing engine finds files, folders, and programs across all drives
- **Microsoft Store Apps**: Natively scan, import (with per-session category selection), and launch Store apps (UWP and MSIX) via AUMID
- **Cyber Terminal**: Open a persistent, interactive PowerShell or CMD session in the panel with `Ctrl+J`, the top-bar terminal button, or `More options (⋯) → Cyber Terminal`. Type at the real shell prompt, use native history and interactive programs, and switch shells from the toolbar.

### 📂 Organization
- **Quick Setup**: Pick English, Spanish, German, French, Italian, or Portuguese (Brazil) with 5 starter categories, 5 default favorites, 5 essential Windows taskbar shortcuts, and optional CyberBot setup
- **Custom Categories**: Organize shortcuts into color-coded categories under `All Items`, with inline editing and automatic hiding of `Uncategorized` when empty
- **Collapsible Sidebar**: Collapse the category sidebar to a compact 52px icon rail with `Alt+B` or the rail chevron
- **Favorites & Drag-to-Reorder**: Pin frequent shortcuts under a collapsible Favorites header with fluid live drag & drop reordering
- **Taskbar**: Customizable bottom bar with pinned shortcuts for instant access
- **Resizable Panels**: Drag to resize the category sidebar and most-used/recent panel

### 🎯 Activation
- **Global Shortcut**: Show/hide with a customizable keyboard shortcut (default: `Alt+Shift+L`)
- **Hot Corners (Display-Aware)**: Activate the launcher by moving your cursor to any screen corner. Includes smart full-screen suppression: automatically ignores triggers on displays playing full-screen videos or games, while other monitors continue responding normally.
- **Multi-Monitor Support**: Choose which display CyberLauncher appears on (including "Follow cursor")
- **Smart Auto-Hide**: Hides on shortcut launch, with optional hide-on-blur in Settings (disabled by default)

### 🤖 CyberBot Assistant
- **Interactive Quick Command Prompt**: Click the built-in CyberBot in CyberLauncher to open its command bubble.
- **Shared file search**: Both CyberBot bubbles search saved shortcuts and indexed file and folder names. Open a result directly or choose **View all results** to continue in the main search with the same query. The preview shows up to six system results and respects your Indexer settings.
- **Floating shortcut search**: Open or hide floating CyberBot from the tray or with `Alt+Shift+B` by default. In Settings, you can enable it independently and customize its shortcut. Switching between CyberLauncher and the widget hides the other surface first.
- **Shared refined avatar**: A layered design with subtle reflections and focus/scan hover reactions appears in the launcher and floating desktop notices.
- **Typed messages**: Conversations, launch comments, and tips appear progressively, with the chest equalizer active while writing. System notices and scheduled-task countdowns display their full text immediately.
- **Personalize the experience**: Enter your name directly in the quick setup or its bubble, choose a starting corner, drag it, set an interaction level and schedule quiet hours. Settings lets you reopen an empty-name invitation.
- **Calmer and persistent presence**: Stays visible on the main panel during routine idle with facial expressions, status screens, and peaceful naps. CyberBot retires after speaking in dialogs or the terminal and returns after a short delay when they close.
- **Optional companion**: Toggle CyberBot Assistant on or off during the quick setup, in Settings, or from its quick command action. A visible bot gives a short farewell, and alternative banners can show notices in its place.

### 📊 System & Monitoring
- **System Monitor**: Real-time RAM and disk usage in the top bar, with processor, core count and uptime details in the System HUD
- **System Power Hub**: Fast access to Shutdown, Restart, Sleep, Sign out, and Lock with a confirmation modal that applies the action immediately or after a chosen delay
- **Storage HUD**: View free space and status of all system drives
- **Execution Scheduler**: Schedule shortcut launches (with inline shortcut search) or console commands with standalone desktop alert countdowns
- **Execution History**: Track and reopen everything you've launched, with clear-history option
- **Portable Auto-Backups**: Automated recurring JSON backups that embed custom local icons and wallpapers, with custom destination folder and flexible retention policies (default: 3; options: 1, 3, 5, or 7 copies)

### 🎨 Customization
- **Theming**: Preset or custom background images, gradients, glass intensity, and opacity controls. Three interface surfaces (Default, Gray, Light) apply instantly to the launcher and the tray menus, with a customizable accent tint that stays independent from the surface. CyberBot keeps its own design in every surface.
- **Card Scale**: Adjust grid card size to view more or fewer shortcuts without scrolling
- **Six-language UI & Text Menu**: English, Spanish, German, French, Italian, and Portuguese (Brazil), with an instant language switcher and custom themed right-click context menus across all editable text fields
- **Verification scope**: Automated catalog, locale, backup, native-window payload and installer checks pass. Six-locale audits covered layout and secondary surfaces, including text-field menus, native windows, backups, terminal and updates. Native-speaker review remains pending. See the [integrated audit](docs/i18n-migration-plan.md#stage-8-native-queue-and-secondary-surfaces).
- **Language and backups**: The saved language survives restart and backup restoration. Switching languages preserves custom app/category names, IDs and references; legacy English/Spanish backups remain supported.

### ⚡ Power User
- **Portable Mode**: Run CyberLauncher without installation, storing configuration beside the executable
- **Run as Administrator**: Per-shortcut option to request elevated privileges on launch
- **Per-Shortcut Global Hotkeys**: Assign custom hotkeys to launch any shortcut from anywhere
- **Missing Target Recovery**: Detects moved or deleted targets and lets you locate a new file or remove the broken shortcut cleanly
- **Drag & Drop from Explorer**: Drag applications, folders, or files directly into the launcher to create instant shortcuts
- **Updates**: One panel previews release notes, tracks downloads, and lets you choose when to restart and install. Open a pending update with `Ctrl+U`.
- **Export / Import**: Backup and restore your entire configuration as JSON
- **Single Instance**: Only one instance runs at a time; second launches focus the existing window
- **Launch with Windows**: Optionally start minimized or visible at system boot

---

## ⬇️ Installation

### Install (Recommended)

1. Download the latest installer from [Releases](https://github.com/CyberGems/CyberLauncher/releases/latest)
2. Run the `.exe` installer and follow the setup wizard
3. Launch CyberLauncher. No other requirements needed: you do **not** need Node.js or Git

### 🛡️ Windows SmartScreen

Windows may show a SmartScreen warning the first time you run the CyberLauncher installer: this is an unsigned hobby app, so Windows hasn't built reputation for the file yet. This is expected; the source is public so you can inspect exactly what it does.

To continue:

<details>
<summary><strong>See how to run the installer (step by step)</strong></summary>

Windows shows this warning for any installer without a paid code-signing certificate; it does not mean the file is unsafe. Do <strong>not</strong> click "Don't run":

1. Run the `CyberLauncher-Setup.exe` installer. Windows may show the blue "Windows protected your PC" dialog.

![Windows SmartScreen warning](https://cybergems.org/branding/smartscreen-warning.svg)

2. Click the small **More info** link. The expanded dialog shows your installer: `CyberLauncher-Setup.exe`.

![SmartScreen dialog after More info](https://cybergems.org/branding/smartscreen-runanyway.svg)

3. Click **Run anyway**. The installer starts normally.

You can verify the file independently: compare the SHA with the GitHub release, scan it on VirusTotal, or build from source. More details: [SmartScreen guide on the website](https://cybergems.org/download#smartscreen).

</details>

---

## 🧭 Using the App

CyberLauncher stays out of the way until you press `Alt+Shift+L`.

1. Press `Alt+Shift+L` from anywhere and just start typing: `chr` finds Chrome even if you misspell it.
2. Press **Enter** to launch the highlighted result.
3. Open **Cyber Terminal** with `Ctrl+J` when you need a command instead of a shortcut.

Frequently used shortcuts rank higher automatically. Use the broom next to a shortcut field to clear its assignment. The field shows **Disabled** until you assign another shortcut. `Alt+Q` closes Cyber Terminal.

See [How Do You Use CyberLauncher?](https://github.com/CyberGems/CyberLauncher/wiki/How-Do-You-Use) for everyday examples and the full guides.

---

## 🛠️ Tech Stack & Architecture


### System Requirements

| Requirement | Minimum |
|---|---|
| **Operating system** | Windows 10 or Windows 11, 64-bit |
| **Architecture** | x64 |
| **Processor** | Dual-core 1 GHz or equivalent |
| **Memory** | 2 GB |
| **Disk space** | ~500 MB |
| **Runtime** | None (Electron bundles all dependencies) |
| **Privileges** | Standard user |

- **Platform:** Windows (primary target)
- **Framework:** Electron 42 + React 19 + TypeScript
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS 4 + Motion (Framer Motion)
- **Packaging:** electron-builder (NSIS installer and portable executable)
- **Updater:** electron-updater (GitHub releases)

```
CyberLauncher/
├── electron/
│   ├── main.ts            Electron main process (window, tray, IPC, hotspots, indexer)
│   ├── preload.ts         Context bridge (IPC API exposed to renderer)
│   ├── display-resolve.ts Multi-monitor display resolution logic
│   ├── hotspot-gesture.ts Hot-corner activation and full-screen suppression
│   ├── uwp-icon.ts        Microsoft Store icon extraction from appx manifests
│   └── updater.ts         Auto-update via electron-updater + GitHub Releases
├── scripts/
│   ├── generate-icons.mjs Icon generation pipeline (sharp)
│   └── smoke.mjs          Fast startup, settings, shortcut and tray smoke checks
├── shared/
│   ├── categories.ts      Starter categories, rename rules and language aliases
│   ├── backup.ts          Automatic backup intervals and retention
│   └── i18n/              Language registry and the six JSON catalogs
├── src/
│   ├── App.tsx            Main React application (all UI logic)
│   ├── CyberTerminal.tsx  Integrated PowerShell / CMD terminal
│   ├── UpdateNotice.tsx   In-app update panel and release notes preview
│   ├── main.tsx           React entry point
│   ├── index.css          Global styles, Tailwind, font imports
│   ├── locales.ts         shared six-language i18n facade
│   ├── components/        Settings search, onboarding, store importer, CyberBot
│   ├── AboutModal.tsx     About dialog
│   └── Tooltip.tsx        Reusable tooltip component
├── public/                Static assets & icons
├── vite.config.ts         Vite + Electron plugin configuration
└── tsconfig.json          TypeScript configuration
```

The tree is representative, not exhaustive.

### Building from Source (Developers)

Only needed if you want to work on CyberLauncher or build it yourself; regular users can skip this section.

#### Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or newer
- [Git](https://git-scm.com/)

#### Development

```bash
git clone https://github.com/CyberGems/CyberLauncher.git
cd CyberLauncher
npm install
npm run dev
```

Development environment variables and the `--start-minimized` flag are documented in [docs/development-env.md](docs/development-env.md).

#### Build for Production

```bash
npm run build:electron
```

The NSIS installer and the portable executable are written to `release/`.

#### Type check

```bash
npm run lint
```

Runs `tsc --noEmit`.

#### Checks

```bash
npm run i18n:check   # catalog parity and key usage
npm run docs:check   # relative links, catalog keys and settings tab names in docs
node scripts/smoke.mjs
```

### 🌍 Help translate

Found a wording issue or a better translation? Open a pull request against one language catalog in this repository. Change only the translated value, keep one language per pull request, and run the localization check before submitting. See the [translation guide](https://cybergems.org/translations/) or the [catalog path and check command](https://github.com/CyberGems/CyberLauncher/wiki/Languages-and-Localization).

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Alt+Shift+L` | Show/hide CyberLauncher (customizable) |
| `Alt+Shift+B` | Show/hide floating CyberBot (customizable) |
| `Ctrl+J` | Open/close Cyber Terminal |
| `Enter` | Launch selected shortcut / run the command at the terminal prompt |
| `Ctrl+C` (in terminal) | Interrupt the foreground command |
| `Alt+Q` (in terminal) | Close Cyber Terminal |
| `Alt+1` / `Alt+2` (in terminal) | Switch to PowerShell / CMD |
| `Alt+I` / `Alt+C` / `Alt+V` (in terminal) | Interrupt / copy / paste |
| `Alt+O` / `Alt+E` (in terminal) | Open current folder / external terminal |
| `Alt+L` / `Alt+R` (in terminal) | Clear screen / restart an exited session |
| `Ctrl+Shift+C` / `Ctrl+Shift+V` (in terminal) | Copy selection / paste |
| `Esc` | Close menu / clear search; in the terminal, send Escape to the shell |
| `↑` `↓` | Navigate search results |
| `←` `→` | Navigate sidebar menu |
| `Ctrl+←` / `Ctrl+→` | Cycle search filter (Mixed / Programs / Folders / Files) |
| `Tab` (in system search) | Return to normal launcher search |

---

## ⭐ Give CyberLauncher a Star

Enjoying **CyberLauncher**? Leave a ⭐ on GitHub to support development and help others find it.

<p align="center">
  <a href="https://github.com/CyberGems/CyberLauncher">
    <img src="https://cybergems.org/media/star/cyberlauncher-star-en.gif" alt="Give CyberLauncher a Star on GitHub" width="680" />
  </a>
</p>

---

## ❤️ Donate

**CyberLauncher** is 100% free and open source. If it helps you, please consider [donating](https://cybergems.org/donate) or [starring the repo on GitHub](https://github.com/CyberGems/CyberLauncher) to support continued development. [Read the full story](https://cybergems.org/about/) behind the project. Thank you! 🙏

<p align="center">
  <a href="https://github.com/sponsors/CyberGems"><img src="https://img.shields.io/badge/Sponsor-GitHub-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor CyberGems on GitHub" /></a>
</p>

<p align="center">
  <a href="https://www.paypal.com/donate/?hosted_button_id=M4PY3UPJA5Y6Q"><img src="https://img.shields.io/badge/Donate-PayPal-0070BA?style=for-the-badge&logo=paypal" alt="Donate via PayPal" /></a>
</p>

<p align="center">
  <a href="https://ko-fi.com/cybergems"><img src="https://img.shields.io/badge/Support_me_on_Ko--fi-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Support me on Ko-fi" /></a>
</p>

<p align="center">
  <a href="https://buymeacoffee.com/cybergems"><img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me a Coffee" /></a>
</p>

<div align="center">

<details>
<summary><b>Crypto donations (BTC, ETH, USDT, LTC, DOGE) — click to view addresses</b></summary>

| Asset | Address | QR |
|---|---|---|
| **<img src="public/assets/donate/btc.svg" width="18" height="18" alt="" />&nbsp;&nbsp;BTC** | <pre><code>bc1q5mxzz05nmvsheqzx7970euswta3fksxzcfzag4</code></pre> | <img src="public/assets/donate/qr-btc.png" width="90" height="90" alt="BTC QR" /> |
| **<img src="public/assets/donate/eth.svg" width="18" height="18" alt="" />&nbsp;&nbsp;ETH** | <pre><code>0x79b703Ec0f77493679Fcd280aF3b983E20c580B8</code></pre> | <img src="public/assets/donate/qr-eth.png" width="90" height="90" alt="ETH QR" /> |
| **<img src="public/assets/donate/usdt.svg" width="18" height="18" alt="" />&nbsp;&nbsp;USDT (ERC20 / BEP20)** | <pre><code>0x79b703Ec0f77493679Fcd280aF3b983E20c580B8</code></pre> | <img src="public/assets/donate/qr-eth.png" width="90" height="90" alt="USDT QR" /> |
| **<img src="public/assets/donate/usdt.svg" width="18" height="18" alt="" />&nbsp;&nbsp;USDT (TRC20)** | <pre><code>TSVbSk1HSyZ1NprCnAYiw56ECwXgH887mD</code></pre> | <img src="public/assets/donate/qr-usdt-tron.png" width="90" height="90" alt="USDT TRC20 QR" /> |
| **<img src="public/assets/donate/ltc.svg" width="18" height="18" alt="" />&nbsp;&nbsp;LTC** | <pre><code>LWGnEHgcFCE2BRkzLnsdPDD8Y8ZeDK577X</code></pre> | <img src="public/assets/donate/qr-ltc.png" width="90" height="90" alt="LTC QR" /> |
| **<img src="public/assets/donate/doge.svg" width="18" height="18" alt="" />&nbsp;&nbsp;DOGE** | <pre><code>DRJ8XKP6PiSZ2amMWDeBawkfD2Sy2WTBsy</code></pre> | <img src="public/assets/donate/qr-doge.png" width="90" height="90" alt="DOGE QR" /> |

> ⚠️ Send only the selected asset on the indicated network. Using the wrong network will result in permanent loss of funds.

</details>

</div>

---

## 📄 License

CyberLauncher is distributed under the terms of the GNU General Public License v3.0. See [LICENSE](./LICENSE) for the full license text.

This project uses AI coding assistants. See [AI disclosure](AI-DISCLOSURE.md).

Copyright (C) 2026 CyberGems

---

## ❓ FAQ

For frequently asked questions, troubleshooting guides, and detailed configuration instructions, visit the [FAQ](https://github.com/CyberGems/CyberLauncher/wiki/FAQ) or the [online documentation](https://cybergems.org/docs/cyberlauncher/FAQ).

---

<div align="center" style="background:#0D0F17; border:1px solid rgba(0,255,255,0.12); border-radius:12px; padding:28px 20px; margin-top:32px;">

### Thanks for using CyberLauncher! 🎉

Made by [**CyberGems**](https://cybergems.org)

</div>
<p align="center">
  <a href="https://www.reddit.com/submit?url=https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F&title=CyberLauncher%3A%20free%20%26%20open-source%20desktop%20tool%20for%20Windows"><img src="https://img.shields.io/badge/Share_on_Reddit-FF4500?style=for-the-badge&logo=reddit&logoColor=white" alt="Share on Reddit" /></a>
  &nbsp;<a href="https://twitter.com/intent/tweet?text=CyberLauncher%3A%20free%20%26%20open-source%20desktop%20tool%20for%20Windows&url=https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Share_on_X-1DA1F2?style=for-the-badge&logo=x&logoColor=white" alt="Share on X" /></a>
  &nbsp;<a href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Share_on_Facebook-1877F2?style=for-the-badge&logo=facebook&logoColor=white" alt="Share on Facebook" /></a>
  &nbsp;<a href="mailto:?subject=CyberLauncher%3A%20free%20%26%20open-source%20desktop%20tool%20for%20Windows&body=CyberLauncher%3A%20free%20%26%20open-source%20desktop%20tool%20for%20Windows%20https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Share_by_Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Share by Email" /></a>
  &nbsp;<a href="https://t.me/share/url?url=https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F&text=CyberLauncher%3A%20free%20%26%20open-source%20desktop%20tool%20for%20Windows"><img src="https://img.shields.io/badge/Share_on_Telegram-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Share on Telegram" /></a>
  &nbsp;<a href="https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcybergems.org%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Share_on_LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Share on LinkedIn" /></a>
</p>

---

## 🔗 See also

More free, open-source, privacy-first apps from [**CyberGems**](https://github.com/CyberGems):

| App | Description |
|:---:|---|
| 🕐&nbsp;[**CyberClock**](https://github.com/CyberGems/CyberClock#readme) | Desktop clock with analog & digital display, calendar, timer, stopwatch and relaxation module. |
| 📢&nbsp;[**CyberFeeds**](https://github.com/CyberGems/CyberFeeds#readme) | High-performance, local-first RSS and Atom reader built for speed, privacy and clean reading. |
| 💻&nbsp;[**CyberManager**](https://github.com/CyberGems/CyberManager#readme) | Lightweight, high-performance task manager, virtualized and NT-native, a powerful Task Manager alternative. |
| 📝&nbsp;[**CyberNotes**](https://github.com/CyberGems/CyberNotes#readme) | Privacy-focused note-taking app with rich text, folders, tabs and bcrypt-protected local storage. |
| ⚡&nbsp;[**CyberPaste**](https://github.com/CyberGems/CyberPaste#readme) | Privacy-first clipboard manager for text, code, images, HTML and files. |
| 📸&nbsp;[**CyberSnap**](https://github.com/CyberGems/CyberSnap#readme) | Screen capture and annotation suite with vector tools, high-speed OCR, screen recording and color picker. |
| ⭐&nbsp;[**CyberTray**](https://github.com/CyberGems/CyberTray#readme) | High-performance tray launcher with hotspots, system monitoring, process manager and a searchable shelf for apps, files and links. |
| 💫&nbsp;[**CyberViewer**](https://github.com/CyberGems/CyberViewer#readme) | Full-featured image viewer and editor engineered for casual and power users. |
| 🛡️&nbsp;[**CyberWall**](https://github.com/CyberGems/CyberWall#readme) | User-friendly Windows firewall with real-time per-app rules powered by the WFP kernel engine. |

➡️ **[Browse all apps at cybergems.org](https://cybergems.org)**
