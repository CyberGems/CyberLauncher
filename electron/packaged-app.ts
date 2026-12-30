import { execFile } from 'node:child_process';
import path from 'node:path';
import { isPackagedAppTarget } from '../shared/adminLaunch';

export interface PackagedAppInfo {
  executablePath: string;
  fullTrust: boolean;
  allowElevation: boolean;
}

export const PACKAGED_APP_INFO_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$result = @{}
$aumids = @()
try {
  $parsedAumids = $env:CYBERLAUNCH_AUMIDS | ConvertFrom-Json
  if ($parsedAumids -is [System.Array]) { $aumids = $parsedAumids }
  elseif ($parsedAumids) { $aumids = @([string]$parsedAumids) }
} catch { $aumids = @() }
$packages = @{}
try {
  Get-AppxPackage | ForEach-Object { $packages[$_.PackageFamilyName.ToLowerInvariant()] = $_ }
} catch {}
foreach ($aumid in $aumids) {
  if (-not ($aumid -is [string])) { continue }
  $sep = $aumid.LastIndexOf('!')
  if ($sep -le 0) { continue }
  $pfn = $aumid.Substring(0, $sep).ToLowerInvariant()
  $appId = $aumid.Substring($sep + 1)
  $pkg = $packages[$pfn]
  if (-not $pkg) { continue }
  try {
    $manifest = Get-AppxPackageManifest -Package $pkg
    $app = @($manifest.Package.Applications.Application) | Where-Object { $_.Id -eq $appId } | Select-Object -First 1
    if (-not $app) { continue }
    $caps = @($manifest.Package.Capabilities.Capability | ForEach-Object { [string]$_.Name })
    $entry = [string]$app.EntryPoint
    $rel = ([string]$app.Executable).Replace('/', '\\')
    if (-not $rel) { continue }
    $exe = [IO.Path]::GetFullPath((Join-Path $pkg.InstallLocation $rel))
    if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { continue }
    $result[$aumid] = [PSCustomObject]@{
      executablePath = $exe
      fullTrust = ($entry -eq 'Windows.FullTrustApplication')
      allowElevation = ($caps -contains 'allowElevation')
    }
  } catch {}
}
if ($result.Count -eq 0) { '{}' } else { $result | ConvertTo-Json -Compress -Depth 4 }
`;

export function parsePackagedAppInfoOutput(stdout: string): Record<string, PackagedAppInfo> {
  const trimmed = (stdout || '').trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, PackagedAppInfo> = {};
    for (const [aumid, raw] of Object.entries(parsed as Record<string, unknown>)) {
      if (!aumid || !raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const value = raw as Record<string, unknown>;
      const executablePath = typeof value.executablePath === 'string' ? value.executablePath.trim() : '';
      if (!executablePath) continue;
      result[aumid] = {
        executablePath,
        fullTrust: value.fullTrust === true,
        allowElevation: value.allowElevation === true,
      };
    }
    return result;
  } catch {
    return {};
  }
}

function defaultPowerShellPath(): string {
  return path.join(process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
}

export interface ResolvePackagedAppsOptions {
  powershellPath?: string;
  timeoutMs?: number;
}

export async function resolvePackagedAppInfos(
  aumids: readonly string[],
  options: ResolvePackagedAppsOptions = {},
): Promise<Record<string, PackagedAppInfo>> {
  const unique = [...new Set(aumids.filter((aumid) => isPackagedAppTarget(aumid)))].slice(0, 64);
  if (unique.length === 0 || process.platform !== 'win32') return {};
  const stdout = await new Promise<string>((resolve, reject) => {
    execFile(
      options.powershellPath || defaultPowerShellPath(),
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', PACKAGED_APP_INFO_SCRIPT],
      {
        encoding: 'utf8',
        timeout: options.timeoutMs ?? 12000,
        windowsHide: true,
        maxBuffer: 2 * 1024 * 1024,
        env: { ...process.env, CYBERLAUNCH_AUMIDS: JSON.stringify(unique) },
      },
      (error, output) => {
        if (error) reject(error);
        else resolve(output || '');
      },
    );
  });
  return parsePackagedAppInfoOutput(stdout);
}
