export type AppVersions = {
  app: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  arch: string;
  osRelease: string;
  osType: string;
  isPortable?: boolean;
};

export function platformLabel(platform: string): string {
  if (platform === 'win32') return 'Windows';
  if (platform === 'darwin') return 'macOS';
  if (platform === 'linux') return 'Linux';
  return platform;
}

/** Shared diagnostic report used by the About modal and every Help copy action. */
export function formatDiagnosticReport(versions: AppVersions, language: string): string {
  return [
    `CyberLauncher ${versions.app}${versions.isPortable ? ' (Portable)' : ''}`,
    `Portable: ${versions.isPortable ? 'Yes' : 'No'}`,
    `Electron: ${versions.electron}`,
    `Chrome: ${versions.chrome}`,
    `Node: ${versions.node}`,
    `OS: ${platformLabel(versions.platform)} ${versions.osRelease} (${versions.arch})`,
    `Locale: ${language}`,
  ].join('\n');
}
