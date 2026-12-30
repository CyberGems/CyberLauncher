// Electron-builder discovers this file when package.json has no build field.
// The UI registry is the only list of shipped languages.
const registry = require('./shared/i18n/languages.json');
const config = {
  "appId": "com.cybergems.cyberlauncher",
  "productName": "CyberLauncher",
  "copyright": "© 2026 CyberGems",
  "directories": {
    "output": "release"
  },
  "files": [
    "dist",
    "dist-electron"
  ],
  "npmRebuild": false,
  "asarUnpack": [
    "dist-electron/search-worker.cjs",
    "node_modules/node-pty/prebuilds/**",
    "node_modules/node-pty/build/Release/**"
  ],
  "extraResources": [
    {
      "from": "electron/open-taskbar-settings.exe",
      "to": "open-taskbar-settings.exe"
    },
    {
      "from": "electron/check-fullscreen.exe",
      "to": "check-fullscreen.exe"
    },
    {
      "from": "electron/launch-store-app.exe",
      "to": "launch-store-app.exe"
    },
    {
      "from": "electron/cyberbot-dpi-win32.node",
      "to": "cyberbot-dpi-win32.node"
    }
  ],
  "win": {
    "icon": "public/icon.ico",
    "target": [
      {
        "target": "nsis",
        "arch": [
          "x64"
        ]
      },
      {
        "target": "portable",
        "arch": [
          "x64"
        ]
      }
    ]
  },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true,
    "allowElevation": true,
    "installerIcon": "public/icon.ico",
    "uninstallerIcon": "public/icon.ico",
    "installerSidebar": "public/installerSidebar.bmp",
    "uninstallerSidebar": "public/installerSidebar.bmp",
    "installerHeaderIcon": "public/icon.ico",
    "include": "electron/installer.nsh",
    "createDesktopShortcut": "always",
    "runAfterFinish": true,
    "multiLanguageInstaller": true,
    "shortcutName": "CyberLauncher",
    "artifactName": "${productName}-Setup-${version}.${ext}"
  },
  "portable": {
    "artifactName": "${productName}-Portable-${version}.${ext}",
    "unpackDirName": "CyberLauncher-portable",
    "requestExecutionLevel": "user"
  }
};
config.nsis.installerLanguages = registry.languages.map(({ intlLocale }) => intlLocale.replaceAll('-', '_'));
config.nsis.multiLanguageInstaller = true;
config.nsis.displayLanguageSelector = true;
module.exports = config;
