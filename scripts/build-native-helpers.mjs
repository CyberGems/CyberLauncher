import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const electronDir = path.join(root, 'electron');

const helpers = [
  { source: 'CheckFullscreen.cs', output: 'check-fullscreen.exe', references: [] },
  {
    source: 'OpenTaskbarSettings.cs',
    output: 'open-taskbar-settings.exe',
    references: ['UIAutomationClient.dll', 'UIAutomationTypes.dll'],
  },
  { source: 'LaunchStoreApp.cs', output: 'launch-store-app.exe', references: [] },
];

if (process.platform !== 'win32') {
  const missing = helpers.filter(helper => !existsSync(path.join(electronDir, helper.output)));
  if (missing.length) {
    throw new Error(`Missing checked-in native helpers: ${missing.map(helper => helper.output).join(', ')}`);
  }
  console.log('Using the checked-in native helper binaries.');
} else {
  const windows = process.env.SystemRoot || 'C:\\Windows';
  const framework = ['Framework64', 'Framework']
    .map(version => path.join(windows, 'Microsoft.NET', version, 'v4.0.30319'))
    .find(directory => existsSync(path.join(directory, 'csc.exe')));
  if (!framework) throw new Error('The .NET Framework C# compiler is required to build the native helpers.');
  const compiler = path.join(framework, 'csc.exe');
  const wpfDirectory = path.join(framework, 'WPF');
  for (const helper of helpers) {
    const args = [
      '/nologo', '/target:exe', '/platform:anycpu', '/optimize+',
      ...helper.references.map(reference => `/r:${path.join(wpfDirectory, reference)}`),
      `/out:${path.join(electronDir, helper.output)}`,
      path.join(electronDir, helper.source),
    ];
    execFileSync(compiler, args, { stdio: 'inherit', windowsHide: true });
    console.log(`Built electron/${helper.output}`);
  }
}
