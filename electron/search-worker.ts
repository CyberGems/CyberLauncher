import type { IndexerSettings } from '../shared/indexerSettings';
import type { SystemSearchOptions } from '../shared/systemSearch';
import { SystemSearchIndex } from './search-index-engine';

interface BuildMessage {
  id: number;
  type: 'build';
  settings: IndexerSettings;
}

interface SearchMessage {
  id: number;
  type: 'search';
  query: string;
  options: SystemSearchOptions;
}

type WorkerMessage = BuildMessage | SearchMessage;

interface UtilityParentPort {
  on(event: 'message', listener: (event: { data: WorkerMessage }) => void): unknown;
  postMessage(message: unknown): void;
}

// Electron utility processes talk to their parent through process.parentPort,
// not through node:worker_threads (that port is null in a separate process).
const port = (process as unknown as { parentPort?: UtilityParentPort }).parentPort;
if (!port) {
  throw new Error('System search worker requires an Electron utility process parent port.');
}

const index = new SystemSearchIndex();
let buildToken = 0;

port.on('message', async (event) => {
  const message = event?.data;
  if (!message || typeof message !== 'object' || !Number.isSafeInteger(message.id)) return;
  if (message.type === 'build') {
    const token = ++buildToken;
    try {
      const result = await index.build(message.settings, () => token !== buildToken);
      port.postMessage({
        id: message.id,
        type: 'build-result',
        ok: true,
        totalFiles: result.totalFiles,
        cancelled: result.cancelled,
      });
    } catch (error: any) {
      port.postMessage({
        id: message.id,
        type: 'build-result',
        ok: false,
        error: String(error?.message || error),
      });
    }
    return;
  }
  if (message.type === 'search') {
    try {
      const response = index.search(message.query, message.options);
      port.postMessage({ id: message.id, type: 'search-result', ok: true, response });
    } catch (error: any) {
      port.postMessage({
        id: message.id,
        type: 'search-result',
        ok: false,
        error: String(error?.message || error),
      });
    }
  }
});
