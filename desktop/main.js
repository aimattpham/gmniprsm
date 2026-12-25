const { app, BrowserWindow, WebContentsView, ipcMain, session, shell } = require('electron');
const { spawn, spawnSync } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

const PORT = Number(process.env.ALX_PORT || 8430);
const HOST = '127.0.0.1';
const HTTP_PROTO = 'http:' + '//';
const HTTPS_PROTO = 'https:' + '//';
const APP_URL = `${HTTP_PROTO}${HOST}:${PORT}`;
const HEALTH_URL = `${APP_URL}/api/health`;

const EMBEDDED_PARTITION = 'persist:gmni-prsm-apps';
const EMBEDDED_APPS = {
  figma: { label: 'Figma Web', url: `${HTTPS_PROTO}www.figma.com` },
  rive: { label: 'Rive', url: `${HTTPS_PROTO}rive.app` },
  lottie: { label: 'Lottie Creator', url: `${HTTPS_PROTO}creator.lottiefiles.com` },
  meta_ads: { label: 'Meta Ad Library', url: `${HTTPS_PROTO}www.facebook.com/ads/library` },
  vercel: { label: 'Vercel', url: `${HTTPS_PROTO}vercel.com` },
  github: { label: 'GitHub', url: `${HTTPS_PROTO}github.com` },
};

const embeddedViews = new Map();
const embeddedErrors = new Map();
let activeEmbeddedKey = null;
let embeddedSessionConfigured = false;

const REAL_CHROME_VER = process.versions.chrome || '130.0.6723.118';
const REAL_CHROME_MAJOR = REAL_CHROME_VER.split('.')[0] || '130';
const UA_PLATFORM = process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 'Macintosh; Intel Mac OS X 10_15_7';
const CHROME_USER_AGENT =
  `Mozilla/5.0 (${UA_PLATFORM}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${REAL_CHROME_VER} Safari/537.36`;
const CHROME_SEC_CH_UA = `"Chromium";v="${REAL_CHROME_MAJOR}", "Google Chrome";v="${REAL_CHROME_MAJOR}", "Not?A_Brand";v="99"`;
const CHROME_SEC_CH_UA_FULL = `"Chromium";v="${REAL_CHROME_VER}", "Google Chrome";v="${REAL_CHROME_VER}", "Not?A_Brand";v="99.0.0.0"`;
const CHROME_SEC_CH_UA_PLATFORM = process.platform === 'win32' ? '"Windows"' : '"macOS"';
const FIREFOX_AUTH_UA =
  process.platform === 'win32'
    ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0'
    : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:136.0) Gecko/20100101 Firefox/136.0';

app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.userAgentFallback = CHROME_USER_AGENT;

const GOOGLE_AUTH_HOSTS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'gds.google.com',
  'myaccount.google.com',
  'consent.google.com',
];

let mainWindow = null;
let backendProc = null;

function resolveProjectRoot() {
  const candidates = [
    path.resolve(__dirname, '..'),
    path.resolve(process.resourcesPath || '', '..', '..', '..'),
    path.resolve(app.getAppPath(), '..', '..', '..', '..'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'backend', 'server_standalone.py'))) {
      return c;
    }
  }
  return path.resolve(__dirname, '..');
}

