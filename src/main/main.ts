// ============================================================
// Electron Main Process — Security-Hardened Enterprise App
// ============================================================
import { app, BrowserWindow, session } from 'electron';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { checkConnection } from '../backend/database/supabase';
import { startServer } from '../backend/server';
import { queueService } from '../backend/services/queue.service';
import logger from '../backend/utils/logger';

let mainWindow: BrowserWindow | null = null;
const isDev = process.env.NODE_ENV !== 'production';

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'SMS Desktop — Enterprise',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: false,
      allowRunningInsecureContent: false,
    },
    frame: true,
    backgroundColor: '#0a0a1a',
    show: false,
  });

  // ── Content Security Policy ──
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          isDev
            ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://localhost:* ws://localhost:* https://*.supabase.co wss://*.supabase.co; img-src 'self' data: blob:; font-src 'self' data:;"
            : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://127.0.0.1:3001 https://*.supabase.co wss://*.supabase.co; img-src 'self' data: blob:; font-src 'self' data:;"
        ],
      },
    });
  });

  // ── Block navigation to external URLs ──
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const parsed = new URL(url);
    if (parsed.origin !== 'http://localhost:5173' && parsed.protocol !== 'file:') {
      event.preventDefault();
      logger.warn(`[Security] Blocked navigation to: ${url}`);
    }
  });

  // ── Block new window creation ──
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    logger.warn(`[Security] Blocked popup: ${url}`);
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    const dbStatus = await checkConnection();
    if (dbStatus.connected) {
      logger.info(`[Supabase] ${dbStatus.message}`);
    } else {
      logger.warn(`[Supabase] ${dbStatus.message} — app will start but DB operations may fail`);
    }

    await startServer(3001);
    logger.info('API Server started on http://127.0.0.1:3001');

    queueService.start();
    logger.info('SMS Queue worker started');

    await createWindow();
    logger.info('Application window created');
  } catch (error) {
    logger.error('Failed to initialize application:', error);
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  queueService.stop();
  logger.info('Application shutting down');
});
