import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import type { AppCloseResponse } from '../shared/bridge';
import { registerIpcHandlers, toSerializableError } from './ipc';

const windowsAwaitingClose = new Map<number, string>();
const windowsAllowedToClose = new Set<number>();

function registerWindowCloseFlow(window: BrowserWindow) {
  window.on('close', (event) => {
    if (windowsAllowedToClose.has(window.id)) {
      windowsAllowedToClose.delete(window.id);
      return;
    }

    if (windowsAwaitingClose.has(window.id)) {
      event.preventDefault();
      return;
    }

    event.preventDefault();

    const requestId = `${window.id}:${Date.now()}`;
    windowsAwaitingClose.set(window.id, requestId);
    window.webContents.send('app:close-request', { requestId });
  });

  window.on('closed', () => {
    windowsAwaitingClose.delete(window.id);
    windowsAllowedToClose.delete(window.id);
  });
}

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1680,
    height: 1024,
    minWidth: 1280,
    minHeight: 800,
    backgroundColor: '#0b1220',
    title: 'ArchKit Desktop',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    void window.loadURL(devServerUrl);
    window.webContents.openDevTools({ mode: 'detach' });
    registerWindowCloseFlow(window);
    return;
  }

  void window.loadFile(path.join(__dirname, '../renderer/index.html'));
  registerWindowCloseFlow(window);
}

async function bootstrap() {
  registerIpcHandlers();

  ipcMain.handle('app:close-response', async (_, payload: AppCloseResponse) => {
    const targetWindow = BrowserWindow.getAllWindows().find(
      (window) => windowsAwaitingClose.get(window.id) === payload.requestId,
    );

    if (!targetWindow) {
      return false;
    }

    windowsAwaitingClose.delete(targetWindow.id);

    if (!payload.allowClose) {
      return true;
    }

    windowsAllowedToClose.add(targetWindow.id);
    targetWindow.close();
    return true;
  });

  await app.whenReady();
  app.setAppUserModelId('com.archkit.desktop');
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception in main process:', toSerializableError(error));
});

void bootstrap();
