import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// tsx resolves tsconfig paths against the real path of source files. When the
// repository is opened through a directory junction, a tsconfig discovered
// through the junction path does not match those files, so JSX falls back to
// the classic runtime. Pin the real tsconfig path before tsx registers.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configured = process.env.TSX_TSCONFIG_PATH;
const tsconfigPath = configured ? path.resolve(configured) : path.join(root, 'tsconfig.json');
process.env.TSX_TSCONFIG_PATH = fs.realpathSync(tsconfigPath);
