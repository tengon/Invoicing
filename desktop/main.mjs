// Invoicing System and Marketing - proses utama Electron.
// Alur: jalankan PostgreSQL embedded -> (pertama kali) buat DB + skema + seed
//       -> jalankan server Next.js standalone -> buka jendela aplikasi.

import { app, BrowserWindow, dialog, shell } from 'electron';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DB_NAME = 'ias';
const DB_USER = 'ias';

// Lokasi resource: saat dev ada di ./build, saat terpasang ada di resources/.
const RES_DIR = app.isPackaged ? process.resourcesPath : path.join(__dirname, 'build');
const SERVER_DIR = path.join(RES_DIR, 'server');
const INIT_SQL = path.join(RES_DIR, 'init.sql');

// Data pengguna: %APPDATA%\Invoicing System and Marketing\
const USER_DIR = app.getPath('userData');
const PG_DIR = path.join(USER_DIR, 'pgdata');
const CONFIG_FILE = path.join(USER_DIR, 'config.json');
const LOG_FILE = path.join(USER_DIR, 'app.log');

let mainWindow = null;
let pgServer = null;
let nextProc = null;
let quitting = false;

function log(...args) {
  const line = `[${new Date().toISOString()}] ${args.join(' ')}\n`;
  try { fs.appendFileSync(LOG_FILE, line); } catch { /* abaikan */ }
  process.stdout.write(line);
}

// ---------------------------------------------------------------- konfigurasi
function loadConfig() {
  // Jika data lama dari nama aplikasi sebelumnya masih ada dan belum dipindah, salin otomatis.
  const oldDir = path.join(app.getPath('appData'), 'Krishand Invoicing');
  if (!fs.existsSync(CONFIG_FILE) && fs.existsSync(path.join(oldDir, 'config.json'))) {
    try {
      fs.cpSync(oldDir, USER_DIR, { recursive: true, force: false });
      log('Migrasi data pengguna dari', oldDir, 'ke', USER_DIR);
    } catch (e) {
      log('Gagal migrasi data lama:', e?.message ?? e);
    }
  }

  let cfg = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { cfg = {}; }
  }
  let changed = false;
  if (!cfg.jwtSecret) { cfg.jwtSecret = crypto.randomBytes(48).toString('hex'); changed = true; }
  if (!cfg.dbPassword) { cfg.dbPassword = crypto.randomBytes(18).toString('hex'); changed = true; }
  if (!cfg.dbPort) { cfg.dbPort = 54329; changed = true; } // beda dari 5432 agar tidak bentrok dengan Postgres/Docker lain
  if (changed) {
    fs.mkdirSync(USER_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
  }
  return cfg;
}

function setStatus(text) {
  log('STATUS', text);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents
      .executeJavaScript(`document.getElementById('status') && (document.getElementById('status').textContent = ${JSON.stringify(text)})`)
      .catch(() => {});
  }
}

// ------------------------------------------------------------------ utilitas
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function waitForPort(port, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const sock = net.connect(port, '127.0.0.1');
      sock.once('connect', () => { sock.destroy(); resolve(); });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) reject(new Error(`Server tidak merespons di port ${port}`));
        else setTimeout(tryOnce, 300);
      });
    };
    tryOnce();
  });
}

// Menjalankan skrip Node memakai runtime Node bawaan Electron.
function runNode(script, env, cwd) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [script], {
      cwd,
      env: { ...process.env, ...env, ELECTRON_RUN_AS_NODE: '1' },
      windowsHide: true,
    });
    p.stdout.on('data', (d) => log('[seed]', d.toString().trim()));
    p.stderr.on('data', (d) => log('[seed:err]', d.toString().trim()));
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${path.basename(script)} keluar dengan kode ${code}`))));
    p.on('error', reject);
  });
}

// ----------------------------------------------------------------- database
async function startDatabase(cfg) {
  const firstRun = !fs.existsSync(path.join(PG_DIR, 'PG_VERSION'));

  if (firstRun && fs.existsSync(PG_DIR)) {
    // Jika pgdata ada tetapi PG_VERSION tidak ada (mis. gagal init / gagal salin sebelumnya),
    // coba pulihkan dari folder lama bila ada, atau kosongkan agar initdb tidak gagal.
    const oldPgDir = path.join(app.getPath('appData'), 'Krishand Invoicing', 'pgdata');
    fs.rmSync(PG_DIR, { recursive: true, force: true });
    if (fs.existsSync(path.join(oldPgDir, 'PG_VERSION'))) {
      try {
        fs.cpSync(oldPgDir, PG_DIR, { recursive: true, force: true });
        log('Memulihkan pgdata dari', oldPgDir);
      } catch (e) {
        log('Gagal menyalin pgdata lama, membuat baru:', e?.message ?? e);
        fs.rmSync(PG_DIR, { recursive: true, force: true });
      }
    }
  }

  const needInitDb = !fs.existsSync(path.join(PG_DIR, 'PG_VERSION'));

  pgServer = new EmbeddedPostgres({
    databaseDir: PG_DIR,
    user: DB_USER,
    password: cfg.dbPassword,
    port: cfg.dbPort,
    persistent: true,
    // Paksa UTF8 (default Windows bisa WIN1252) agar semua karakter aman.
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: (m) => log('[pg]', String(m).trim()),
    onError: (m) => log('[pg:err]', String(m).trim()),
  });

  if (needInitDb) {
    setStatus('Inisialisasi database (hanya pertama kali)...');
    await pgServer.initialise();
  }

  setStatus('Menjalankan database...');
  await pgServer.start();

  const databaseUrl = `postgresql://${DB_USER}:${encodeURIComponent(cfg.dbPassword)}@127.0.0.1:${cfg.dbPort}/${DB_NAME}?schema=public`;

  // Buat database & skema bila belum ada.
  const admin = new pg.Client({ host: '127.0.0.1', port: cfg.dbPort, user: DB_USER, password: cfg.dbPassword, database: 'postgres' });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${DB_NAME}"`);
  }
  await admin.end();

  const db = new pg.Client({ host: '127.0.0.1', port: cfg.dbPort, user: DB_USER, password: cfg.dbPassword, database: DB_NAME });
  await db.connect();
  const hasSchema = await db.query(
    "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' LIMIT 1",
  );
  const needInit = hasSchema.rowCount === 0;
  if (needInit) {
    setStatus('Membuat struktur tabel...');
    await db.query(fs.readFileSync(INIT_SQL, 'utf8'));
  }
  await db.end();

  if (needInit) {
    setStatus('Mengisi data awal...');
    await runNode(path.join(SERVER_DIR, 'seed.cjs'), { DATABASE_URL: databaseUrl, NODE_ENV: 'production' }, SERVER_DIR);
  }

  return databaseUrl;
}

