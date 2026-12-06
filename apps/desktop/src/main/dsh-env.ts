/**
 * Environment for the dsh runtime child process.
 *
 * The SDK client spawns `process.execPath`, which is the Electron binary inside the app;
 * `ELECTRON_RUN_AS_NODE` makes it behave as plain Node so it can run the dsh CLI.
 * Product telemetry is always off: the app is fully local.
 */
export function buildDshEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...base,
    ELECTRON_RUN_AS_NODE: '1',
    DSH_TELEMETRY_MODE: 'DISABLED',
  };
}
