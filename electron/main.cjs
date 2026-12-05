const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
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
          label: 'الوضع المدمج فائق السرعة (Offline + مزامنة GitHub)',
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
          label: 'فتح مستودع GitHub في المتصفح الخارجي',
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
          label: 'عن Nusuk OpsHub 1448H',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'Nusuk OpsHub 1448H',
              message: 'منظومة أفاقي الموحدة لإدارة وتشغيل مشروع قارئات نُسُك 1448هـ',
              detail:
                'الإصدار 2.0 — يدعم العمل المزدوج (سطح المكتب .exe + صفحة الويب على GitHub) مع استيراد وتصدير Excel الشامل (14 شيت) وتصدير Primavera P6 (.xer).',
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
    width: 1480,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: 'Nusuk OpsHub 1448H | منظومة أفاقي لقارئات نُسُك',
    backgroundColor: '#020617',
    autoHideMenuBar: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const cfg = readConfig();
  buildAppMenu(mainWindow);
  loadTarget(mainWindow, cfg);

  // Fallback to local bundle if remote GitHub Pages isn't published yet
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
