import { mkdirSync } from 'node:fs';

import type { DshStatus } from '@unity-wright/contract';
import { loadSdkClient, locateDshRuntime, type HarnessClient } from '@unity-wright/dsh-runtime';

import { buildDshEnv } from './dsh-env';

// The handshake validates a provider/model route but makes no model call, so it needs no
// API key. Real routes come from the user's BYOK settings once those exist.
const HANDSHAKE_ROUTE = { provider: 'deepseek-official', model: 'deepseek-v4-flash' } as const;

// A cold start (first launch, profile initialization) can take several seconds.
const INITIALIZE_TIMEOUT_MS = 60_000;

export interface DshRuntimeOptions {
  /** Folder whose node_modules holds dsh (see `@unity-wright/dsh-runtime`). */
  runtimeDir: string;
  /** DSH_HOME for the child: profiles, sessions and settings live here. */
  dshHome: string;
}

/** Owns the dsh SDK runtime subprocess for the lifetime of the app. */
export class DshRuntime {
  private client: HarnessClient | undefined;
  private startup: Promise<DshStatus> | undefined;

  constructor(private readonly options: DshRuntimeOptions) {}

  /** Starts the runtime once; later calls return the same result. */
  start(): Promise<DshStatus> {
    this.startup ??= this.connect();
    return this.startup;
  }

  async stop(): Promise<void> {
    const client = this.client;
    this.client = undefined;
    await client?.close();
  }

  private async connect(): Promise<DshStatus> {
    const { runtimeDir, dshHome } = this.options;
    try {
      mkdirSync(dshHome, { recursive: true });
      const location = locateDshRuntime(runtimeDir);
      const { HarnessClient } = await loadSdkClient(location);
      this.client = new HarnessClient({
        dshBin: location.dshBin,
        dshHome,
        processCwd: dshHome,
        env: buildDshEnv(process.env),
        initializeTimeoutMs: INITIALIZE_TIMEOUT_MS,
      });
      const { serverInfo } = await this.client.initialize({ cwd: dshHome, ...HANDSHAKE_ROUTE });
      return {
        state: 'ready',
        dshVersion: location.version,
        serverName: serverInfo.name,
        serverVersion: serverInfo.version,
      };
    } catch (error) {
      await this.stop().catch(() => undefined);
      const message = error instanceof Error ? error.message : String(error);
      return { state: 'error', message: message || 'dsh runtime failed to start' };
    }
  }
}
