import React, { useEffect, useState } from 'react';
import {
  Activity,
  CalendarRange,
  CloudCog,
  Cpu,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  Package,
  ShieldCheck,
  Smartphone,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { INITIAL_PROJECT_STATE } from './data/seedData';
import {
  ActionItem,
  AssetItem,
  DataPipeline,
  FieldPoint,
  GitHubSyncConfig,
  HostingChecklistItem,
  IncidentTicket,
  LocalQuoteItem,
  MilesightLot,
  Milestone,
  NavTab,
  ProcurementPackage,
  ProjectPhase,
  ProjectState,
  RiskItem,
  RoleMode,
  SeikoBatch,
  SiteZone,
  AssumptionItem,
} from './types';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ScheduleGanttView } from './components/ScheduleGanttView';
import { FieldRolloutView } from './components/FieldRolloutView';
import { MobileFieldApp } from './components/MobileFieldApp';
import { MashaerMapView } from './components/MashaerMapView';
import { ProcurementView } from './components/ProcurementView';
import { AssetCmdbView } from './components/AssetCmdbView';
import { OperationsSlaView } from './components/OperationsSlaView';
import { GovernanceView } from './components/GovernanceView';
import { SyncExportView } from './components/SyncExportView';

const STORAGE_KEY = 'afaqy_nusuk_1448h_opshub_state_v2';
const SYNC_KEY = 'afaqy_nusuk_1448h_sync_cfg_v1';

const ROLE_OPTIONS: { id: RoleMode; label: string; defaultTab: NavTab; person: string }[] = [
  { id: 'pm', label: 'مدير المشروع (الكل)', defaultTab: 'dashboard', person: 'محمد صفوت' },
  { id: 'executive', label: 'القيادة والوزارة (PMO)', defaultTab: 'dashboard', person: 'محمد شعراوي / الوزارة' },
  { id: 'field', label: 'قيادة الميدان (40 فريقًا)', defaultTab: 'field', person: 'محمد شكري / مصطفى مجدي' },
  { id: 'mobile_tech', label: 'تطبيق الفني الميداني', defaultTab: 'mobile', person: 'فريق مكة الميداني' },
  { id: 'qa_tech', label: 'البرمجيات والربط (QA)', defaultTab: 'operations', person: 'سيد لاشين' },
];

const NAV_ITEMS: { id: NavTab; label: string; short: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'لوحة القيادة التنفيذية', short: 'القيادة', icon: LayoutDashboard },
  { id: 'schedule', label: 'الجدول والمسار الحرج', short: 'الجدول P6', icon: CalendarRange },
  { id: 'field', label: 'النشر الميداني والمواقع', short: 'المواقع 11', icon: Package },
  { id: 'mobile', label: 'تطبيق الفني الميداني', short: 'الفني', icon: Smartphone },
  { id: 'map', label: 'خريطة المشاعر الحية', short: 'الخريطة', icon: Map },
  { id: 'procurement', label: 'المشتريات والتوريد', short: 'التوريد', icon: Truck },
  { id: 'assets', label: 'سجل الأصول CMDB', short: 'الأصول', icon: Cpu },
  { id: 'operations', label: 'العمليات وبلاغات SLA', short: 'SLA والربط', icon: Activity },
  { id: 'governance', label: 'الحوكمة والمخاطر والفريق', short: 'الحوكمة', icon: ShieldCheck },
  { id: 'sync', label: 'التصدير ومزامنة GitHub', short: 'مزامنة', icon: CloudCog },
];

function loadInitialState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectState;
      if (parsed && Array.isArray(parsed.zones) && Array.isArray(parsed.phases)) {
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
    owner: '',
    repo: 'nusuk-1448h-opshub',
    branch: 'main',
    filePath: 'data/nusuk-1448h-state.json',
    token: '',
    lastSyncedAt: null,
    selfHostedApiUrl: 'http://localhost:4480',
  };
}

