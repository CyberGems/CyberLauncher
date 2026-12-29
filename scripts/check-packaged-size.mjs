import fs from 'node:fs';
import path from 'node:path';

const target = path.resolve(process.argv[2] || 'release/win-unpacked');
const MAX_UNPACKED_BYTES = 600 * 1024 * 1024;

function directorySize(directory) {
  let total = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) total += directorySize(fullPath);
    else if (entry.isFile()) total += fs.statSync(fullPath).size;
  }
  return total;
}

if (!fs.existsSync(target)) {
  console.error(`Packaged size check failed: missing ${target}`);
  process.exit(1);
}
const bytes = directorySize(target);
const megabytes = bytes / (1024 * 1024);
const label = `${megabytes.toFixed(1)} MB`;
if (bytes > MAX_UNPACKED_BYTES) {
  console.error(`Packaged size check failed: ${label} exceeds the ${(MAX_UNPACKED_BYTES / (1024 * 1024)).toFixed(0)} MB budget.`);
  process.exit(1);
}
console.log(`Packaged size check ok: ${label} (budget 600 MB).`);
