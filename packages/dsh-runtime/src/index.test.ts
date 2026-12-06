import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { locateDshRuntime } from './index.js';

const dirs: string[] = [];

function fakeRuntime(manifest: object): string {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-runtime-'));
  dirs.push(dir);
  const dsh = join(dir, 'node_modules', '@deepseek-ai', 'dsh');
  mkdirSync(dsh, { recursive: true });
  writeFileSync(join(dsh, 'package.json'), JSON.stringify(manifest));
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('locateDshRuntime', () => {
  it('resolves the dsh bin, version and client entry inside the runtime directory', () => {
    const dir = fakeRuntime({ version: '0.2.2-rc.5', bin: { dsh: 'lib/bin.js' } });
    expect(locateDshRuntime(dir)).toEqual({
      version: '0.2.2-rc.5',
      dshBin: join(dir, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'),
      clientEntry: join(dir, 'node_modules', '@deepseek-ai', 'dsh-sdk-client', 'lib', 'index.js'),
    });
  });

  it('accepts a string bin field', () => {
    const dir = fakeRuntime({ version: '1.0.0', bin: 'cli.js' });
    expect(locateDshRuntime(dir).dshBin).toBe(
      join(dir, 'node_modules', '@deepseek-ai', 'dsh', 'cli.js'),
    );
  });

  it('fails clearly when the manifest has no dsh executable', () => {
    const dir = fakeRuntime({ version: '1.0.0', bin: { other: 'x.js' } });
    expect(() => locateDshRuntime(dir)).toThrow(/declares no dsh executable/);
  });

  it('finds the pinned dsh installed in this package', () => {
    const packageDir = join(import.meta.dirname, '..');
    const pinned = (
      JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as {
        dependencies: Record<string, string>;
      }
    ).dependencies['@deepseek-ai/dsh'];
    expect(locateDshRuntime(packageDir).version).toBe(pinned);
  });
});
