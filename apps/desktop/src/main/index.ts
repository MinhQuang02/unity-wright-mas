import { join } from 'node:path';

import { AppInfoSchema, IpcChannel, type AppInfo } from '@unity-wright/contract';
import { app, BrowserWindow, ipcMain } from 'electron';

import { DshRuntime } from './dsh-runtime';

function getAppInfo(): AppInfo {
  return AppInfoSchema.parse({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    versions: {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    },
  });
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 960,
    height: 640,
    show: false,
    title: `${app.getName()} v${app.getVersion()}`,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
  if (!app.isPackaged && devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'));
  }
  return window;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });

  const dsh = new DshRuntime({
    // Packaged: the `pnpm deploy` copy shipped as an extra resource (outside app.asar).
    // Development: the workspace package that pins dsh.
    runtimeDir: app.isPackaged
      ? join(process.resourcesPath, 'dsh-runtime')
      : join(app.getAppPath(), '..', '..', 'packages', 'dsh-runtime'),
    dshHome: join(app.getPath('userData'), 'dsh'),
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  // Shut the dsh child process down before the app exits so it is never orphaned.
  let dshStopped = false;
  app.on('before-quit', (event) => {
    if (dshStopped) return;
    event.preventDefault();
    void dsh.stop().finally(() => {
      dshStopped = true;
      app.quit();
    });
  });

  void app.whenReady().then(() => {
    ipcMain.handle(IpcChannel.getAppInfo, () => getAppInfo());
    ipcMain.handle(IpcChannel.getDshStatus, () => dsh.start());
    void dsh.start();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}
