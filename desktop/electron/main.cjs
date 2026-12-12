// Rrugo desktop app (Electron main process).
const { app, BrowserWindow, Menu, net, protocol, shell, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const isDev = !app.isPackaged && process.env.RRUGO_DEV === '1';
const DEV_URL = process.env.RRUGO_DEV_URL || 'http://localhost:5173';
const DIST = path.join(__dirname, '..', 'dist');

// The built site is served from app://rrugo/ so it has a real origin (needed for CORS, storage and fetch).
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
const loadState = () => {
  try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { width: 1280, height: 820 }; }
};
const saveState = (win) => {
  try {
    const bounds = win.getNormalBounds();
    fs.writeFileSync(stateFile(), JSON.stringify({ ...bounds, maximized: win.isMaximized() }));
  } catch { /* not fatal */ }
};

let mainWindow = null;

function createWindow() {
  const state = loadState();
  nativeTheme.themeSource = 'light';

  mainWindow = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 360,
    minHeight: 560,
    show: false,
    title: 'Rrugo',
    backgroundColor: '#0F172A',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  if (state.maximized) mainWindow.maximize();
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', () => saveState(mainWindow));

  // Links to other sites open in the user's browser, never inside the app.
  const isInternal = (url) => url.startsWith('app://rrugo') || (isDev && url.startsWith(DEV_URL));
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|mailto:|tel:)/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isInternal(url)) {
      event.preventDefault();
      if (/^(https?:|mailto:|tel:)/.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.loadURL(isDev ? DEV_URL : 'app://rrugo/index.html');
  if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
}

function buildMenu() {
  const template = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Rrugo', submenu: [{ role: 'reload', label: 'Rifresko' }, { role: 'togglefullscreen', label: 'Ekran i plotë' }, { type: 'separator' }, { role: 'quit', label: 'Dil' }] },
    { label: 'Pamja', submenu: [{ role: 'zoomIn', label: 'Zmadho' }, { role: 'zoomOut', label: 'Zvogëlo' }, { role: 'resetZoom', label: 'Madhësia origjinale' }, ...(isDev ? [{ role: 'toggleDevTools' }] : [])] },
    { role: 'editMenu', label: 'Ndrysho' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    let file = path.normalize(path.join(DIST, decodeURIComponent(pathname)));
    // Never serve anything outside the built site; unknown paths fall back to the SPA entry.
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(DIST, 'index.html');
    }
    return net.fetch(pathToFileURL(file).toString());
  });

  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