// ------------------------------------------------------------ server Next.js
async function startNextServer(cfg, databaseUrl) {
  setStatus('Menjalankan server aplikasi...');
  const port = await getFreePort();

  nextProc = spawn(process.execPath, [path.join(SERVER_DIR, 'server.js')], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      DATABASE_URL: databaseUrl,
      JWT_SECRET: cfg.jwtSecret,
    },
    windowsHide: true,
  });
  nextProc.stdout.on('data', (d) => log('[next]', d.toString().trim()));
  nextProc.stderr.on('data', (d) => log('[next:err]', d.toString().trim()));
  nextProc.on('exit', (code) => {
    log('[next] keluar dengan kode', code);
    if (!quitting) {
      dialog.showErrorBox('Invoicing System and Marketing', `Server aplikasi berhenti tiba-tiba (kode ${code}).\nLihat log: ${LOG_FILE}`);
      app.quit();
    }
  });

  await waitForPort(port);
  return `http://localhost:${port}`;
}

// ------------------------------------------------------------------- jendela
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    title: 'Invoicing System and Marketing',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  mainWindow.once('ready-to-show', () => { mainWindow.maximize(); mainWindow.show(); });
  // Menutup jendela utama = keluar aplikasi (walau jendela cetak masih terbuka).
  mainWindow.on('closed', () => { mainWindow = null; app.quit(); });
  mainWindow.loadFile(path.join(__dirname, 'loading.html'));
  return mainWindow;
}

function isInternalUrl(url, baseUrl) {
  try {
    const u = new URL(url);
    const b = new URL(baseUrl);
    const isLocalHost = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    return isLocalHost && u.port === b.port;
  } catch {
    return false;
  }
}

function wireNavigation(win, baseUrl) {
  // Halaman internal (mis. /print/...) dibuka di jendela Electron baru; link luar ke browser default.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternalUrl(url, baseUrl)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1000,
          height: 800,
          autoHideMenuBar: true,
          icon: path.join(__dirname, 'icon.ico'),
        },
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!isInternalUrl(url, baseUrl)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
}

// ---------------------------------------------------------------- shutdown
async function shutdown() {
  if (nextProc && nextProc.exitCode === null) {
    try { nextProc.kill(); } catch { /* abaikan */ }
  }
  if (pgServer) {
    try { await pgServer.stop(); } catch (e) { log('Gagal menghentikan database:', e?.message ?? e); }
    pgServer = null;
  }
}

// ---------------------------------------------------------------------- main
if (!app.requestSingleInstanceLock()) {
  // Hanya satu instance (database tidak boleh dijalankan dua kali).
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });

  app.whenReady().then(async () => {
    const win = createWindow();
    try {
      const cfg = loadConfig();
      const databaseUrl = await startDatabase(cfg);
      const baseUrl = await startNextServer(cfg, databaseUrl);
      wireNavigation(win, baseUrl);
      await win.loadURL(baseUrl);
    } catch (err) {
      log('FATAL', err?.stack ?? String(err));
      dialog.showErrorBox('Invoicing System and Marketing', `Gagal memulai aplikasi:\n${err?.message ?? err}\n\nLog: ${LOG_FILE}`);
      quitting = true;
      await shutdown();
      app.exit(1);
    }
  });

  app.on('window-all-closed', () => app.quit());

  app.on('before-quit', async (e) => {
    if (quitting) return;
    e.preventDefault();
    quitting = true;
    await shutdown();
    app.exit(0);
  });
}
