import { describe, expect, it } from 'vitest';

import { describeDshStatus } from './dsh-status-text';

describe('describeDshStatus', () => {
  it('shows a pending state while the runtime starts', () => {
    expect(describeDshStatus({ state: 'starting' })).toEqual({
      text: 'starting…',
      tone: 'pending',
    });
  });

  it('shows the dsh version and wire identity once connected', () => {
    expect(
      describeDshStatus({
        state: 'ready',
        dshVersion: '0.2.2-rc.5',
        serverName: 'deepseek-harness-sdk-runtime',
        serverVersion: '0.0.1',
      }),
    ).toEqual({
      text: 'connected (dsh 0.2.2-rc.5, deepseek-harness-sdk-runtime 0.0.1)',
      tone: 'ok',
    });
  });

  it('surfaces the startup error', () => {
    expect(describeDshStatus({ state: 'error', message: 'spawn ENOENT' })).toEqual({
      text: 'failed: spawn ENOENT',
      tone: 'error',
    });
  });
});
