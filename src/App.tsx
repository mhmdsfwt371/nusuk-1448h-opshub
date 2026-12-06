import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarRange,
  CloudCog,
  CloudDownload,
  CloudLightning,
  CloudUpload,
  Copy,
  Cpu,
  Globe,
  Layers,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  Package,
  Palette,
  Presentation,
  Radio,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { INITIAL_PROJECT_STATE } from './data/seedData';
import {
  AccentPalette,
  AssetItem,
  DesignMode,
  ExecutionSubTab,
  FieldPoint,
  GitHubSyncConfig,
  IncidentTicket,
  ProjectState,
  SimpleNavTab,
} from './types';
import { OverviewStudio } from './components/OverviewStudio';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { PortalAndTasksView } from './components/PortalAndTasksView';
import { ShokryQuickUpdatePanel } from './components/ShokryQuickUpdatePanel';
import { MeetingCopilotView } from './components/MeetingCopilotView';
import { ScheduleGanttView } from './components/ScheduleGanttView';
import { FieldRolloutView } from './components/FieldRolloutView';
import { MobileFieldApp } from './components/MobileFieldApp';
import { MashaerMapView } from './components/MashaerMapView';
import { ProcurementView } from './components/ProcurementView';
import { AssetCmdbView } from './components/AssetCmdbView';
import { OperationsSlaView } from './components/OperationsSlaView';
import { GovernanceView } from './components/GovernanceView';
import { TeamRosterView } from './components/TeamRosterView';
import { SyncExportView } from './components/SyncExportView';
import { pullStateFromGitHub, pushStateToGitHub } from './utils/githubSync';
import { exportProjectToExcel } from './utils/exporters';
import { buildDailyExecutiveBrief } from './utils/dailyBrief';
import { useBilingualDomSync } from './utils/enDictionary';

const STORAGE_KEY = 'afaqy_nusuk_1448h_opshub_state_v3';
const SYNC_KEY = 'afaqy_nusuk_1448h_sync_cfg_v2';
const PREF_KEY = 'afaqy_nusuk_1448h_ui_prefs_v4';
const DEFAULT_ONEDRIVE_PATH =
  'C:\\Users\\Safwat\\OneDrive - AFAQY\\Mina-Project\\Nusuk Readers 1448\\المهام - 18-10-2026 (4).xlsx';

const MAIN_NAV: {
  id: SimpleNavTab;
  label: string;
  labelEn: string;
  short: string;
  shortEn: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'النظرة العامة', labelEn: 'Executive Overview', short: 'الرئيسية', shortEn: 'Overview', icon: LayoutDashboard },
  { id: 'tasks_survey', label: 'المسح والمهام (81)', labelEn: 'Survey & Tasks (81)', short: 'المهام', shortEn: 'Tasks', icon: CloudLightning },
  { id: 'execution', label: 'التنفيذ والفرق والتوريد', labelEn: 'Execution, Teams & Supply', short: 'التنفيذ', shortEn: 'Execution', icon: Layers },
  { id: 'meetings', label: 'اجتماع الأحد والأربعاء', labelEn: 'Sun/Wed Meetings AI', short: 'الاجتماعات', shortEn: 'Meetings', icon: Bot },
  { id: 'sync', label: 'المزامنة والفريق', labelEn: 'Sync & Exports', short: 'المزامنة', shortEn: 'Sync', icon: CloudCog },
];

const EXECUTION_SUBS: { id: ExecutionSubTab; label: string; labelEn: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'team_roster', label: 'الفرق والأشخاص', labelEn: 'Team Roster', icon: Users },
  { id: 'schedule', label: 'الجدول P6', labelEn: 'Schedule P6', icon: CalendarRange },
  { id: 'field', label: 'المواقع الـ 11', labelEn: '11 Zones', icon: Package },
  { id: 'map', label: 'خريطة المشاعر', labelEn: 'Mashaer Map', icon: Map },
  { id: 'mobile', label: 'تطبيق الفني', labelEn: 'Field App', icon: Smartphone },
  { id: 'procurement', label: 'الموردون والتوريد', labelEn: 'Vendors & Supply', icon: Truck },
  { id: 'assets', label: 'الأصول CMDB', labelEn: 'Assets CMDB', icon: Cpu },
  { id: 'operations', label: 'العمليات SLA', labelEn: 'Operations SLA', icon: Activity },
  { id: 'governance', label: 'المخاطر والحوكمة', labelEn: 'Risks & Governance', icon: ShieldCheck },
];

