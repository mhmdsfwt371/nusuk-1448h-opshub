import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarRange,
  CloudCog,
  CloudDownload,
  CloudLightning,
  CloudUpload,
  Cpu,
  LayoutDashboard,
  Map,
  Menu,
  MonitorDown,
  Moon,
  Package,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Smartphone,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { INITIAL_PROJECT_STATE } from './data/seedData';
import {
  AssetItem,
  FieldPoint,
  GitHubSyncConfig,
  IncidentTicket,
  NavTab,
  ProjectState,
  RoleMode,
} from './types';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { PortalAndTasksView } from './components/PortalAndTasksView';
import { MeetingCopilotView } from './components/MeetingCopilotView';
import { ScheduleGanttView } from './components/ScheduleGanttView';
import { FieldRolloutView } from './components/FieldRolloutView';
import { MobileFieldApp } from './components/MobileFieldApp';
import { MashaerMapView } from './components/MashaerMapView';
import { ProcurementView } from './components/ProcurementView';
import { AssetCmdbView } from './components/AssetCmdbView';
import { OperationsSlaView } from './components/OperationsSlaView';
import { GovernanceView } from './components/GovernanceView';
import { SyncExportView } from './components/SyncExportView';
import { pullStateFromGitHub, pushStateToGitHub } from './utils/githubSync';

const STORAGE_KEY = 'afaqy_nusuk_1448h_opshub_state_v3';
const SYNC_KEY = 'afaqy_nusuk_1448h_sync_cfg_v2';
const DEFAULT_ONEDRIVE_PATH =
  'C:\\Users\\Safwat\\OneDrive - AFAQY\\Mina-Project\\Nusuk Readers 1448\\المهام - 18-10-2026 (4).xlsx';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ROLE_OPTIONS: { id: RoleMode; label: string; defaultTab: NavTab; person: string }[] = [
  { id: 'pm', label: 'مدير المشروع (الكل)', defaultTab: 'dashboard', person: 'محمد صفوت' },
  { id: 'executive', label: 'العرض التنفيذي والوزارة', defaultTab: 'dashboard', person: 'محمد شعراوي / الوزارة' },
  { id: 'field', label: 'قيادة الميدان (40 فريقًا)', defaultTab: 'field', person: 'محمد شكري / مصطفى مجدي' },
  { id: 'mobile_tech', label: 'تطبيق الفني الميداني', defaultTab: 'mobile', person: 'فريق مكة الميداني' },
  { id: 'qa_tech', label: 'البرمجيات والربط (QA)', defaultTab: 'operations', person: 'سيد لاشين' },
];

