import { utilityProcess, type UtilityProcess } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IndexerSettings } from '../shared/indexerSettings';
import {
  emptySystemSearchResponse,
  normalizeSystemSearchOptions,
  type SystemSearchOptions,
  type SystemSearchResponse,
} from '../shared/systemSearch';
import { SystemSearchIndex } from './search-index-engine';

export interface SystemSearchBuildResult {
  totalFiles: number;
  cancelled: boolean;
  fallback: boolean;
}

type WorkerReply = {
  id: number;
  type: 'build-result' | 'search-result';
  ok: boolean;
  error?: string;
  totalFiles?: number;
  cancelled?: boolean;
  response?: SystemSearchResponse;
};

type PendingRequest = {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
};

export interface SystemSearchServiceOptions {
  workerPath?: string;
  onWorkerLost?: (error: Error) => void;
  spawnTimeoutMs?: number;
}

function resolveWorkerPath(explicit?: string): string | undefined {
  const candidates: string[] = [];
  if (explicit) candidates.push(explicit);
  // The Electron main bundle is ESM, so resolve this module's directory from
  // import.meta.url instead of relying on the CommonJS __dirname global.
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const unpackedDir = moduleDir.replace(/app\.asar(?=[\\/]|$)/, 'app.asar.unpacked');
  if (unpackedDir !== moduleDir) candidates.push(path.join(unpackedDir, 'search-worker.cjs'));
  candidates.push(path.join(moduleDir, 'search-worker.cjs'));
  return candidates.find((candidate) => {
    try {
      return fs.existsSync(candidate);
    } catch {
      return false;
    }
  });
}

/**
 * Runs the file index and search queries off the main process in an Electron
 * utility process, falling back to an in-process engine when the worker cannot
 * start or exits unexpectedly.
 */
export class SystemSearchService {
  private child: UtilityProcess | null = null;
  private childReady = false;
  private childStarted = false;
  private queue: any[] = [];
  private pending = new Map<number, PendingRequest>();
  private nextRequestId = 1;
  private fallbackEngine = new SystemSearchIndex();
  private workerFailed = false;
  private workerLostNotified = false;
  private workerReadyOnce = false;
  private spawnTimer: NodeJS.Timeout | null = null;
  private disposed = false;
  private readonly workerPath: string | undefined;
  private readonly spawnTimeoutMs: number;

  constructor(private readonly options: SystemSearchServiceOptions = {}) {
    this.workerPath = resolveWorkerPath(options.workerPath);
    this.spawnTimeoutMs = options.spawnTimeoutMs ?? 8000;
  }

  async build(
    settings: IndexerSettings,
    isCancelled: () => boolean,
  ): Promise<SystemSearchBuildResult> {
    if (!this.workerFailed) {
      const child = this.ensureWorker();
      if (child) {
        try {
          const reply = await this.request({ type: 'build', settings }) as Required<Pick<WorkerReply, 'totalFiles' | 'cancelled'>>;
          return {
            totalFiles: Number(reply.totalFiles) || 0,
            cancelled: !!reply.cancelled,
            fallback: false,
          };
        } catch (error: any) {
          this.handleWorkerFailure(child, error);
        }
      }
    }
    const result = await this.fallbackEngine.build(settings, isCancelled);
    return { ...result, fallback: true };
  }

  async search(query: string, rawOptions?: SystemSearchOptions): Promise<SystemSearchResponse> {
    const options = normalizeSystemSearchOptions(rawOptions);
    if (!query) return emptySystemSearchResponse();
    if (!this.workerFailed) {
      const child = this.ensureWorker();
      if (child) {
        try {
          return await this.request({ type: 'search', query, options }) as SystemSearchResponse;
        } catch (error: any) {
          this.handleWorkerFailure(child, error);
        }
      }
    }
    return this.fallbackEngine.search(query, options);
  }

  dispose(): void {
    this.disposed = true;
    if (this.spawnTimer) {
      clearTimeout(this.spawnTimer);
      this.spawnTimer = null;
    }
    this.rejectPending(new Error('System search service disposed'));
    this.queue = [];
    const child = this.child;
    this.child = null;
    this.childReady = false;
    if (child) {
      try {
        child.removeAllListeners();
        child.kill();
      } catch {
        // The utility process may already have exited.
      }
    }
  }