function checkHealth() {
  return new Promise((resolve) => {
    const req = http.get(HEALTH_URL, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function findPythonCommand(root) {
  if (root) {
    const venvPy =
      process.platform === 'win32'
        ? path.join(root, 'backend', '.venv', 'Scripts', 'python.exe')
        : path.join(root, 'backend', '.venv', 'bin', 'python');
    if (fs.existsSync(venvPy)) return { cmd: venvPy, args: [] };
  }
  if (process.platform === 'win32') {
    const winCandidates = [
      { cmd: 'py', args: ['-3'] },
      { cmd: 'python', args: [] },
      { cmd: 'python3', args: [] },
    ];
    for (const candidate of winCandidates) {
      try {
        const probe = spawnSync(candidate.cmd, [...candidate.args, '--version'], {
          encoding: 'utf8',
          windowsHide: true,
          timeout: 5000,
        });
        const output = `${probe.stdout || ''}${probe.stderr || ''}`;
        if (probe.status === 0 && /Python 3/.test(output)) return candidate;
      } catch {
        // try next
      }
    }
    return null;
  }
  const macCandidates = [
    '/opt/homebrew/bin/python3.12',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    '/usr/bin/python3',
    'python3',
  ];
  for (const bin of macCandidates) {
    if (bin === 'python3' || fs.existsSync(bin)) return { cmd: bin, args: [] };
  }
  return { cmd: 'python3', args: [] };
}

async function ensureBackendRunning() {
  if (await checkHealth()) return true;
  const root = resolveProjectRoot();
  const scriptPath = path.join(root, 'backend', 'server_standalone.py');
  if (!fs.existsSync(scriptPath)) {
    return false;
  }
  const py = findPythonCommand(root);
  if (!py) return false;
  const bundledTtsRoot = path.join(process.resourcesPath || '', 'bundled_tts');
  const bundledLedaDir = path.join(bundledTtsRoot, 'leda');
  const spawnEnv = { ...process.env, ALX_PORT: String(PORT), ALX_HOST: HOST };
  if (fs.existsSync(bundledTtsRoot)) {
    spawnEnv.GMNI_BUNDLED_TTS_ROOT = bundledTtsRoot;
  }
  if (fs.existsSync(bundledLedaDir)) {
    spawnEnv.GMNI_BUNDLED_TTS_DIR = bundledLedaDir;
  }
  backendProc = spawn(py.cmd, [...py.args, scriptPath], {
    cwd: root,
    env: spawnEnv,
    stdio: 'ignore',
    windowsHide: true,
  });
  backendProc.on('error', () => {
    backendProc = null;
  });

  for (let i = 0; i < 80; i += 1) {
    if (await checkHealth()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

function isGoogleAuthUrl(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return GOOGLE_AUTH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function getUserAgentForUrl(rawUrl) {
  return isGoogleAuthUrl(rawUrl) ? FIREFOX_AUTH_UA : CHROME_USER_AGENT;
}

function isAuthPopupUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const p = parsed.pathname.toLowerCase();
    return (
      GOOGLE_AUTH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) ||
      host.includes('auth') ||
      host.includes('login') ||
      host.includes('oauth') ||
      host.includes('appleid') ||
      host.includes('github.com') ||
      p.includes('oauth') ||
      p.includes('signin') ||
      p.includes('login')
    );
  } catch {
    return false;
  }
}

function configureEmbeddedSession() {
  if (embeddedSessionConfigured) return;
  embeddedSessionConfigured = true;
  const sess = session.fromPartition(EMBEDDED_PARTITION);
  sess.setUserAgent(CHROME_USER_AGENT);
  sess.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...details.requestHeaders };
    const useFirefox = isGoogleAuthUrl(details.url);
    for (const key of Object.keys(headers)) {
      const lower = key.toLowerCase();
      if (lower === 'user-agent' || lower.startsWith('sec-ch-ua')) {
        delete headers[key];
      }
    }
    if (useFirefox) {
      headers['User-Agent'] = FIREFOX_AUTH_UA;
    } else {
      headers['User-Agent'] = CHROME_USER_AGENT;
      headers['Sec-CH-UA'] = CHROME_SEC_CH_UA;
      headers['Sec-CH-UA-Full-Version-List'] = CHROME_SEC_CH_UA_FULL;
      headers['Sec-CH-UA-Platform'] = CHROME_SEC_CH_UA_PLATFORM;
    }
    callback({ requestHeaders: headers });
  });
  sess.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = new Set(['media', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'notifications']);
    callback(allowed.has(permission));
  });
}

function getEmbeddedState(appKey) {
  const meta = EMBEDDED_APPS[appKey] || EMBEDDED_APPS.figma;
  const view = embeddedViews.get(appKey);
  const error = embeddedErrors.get(appKey) || '';
  if (!view || view.webContents.isDestroyed()) {
    return {
      appKey,
      mounted: false,
      url: meta.url,
      title: meta.label,
      canGoBack: false,
      canGoForward: false,
      loading: false,
      zoomFactor: 1,
      error,
    };
  }
  const wc = view.webContents;
  return {
    appKey,
    mounted: true,
    url: wc.getURL() || meta.url,
    title: wc.getTitle() || meta.label,
    canGoBack: wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack(),
    canGoForward: wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward(),
    loading: wc.isLoading(),
    zoomFactor: Number(wc.getZoomFactor().toFixed(2)),
    error,
  };
}

function emitEmbeddedState(appKey) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    mainWindow.webContents.send('embedded:state', getEmbeddedState(appKey));
  } catch {
    // ignore
  }
}