const NAV_GROUPS: {
  groupTitle: string;
  items: { id: NavTab; label: string; short: string; icon: React.FC<{ className?: string }>; highlight?: boolean }[];
}[] = [
  {
    groupTitle: 'العرض التنفيذي والاجتماعات',
    items: [
      { id: 'dashboard', label: 'لوحة القيادة الحية (العرض)', short: 'القيادة', icon: LayoutDashboard },
      { id: 'portal_tasks', label: 'بوابة المسح وشيت المهام (81)', short: 'المهام', icon: CloudLightning },
      { id: 'meetings', label: 'مساعد اجتماعات الأحد والأربعاء', short: 'الاجتماعات', icon: Bot, highlight: true },
    ],
  },
  {
    groupTitle: 'التخطيط والتنفيذ الميداني',
    items: [
      { id: 'schedule', label: 'الجدول الزمني والمسار الحرج', short: 'الجدول P6', icon: CalendarRange },
      { id: 'field', label: 'المواقع الـ 11 والفرق', short: 'المواقع', icon: Package },
      { id: 'map', label: 'خريطة المشاعر التفاعلية', short: 'الخريطة', icon: Map },
      { id: 'mobile', label: 'تطبيق الفني الميداني', short: 'الفني', icon: Smartphone },
    ],
  },
  {
    groupTitle: 'التوريد والتشغيل والحوكمة',
    items: [
      { id: 'procurement', label: 'المشتريات وتوريد الأجهزة', short: 'التوريد', icon: Truck },
      { id: 'assets', label: 'سجل الأصول التقنية CMDB', short: 'الأصول', icon: Cpu },
      { id: 'operations', label: 'غرفة العمليات وبلاغات SLA', short: 'العمليات', icon: Activity },
      { id: 'governance', label: 'الفريق والتدرج الشهري والمخاطر', short: 'الحوكمة', icon: ShieldCheck },
      { id: 'sync', label: 'Excel الشامل ومزامنة GitHub', short: 'مزامنة', icon: CloudCog },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function loadInitialState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectState;
      if (parsed && Array.isArray(parsed.zones) && Array.isArray(parsed.pmTasks)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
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
  };
}

export default function App() {
  const [state, setState] = useState<ProjectState>(loadInitialState);
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(loadSyncConfig);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [role, setRole] = useState<RoleMode>('pm');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMobilePointId, setSelectedMobilePointId] = useState<string | null>(null);
  const [opsInitialSubTab, setOpsInitialSubTab] = useState<'tickets' | 'camp_control' | 'trials'>('tickets');
  const [quickSyncMsg, setQuickSyncMsg] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(syncConfig));
    } catch {
      // ignore
    }
  }, [syncConfig]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const mutate = (updater: (prev: ProjectState) => ProjectState) => {
    setState((prev) => ({
      ...updater(prev),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const savePointFromMobile = (updated: FieldPoint) => {
    mutate((s) => {
      const oldPt = s.points.find((p) => p.id === updated.id);
      const nextPoints = s.points.map((p) => (p.id === updated.id ? updated : p));

      const nextAssets = [...s.assets];
      const ensureAsset = (
        serial: string,
        category: AssetItem['category'],
        model: string,
        simOrMac = ''
      ) => {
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
            batchRef: 'مسجل ميدانيًا عبر تطبيق الفني',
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

      const isInstalledStage = (st?: string) => st === 'installed' || st === 'accepted' || st === 'operational';
      const isAcceptedStage = (st?: string) => st === 'accepted' || st === 'operational';

      let nextZones = s.zones;
      if (oldPt) {
        const instDelta = (isInstalledStage(updated.stage) ? 1 : 0) - (isInstalledStage(oldPt.stage) ? 1 : 0);
        const accDelta = (isAcceptedStage(updated.stage) ? 1 : 0) - (isAcceptedStage(oldPt.stage) ? 1 : 0);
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
    });
  };

  const raiseTicketFromAsset = (asset: AssetItem) => {
    const newTicket: IncidentTicket = {
      id: `INC-1448-${String(state.tickets.length + 1).padStart(3, '0')}`,
      title: `عطل / فحص عاجل للأصل ${asset.category} (${asset.serialNumber})`,
      pointCode: asset.assignedPointCode || 'WAREHOUSE-HQ',
      zoneId: 'mina-camps',
      assetSerial: asset.serialNumber,
      pipeline:
        asset.category.includes('Gateway') || asset.category.includes('Sensor')
          ? 'Environmental IoT'
          : asset.category.includes('Router') || asset.category.includes('Switch')
          ? 'Network & SIM'
          : asset.category.includes('Solar')
          ? 'Power & Solar'
          : 'RFID & Counting',
      severity: 'P1',
      slaMinutes: 30,
      elapsedMinutes: 0,
      assignedTo: 'مصطفى مجدي (فريق مكة الميداني)',
      status: 'open',
      createdAt: new Date().toISOString(),
      resolutionNotes: `تم رفع البلاغ مباشرة من سجل الأصول CMDB للأصل ${asset.serialNumber}.`,
    };
    mutate((s) => ({
      ...s,
      assets: s.assets.map((a) => (a.id === asset.id ? { ...a, status: 'faulty_rma' } : a)),
      tickets: [newTicket, ...s.tickets],
    }));
    setOpsInitialSubTab('tickets');
    setActiveTab('operations');
  };

  const handleQuickPull = async () => {
    if (!syncConfig.token && !syncConfig.owner) {
      setActiveTab('sync');
      return;
    }
    try {
      const { state: pulled, sha } = await pullStateFromGitHub(syncConfig);
      setState({ ...pulled, lastUpdated: new Date().toISOString() });
      setSyncConfig((p) => ({ ...p, lastSyncedAt: new Date().toISOString(), lastSyncedSha: sha }));
      setQuickSyncMsg('✓ تم سحب أحدث نسخة من GitHub');
      setTimeout(() => setQuickSyncMsg(null), 3500);
    } catch {
      setActiveTab('sync');
    }
  };

  const handleQuickPush = async () => {
    if (!syncConfig.token) {
      setActiveTab('sync');
      return;
    }
    try {
      const { syncedAt, newSha } = await pushStateToGitHub(syncConfig, state);
      setSyncConfig((p) => ({ ...p, lastSyncedAt: syncedAt, lastSyncedSha: newSha }));
      setQuickSyncMsg('✓ تم حفظ ورفع التحديث على GitHub');
      setTimeout(() => setQuickSyncMsg(null), 3500);
    } catch {
      setActiveTab('sync');
    }
  };

  const handleRoleChange = (nextRole: RoleMode) => {
    setRole(nextRole);
    const meta = ROLE_OPTIONS.find((r) => r.id === nextRole);
    if (meta) setActiveTab(meta.defaultTab);
  };

  const openPointInMobile = (pointId: string) => {
    setSelectedMobilePointId(pointId);
    setActiveTab('mobile');
  };

  const openTicketCount = state.tickets.filter((t) => t.status !== 'resolved').length;
  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === role)!;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Grouped, Crystal-Clear Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-slate-900 text-slate-100 border-l border-slate-800/80 sticky top-0 h-screen transition-all duration-300 no-print ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-800 flex items-center justify-center font-black text-white text-lg shadow-lg shrink-0">
              ن
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <h1 className="font-extrabold text-sm leading-tight text-white">Nusuk OpsHub 1448H</h1>
                <p className="text-[11px] text-gold-400 font-semibold">أفاقي لتقنية المعلومات · v3.0</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
            title={sidebarCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية لتكبير مساحة العرض'}
          >
            {sidebarCollapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.groupTitle} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 py-1 text-[10px] font-bold tracking-wide text-slate-400/90 uppercase">
                  {grp.groupTitle}
                </div>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-l from-emerald-600 to-emerald-700 text-white shadow-md shadow-emerald-950/50'
                        : item.highlight
                        ? 'bg-gold-500/10 text-gold-400 border border-gold-500/25 hover:bg-gold-500/20'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <span className={`flex items-center gap-2.5 ${sidebarCollapsed ? 'mx-auto' : ''}`}>
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span>{item.label}</span>}
                    </span>
                    {!sidebarCollapsed && item.id === 'operations' && openTicketCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono">
                        {openTicketCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3.5 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>المسؤول النشط:</span>
              <span className="text-emerald-400 font-bold">{activeRoleMeta.person}</span>
            </div>
            <div className="text-[10px] text-slate-500">
              مربوط مع survey.nusukcard.net + OneDrive + GitHub
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-72 bg-slate-900 text-white p-4 flex flex-col h-full shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="font-bold text-sm">Nusuk OpsHub 1448H</div>
                <div className="text-[11px] text-gold-400">أفاقي لتقنية المعلومات</div>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 py-3 space-y-1 overflow-y-auto">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                      activeTab === item.id ? 'bg-emerald-700 text-white' : 'text-slate-300 hover:bg-slate-800'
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

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              aria-label="القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                {ALL_NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </div>
              <div className="text-[11px] text-slate-500">
                {quickSyncMsg ?? 'حفظ تلقائي نشط · جاهز للعرض التنفيذي واجتماعات الأحد والأربعاء'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              onClick={() => setActiveTab('meetings')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-gold-400 text-xs font-extrabold transition"
            >
              <Bot className="w-3.5 h-3.5" />
              اجتماع الأحد / الأربعاء
            </button>

            {installPrompt && (
              <button
                onClick={async () => {
                  await installPrompt.prompt();
                  setInstallPrompt(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-slate-950 text-xs font-extrabold shadow-sm"
              >
                <MonitorDown className="w-3.5 h-3.5" />
                تثبيت على الديسكتوب
              </button>
            )}

            <div className="hidden md:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
              <button
                onClick={handleQuickPull}
                className="px-2.5 py-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 inline-flex items-center gap-1 text-slate-700 dark:text-slate-200"
                title="سحب أحدث بيانات من مستودع GitHub"
              >
                <CloudDownload className="w-3.5 h-3.5 text-sky-500" />
                Pull
              </button>
              <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
              <button
                onClick={handleQuickPush}
                className="px-2.5 py-1.5 hover:bg-emerald-600 hover:text-white inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 transition-colors"
                title="حفظ ورفع تعديلاتك على مستودع GitHub"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                Push
              </button>
            </div>

            <select
              value={role}
              onChange={(e) => handleRoleChange(e.target.value as RoleMode)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
              aria-label="تبديل الدور"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              title={darkMode ? 'التحويل للوضع النهاري الفاتح' : 'التحويل لوضع القيادة الملكي الداكن'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1680px] w-full mx-auto pb-24 lg:pb-8">
          {activeTab === 'dashboard' && (
            <ExecutiveDashboard state={state} onMutate={mutate} onNavigate={setActiveTab} />
          )}
          {activeTab === 'portal_tasks' && (
            <PortalAndTasksView
              state={state}
              oneDrivePath={syncConfig.oneDriveTasksPath || DEFAULT_ONEDRIVE_PATH}
              portalEmail={syncConfig.portalEmail || ''}
              onSavePortalEmail={(portalEmail) => setSyncConfig((p) => ({ ...p, portalEmail }))}
              onSaveOneDrivePath={(oneDriveTasksPath) => setSyncConfig((p) => ({ ...p, oneDriveTasksPath }))}
              onMutate={mutate}
            />
          )}
          {activeTab === 'meetings' && (
            <MeetingCopilotView
              state={state}
              geminiApiKey={syncConfig.geminiApiKey || ''}
              onSaveGeminiKey={(geminiApiKey) => setSyncConfig((p) => ({ ...p, geminiApiKey }))}
              onMutate={mutate}
            />
          )}
          {activeTab === 'schedule' && <ScheduleGanttView state={state} onMutate={mutate} />}
          {activeTab === 'field' && (
            <FieldRolloutView
              state={state}
              onMutate={mutate}
              onOpenInMobileApp={openPointInMobile}
            />
          )}
          {activeTab === 'mobile' && (
            <MobileFieldApp
              state={state}
              initialPointId={selectedMobilePointId}
              onSavePoint={savePointFromMobile}
            />
          )}
          {activeTab === 'map' && (
            <MashaerMapView
              state={state}
              onOpenInMobileApp={openPointInMobile}
              onOpenCampControl={() => {
                setOpsInitialSubTab('camp_control');
                setActiveTab('operations');
              }}
            />
          )}
          {activeTab === 'procurement' && <ProcurementView state={state} onMutate={mutate} />}
          {activeTab === 'assets' && (
            <AssetCmdbView
              state={state}
              onMutate={mutate}
              onRaiseTicketFromAsset={raiseTicketFromAsset}
            />
          )}
          {activeTab === 'operations' && (
            <OperationsSlaView
              state={state}
              initialSubTab={opsInitialSubTab}
              onMutate={mutate}
            />
          )}
          {activeTab === 'governance' && <GovernanceView state={state} onMutate={mutate} />}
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

        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1 py-1.5 no-print">
          {[ALL_NAV_ITEMS[0], ALL_NAV_ITEMS[1], ALL_NAV_ITEMS[2], ALL_NAV_ITEMS[4], ALL_NAV_ITEMS[6]].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1 rounded-lg text-[10px] font-semibold ${
                  active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.short}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