const DESIGN_MODES: {
  id: DesignMode;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'royal', label: 'ملكي تنفيذي', labelEn: 'Royal', desc: 'بطاقات قابلة للفتح وهادئ', descEn: 'Calm expandable KPI cards', icon: LayoutDashboard },
  { id: 'warroom', label: 'غرفة عمليات', labelEn: 'War-Room', desc: 'داكن حي + Bento + TV Mode', descEn: 'Dark HUD + Bento + TV Mode', icon: Radio },
  { id: 'glass', label: 'زجاجي عصري', labelEn: 'Glass', desc: 'شريط عائم + تركيز بدون زحام', descEn: 'Floating Dock + Spotlight', icon: Sparkles },
  { id: 'story', label: 'عرض شرائح', labelEn: 'Slides', desc: '5 شرائح تفاعلية للاجتماعات', descEn: '5-slide live presentation', icon: Presentation },
];

const ACCENTS: { id: AccentPalette; label: string; labelEn: string; swatch: string }[] = [
  { id: 'emerald', label: 'زمردي نُسُك', labelEn: 'Nusuk Emerald', swatch: '#059669' },
  { id: 'sapphire', label: 'أزرق تنفيذي', labelEn: 'Executive Blue', swatch: '#0284c7' },
  { id: 'gold', label: 'ذهبي ملكي', labelEn: 'Royal Gold', swatch: '#d97706' },
  { id: 'violet', label: 'بنفسجي عصري', labelEn: 'Modern Violet', swatch: '#7c3aed' },
];

function loadInitialState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectState;
      if (parsed && Array.isArray(parsed.zones) && Array.isArray(parsed.pmTasks)) {
        return {
          ...INITIAL_PROJECT_STATE,
          ...parsed,
          teamRoster:
            Array.isArray(parsed.teamRoster) && parsed.teamRoster.length > 0
              ? parsed.teamRoster
              : INITIAL_PROJECT_STATE.teamRoster,
        };
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_PROJECT_STATE;
}

function loadSyncConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (raw) return JSON.parse(raw) as GitHubSyncConfig;
  } catch {
    // ignore
  }
  return {
    owner: 'mhmdsfwt371',
    repo: 'nusuk-1448h-opshub',
    branch: 'main',
    filePath: 'data/nusuk-1448h-state.json',
    token: '',
    authorName: 'محمد صفوت',
    lastSyncedSha: null,
    lastSyncedAt: null,
    selfHostedApiUrl: 'http://localhost:4480',
    oneDriveTasksPath: DEFAULT_ONEDRIVE_PATH,
    portalEmail: 'mohammed.safwat@afaqy.com',
    geminiApiKey: '',
    autoPullOnStart: true,
  };
}

function loadUiPrefs(): { designMode: DesignMode; accent: AccentPalette; darkMode: boolean; lang: 'ar' | 'en' } {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { designMode: p.designMode || 'royal', accent: p.accent || 'emerald', darkMode: Boolean(p.darkMode), lang: p.lang === 'en' ? 'en' : 'ar' };
    }
  } catch {
    // ignore
  }
  return { designMode: 'royal', accent: 'emerald', darkMode: false, lang: 'ar' };
}