export default function App() {
  const [state, setState] = useState<ProjectState>(loadInitialState);
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(loadSyncConfig);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [role, setRole] = useState<RoleMode>('pm');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMobilePointId, setSelectedMobilePointId] = useState<string | null>(null);
  const [opsInitialSubTab, setOpsInitialSubTab] = useState<'tickets' | 'camp_control' | 'trials'>('tickets');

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

  // Updaters
  const updateDecisionStatus = (id: number, status: 'approved' | 'pending' | 'critical') =>
    mutate((s) => ({
      ...s,
      executiveDecisions: s.executiveDecisions.map((d) => (d.id === id ? { ...d, status } : d)),
    }));

  const updatePhase = (id: string, patch: Partial<ProjectPhase>) =>
    mutate((s) => ({
      ...s,
      phases: s.phases.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

  const updateMilestone = (id: number, patch: Partial<Milestone>) =>
    mutate((s) => ({
      ...s,
      milestones: s.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));

  const updateZone = (id: string, patch: Partial<SiteZone>) =>
    mutate((s) => ({
      ...s,
      zones: s.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
    }));

  const addPoint = (pt: FieldPoint) =>
    mutate((s) => ({
      ...s,
      points: [pt, ...s.points],
    }));

  const importPoints = (pts: FieldPoint[]) =>
    mutate((s) => ({
      ...s,
      points: [...pts, ...s.points],
    }));

  // Saving from Mobile Field App syncs both the point, CMDB Assets, and Zone counters!
  const savePointFromMobile = (updated: FieldPoint) => {
    mutate((s) => {
      const oldPt = s.points.find((p) => p.id === updated.id);
      const nextPoints = s.points.map((p) => (p.id === updated.id ? updated : p));

      // Upsert reader & router serials into CMDB automatically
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

      // Sync Zone installed/accepted count delta if stage crossed threshold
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

      return {
        ...s,
        points: nextPoints,
        assets: nextAssets,
        zones: nextZones,
      };
    });
  };

  const updateSeikoBatch = (id: string, patch: Partial<SeikoBatch>) =>
    mutate((s) => ({
      ...s,
      seikoBatches: s.seikoBatches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));

  const updateMilesightLot = (id: string, patch: Partial<MilesightLot>) =>
    mutate((s) => ({
      ...s,
      milesightLots: s.milesightLots.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));

  const updateLocalQuote = (id: string, patch: Partial<LocalQuoteItem>) =>
    mutate((s) => ({
      ...s,
      localQuotes: s.localQuotes.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    }));

  const updatePackage = (id: string, patch: Partial<ProcurementPackage>) =>
    mutate((s) => ({
      ...s,
      procurementPackages: s.procurementPackages.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

  const addAsset = (asset: AssetItem) =>
    mutate((s) => ({ ...s, assets: [asset, ...s.assets] }));

  const updateAsset = (id: string, patch: Partial<AssetItem>) =>
    mutate((s) => ({
      ...s,
      assets: s.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));

  const addTicket = (t: IncidentTicket) =>
    mutate((s) => ({ ...s, tickets: [t, ...s.tickets] }));

  const updateTicket = (id: string, patch: Partial<IncidentTicket>) =>
    mutate((s) => ({
      ...s,
      tickets: s.tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));

  const updatePipeline = (id: string, patch: Partial<DataPipeline>) =>
    mutate((s) => ({
      ...s,
      pipelines: s.pipelines.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

  const raiseTicketFromAsset = (asset: AssetItem) => {
    const newTicket: IncidentTicket = {
      id: `INC-1448-${String(state.tickets.length + 1).padStart(3, '0')}`,
      title: `عطل / فحص عاجل للأصل ${asset.category} (${asset.serialNumber})`,
      pointCode: asset.assignedPointCode || 'WAREHOUSE-HQ',
      zoneId: 'mina-camps',
      assetSerial: asset.serialNumber,
      pipeline: asset.category.includes('Gateway') || asset.category.includes('Sensor')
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-slate-900 text-slate-100 border-l border-slate-800 sticky top-0 h-screen no-print">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-800 flex items-center justify-center font-bold text-white text-lg shadow-md">
              ن
            </div>
            <div>
              <h1 className="font-bold text-sm leading-tight text-white">Nusuk OpsHub 1448H</h1>
              <p className="text-[11px] text-gold-400 font-medium">شركة أفاقي لتقنية المعلومات</p>
            </div>
          </div>
          <div className="mt-3 text-[11px] bg-slate-800/80 rounded-lg px-2.5 py-1.5 text-slate-300 flex items-center justify-between">
            <span>حج 1448هـ · وزارة الحج</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" title="تخزين محلي نشط" />
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'operations' && openTicketCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono">
                    {openTicketCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>الدور النشط:</span>
            <span className="text-emerald-400 font-semibold">{activeRoleMeta.person}</span>
          </div>
          <div className="text-[10px] text-slate-500">
            بديل موحّد: Primavera + MS Project + Power Apps + Power BI + ServiceNow
          </div>
        </div>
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
              {NAV_ITEMS.map((item) => {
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
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              aria-label="القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </div>
              <div className="text-[11px] text-slate-500">
                منظومة أفاقي الموحدة — 1,933 نقطة · 11 موقعًا · 40 فريق تركيب
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Role Switcher */}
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
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100"
              title={darkMode ? 'الوضع النهاري (للميدان)' : 'وضع غرفة العمليات الداكن (NOC)'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main View Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto pb-24 lg:pb-8">
          {activeTab === 'dashboard' && (
            <ExecutiveDashboard
              state={state}
              onUpdateDecisionStatus={updateDecisionStatus}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'schedule' && (
            <ScheduleGanttView
              state={state}
              onUpdatePhase={updatePhase}
              onUpdateMilestone={updateMilestone}
            />
          )}
          {activeTab === 'field' && (
            <FieldRolloutView
              state={state}
              onUpdateZone={updateZone}
              onAddPoint={addPoint}
              onImportPoints={importPoints}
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
          {activeTab === 'procurement' && (
            <ProcurementView
              state={state}
              onUpdateSeikoBatch={updateSeikoBatch}
              onUpdateMilesightLot={updateMilesightLot}
              onUpdateLocalQuote={updateLocalQuote}
              onUpdatePackage={updatePackage}
            />
          )}
          {activeTab === 'assets' && (
            <AssetCmdbView
              state={state}
              onAddAsset={addAsset}
              onUpdateAsset={updateAsset}
              onRaiseTicketFromAsset={raiseTicketFromAsset}
            />
          )}
          {activeTab === 'operations' && (
            <OperationsSlaView
              state={state}
              initialSubTab={opsInitialSubTab}
              onAddTicket={addTicket}
              onUpdateTicket={updateTicket}
              onUpdatePipeline={updatePipeline}
            />
          )}
          {activeTab === 'governance' && (
            <GovernanceView
              state={state}
              onUpdateRisk={(id, patch) =>
                mutate((s) => ({
                  ...s,
                  risks: s.risks.map((r) => (r.id === id ? { ...r, ...patch } : r)),
                }))
              }
              onUpdateAssumption={(id, patch: Partial<AssumptionItem>) =>
                mutate((s) => ({
                  ...s,
                  assumptions: s.assumptions.map((a) => (a.id === id ? { ...a, ...patch } : a)),
                }))
              }
              onToggleSupport={(id) =>
                mutate((s) => ({
                  ...s,
                  ministrySupport: s.ministrySupport.map((m) =>
                    m.id === id ? { ...m, done: !m.done } : m
                  ),
                }))
              }
              onToggleAction={(id) =>
                mutate((s) => ({
                  ...s,
                  actionItems: s.actionItems.map((a) => (a.id === id ? { ...a, done: !a.done } : a)),
                }))
              }
              onAddAction={(item: ActionItem) =>
                mutate((s) => ({ ...s, actionItems: [item, ...s.actionItems] }))
              }
              onSetHosting={(sel) => mutate((s) => ({ ...s, hostingSelection: sel }))}
              onUpdateHostingCheck={(id, patch: Partial<HostingChecklistItem>) =>
                mutate((s) => ({
                  ...s,
                  hostingChecklist: s.hostingChecklist.map((h) =>
                    h.id === id ? { ...h, ...patch } : h
                  ),
                }))
              }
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

        {/* Bottom Quick Nav for Mobile Field Technicians */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1 py-1.5 no-print">
          {[
            NAV_ITEMS[0],
            NAV_ITEMS[2],
            NAV_ITEMS[3],
            NAV_ITEMS[4],
            NAV_ITEMS[7],
          ].map((item) => {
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
