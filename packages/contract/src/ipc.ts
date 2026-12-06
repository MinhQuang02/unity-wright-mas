import type { AppInfo } from './app-info.js';

export const IpcChannel = {
  getAppInfo: 'app:get-info',
} as const;

export type IpcChannel = (typeof IpcChannel)[keyof typeof IpcChannel];

/** API the preload script exposes to the renderer as `window.api`. */
export interface DesktopApi {
  getAppInfo(): Promise<AppInfo>;
}
