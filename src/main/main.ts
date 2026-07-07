import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  protocol,
} from 'electron';
import path from 'path';
import Store from 'electron-store';
import type { StoreKey } from '../shared/types';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

if (require('electron-squirrel-startup')) {
  app.quit();
}

const store = new Store<StoreKey>({
  defaults: {
    activeScene: 'coffee-shop',
    activeMood: 'chill',
    musicVolume: 70,
    soundscapeMasterVolume: 70,
    soundscapeVolumes: {},
    activeSoundscapes: [],
    muted: false,
    windowBounds: undefined,
  },
});

let mainWindow: BrowserWindow | null = null;

function getAssetsPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'assets');
  }
  return path.join(__dirname, '../../assets');
}

function createWindow(): void {
  const savedBounds = store.get('windowBounds');
  const defaultBounds = { width: 1100, height: 700 };
  const isMac = process.platform === 'darwin';

  mainWindow = new BrowserWindow({
    ...defaultBounds,
    ...savedBounds,
    minWidth: 900,
    minHeight: 560,
    frame: false,
    // Linux/Wayland compositors (e.g. Niri) render transparent Electron windows as
    // a solid blue/pink buffer — keep transparency macOS-only where vibrancy needs it.
    transparent: isMac,
    backgroundColor: isMac ? '#00000000' : '#0a0a0a',
    ...(isMac
      ? { vibrancy: 'under-window' as const, visualEffectState: 'active' as const }
      : {}),
    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);

  mainWindow.on('close', () => {
    if (mainWindow) {
      const bounds = mainWindow.getBounds();
      store.set('windowBounds', bounds);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'asset',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

app.whenReady().then(() => {
  protocol.registerFileProtocol('asset', (request, callback) => {
    try {
      const url = new URL(request.url);
      // asset://scenes/foo.jpg → host "scenes", path "/foo.jpg"
      const relativePath = decodeURIComponent(
        url.hostname ? `${url.hostname}${url.pathname}` : url.pathname,
      ).replace(/^\//, '');
      const filePath = path.normalize(path.join(getAssetsPath(), relativePath));
      callback({ path: filePath });
    } catch {
      callback({ error: -2 });
    }
  });

  ipcMain.handle('get-store', (_event, key: keyof StoreKey) => {
    return store.get(key);
  });

  ipcMain.handle(
    'set-store',
    (_event, payload: { key: keyof StoreKey; value: StoreKey[keyof StoreKey] }) => {
      store.set(payload.key, payload.value);
    },
  );

  createWindow();

  globalShortcut.register('MediaPlayPause', () => {
    mainWindow?.webContents.send('media-play-pause');
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
