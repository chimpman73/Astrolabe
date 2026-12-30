const { app, BrowserWindow, session } = require('electron');
const path = require('path');
const { setupApplicationMenu } = require('./menu');
const { IPC_EVENT_CHANNELS } = require('./ipcContract');

class AppManager {
  #mainWindow;
  #isDev;

  constructor() {
    this.#mainWindow = null;
    this.#isDev = process.argv.includes('--dev') || !app.isPackaged;
  }

  init() {
    this.setupGlobalErrorHandlers();

    app.whenReady().then(() => {
      this.#setupContentSecurityPolicy();
      setupApplicationMenu();
      this.createWindow();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) this.createWindow();
      });
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });
  }

  #setupContentSecurityPolicy() {
    const csp = this.#isDev
      ? "default-src 'self' http://localhost:5173 ws://localhost:5173; script-src 'self' 'unsafe-inline' http://localhost:5173; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' http://localhost:5173 ws://localhost:5173;"
      : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self';";

    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp],
        },
      });
    });
  }

  createWindow() {
    this.#mainWindow = new BrowserWindow({
      width: 1280,
      height: 850,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    this.#mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    this.#mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
      const allowedDevOrigin = 'http://localhost:5173';
      if (this.#isDev && targetUrl.startsWith(allowedDevOrigin)) {
        return;
      }
      if (!this.#isDev && targetUrl.startsWith('file://')) {
        return;
      }
      event.preventDefault();
    });

    if (this.#isDev) {
      this.#mainWindow.loadURL('http://localhost:5173');
      this.#mainWindow.webContents.openDevTools();
    } else {
      this.#mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
    }

    this.#mainWindow.on('closed', () => {
      this.#mainWindow = null;
    });
  }

  getMainWindow() {
    return this.#mainWindow;
  }

  setupGlobalErrorHandlers() {
    const sendErrorToFrontend = (type, error) => {
      const message = error instanceof Error ? error.message : String(error ?? 'Unknown error');
      const stack = error instanceof Error ? error.stack : undefined;
      if (this.#mainWindow && !this.#mainWindow.isDestroyed()) {
        this.#mainWindow.webContents.send(IPC_EVENT_CHANNELS.BACKEND_ERROR, {
          type,
          message,
          stack
        });
      }
      console.error(`[${type}]`, error);
    };

    process.on('uncaughtException', (error) => {
      sendErrorToFrontend('UncaughtException', error);
    });

    process.on('unhandledRejection', (reason, promise) => {
      sendErrorToFrontend('UnhandledRejection', reason);
    });
  }
}

module.exports = AppManager;
