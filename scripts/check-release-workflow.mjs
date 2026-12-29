// Release workflow hardening guard (SUITE-SECURITY.md section 6).
// Fails when any workflow stops pinning actions by commit SHA, when the
// release workflow drops its quality gates, the build provenance attestation
// or the SBOM, when workflows disagree on Node or float a shared workflow on
// @main, or when the runtime keyboard E2E test is missing from CI.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflowsDir = path.join(root, '.github', 'workflows');
const problems = [];

const release = fs.readFileSync(path.join(workflowsDir, 'release.yml'), 'utf8');
const releaseLines = release.split(/\r?\n/);
const workflowFiles = fs.readdirSync(workflowsDir).filter((entry) => /\.ya?ml$/.test(entry));

let pinnedUses = 0;
for (const line of releaseLines) {
  if (/^\s*#/.test(line)) continue;
  const match = /^\s*-?\s*uses:\s*(\S+)/.exec(line);
  if (!match) continue;
  const ref = match[1];
  if (ref.startsWith('./')) continue; // local composite actions ship with the checkout
  if (!/@[0-9a-f]{40}$/.test(ref)) {
    problems.push(`release.yml uses a mutable ref instead of a commit SHA: ${ref}`);
    continue;
  }
  pinnedUses += 1;
}
if (pinnedUses === 0) problems.push('release.yml has no SHA-pinned uses: lines to check');

for (const name of workflowFiles) {
  const text = fs.readFileSync(path.join(workflowsDir, name), 'utf8');
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*#/.test(line)) continue;
    const match = /^\s*-?\s*uses:\s*(\S+)/.exec(line);
    if (!match) continue;
    const ref = match[1];
    if (ref.startsWith('./')) continue;
    if (/@main\b/.test(ref)) problems.push(`${name} floats a reusable workflow on @main: ${ref}`);
    if (!/@[0-9a-f]{40}$/.test(ref)) {
      problems.push(`${name} uses a mutable ref instead of a commit SHA: ${ref}`);
    }
  }
  if (/^\s*node-version:\s*/m.test(text)) {
    problems.push(`${name} hardcodes node-version instead of reading .nvmrc`);
  }
}

if (!fs.existsSync(path.join(root, '.nvmrc'))) problems.push('.nvmrc is missing');

for (const required of [
  'npm audit --audit-level=high',
  'npm run lint',
  'npm run docs:check',
  'npm test',
  'node tests/e2e/launcher.e2e.mjs',
  'node tests/e2e/keyboard.e2e.mjs',
]) {
  if (!release.includes(required)) problems.push(`release.yml is missing the quality gate: ${required}`);
}

const tests = fs.readFileSync(path.join(workflowsDir, 'tests.yml'), 'utf8');
if (!tests.includes('node tests/e2e/keyboard.e2e.mjs')) {
  problems.push('tests.yml does not run the runtime keyboard E2E test');
}
if (!tests.includes('npm audit --audit-level=high')) {
  problems.push('tests.yml does not gate high severity audit findings');
}

if (!/uses:\s*actions\/attest-build-provenance@[0-9a-f]{40}\b/.test(release)) {
  problems.push('release.yml does not attest build provenance with actions/attest-build-provenance');
}
if (!/^\s*id-token:\s*write\s*$/m.test(release)) {
  problems.push('release.yml does not grant id-token: write for provenance');
}
if (!/^\s*attestations:\s*write\s*$/m.test(release)) {
  problems.push('release.yml does not grant attestations: write for provenance');
}
if (!/^\s*subject-path:\s*\|?\s*$/m.test(release)) {
  problems.push('the provenance step has no subject-path');
}

if (!/uses:\s*anchore\/sbom-action@[0-9a-f]{40}\b/.test(release)) {
  problems.push('release.yml does not generate an SBOM with anchore/sbom-action');
}
if (!/output-file:\s*\S*sbom\.spdx\.json/.test(release)) {
  problems.push('the SBOM step does not write sbom.spdx.json');
}
const sbomMentions = (release.match(/sbom\.spdx\.json/g) ?? []).length;
if (sbomMentions < 2) {
  problems.push('sbom.spdx.json is generated but never uploaded with the release');
}

if (problems.length > 0) {
  console.error('SMOKE FAIL release workflow hardening (SUITE-SECURITY.md section 6):');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(
  `SMOKE PASS ${workflowFiles.length} workflows pin actions by SHA, share .nvmrc and run the release and keyboard gates`,
);
