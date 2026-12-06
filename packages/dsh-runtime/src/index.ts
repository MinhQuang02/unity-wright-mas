import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type * as SdkClient from '@deepseek-ai/dsh-sdk-client';

export type { HarnessClient, HarnessClientOptions } from '@deepseek-ai/dsh-sdk-client';

/**
 * A runtime directory is a folder whose `node_modules` holds dsh and the SDK client:
 * this package itself during development, or its `pnpm deploy` copy inside a packaged app.
 */
export interface DshRuntimeLocation {
  /** Version of the `@deepseek-ai/dsh` package in the runtime. */
  version: string;
  /** Absolute path of the dsh CLI module to run with Node. */
  dshBin: string;
  /** Absolute path of the SDK client's ESM entry. */
  clientEntry: string;
}

interface DshManifest {
  version: string;
  bin: string | Record<string, string>;
}

export function locateDshRuntime(runtimeDir: string): DshRuntimeLocation {
  const scope = join(runtimeDir, 'node_modules', '@deepseek-ai');
  const manifestPath = join(scope, 'dsh', 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as DshManifest;
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin['dsh'];
  if (!bin) throw new Error(`${manifestPath} declares no dsh executable`);
  return {
    version: manifest.version,
    dshBin: join(dirname(manifestPath), bin),
    clientEntry: join(scope, 'dsh-sdk-client', 'lib', 'index.js'),
  };
}

/** Loads the SDK client from the runtime directory rather than from the caller's bundle. */
export async function loadSdkClient(location: DshRuntimeLocation): Promise<typeof SdkClient> {
  return (await import(pathToFileURL(location.clientEntry).href)) as typeof SdkClient;
}
