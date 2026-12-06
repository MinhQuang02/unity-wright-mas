import { describe, expect, it } from 'vitest';

import { AppInfoSchema } from './app-info.js';

const valid = {
  name: 'Unity Wright MAS',
  version: '0.0.0',
  platform: 'win32',
  arch: 'x64',
  versions: { electron: '45.0.0', chrome: '140.0.0.0', node: '24.0.0' },
};

describe('AppInfoSchema', () => {
  it('accepts a complete app info payload', () => {
    expect(AppInfoSchema.parse(valid)).toEqual(valid);
  });

  it('rejects a payload with a missing runtime version', () => {
    const { versions, ...rest } = valid;
    const result = AppInfoSchema.safeParse({ ...rest, versions: { ...versions, node: '' } });
    expect(result.success).toBe(false);
  });
});
