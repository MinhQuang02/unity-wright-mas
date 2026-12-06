import { IpcChannel, type AppInfo, type DesktopApi, type DshStatus } from '@unity-wright/contract';
import { contextBridge, ipcRenderer } from 'electron';

const api: DesktopApi = {
  getAppInfo: () => ipcRenderer.invoke(IpcChannel.getAppInfo) as Promise<AppInfo>,
  getDshStatus: () => ipcRenderer.invoke(IpcChannel.getDshStatus) as Promise<DshStatus>,
};

contextBridge.exposeInMainWorld('api', api);
