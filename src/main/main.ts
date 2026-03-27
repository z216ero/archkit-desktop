import { app, BrowserWindow } from 'electron';
import path from 'path';
import { registerIpcHandlers, toSerializableError } from './ipc';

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
    return;
  }

  void window.loadFile(path.join(__dirname, '../renderer/index.html'));
}

async function bootstrap() {
  registerIpcHandlers();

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
