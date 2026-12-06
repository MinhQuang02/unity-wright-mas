// Copies the pinned dsh runtime (packages/dsh-runtime) with its production dependencies into
// apps/desktop/.dsh-runtime, using a flat (hoisted) node_modules so that every peer dependency
// resolves at runtime. electron-builder ships that folder as an extra resource.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const workspaceRoot = join(appDir, '..', '..');
const target = join(appDir, '.dsh-runtime');

rmSync(target, { recursive: true, force: true });

const args = [
  '--filter',
  '@unity-wright/dsh-runtime',
  'deploy',
  '--legacy',
  '--prod',
  '--node-linker=hoisted',
  JSON.stringify(target),
];
const result = spawnSync('pnpm', args, { cwd: workspaceRoot, stdio: 'inherit', shell: true });
if (result.status !== 0) {
  console.error(`pnpm deploy failed with exit code ${result.status ?? 'unknown'}`);
  process.exit(result.status ?? 1);
}