export default function App() {
  const initialPrefs = loadUiPrefs();
  const [state, setState] = useState<ProjectState>(loadInitialState);
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(loadSyncConfig);
  const [activeTab, setActiveTab] = useState<SimpleNavTab>('overview');
  const [tasksSubMode, setTasksSubMode] = useState<'shokry' | 'portal_full'>('shokry');
  const [execSubTab, setExecSubTab] = useState<ExecutionSubTab>('team_roster');
  const [rosterSearchSeed, setRosterSearchSeed] = useState<string>('');
  const [designMode, setDesignMode] = useState<DesignMode>(initialPrefs.designMode);
  const [accent, setAccent] = useState<AccentPalette>(initialPrefs.accent);
  const [darkMode, setDarkMode] = useState<boolean>(initialPrefs.darkMode);
  const [lang, setLang] = useState<'ar' | 'en'>(initialPrefs.lang);
  const isEn = lang === 'en';
  useBilingualDomSync(lang);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [taskSearchSeed, setTaskSearchSeed] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMobilePointId, setSelectedMobilePointId] = useState<string | null>(null);
  const [opsInitialSubTab, setOpsInitialSubTab] = useState<'tickets' | 'camp_control' | 'trials'>('tickets');
  const [quickSyncMsg, setQuickSyncMsg] = useState<string | null>(null);

  // Persist state, sync config, and UI preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(syncConfig));
    } catch {}
  }, [syncConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ designMode, accent, darkMode, lang }));
    } catch {}
  }, [designMode, accent, darkMode, lang]);

  // Apply dark mode + accent CSS variables + AR/EN direction to document root
  const effectiveDark = designMode === 'warroom' ? true : darkMode;
  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveDark);
    document.documentElement.setAttribute('data-accent', accent);
    document.documentElement.setAttribute('data-design', designMode);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [effectiveDark, accent, designMode, lang]);

  // Global Ctrl+K shortcut for instant search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 1-Click secure team onboarding via URL hash (#sync_token=...&author=...) — never touches server or public repo!
  useEffect(() => {
    try {
      const hash = window.location.hash || '';
      if (!hash.includes('sync_token=')) return;
      const params = new URLSearchParams(hash.replace(/^#/, ''));
      const rawTok = params.get('sync_token')?.trim() || '';
      const author = params.get('author')?.trim() || '';
      if (rawTok) {
        let decodedToken = rawTok;
        try {
          if (!rawTok.startsWith('github_pat_') && !rawTok.startsWith('ghp_')) {
            decodedToken = atob(rawTok);
          }
        } catch {
          decodedToken = rawTok;
        }
        setSyncConfig((prev) => ({
          ...prev,
          token: decodedToken,
          ...(author ? { authorName: author } : {}),
        }));
        if (author) {
          try {
            localStorage.setItem('afaqy_nusuk_active_updater_name_v4', author);
          } catch {}
        }
        // Immediately wipe token from browser address bar & history
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        setQuickSyncMsg(
          author
            ? `✓ أهلاً ${author} — تم تفعيل المزامنة السحابية تلقائيًا (Push / Pull جاهز)`
            : '✓ تم تفعيل المزامنة السحابية تلقائيًا (Push / Pull جاهز)'
        );
        setTimeout(() => setQuickSyncMsg(null), 5000);
      }
    } catch {
      // ignore malformed hash
    }
  }, []);

  // Automatic cloud pull on startup so Web & EXE stay in sync with GitHub
  useEffect(() => {
    if (!syncConfig.owner || !syncConfig.repo || !syncConfig.filePath) return;
    let cancelled = false;
    pullStateFromGitHub(syncConfig)
      .then(({ state: pulled, sha }) => {
        if (cancelled || !pulled || !Array.isArray(pulled.pmTasks)) return;
        const remoteTs = new Date(pulled.lastUpdated || 0).getTime();
        const localTs = new Date(state.lastUpdated || 0).getTime();
        if (remoteTs > localTs) {
          setState({
            ...INITIAL_PROJECT_STATE,
            ...pulled,
            teamRoster:
              Array.isArray(pulled.teamRoster) && pulled.teamRoster.length > 0
                ? pulled.teamRoster
                : INITIAL_PROJECT_STATE.teamRoster,
          });
          setQuickSyncMsg('✓ تم التحديث تلقائيًا من GitHub');
          setTimeout(() => setQuickSyncMsg(null), 3500);
        }
        setSyncConfig((p) => ({
          ...p,
          lastSyncedAt: new Date().toISOString(),
          ...(sha ? { lastSyncedSha: sha } : {}),
        }));
      })
      .catch(() => {
        // offline or first run before cloud state exists
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mutate = (updater: (prev: ProjectState) => ProjectState, updatedBy?: string) => {
    setState((prev) => ({
      ...updater(prev),
      lastUpdated: new Date().toISOString(),
      lastUpdatedBy: updatedBy || prev.lastUpdatedBy || syncConfig.authorName || 'محمد صفوت',
    }));
  };

  const savePointFromMobile = (updated: FieldPoint) => {
    mutate((s) => {
      const oldPt = s.points.find((p) => p.id === updated.id);
      const nextPoints = s.points.map((p) => (p.id === updated.id ? updated : p));
      const nextAssets = [...s.assets];
      const ensureAsset = (serial: string, category: AssetItem['category'], model: string, simOrMac = '') => {
        if (!serial.trim()) return;
        const idx = nextAssets.findIndex((a) => a.serialNumber.toUpperCase() === serial.trim().toUpperCase());
        const status: AssetItem['status'] =
          updated.stage === 'installed' || updated.stage === 'accepted' || updated.stage === 'operational'
            ? 'installed_active'
            : updated.stage === 'dismantled'
            ? 'returned_post_hajj'
            : 'dispatched_field';
        if (idx >= 0) {
          nextAssets[idx] = {
            ...nextAssets[idx],
            status,
            assignedPointCode: updated.code,
            simOrMac: simOrMac || nextAssets[idx].simOrMac,
            lastCheckedAt: new Date().toISOString().slice(0, 10),
          };
        } else {
          nextAssets.unshift({
            id: `ast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            serialNumber: serial.trim().toUpperCase(),
            category,
            model,
            batchRef: 'مسجل ميدانيًا',
            status,
            reusedFrom1447H: serial.includes('1447'),
            assignedPointCode: updated.code,
            simOrMac,
            lastCheckedAt: new Date().toISOString().slice(0, 10),
            notes: `تم الربط بالنقطة ${updated.code}`,
          });
        }
      };
      ensureAsset(updated.readerSerial, 'RFID Reader 4-Port', 'Seiko UHF Reader');
      ensureAsset(updated.cameraSerial, 'AI Counting Camera', 'Milesight AI Camera');
      ensureAsset(updated.routerSerial, 'Industrial Router UR32', 'Milesight UR32 4G LTE', updated.simNumber);
      ensureAsset(updated.solarKitSerial, 'Solar Kit 400W', '400W Solar + 200Ah + MPPT');

      const isInst = (st?: string) => st === 'installed' || st === 'accepted' || st === 'operational';
      const isAcc = (st?: string) => st === 'accepted' || st === 'operational';
      let nextZones = s.zones;
      if (oldPt) {
        const instDelta = (isInst(updated.stage) ? 1 : 0) - (isInst(oldPt.stage) ? 1 : 0);
        const accDelta = (isAcc(updated.stage) ? 1 : 0) - (isAcc(oldPt.stage) ? 1 : 0);
        if (instDelta !== 0 || accDelta !== 0) {
          nextZones = s.zones.map((z) =>
            z.id === updated.zoneId
              ? {
                  ...z,
                  installedPoints: Math.max(0, Math.min(z.totalPoints, z.installedPoints + instDelta)),
                  acceptedPoints: Math.max(0, Math.min(z.totalPoints, z.acceptedPoints + accDelta)),
                }
              : z
          );
        }
      }
      return { ...s, points: nextPoints, assets: nextAssets, zones: nextZones };
    }, 'فريق الميدان');
  };

  const raiseTicketFromAsset = (asset: AssetItem) => {
    const newTicket: IncidentTicket = {
      id: `INC-1448-${String(state.tickets.length + 1).padStart(3, '0')}`,
      title: `فحص عاجل للأصل ${asset.category} (${asset.serialNumber})`,
      pointCode: asset.assignedPointCode || 'WAREHOUSE-HQ',
      zoneId: 'mina-camps',
      assetSerial: asset.serialNumber,
      pipeline: 'RFID & Counting',
      severity: 'P1',
      slaMinutes: 30,
      elapsedMinutes: 0,
      assignedTo: 'مصطفى مجدي',
      status: 'open',
      createdAt: new Date().toISOString(),
      resolutionNotes: `مرفوع من سجل الأصول ${asset.serialNumber}`,
    };
    mutate((s) => ({
      ...s,
      assets: s.assets.map((a) => (a.id === asset.id ? { ...a, status: 'faulty_rma' } : a)),
      tickets: [newTicket, ...s.tickets],
    }));
    setOpsInitialSubTab('tickets');
    setExecSubTab('operations');
    setActiveTab('execution');
  };

  const handleQuickPull = async () => {
    if (!syncConfig.owner) {
      setActiveTab('sync');
      return;
    }
    try {
      const { state: pulled, sha } = await pullStateFromGitHub(syncConfig);
      setState({ ...pulled, lastUpdated: new Date().toISOString() });
      setSyncConfig((p) => ({ ...p, lastSyncedAt: new Date().toISOString(), lastSyncedSha: sha }));
      setQuickSyncMsg('✓ تم سحب أحدث تحديثات الفريق من GitHub');
      setTimeout(() => setQuickSyncMsg(null), 3500);
    } catch {
      setActiveTab('sync');
    }
  };

  const handleQuickPush = async () => {
    const hasLocalCliBridge = Boolean(window.nusukDesktop?.getGitHubCliToken);
    if (!syncConfig.token && !hasLocalCliBridge) {
      setQuickSyncMsg('أدخل GitHub Token مرة واحدة هنا لتفعيل الرفع السحابي');
      setTimeout(() => setQuickSyncMsg(null), 4000);
      setActiveTab('sync');
      return;
    }
    try {
      const { syncedAt, newSha } = await pushStateToGitHub(syncConfig, state);
      setSyncConfig((p) => ({ ...p, lastSyncedAt: syncedAt, lastSyncedSha: newSha }));
      setQuickSyncMsg('✓ تم رفع التحديث بنجاح على GitHub لباقي الفريق');
      setTimeout(() => setQuickSyncMsg(null), 3500);
    } catch {
      setQuickSyncMsg('تعذر الرفع — راجع إعدادات GitHub في شاشة المزامنة');
      setTimeout(() => setQuickSyncMsg(null), 4000);
      setActiveTab('sync');
    }
  };

  const openShokryMode = () => {
    setTasksSubMode('shokry');
    setActiveTab('tasks_survey');
  };

  const handleCopyDailyBrief = async () => {
    const text = buildDailyExecutiveBrief(state, lang);
    try {
      await navigator.clipboard.writeText(text);
      setQuickSyncMsg(
        isEn
          ? '✓ Daily Executive Brief copied — ready to paste in WhatsApp / Email!'
          : '✓ تم نسخ التقرير اليومي — جاهز للصق في واتساب أو الإيميل!'
      );
      setTimeout(() => setQuickSyncMsg(null), 4000);
    } catch {
      window.prompt(isEn ? 'Copy Daily Brief:' : 'انسخ التقرير اليومي:', text);
    }
  };

  const showSidebar = designMode === 'royal' || designMode === 'warroom';
  const showFloatingDock = designMode === 'glass';
  const canvasClass =
    designMode === 'warroom'
      ? 'canvas-warroom text-slate-100'
      : designMode === 'glass'
      ? 'canvas-glass text-slate-900 dark:text-slate-100'
      : designMode === 'story'
      ? 'canvas-story text-slate-900 dark:text-slate-100'
      : 'canvas-royal text-slate-900 dark:text-slate-100';

  return (
    <div className={`min-h-screen flex ${canvasClass}`}>
      {/* Ultra-Simple 5-Item Sidebar (Only shown in Royal & War-Room designs!) */}
      {showSidebar && (
        <aside
          className={`hidden lg:flex flex-col w-60 shrink-0 sticky top-0 h-screen no-print ${isEn ? 'border-r' : 'border-l'} transition-colors ${
            designMode === 'warroom'
              ? 'bg-slate-950/95 border-slate-800 text-slate-100'
              : 'bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
          }`}
        >
          <div className="p-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl accent-bg flex items-center justify-center font-black text-white text-base shadow-md shrink-0">
              {isEn ? 'N' : 'ن'}
            </div>
            <div className="truncate">
              <div className="font-black text-sm leading-tight">Nusuk OpsHub</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEn ? 'Hajj 1448H · Simple v4.10' : 'حج 1448هـ · مبسّط v4.10'}
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1.5">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all ${
                    active
                      ? 'accent-bg text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{isEn ? item.labelEn : item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Team / Shokry Shortcut */}
          <div className="p-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
            <button
              onClick={openShokryMode}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-extrabold transition"
            >
              <UserCheck className="w-4 h-4" />
              {isEn ? 'Team Update (Shokry)' : 'تحديث الفريق (شكري / بديل)'}
            </button>
            <div className="text-[10px] text-center text-slate-400">
              {isEn ? `Last edit: ${state.lastUpdatedBy || 'Mohamed Safwat'}` : `آخر تعديل: ${state.lastUpdatedBy || 'محمد صفوت'}`}
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-64 bg-slate-900 text-white p-4 flex flex-col h-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="font-black text-sm">Nusuk OpsHub 1448H</div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 py-3 space-y-1.5">
              {MAIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold ${
                      activeTab === item.id ? 'accent-bg text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal Top Bar with Live 4-Design & Theme Switcher */}
        <header
          className={`sticky top-0 z-30 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 flex-wrap no-print border-b ${
            designMode === 'glass'
              ? 'glass-surface border-white/40 dark:border-white/10'
              : designMode === 'warroom'
              ? 'bg-slate-950/90 backdrop-blur-md border-slate-800'
              : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800"
              aria-label="القائمة"
            >
              <Menu className="w-4 h-4" />
            </button>

            {!showSidebar && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl accent-bg flex items-center justify-center font-black text-white text-sm">
                  ن
                </div>
                <span className="font-black text-sm hidden sm:inline">Nusuk OpsHub</span>
              </div>
            )}

            {/* In Story mode, show crisp top nav pills so there's zero sidebar clutter */}
            {designMode === 'story' && (
              <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {MAIN_NAV.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                      activeTab === item.id ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.short}
                  </button>
                ))}
              </div>
            )}

            {/* Instant Global Search Trigger (Works across ALL 4 designs!) */}
            <button
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 hover:border-emerald-500 text-xs text-slate-500 dark:text-slate-300 transition"
              title={isEn ? 'Search vendors, people, tasks, assets (Ctrl+K)' : 'ابحث باسم مورد، شخص/Aux، مهمة، أصل (Ctrl+K)'}
            >
              <Search className="w-3.5 h-3.5 accent-text" />
              <span className="hidden sm:inline">
                {isEn ? 'Search vendor, staff, task, asset...' : 'ابحث باسم مورد، موظف، مهمة، أصل...'}
              </span>
              <span className="sm:hidden">{isEn ? 'Search' : 'بحث'}</span>
              <kbd className="hidden md:inline px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono">
                Ctrl+K
              </kbd>
            </button>

            {quickSyncMsg && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                {quickSyncMsg}
              </span>
            )}
          </div>

          {/* Right Controls: 4-Design Live Switcher + Color Accent + Pull/Push */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Instant 4-Design Pill Switcher (hidden in Story mode to keep header 1 crisp row) */}
            {designMode !== 'story' && (
              <div className="hidden xl:inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700">
                {DESIGN_MODES.map((dm) => {
                  const Icon = dm.icon;
                  const active = designMode === dm.id;
                  return (
                    <button
                      key={dm.id}
                      onClick={() => setDesignMode(dm.id)}
                      title={isEn ? dm.descEn : dm.desc}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition ${
                        active
                          ? 'accent-bg text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {isEn ? dm.labelEn : dm.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Compact Theme & Design Popover Button (Works on all screen sizes!) */}
            <div className="relative">
              <button
                onClick={() => setThemePickerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold hover:border-emerald-500 transition"
                title={isEn ? 'Change Design, Theme & Accent Color' : 'تغيير التصميم والثيم والألوان'}
              >
                <Palette className="w-3.5 h-3.5 accent-text" />
                <span>{isEn ? 'Designs & Themes' : 'التصاميم والثيمات'}</span>
              </button>

              {themePickerOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setThemePickerOpen(false)} />
                  <div className={`absolute ${isEn ? 'right-0' : 'left-0'} mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 space-y-4 z-50 animate-enter`}>
                  <div>
                    <div className="text-[11px] font-black text-slate-500 mb-2">
                      {isEn ? 'Choose Design & Interaction (4 Modes):' : 'اختر التصميم والتفاعل (4 أنماط):'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {DESIGN_MODES.map((dm) => {
                        const Icon = dm.icon;
                        const active = designMode === dm.id;
                        return (
                          <button
                            key={dm.id}
                            onClick={() => {
                              setDesignMode(dm.id);
                              setThemePickerOpen(false);
                            }}
                            className={`p-2.5 rounded-xl border ${isEn ? 'text-left' : 'text-right'} transition ${
                              active
                                ? 'accent-bg text-white border-transparent shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-black">
                              <Icon className="w-3.5 h-3.5" /> {isEn ? dm.labelEn : dm.label}
                            </div>
                            <div className={`text-[10px] mt-0.5 ${active ? 'text-white/85' : 'text-slate-500'}`}>
                              {isEn ? dm.descEn : dm.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-500 mb-2">
                      {isEn ? 'Brand Accent Color:' : 'لون الهوية (الثيم):'}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ACCENTS.map((ac) => (
                        <button
                          key={ac.id}
                          onClick={() => setAccent(ac.id)}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                            accent === ac.id
                              ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: ac.swatch }} />
                          <span>{isEn ? ac.labelEn : ac.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                </>
              )}
            </div>

            {/* Quick GitHub Pull/Push */}
            <div className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
              <button
                onClick={handleQuickPull}
                className="px-2.5 py-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 inline-flex items-center gap-1"
                title="سحب أحدث تعديلات شكري والفريق من GitHub"
              >
                <CloudDownload className="w-3.5 h-3.5 text-sky-500" /> Pull
              </button>
              <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
              <button
                onClick={handleQuickPush}
                className="px-2.5 py-1.5 hover:bg-emerald-600 hover:text-white inline-flex items-center gap-1 accent-text"
                title="رفع تعديلاتك للفريق على GitHub"
              >
                <CloudUpload className="w-3.5 h-3.5" /> Push
              </button>
            </div>

            {/* 1-Click WhatsApp/Email Daily Brief */}
            <button
              onClick={handleCopyDailyBrief}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-[11px] font-extrabold hover:opacity-90 transition"
              title={isEn ? 'Copy formatted WhatsApp / Email executive brief' : 'نسخ ملخص تنفيذي يومي جاهز للواتساب أو الإيميل'}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isEn ? 'Daily Brief' : 'تقرير اليوم'}</span>
            </button>

            {/* Live AR / EN Language Toggle */}
            <button
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-black hover:border-emerald-500 transition"
              title="تبديل اللغة عربي / English"
            >
              <Globe className="w-3.5 h-3.5 accent-text" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {designMode !== 'warroom' && (
              <button
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                title="تبديل الوضع الليلي / النهاري"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className={`flex-1 p-4 sm:p-6 max-w-[1520px] w-full mx-auto ${showFloatingDock ? 'pb-28' : 'pb-20 lg:pb-8'}`}>
          {activeTab === 'overview' && (
            <OverviewStudio
              state={state}
              designMode={designMode}
              accent={accent}
              lang={lang}
              onMutate={(u) => mutate(u)}
              onNavigate={setActiveTab}
              onJumpExec={(sub) => {
                setExecSubTab(sub);
                setActiveTab('execution');
              }}
              onOpenShokryMode={openShokryMode}
              onCopyDailyBrief={handleCopyDailyBrief}
            />
          )}

          {activeTab === 'tasks_survey' && (
            <div className="space-y-5">
              {/* Simple 2-Pill Switcher: Shokry Quick Update vs Full Survey Portal & 81 Tasks */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-xs font-extrabold">
                  <button
                    onClick={() => setTasksSubMode('shokry')}
                    className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-1.5 ${
                      tasksSubMode === 'shokry' ? 'accent-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    {isEn ? 'Quick Team Update (Shokry / Backup)' : 'تحديث الفريق السريع (شكري / أي بديل)'}
                  </button>
                  <button
                    onClick={() => setTasksSubMode('portal_full')}
                    className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-1.5 ${
                      tasksSubMode === 'portal_full' ? 'accent-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <CloudLightning className="w-4 h-4" />
                    {isEn ? 'Survey Portal API & 81 Tasks Sheet' : 'بوابة المسح (API) وجدول الـ 81 مهمة'}
                  </button>
                </div>
              </div>

              {tasksSubMode === 'shokry' ? (
                <ShokryQuickUpdatePanel
                  state={state}
                  lang={lang}
                  oneDrivePath={syncConfig.oneDriveTasksPath || DEFAULT_ONEDRIVE_PATH}
                  hasGitHubToken={Boolean(syncConfig.token || window.nusukDesktop?.getGitHubCliToken)}
                  initialSearchQuery={taskSearchSeed}
                  onMutate={mutate}
                  onPushToGitHub={handleQuickPush}
                  onOpenFullPortal={() => setTasksSubMode('portal_full')}
                  onOpenSyncSetup={() => setActiveTab('sync')}
                />
              ) : (
                <PortalAndTasksView
                  state={state}
                  oneDrivePath={syncConfig.oneDriveTasksPath || DEFAULT_ONEDRIVE_PATH}
                  portalEmail={syncConfig.portalEmail || ''}
                  onSavePortalEmail={(portalEmail) => setSyncConfig((p) => ({ ...p, portalEmail }))}
                  onSaveOneDrivePath={(oneDriveTasksPath) => setSyncConfig((p) => ({ ...p, oneDriveTasksPath }))}
                  onMutate={(u) => mutate(u)}
                />
              )}
            </div>
          )}

          {activeTab === 'execution' && (
            <div className="space-y-5">
              {/* Clean Sub-Tab Ribbon for Deep Operational Modules */}
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm">
                {EXECUTION_SUBS.map((sub) => {
                  const Icon = sub.icon;
                  const active = execSubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => setExecSubTab(sub.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition ${
                        active
                          ? 'accent-bg text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {isEn ? sub.labelEn : sub.label}
                    </button>
                  );
                })}
              </div>

              {execSubTab === 'team_roster' && (
                <TeamRosterView
                  state={state}
                  lang={lang}
                  initialSearch={rosterSearchSeed}
                  onMutate={(u) => mutate(u)}
                />
              )}
              {execSubTab === 'schedule' && <ScheduleGanttView state={state} onMutate={(u) => mutate(u)} />}
              {execSubTab === 'field' && (
                <FieldRolloutView
                  state={state}
                  onMutate={(u) => mutate(u)}
                  onOpenInMobileApp={(id) => {
                    setSelectedMobilePointId(id);
                    setExecSubTab('mobile');
                  }}
                />
              )}
              {execSubTab === 'map' && (
                <MashaerMapView
                  state={state}
                  onOpenInMobileApp={(id) => {
                    setSelectedMobilePointId(id);
                    setExecSubTab('mobile');
                  }}
                  onOpenCampControl={() => {
                    setOpsInitialSubTab('camp_control');
                    setExecSubTab('operations');
                  }}
                />
              )}
              {execSubTab === 'mobile' && (
                <MobileFieldApp
                  state={state}
                  initialPointId={selectedMobilePointId}
                  onSavePoint={savePointFromMobile}
                />
              )}
              {execSubTab === 'procurement' && <ProcurementView state={state} onMutate={(u) => mutate(u)} />}
              {execSubTab === 'assets' && (
                <AssetCmdbView
                  state={state}
                  onMutate={(u) => mutate(u)}
                  onRaiseTicketFromAsset={raiseTicketFromAsset}
                />
              )}
              {execSubTab === 'operations' && (
                <OperationsSlaView
                  state={state}
                  initialSubTab={opsInitialSubTab}
                  onMutate={(u) => mutate(u)}
                />
              )}
              {execSubTab === 'governance' && <GovernanceView state={state} onMutate={(u) => mutate(u)} />}
            </div>
          )}

          {activeTab === 'meetings' && (
            <MeetingCopilotView
              state={state}
              geminiApiKey={syncConfig.geminiApiKey || ''}
              onSaveGeminiKey={(geminiApiKey) => setSyncConfig((p) => ({ ...p, geminiApiKey }))}
              onMutate={(u) => mutate(u, 'مساعد الاجتماعات الذكي')}
            />
          )}

          {activeTab === 'sync' && (
            <SyncExportView
              state={state}
              syncConfig={syncConfig}
              onUpdateSyncConfig={(patch) => setSyncConfig((prev) => ({ ...prev, ...patch }))}
              onReplaceState={(next) => setState({ ...next, lastUpdated: new Date().toISOString() })}
              onResetBaseline={() => setState({ ...INITIAL_PROJECT_STATE, lastUpdated: new Date().toISOString() })}
            />
          )}
        </main>

        {/* DESIGN 3 EXCLUSIVE: Floating Glass Command Dock (macOS Style!) */}
        {showFloatingDock && (
          <nav className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 glass-surface rounded-full px-3 py-2 flex items-center gap-1.5 shadow-2xl no-print">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all ${
                    active
                      ? 'accent-bg text-white shadow-md scale-105'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{item.short}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Mobile Bottom Bar (when not in Glass dock mode) */}
        {!showFloatingDock && (
          <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1 py-1.5 no-print">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center gap-0.5 py-1 rounded-lg text-[10px] font-bold ${
                    active ? 'accent-text' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.short}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
      {/* Global Search Modal (Ctrl+K) */}
      <GlobalSearchModal
        open={searchOpen}
        lang={lang}
        state={state}
        onClose={() => setSearchOpen(false)}
        onJump={(target) => {
          setActiveTab(target.tab);
          if (target.tasksSub) setTasksSubMode(target.tasksSub);
          if (target.execSub) setExecSubTab(target.execSub);
          if (target.searchTaskQuery) setTaskSearchSeed(target.searchTaskQuery);
          if (target.searchRosterQuery) setRosterSearchSeed(target.searchRosterQuery);
        }}
        onExportExcel={() => exportProjectToExcel(state)}
      />
    </div>
  );
}
