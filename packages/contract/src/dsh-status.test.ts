import { describe, expect, it } from 'vitest';

import { DshStatusSchema } from './dsh-status.js';

describe('DshStatusSchema', () => {
  it('accepts a ready runtime with its versions', () => {
    const ready = {
      state: 'ready',
      dshVersion: '0.2.2-rc.5',
      serverName: 'deepseek-harness-sdk-runtime',
      serverVersion: '0.0.1',
    };
    expect(DshStatusSchema.parse(ready)).toEqual(ready);
  });

  it('requires an error message for a failed runtime', () => {
    expect(DshStatusSchema.safeParse({ state: 'error', message: '' }).success).toBe(false);
  });

  it('rejects unknown states', () => {
    expect(DshStatusSchema.safeParse({ state: 'stopped' }).success).toBe(false);
  });
});
