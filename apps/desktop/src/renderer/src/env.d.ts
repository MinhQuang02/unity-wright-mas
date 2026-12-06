import type { DesktopApi } from '@unity-wright/contract';

declare global {
  interface Window {
    api: DesktopApi;
  }
}