  private ensureWorker(): UtilityProcess | null {
    if (this.disposed || this.workerFailed) return null;
    if (this.child) return this.child;
    if (!this.workerPath) {
      console.warn('[SEARCH] Search worker bundle is missing; using in-process search fallback.');
      this.workerFailed = true;
      return null;
    }
    try {
      const child = utilityProcess.fork(this.workerPath, [], {
        serviceName: 'cyberlauncher-system-search',
        stdio: 'ignore',
      });
      this.child = child;
      this.childReady = false;
      this.childStarted = false;
      this.queue = [];
      child.on('message', (message: WorkerReply) => this.handleWorkerMessage(message));
      child.on('spawn', () => {
        if (this.child !== child) return;
        this.childReady = true;
        this.childStarted = true;
        this.workerReadyOnce = true;
        if (this.spawnTimer) {
          clearTimeout(this.spawnTimer);
          this.spawnTimer = null;
        }
        const queued = this.queue.splice(0);
        for (const payload of queued) {
          try {
            child.postMessage(payload);
          } catch (error: any) {
            this.failPendingForMessage(payload, error);
          }
        }
      });
      child.on('exit', (code) => {
        if (this.child !== child) return;
        this.child = null;
        this.childReady = false;
        const error = new Error(`Search worker exited with code ${code}`);
        this.rejectPending(error);
        this.queue = [];
        if (this.spawnTimer) {
          clearTimeout(this.spawnTimer);
          this.spawnTimer = null;
        }
        if (!this.disposed && this.childStarted) {
          this.handleWorkerFailure(child, error);
        } else if (!this.disposed) {
          console.warn('[SEARCH] Search worker failed to start; using in-process search fallback.');
          this.workerFailed = true;
        }
      });
      this.spawnTimer = setTimeout(() => {
        if (this.child !== child || this.childReady) return;
        console.warn('[SEARCH] Search worker startup timed out; using in-process search fallback.');
        this.handleWorkerFailure(child, new Error('Search worker startup timed out'));
      }, this.spawnTimeoutMs);
      return child;
    } catch (error: any) {
      console.warn('[SEARCH] Could not start search worker; using in-process search fallback:', error);
      this.workerFailed = true;
      return null;
    }
  }

  private request(payload: Record<string, unknown>): Promise<any> {
    const child = this.child;
    if (!child) return Promise.reject(new Error('Search worker is not available.'));
    const id = this.nextRequestId++;
    const message = { ...payload, id };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      if (this.childReady) {
        try {
          child.postMessage(message);
        } catch (error: any) {
          this.pending.delete(id);
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      } else {
        this.queue.push(message);
      }
    });
  }

  private handleWorkerMessage(message: WorkerReply): void {
    if (!message || typeof message !== 'object') return;
    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id);
    if (message.ok) {
      if (message.type === 'build-result') {
        pending.resolve({ totalFiles: message.totalFiles || 0, cancelled: !!message.cancelled });
      } else {
        pending.resolve(message.response ?? emptySystemSearchResponse());
      }
      return;
    }
    pending.reject(new Error(message.error || 'Search worker request failed'));
  }

  private rejectPending(error: Error): void {
    for (const pending of this.pending.values()) pending.reject(error);
    this.pending.clear();
  }

  private failPendingForMessage(payload: any, error: any): void {
    if (payload && typeof payload.id === 'number') {
      const pending = this.pending.get(payload.id);
      if (pending) {
        this.pending.delete(payload.id);
        pending.reject(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  private handleWorkerFailure(child: UtilityProcess, error: any): void {
    if (this.child === child) {
      this.child = null;
      this.childReady = false;
      try {
        child.removeAllListeners();
        child.kill();
      } catch {
        // Ignore cleanup failures after a worker crash.
      }
    }
    if (this.spawnTimer) {
      clearTimeout(this.spawnTimer);
      this.spawnTimer = null;
    }
    this.queue = [];
    this.workerFailed = true;
    const normalized = error instanceof Error ? error : new Error(String(error));
    this.rejectPending(normalized);
    if (!this.disposed && this.workerReadyOnce && !this.workerLostNotified) {
      this.workerLostNotified = true;
      console.warn('[SEARCH] Search worker stopped; falling back to the in-process index:', normalized.message);
      this.options.onWorkerLost?.(normalized);
    }
  }
}
