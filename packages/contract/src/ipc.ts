import type { AppInfo } from './app-info.js';
import type { DshStatus } from './dsh-status.js';

export const IpcChannel = {
  getAppInfo: 'app:get-info',
  getDshStatus: 'dsh:get-status',
} as const;

export type IpcChannel = (typeof IpcChannel)[keyof typeof IpcChannel];

/** API the preload script exposes to the renderer as `window.api`. */
export interface DesktopApi {
  getAppInfo(): Promise<AppInfo>;
  /** Resolves once the dsh runtime is ready or has failed to start. */
  getDshStatus(): Promise<DshStatus>;
}
