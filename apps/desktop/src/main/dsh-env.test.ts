import { describe, expect, it } from 'vitest';

import { buildDshEnv } from './dsh-env';

describe('buildDshEnv', () => {
  it('runs the Electron binary as Node and disables dsh telemetry', () => {
    const env = buildDshEnv({ PATH: '/usr/bin' });
    expect(env).toEqual({
      PATH: '/usr/bin',
      ELECTRON_RUN_AS_NODE: '1',
      DSH_TELEMETRY_MODE: 'DISABLED',
    });
  });

  it('keeps telemetry disabled even if the parent environment enables it', () => {
    expect(buildDshEnv({ DSH_TELEMETRY_MODE: 'ENABLED' }).DSH_TELEMETRY_MODE).toBe('DISABLED');
  });

  it('does not mutate the parent environment', () => {
    const base = { PATH: '/usr/bin' };
    buildDshEnv(base);
    expect(base).toEqual({ PATH: '/usr/bin' });
  });
});
