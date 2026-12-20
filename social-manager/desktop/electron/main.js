// Electron main process: starts the backend, then opens the window on it.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { forRenderer, loadAll, merge, saveAll } from './settings.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(here, '..');
const backendDir = path.resolve(desktopDir, '..');
const backendEntry = path.join(backendDir, 'dist', 'index.js');
const uiDir = path.join(desktopDir, 'dist');
const devUrl = process.env.VITE_DEV_URL; // set by `npm run dev`

// Lets a second copy (or a test) keep its data somewhere else.
if (process.env.SOCIAL_MANAGER_USER_DATA) app.setPath('userData', process.env.SOCIAL_MANAGER_USER_DATA);

let state = null;
let backend = null;
let win = null;
let quitting = false;

const baseUrl = () => `http://127.0.0.1:${state.settings.port}`;

function backendEnv() {
  const s = state.settings;
  return {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
    PORT: String(s.port),
    PUBLIC_URL: s.publicUrl || baseUrl(),
    DATA_DIR: path.join(app.getPath('userData'), 'data'),
    PIPELINE_OUT_DIR: s.pipelineOutDir || path.resolve(backendDir, '..', 'pipeline', 'out'),
    UI_DIR: uiDir,
    TOKEN_ENCRYPTION_KEY: state.encryptionKey,
    ADMIN_API_TOKEN: state.adminToken,
    TIKTOK_CLIENT_KEY: s.tiktokClientKey,
    TIKTOK_CLIENT_SECRET: s.tiktokClientSecret,
    TIKTOK_PRIVACY_LEVEL: s.tiktokPrivacyLevel,
    TIKTOK_BRANDED_CONTENT: String(s.tiktokBrandedContent),
    INSTAGRAM_APP_ID: s.instagramAppId,
    INSTAGRAM_APP_SECRET: s.instagramAppSecret,
    FACEBOOK_APP_ID: s.facebookAppId,
    FACEBOOK_APP_SECRET: s.facebookAppSecret,
    META_GRAPH_VERSION: s.graphVersion,
  };
}

async function waitForHealth(timeoutMs = 20_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const r = await fetch(`${baseUrl()}/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`the backend did not start on port ${state.settings.port}; see backend.log in ${app.getPath('userData')}`);
}

async function startBackend() {
  if (!existsSync(backendEntry)) throw new Error(`backend is not built: run "npm run build" in ${backendDir}`);
  const log = createWriteStream(path.join(app.getPath('userData'), 'backend.log'), { flags: 'a' });
  // cwd is the app-data folder so a developer's social-manager/.env is not picked up.
  backend = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', backendEntry], { env: backendEnv(), cwd: app.getPath('userData') });
  backend.stdout.pipe(log);
  backend.stderr.pipe(log);
  const proc = backend;
  proc.on('exit', (code) => {
    if (backend === proc && !quitting) {
      backend = null;
      dialog.showErrorBox('Social Manager', `The backend stopped (code ${code}). Details are in backend.log in ${app.getPath('userData')}.`);
    }
  });
  await waitForHealth();
}

async function stopBackend() {
  const proc = backend;
  backend = null;
  if (!proc || proc.exitCode !== null) return;
  await new Promise((resolve) => { proc.once('exit', resolve); proc.kill('SIGTERM'); setTimeout(resolve, 5000); });
}

function isAppUrl(url) {
  return url.startsWith(baseUrl() + '/') || (devUrl && url.startsWith(devUrl));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#0c0c14',
    title: 'Social Manager',
    titleBarStyle: 'hidden',
    ...(process.platform === 'darwin'
      ? { trafficLightPosition: { x: 20, y: 22 } }
      : { titleBarOverlay: { color: '#0c0c14', symbolColor: '#c9c9de', height: 64 } }),
    webPreferences: {
      preload: path.join(here, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  // Platform logins open in the user's own browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!isAppUrl(url)) e.preventDefault(); });
  void win.loadURL(devUrl || `${baseUrl()}/`);
}

ipcMain.on('config:get', (e) => {
  e.returnValue = { token: state.adminToken, platform: process.platform, apiBase: devUrl ? '' : baseUrl() };
});
ipcMain.handle('settings:get', () => forRenderer(state.settings));
ipcMain.handle('settings:save', async (_e, incoming) => {
  const next = merge(state.settings, incoming);
  saveAll(next, state.encryptionKey, state.adminToken);
  state = { ...state, settings: next };
  await stopBackend();
  await startBackend();
  if (!devUrl) await win?.loadURL(`${baseUrl()}/`);
  return forRenderer(next);
});
ipcMain.handle('open-external', (_e, url) => {
  if (typeof url === 'string' && url.startsWith('https://')) return shell.openExternal(url);
});
ipcMain.handle('pick-folder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

app.whenReady().then(async () => {
  mkdirSync(app.getPath('userData'), { recursive: true });
  state = loadAll();
  try {
    await startBackend();
  } catch (err) {
    dialog.showErrorBox('Social Manager could not start', err.message);
    app.quit();
    return;
  }
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', (e) => {
  if (quitting || !backend) return;
  e.preventDefault();
  quitting = true;
  void stopBackend().then(() => app.quit());
});