function getOrCreateEmbeddedView(appKey) {
  const meta = EMBEDDED_APPS[appKey];
  if (!meta) throw new Error(`Unsupported embedded app: ${appKey}`);
  const existing = embeddedViews.get(appKey);
  if (existing && !existing.webContents.isDestroyed()) return existing;

  configureEmbeddedSession();
  const view = new WebContentsView({
    webPreferences: {
      partition: EMBEDDED_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  view.setBackgroundColor('#050507');
  view.webContents.setUserAgent(CHROME_USER_AGENT);

  const syncUa = (_ev, url) => {
    if (!url || view.webContents.isDestroyed()) return;
    view.webContents.setUserAgent(getUserAgentForUrl(url));
  };
  view.webContents.on('will-navigate', syncUa);
  view.webContents.on('will-redirect', syncUa);

  view.webContents.setWindowOpenHandler(({ url }) => {
    if (isAuthPopupUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 560,
          height: 720,
          title: `Sign in — ${meta.label}`,
          parent: mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
          backgroundColor: '#050507',
          autoHideMenuBar: true,
          webPreferences: {
            partition: EMBEDDED_PARTITION,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    if (url.startsWith(HTTPS_PROTO) || url.startsWith(HTTP_PROTO)) {
      view.webContents.loadURL(url, { userAgent: getUserAgentForUrl(url) }).catch(() => {});
    }
    return { action: 'deny' };
  });

  view.webContents.on('did-start-loading', () => {
    embeddedErrors.delete(appKey);
    emitEmbeddedState(appKey);
  });
  view.webContents.on('did-finish-load', () => {
    embeddedErrors.delete(appKey);
    emitEmbeddedState(appKey);
  });
  for (const ev of ['did-stop-loading', 'did-navigate', 'did-navigate-in-page', 'page-title-updated']) {
    view.webContents.on(ev, () => emitEmbeddedState(appKey));
  }
  view.webContents.on('did-fail-load', (_ev, code, desc, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    embeddedErrors.set(appKey, desc || `Load failed (${code})`);
    emitEmbeddedState(appKey);
  });

  view.webContents.loadURL(meta.url, { userAgent: CHROME_USER_AGENT }).catch(() => {});
  embeddedViews.set(appKey, view);
  return view;
}

function detachAllEmbeddedViews() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  for (const view of embeddedViews.values()) {
    try {
      mainWindow.contentView.removeChildView(view);
    } catch {
      // not attached
    }
  }
  activeEmbeddedKey = null;
}

function destroyAllEmbeddedViews() {
  detachAllEmbeddedViews();
  for (const view of embeddedViews.values()) {
    try {
      if (!view.webContents.isDestroyed()) {
        view.webContents.close({ waitForBeforeUnload: false });
      }
    } catch {
      // ignore
    }
  }
  embeddedViews.clear();
}

function sanitizeBounds(bounds) {
  return {
    x: Math.max(0, Math.round(Number(bounds?.x) || 0)),
    y: Math.max(0, Math.round(Number(bounds?.y) || 0)),
    width: Math.max(120, Math.round(Number(bounds?.width) || 700)),
    height: Math.max(120, Math.round(Number(bounds?.height) || 500)),
  };
}

function attachAndShowEmbeddedView(appKey, bounds) {
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
  const view = getOrCreateEmbeddedView(appKey);
  if (activeEmbeddedKey && activeEmbeddedKey !== appKey) {
    const prev = embeddedViews.get(activeEmbeddedKey);
    if (prev) {
      try {
        mainWindow.contentView.removeChildView(prev);
      } catch {
        // ignore
      }
    }
  }
  try {
    mainWindow.contentView.removeChildView(view);
  } catch {
    // not attached
  }
  mainWindow.contentView.addChildView(view);
  view.setBounds(sanitizeBounds(bounds));
  activeEmbeddedKey = appKey;

  const curUrl = view.webContents.getURL() || '';
  if (!curUrl || curUrl === 'about:blank' || curUrl.startsWith('chrome-error://')) {
    embeddedErrors.delete(appKey);
    view.webContents.loadURL(EMBEDDED_APPS[appKey].url, { userAgent: CHROME_USER_AGENT }).catch(() => {});
  }
  emitEmbeddedState(appKey);
  return { ok: true, state: getEmbeddedState(appKey) };
}

function setupEmbeddedIpc() {
  ipcMain.handle('embedded:show', (_ev, { appKey, bounds }) => attachAndShowEmbeddedView(appKey, bounds));
  ipcMain.handle('embedded:hide', () => {
    detachAllEmbeddedViews();
    return { ok: true };
  });
  ipcMain.handle('embedded:set-bounds', (_ev, { appKey, bounds }) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    if (activeEmbeddedKey === null && bounds && Number(bounds.width) >= 60 && Number(bounds.height) >= 60) {
      return attachAndShowEmbeddedView(appKey, bounds);
    }
    if (activeEmbeddedKey !== appKey) return { ok: true };
    const view = embeddedViews.get(appKey);
    if (view && !view.webContents.isDestroyed()) {
      view.setBounds(sanitizeBounds(bounds));
    }
    return { ok: true };
  });
  ipcMain.handle('embedded:navigate', (_ev, { appKey, action }) => {
    const view = getOrCreateEmbeddedView(appKey);
    const wc = view.webContents;
    const canBack = wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack();
    const canFwd = wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward();
    if (action === 'back' && canBack) {
      if (wc.navigationHistory) wc.navigationHistory.goBack();
      else wc.goBack();
    } else if (action === 'forward' && canFwd) {
      if (wc.navigationHistory) wc.navigationHistory.goForward();
      else wc.goForward();
    } else if (action === 'reload') {
      embeddedErrors.delete(appKey);
      wc.reload();
    } else if (action === 'home') {
      embeddedErrors.delete(appKey);
      wc.loadURL(EMBEDDED_APPS[appKey].url, { userAgent: CHROME_USER_AGENT }).catch(() => {});
    }
    emitEmbeddedState(appKey);
    return { ok: true, state: getEmbeddedState(appKey) };
  });
  ipcMain.handle('embedded:zoom', (_ev, { appKey, mode }) => {
    const view = getOrCreateEmbeddedView(appKey);
    const wc = view.webContents;
    const cur = wc.getZoomFactor();
    const next =
      mode === 'in'
        ? Math.min(2.0, Number((cur + 0.1).toFixed(2)))
        : mode === 'out'
        ? Math.max(0.5, Number((cur - 0.1).toFixed(2)))
        : 1.0;
    wc.setZoomFactor(next);
    emitEmbeddedState(appKey);
    return { ok: true, zoomFactor: next };
  });
  ipcMain.handle('embedded:open-external', (_ev, { appKey, url }) => {
    const view = embeddedViews.get(appKey);
    const target = url || (view && !view.webContents.isDestroyed() ? view.webContents.getURL() : '') || EMBEDDED_APPS[appKey]?.url;
    if (target) shell.openExternal(target);
    return { ok: true, url: target };
  });
  ipcMain.handle('embedded:clear-session', async () => {
    embeddedErrors.clear();
    const sess = session.fromPartition(EMBEDDED_PARTITION);
    await sess.clearStorageData();
    await sess.clearCache();
    for (const [k, v] of embeddedViews.entries()) {
      if (!v.webContents.isDestroyed()) {
        v.webContents.loadURL(EMBEDDED_APPS[k].url, { userAgent: CHROME_USER_AGENT }).catch(() => {});
      }
    }
    return { ok: true };
  });
  ipcMain.handle('embedded:get-state', (_ev, { appKey }) => ({ ok: true, state: getEmbeddedState(appKey) }));
}

function splashDataUrl() {
  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body {
          margin: 0; height: 100vh; display: flex; align-items: center; justify-content: center;
          background: radial-gradient(60% 45% at 50% 0%, rgba(139,92,246,0.20), #050507 72%);
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif; color: #FAFAFA;
        }
        .card {
          padding: 36px 52px; border-radius: 22px; background: linear-gradient(180deg, rgba(24,24,33,0.94), rgba(14,14,20,0.98));
          border: 1px solid rgba(255,255,255,0.11);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.15), 0 28px 68px -18px rgba(0,0,0,0.94);
          text-align: center;
        }
        .badge {
          font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
          color: #A78BFA; font-weight: 700; margin-bottom: 10px;
        }
        .title { font-size: 26px; font-weight: 800; letter-spacing: -0.025em; }
        .sub { font-size: 13px; color: #B4B0A8; margin-top: 8px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="badge">Alex's Design Career HQ</div>
        <div class="title">GMNI PRSM Design/Developer Mastery Accelerator</div>
        <div class="sub">Starting local studio engine, embedded apps &amp; Prism Sensei AI...</div>
      </div>
    </body>
  </html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

async function createWindow() {
  const isMac = process.platform === 'darwin';
  const iconPath = path.join(
    resolveProjectRoot(),
    'assets',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );
  mainWindow = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: "GMNI PRSM Design/Developer Mastery Accelerator",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#050507',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: isMac ? { x: 18, y: 18 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(HTTP_PROTO) || url.startsWith(HTTPS_PROTO)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('did-start-navigation', (_ev, _url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) detachAllEmbeddedViews();
  });

  await mainWindow.loadURL(splashDataUrl());
  const ready = await ensureBackendRunning();

  if (ready) {
    await mainWindow.loadURL(APP_URL);
  } else {
    const distIndex = path.join(resolveProjectRoot(), 'frontend', 'dist', 'index.html');
    if (fs.existsSync(distIndex)) {
      await mainWindow.loadFile(distIndex);
    }
  }
}

app.setName("GMNI PRSM Design/Developer Mastery Accelerator");

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = new Set([
      'media',
      'audioCapture',
      'clipboard-read',
      'clipboard-sanitized-write',
      'fullscreen',
      'notifications',
    ]);
    callback(allowed.has(permission));
  });
  setupEmbeddedIpc();
  void createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on('before-quit', () => {
  destroyAllEmbeddedViews();
  if (backendProc && !backendProc.killed) {
    try {
      backendProc.kill();
    } catch {
      // ignore
    }
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
