const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const CONFIG_PATH = path.join(app.getPath('userData'), 'desktop-config.json');
const DEFAULT_REMOTE_URL = 'https://mhmdsfwt371.github.io/nusuk-1448h-opshub/';

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
    }
  } catch {}
  return { mode: 'local', remoteUrl: DEFAULT_REMOTE_URL };
}

function saveConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch {}
}

// IPC 1: Direct CORS-free API sync with https://survey.nusukcard.net/api
ipcMain.handle('portal:sync', async (_evt, { portalUrl, email, password }) => {
  try {
    const base = String(portalUrl || 'https://survey.nusukcard.net').replace(/\/$/, '');
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!loginRes.ok) {
      return { ok: false, error: `فشل تسجيل الدخول في البوابة (رمز ${loginRes.status})` };
    }
    const auth = await loginRes.json();
    if (!auth?.token) {
      return { ok: false, error: 'لم يُرجع الخادم رمز دخول صالح (Bearer Token).' };
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`,
    };

    const queryCol = async (col) => {
      const r = await fetch(`${base}/api/db/query`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ col, limit: 5000 }),
      });
      if (!r.ok) return [];
      const j = await r.json();
      return Array.isArray(j?.docs) ? j.docs : [];
    };

    const [sites, recs, inss, teams] = await Promise.all([
      queryCol('sites'),
      queryCol('recs'),
      queryCol('inss'),
      queryCol('teams'),
    ]);

    return {
      ok: true,
      rawCounts: {
        sites: sites.length,
        visits_recs: recs.length,
        installs: inss.length,
        teams: teams.length,
      },
      summary: {
        ...(sites.length > 0 ? { totalPortalScope: sites.length } : {}),
        ...(recs.length > 0 ? { visitedCount: recs.length } : {}),
        ...(inss.length > 0 ? { installedOnPortal: inss.length } : {}),
        lastApiSyncAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'خطأ في الاتصال بالبوابة' };
  }
});

// IPC 2: Direct read of OneDrive synced Tasks Excel file on Windows laptop
ipcMain.handle('onedrive:readTasks', async (_evt, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: `لم يتم العثور على الملف في المسار: ${filePath}` };
    }
    const stat = fs.statSync(filePath);
    const buf = fs.readFileSync(filePath);
    return {
      ok: true,
      base64: buf.toString('base64'),
      mtime: stat.mtime.toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        'تعذر قراءة ملف OneDrive (تأكد أن OneDrive قام بتنزيل الملف محلياً أو أغلق الملف إن كان مقفلاً للكتابة).',
    };
  }
});

let mainWindow = null;

function loadTarget(win, cfg) {
  const localIndex = path.join(__dirname, '..', 'dist', 'index.html');
  if (cfg.mode === 'remote' && cfg.remoteUrl) {
    win.loadURL(cfg.remoteUrl).catch(() => {
      win.loadFile(localIndex);
    });
  } else {
    win.loadFile(localIndex);
  }
}

function buildAppMenu(win) {
  const cfg = readConfig();
  const template = [
    {
      label: 'وضع التشغيل والمزامنة',
      submenu: [
        {
          label: 'الوضع المدمج فائق السرعة (موصى به — يدعم API البوابة و OneDrive ومزامنة GitHub)',
          type: 'radio',
          checked: cfg.mode !== 'remote',
          click: () => {
            const next = { ...readConfig(), mode: 'local' };
            saveConfig(next);
            loadTarget(win, next);
          },
        },
        {
          label: 'الوضع السحابي المباشر من GitHub Pages (تحديث تلقائي للواجهة)',
          type: 'radio',
          checked: cfg.mode === 'remote',
          click: () => {
            const next = { ...readConfig(), mode: 'remote' };
            saveConfig(next);
            loadTarget(win, next);
          },
        },
        { type: 'separator' },
        {
          label: 'فتح بوابة المسح (survey.nusukcard.net) في المتصفح',
          click: () => shell.openExternal('https://survey.nusukcard.net/'),
        },
        {
          label: 'فتح مستودع GitHub في المتصفح',
          click: () => shell.openExternal('https://github.com/mhmdsfwt371/nusuk-1448h-opshub'),
        },
        { type: 'separator' },
        { label: 'إغلاق البرنامج', role: 'quit' },
      ],
    },
    {
      label: 'العرض وغرفة العمليات',
      submenu: [
        { label: 'ملء الشاشة لشاشات العرض (F11)', role: 'togglefullscreen' },
        { label: 'تحديث الشاشة (F5)', role: 'reload' },
        { type: 'separator' },
        { label: 'تكبير (Zoom In)', role: 'zoomIn' },
        { label: 'تصغير (Zoom Out)', role: 'zoomOut' },
        { label: 'الحجم الافتراضي', role: 'resetZoom' },
        { type: 'separator' },
        {
          label: 'طباعة تقرير القيادة (Ctrl+P)',
          accelerator: 'CmdOrCtrl+P',
          click: () => win.webContents.print(),
        },
      ],
    },
    {
      label: 'حول المنظومة',
      submenu: [
        {
          label: 'عن Nusuk OpsHub 1448H (v3.0)',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'Nusuk OpsHub 1448H — v3.0',
              message: 'منظومة أفاقي الموحدة لإدارة وتشغيل مشروع قارئات نُسُك 1448هـ',
              detail:
                'الإصدار 3.0 — يشمل الربط المباشر بـ API بوابة المسح (survey.nusukcard.net)، ومزامنة شيت المهام من OneDrive (81 مهمة)، ومساعد اجتماعات الأحد والأربعاء الذكي، ومنظومة Excel الشاملة (16 شيت).',
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 940,
    minWidth: 1024,
    minHeight: 700,
    title: 'Nusuk OpsHub 1448H | منظومة أفاقي لقارئات نُسُك',
    backgroundColor: '#020617',
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const cfg = readConfig();
  buildAppMenu(mainWindow);
  loadTarget(mainWindow, cfg);

  mainWindow.webContents.on('did-fail-load', () => {
    const localIndex = path.join(__dirname, '..', 'dist', 'index.html');
    if (fs.existsSync(localIndex)) {
      mainWindow.loadFile(localIndex);
    }
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
