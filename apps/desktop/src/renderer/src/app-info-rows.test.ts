import { describe, expect, it } from 'vitest';

import { toInfoRows } from './app-info-rows';

describe('toInfoRows', () => {
  it('lists platform and runtime versions in display order', () => {
    const rows = toInfoRows({
      name: 'Unity Wright MAS',
      version: '0.0.0',
      platform: 'darwin',
      arch: 'arm64',
      versions: { electron: '45.6.1', chrome: '142.0.0.0', node: '24.23.0' },
    });

    expect(rows).toEqual([
      { label: 'Platform', value: 'darwin (arm64)' },
      { label: 'Electron', value: '45.6.1' },
      { label: 'Chrome', value: '142.0.0.0' },
      { label: 'Node', value: '24.23.0' },
    ]);
  });
});
