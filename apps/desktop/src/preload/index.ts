import { IpcChannel, type AppInfo, type DesktopApi } from '@unity-wright/contract';
import { contextBridge, ipcRenderer } from 'electron';

const api: DesktopApi = {
  getAppInfo: () => ipcRenderer.invoke(IpcChannel.getAppInfo) as Promise<AppInfo>,
};

contextBridge.exposeInMainWorld('api', api);
