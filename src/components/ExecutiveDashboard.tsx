import React, { useEffect, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Flame,
  Gauge,
  LayoutGrid,
  MapPin,
  MonitorPlay,
  Plus,
  Printer,
  Radio,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import { ExecutiveDecision, NavTab, ProjectState } from '../types';
import {
  AnimatedNumber,
  CollapsibleCard,
  DrilldownDrawer,
  KpiCard,
  ProgressBar,
  RadialGauge,
  SectionHeader,
  StatusBadge,
} from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';
import {
  exportProjectToExcel,
  exportToPrimaveraXER,
  importMasterExcelWorkbook,
} from '../utils/exporters';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
  onNavigate: (tab: NavTab) => void;
}

const DECISION_FIELDS: EditorField[] = [
  { key: 'title', label: 'عنوان القرار الحاكم', type: 'text', required: true, colSpan: 2 },
  { key: 'owner', label: 'الجهة صاحبة القرار', type: 'text', required: true },
  { key: 'deadline', label: 'آخر موعد للحسم', type: 'date', required: true },
  {
    key: 'status',
    label: 'حالة القرار',
    type: 'select',
    options: [
      { value: 'critical', label: 'قرار حرج (مفتوح)' },
      { value: 'pending', label: 'قيد المتابعة' },
      { value: 'approved', label: 'معتمد ومنجز' },
    ],
  },
  { key: 'description', label: 'تفاصيل القرار وأثره على المشروع', type: 'textarea', required: true },
];

const HEADER_FIELDS: EditorField[] = [
  { key: 'projectTitle', label: 'اسم المشروع الرسمي', type: 'text', required: true, colSpan: 2 },
  { key: 'season', label: 'الموسم / التقويم', type: 'text', required: true },
  { key: 'ministryFilesPrepared', label: 'عدد ملفات الوزارة المجهزة', type: 'number', required: true },
];

function computeCountdown(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds };
}

type DrillType = 'scope' | 'demos' | 'installed' | 'teams' | 'gates' | 'tickets' | null;

export const ExecutiveDashboard: React.FC<Props> = ({ state, onMutate, onNavigate }) => {
  const [editingDecision, setEditingDecision] = useState<ExecutiveDecision | null>(null);
  const [addingDecision, setAddingDecision] = useState(false);
  const [editingHeader, setEditingHeader] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [tvWallMode, setTvWallMode] = useState(false);
  const [drilldown, setDrilldown] = useState<DrillType>(null);
  const [zoneCategoryFilter, setZoneCategoryFilter] = useState<'all' | 'camps' | 'corridors' | 'permanent' | 'cameras'>('all');
  const [arafatClock, setArafatClock] = useState(() => computeCountdown('2027-05-15T05:00:00+03:00'));
  const [cutoffClock, setCutoffClock] = useState(() => computeCountdown('2027-04-14T23:59:59+03:00'));
  const excelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setArafatClock(computeCountdown('2027-05-15T05:00:00+03:00'));
      setCutoffClock(computeCountdown('2027-04-14T23:59:59+03:00'));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const totalPoints = state.zones.reduce((acc, z) => acc + z.totalPoints, 0);
  const totalSurveyed = state.zones.reduce((acc, z) => acc + z.surveyedPoints, 0);
  const totalSiteReady = state.zones.reduce((acc, z) => acc + z.siteReadyPoints, 0);
  const totalInstalled = state.zones.reduce((acc, z) => acc + z.installedPoints, 0);
  const totalAccepted = state.zones.reduce((acc, z) => acc + z.acceptedPoints, 0);
  const totalTeams = state.zones.reduce((acc, z) => acc + z.teams, 0);
  const totalTechs = state.zones.reduce((acc, z) => acc + z.totalTechs, 0);

  const demoPoints = state.points.filter((p) => p.isDemo);
  const demosDone = demoPoints.filter(
    (p) => p.stage === 'installed' || p.stage === 'accepted' || p.stage === 'operational'
  ).length;

  const decisionGates = state.milestones.filter((m) => m.isDecisionGate);
  const closedGates = decisionGates.filter((m) => m.status === 'done').length;
  const openDecisionGates = decisionGates.length - closedGates;
  const openTickets = state.tickets.filter((t) => t.status !== 'resolved');
  const p1Tickets = openTickets.filter((t) => t.severity === 'P1');
  const pmTasksDone = state.pmTasks.filter((t) => t.status.includes('مكتمل')).length;
  const pmTasksPct = Math.round((pmTasksDone / Math.max(1, state.pmTasks.length)) * 100);
  const haramChecksDone =
    (state.haramEarlyStart.permissionsReady ? 1 : 0) +
    (state.haramEarlyStart.stockReady ? 1 : 0) +
    (state.haramEarlyStart.crewReady ? 1 : 0);

  const surveyPct = Math.round((totalSurveyed / Math.max(1, totalPoints)) * 100);
  const demoPct = Math.round((demosDone / Math.max(1, demoPoints.length)) * 100);
  const gatesPct = Math.round((closedGates / Math.max(1, decisionGates.length)) * 100);
  const approvedDecisions = state.executiveDecisions.filter((d) => d.status === 'approved').length;

  const overallWeightedPct = Math.round(
    (totalSurveyed / Math.max(1, totalPoints)) * 20 +
      (totalSiteReady / Math.max(1, totalPoints)) * 20 +
      (totalInstalled / Math.max(1, totalPoints)) * 40 +
      (totalAccepted / Math.max(1, totalPoints)) * 20
  );

  const sCurveData = [
    { label: 'ديسمبر 15', planned: 45, actual: totalInstalled, readiness: totalSiteReady },
    { label: 'يناير 01', planned: 220, actual: totalInstalled > 45 ? totalInstalled : null, readiness: null },
    { label: 'يناير 15', planned: 540, actual: null, readiness: null },
    { label: 'فبراير 01', planned: 960, actual: null, readiness: null },
    { label: 'فبراير 15', planned: 1320, actual: null, readiness: null },
    { label: 'مارس 01 (رمضان)', planned: 1580, actual: null, readiness: null },
    { label: 'مارس 15 (عيد الفطر)', planned: 1740, actual: null, readiness: null },
    { label: 'مارس 31 (هدف الإغلاق)', planned: totalPoints, actual: null, readiness: null },
    { label: 'أبريل 14 (حد الإيقاف)', planned: totalPoints, actual: null, readiness: null },
  ];

  const visibleZones = state.zones.filter(
    (z) => zoneCategoryFilter === 'all' || z.category === zoneCategoryFilter
  );

  const zoneChartData = visibleZones.map((z) => ({
    name: z.name.replace('مخيمات ', '').replace('محطات ', 'محطة '),
    مرصود: z.surveyedPoints,
    جاهز_ميدانياً: z.siteReadyPoints,
    مركب: z.installedPoints,
    متبقي_مسح: Math.max(0, z.totalPoints - z.surveyedPoints),
  }));

  const categoryPieData = [
    { name: 'مخيمات منى وعرفات', value: state.zones.filter((z) => z.category === 'camps').reduce((s, z) => s + z.totalPoints, 0), color: '#10b981' },
    { name: 'الممرات الشمسية', value: state.zones.filter((z) => z.category === 'corridors').reduce((s, z) => s + z.totalPoints, 0), color: '#f59e0b' },
    { name: 'مواقع دائمة (حرم/جمرات/سار)', value: state.zones.filter((z) => z.category === 'permanent').reduce((s, z) => s + z.totalPoints, 0), color: '#0ea5e9' },
    { name: 'كاميرات الوزارة', value: state.zones.filter((z) => z.category === 'cameras').reduce((s, z) => s + z.totalPoints, 0), color: '#6366f1' },
  ];

  const tickerItems = [
    `LIVE · النطاق الإجمالي: ${totalPoints.toLocaleString('en-US')} نقطة عبر ${state.zones.length} موقعًا`,
    `الرصد الميداني: ${totalSurveyed.toLocaleString('en-US')} نقطة مُرمّزة بالإحداثيات (${surveyPct}%)`,
    `الديموهات الميدانية: ${demosDone} من ${demoPoints.length} مركّبة ومعتمدة`,
    `القوة الميدانية: ${totalTeams} فريقًا (${totalTechs} فنيًا) لإنجاز التركيب في 30 يوم عمل متوازٍ`,
    `توريد Seiko RFID: 1,850 قارئ و 8,800 هوائي على 4 دفعات`,
    `توريد Milesight IoT: 850 بوابة و 10,000 حساس حرارة ورطوبة`,
    p1Tickets.length > 0 ? `تنبيه عاجل: ${p1Tickets.length} بلاغ حرج P1 قيد المتابعة` : 'غرفة العمليات مستقرة بدون بلاغات P1 حرجة',
  ];

  const handleMasterExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { nextState, summary } = await importMasterExcelWorkbook(file, state);
      onMutate(() => nextState);
      setBannerMsg(`تم تحديث المنظومة بالكامل من ملف Excel: ${summary}`);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'تعذر قراءة ملف Excel');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className={`space-y-6 ${tvWallMode ? 'fixed inset-0 z-50 bg-slate-950 text-white overflow-y-auto p-6 sm:p-8' : ''}`}>
      {/* Live Operations Ticker Strip */}
      <div className="no-print rounded-2xl bg-slate-900 dark:bg-slate-900/95 text-white border border-emerald-500/30 px-4 py-2.5 shadow-md flex items-center gap-3 overflow-hidden">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shrink-0 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          بث العمليات الحي
        </span>
        <div className="flex-1 overflow-hidden text-xs text-emerald-100/90 font-medium">
          <div className="animate-ticker">
            {tickerItems.map((txt, idx) => (
              <span key={idx} className="mx-6">
                • {txt}
              </span>
            ))}
          </div>
        </div>
        <button
          onClick={() => setTvWallMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold shrink-0 transition ${
            tvWallMode
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-gold-500/20 hover:bg-gold-500/30 text-gold-400 border border-gold-400/40'
          }`}
          title="تفعيل وضع شاشة العرض العملاقة للاجتماعات وغرفة العمليات"
        >
          <MonitorPlay className="w-3.5 h-3.5" />
          {tvWallMode ? 'إغلاق وضع الشاشة العملاقة (ESC)' : 'وضع شاشة العرض الحية (TV Mode)'}
        </button>
      </div>

      <SectionHeader
        title="غرفة القيادة التنفيذية — مشروع قارئات نُسُك 1448هـ"
        subtitle={`${state.projectTitle} · ${state.season} · انقر على أي كرت رقمي لفتح تفاصيله الفورية`}
        actions={
          <>
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleMasterExcelImport}
              className="hidden"
            />
            <button
              onClick={() => excelInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm transition"
            >
              <Upload className="w-4 h-4" />
              استيراد Excel الشامل
            </button>
            <button
              onClick={() => exportProjectToExcel(state)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              تصدير Excel الشامل (16 شيت)
            </button>
            <button
              onClick={() => exportToPrimaveraXER(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              Primavera (.xer)
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 text-xs font-semibold transition"
            >
              <Printer className="w-4 h-4" />
              طباعة
            </button>
          </>
        }
      />

      {bannerMsg && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{bannerMsg}</span>
          <button onClick={() => setBannerMsg(null)} className="underline font-bold">
            إغلاق
          </button>
        </div>
      )}

      {/* Royal War-Room Hero Banner with Live Second-by-Second Countdown */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-nusuk-950 via-emerald-900 to-slate-950 text-white p-6 sm:p-8 shadow-2xl border border-emerald-500/30">
        {/* Decorative subtle glow orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 w-72 h-72 rounded-full bg-gold-500/15 blur-3xl" />

        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-400 text-xs font-bold">
                <CalendarClock className="w-4 h-4" />
                المرساة الحاكمة بتقويم أم القرى: يوم عرفة 9 ذو الحجة 1448هـ (15 مايو 2027)
              </span>
              <button
                onClick={() => setEditingHeader(true)}
                className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs text-emerald-100 transition"
              >
                <Edit3 className="w-3 h-3" /> تعديل عنوان المشروع
              </button>
            </div>

            <div className="flex items-baseline gap-4 flex-wrap pt-1">
              <div className="text-4xl sm:text-5xl font-black font-mono text-emerald-300 drop-shadow">
                <AnimatedNumber value={overallWeightedPct} suffix="%" />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-white">مؤشر الجاهزية الموزون العام</div>
                <div className="text-xs sm:text-sm text-emerald-100/80">
                  شركة أفاقي لتقنية المعلومات · {state.ministryFilesPrepared} ملفًا وزاريًا جاهزًا · {approvedDecisions}/{state.executiveDecisions.length} قرارات حاكمة معتمدة
                </div>
              </div>
            </div>
          </div>

          {/* Live Digital Clocks Readable from Across the Room */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-amber-400/30 px-5 py-3.5 text-center shadow-inner">
              <div className="text-[11px] font-bold text-amber-300 mb-1 flex items-center justify-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> العد التنازلي لآخر يوم تركيب (14 أبريل 2027)
              </div>
              <div className="flex items-center justify-center gap-2 font-mono" dir="ltr">
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{cutoffClock.days}</span>
                  <span className="block text-[10px] text-amber-200">DAYS</span>
                </div>
                <span className="text-xl font-bold text-amber-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{String(cutoffClock.hours).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-amber-200">HRS</span>
                </div>
                <span className="text-xl font-bold text-amber-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{String(cutoffClock.minutes).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-amber-200">MIN</span>
                </div>
                <span className="text-xl font-bold text-amber-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-amber-300">{String(cutoffClock.seconds).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-amber-200">SEC</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-500/15 backdrop-blur-md border border-emerald-400/40 px-5 py-3.5 text-center shadow-inner">
              <div className="text-[11px] font-bold text-emerald-300 mb-1 flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> العد التنازلي ليوم عرفة (15 مايو 2027)
              </div>
              <div className="flex items-center justify-center gap-2 font-mono" dir="ltr">
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{arafatClock.days}</span>
                  <span className="block text-[10px] text-emerald-200">DAYS</span>
                </div>
                <span className="text-xl font-bold text-emerald-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{String(arafatClock.hours).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-emerald-200">HRS</span>
                </div>
                <span className="text-xl font-bold text-emerald-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-white">{String(arafatClock.minutes).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-emerald-200">MIN</span>
                </div>
                <span className="text-xl font-bold text-emerald-400">:</span>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-emerald-300">{String(arafatClock.seconds).padStart(2, '0')}</span>
                  <span className="block text-[10px] text-emerald-200">SEC</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Giant Interactive KPIs — Click ANY Card to Open Live Drilldown Drawer! */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          large={tvWallMode}
          title="مسح أغسطس وبوابة المسح"
          value={state.portalTelemetry.surveyedFromAugust}
          subtext={`بالبوابة: ${state.portalTelemetry.portalSurveyedCount.toLocaleString('en-US')}/${state.portalTelemetry.totalPortalScope.toLocaleString('en-US')} (99%)`}
          trendTag="انقر لعرض بوابة المسح ←"
          icon={<MapPin className="w-6 h-6" />}
          accent="emerald"
          onClick={() => onNavigate('portal_tasks')}
        />
        <KpiCard
          large={tvWallMode}
          title="الديموهات القيادية"
          value={`${demosDone} / ${demoPoints.length}`}
          subtext="متبقي نقطة ممر عرفات"
          trendTag="انقر لمعاينة الديموهات ←"
          icon={<CheckCircle2 className="w-6 h-6" />}
          accent="gold"
          onClick={() => setDrilldown('demos')}
        />
        <KpiCard
          large={tvWallMode}
          title="شيت المهام الموحد (8 مسارات)"
          value={`${pmTasksDone} / ${state.pmTasks.length}`}
          subtext={`نسبة الإنجاز: ${pmTasksPct}%`}
          trendTag="انقر لفتح شيت المهام ←"
          icon={<Radio className="w-6 h-6" />}
          accent="sky"
          onClick={() => onNavigate('portal_tasks')}
        />
        <KpiCard
          large={tvWallMode}
          title="القوة الميدانية التخطيطية"
          value={40}
          subtext="150 فنيًا + 19 مهندسًا"
          trendTag="انقر للتدرج الشهري ←"
          icon={<Users className="w-6 h-6" />}
          accent="indigo"
          onClick={() => onNavigate('governance')}
        />
        <KpiCard
          large={tvWallMode}
          title="بوابات القرار المفتوحة"
          value={`${openDecisionGates} / ${decisionGates.length}`}
          subtext="الوزارة وكدانة وسار والحرم"
          trendTag="انقر لعرض البوابات ←"
          icon={<ShieldAlert className="w-6 h-6" />}
          accent={openDecisionGates > 0 ? 'rose' : 'emerald'}
          onClick={() => setDrilldown('gates')}
        />
        <KpiCard
          large={tvWallMode}
          title="بلاغات ومتابعات حرجة"
          value={openTickets.length}
          subtext={p1Tickets.length > 0 ? `${p1Tickets.length} أولوية قصوى P1` : 'لا بلاغات P1'}
          trendTag="انقر لعرض التفاصيل ←"
          icon={<AlertTriangle className="w-6 h-6" />}
          accent={p1Tickets.length > 0 ? 'rose' : 'slate'}
          onClick={() => setDrilldown('tickets')}
        />
      </div>

      {/* NEW: Presentation-Ready Twin Spotlight (Mina Camera/LPR/NVR Demo + Holy Haram 15 Dec Early Start) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CollapsibleCard
          title="تجربة كاميرات الوزارة في منى (Ministry Camera Demo)"
          subtitle={state.minaCameraDemo.location}
          badge={state.minaCameraDemo.nvrRunningInMina ? 'NVR يعمل في منى' : 'قيد التجهيز'}
          icon={<MonitorPlay className="w-5 h-5" />}
        >
          <div className="grid grid-cols-3 gap-3 text-center mb-3">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800">
              <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-300">
                {state.minaCameraDemo.ministryCameras}
              </div>
              <div className="text-xs font-bold mt-1">كاميرات الوزارة</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800">
              <div className="text-3xl font-black font-mono text-sky-600 dark:text-sky-300">
                {state.minaCameraDemo.lprCameras}
              </div>
              <div className="text-xs font-bold mt-1">كاميرات قراءة اللوحات LPR</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800">
              <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-300 mt-1">NVR LIVE</div>
              <div className="text-xs font-bold mt-1.5">يعمل بمبنى الوزارة</div>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
            <strong>الحالة الحالية:</strong> {state.minaCameraDemo.coordinationStatus}
          </p>
        </CollapsibleCard>

        <CollapsibleCard
          title="المسجد الحرام: مسار البدء المبكر المحتمل (15 ديسمبر 2026)"
          subtitle="يلزم تحقق الشروط الثلاثة معاً (انقر على أي شرط لتحديثه أثناء الاجتماع)"
          badge={`${haramChecksDone}/3 شروط محققة`}
          icon={<CheckCircle2 className="w-5 h-5" />}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs mb-3">
            {[
              {
                key: 'permissionsReady' as const,
                title: '1. الموافقات والتصاريح',
                desc: 'نافذة العمل وتصاريح الدخول',
                ready: state.haramEarlyStart.permissionsReady,
              },
              {
                key: 'stockReady' as const,
                title: '2. جاهزية الأجهزة',
                desc: 'مخزون مفحوص ومعتمد',
                ready: state.haramEarlyStart.stockReady,
              },
              {
                key: 'crewReady' as const,
                title: '3. جاهزية الفريق',
                desc: state.haramEarlyStart.crewSpec,
                ready: state.haramEarlyStart.crewReady,
              },
            ].map((chk) => (
              <button
                key={chk.key}
                type="button"
                onClick={() =>
                  onMutate((s) => ({
                    ...s,
                    haramEarlyStart: { ...s.haramEarlyStart, [chk.key]: !s.haramEarlyStart[chk.key] },
                  }))
                }
                className={`p-3 rounded-2xl border-2 text-right transition ${
                  chk.ready
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700'
                    : 'bg-rose-50/60 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-slate-900 dark:text-white">{chk.title}</span>
                  <StatusBadge status={chk.ready ? 'done' : 'at_risk'} label={chk.ready ? 'جاهز' : 'معلّق'} />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{chk.desc}</div>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
            {haramChecksDone === 3
              ? '✓ اكتملت الشروط الثلاثة — جاهز للانطلاق المبكر في 15 ديسمبر 2026!'
              : state.haramEarlyStart.ruleNote}
          </p>
        </CollapsibleCard>
      </div>

      {/* Collapsible Block 1: Big Radial Gauges + Scope Donut (Readable from Across the Room!) */}
      <CollapsibleCard
        title="عدادات الجاهزية الحية وتوزيع النطاق (Executive Radial Gauges)"
        subtitle="تصميم بصري عالي التباين لاجتماعات القيادة — اضغط على أي عداد للتفاصيل أو اضغط ⛶ للتكبير ملء الشاشة"
        badge="LIVE GAUGES"
        icon={<Gauge className="w-5 h-5" />}
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
          <div className="xl:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <RadialGauge
              percent={surveyPct}
              bigValue={totalSurveyed.toLocaleString('en-US')}
              color="#10b981"
              label="المسح والترميز الميداني"
              sublabel={`من أصل ${totalPoints.toLocaleString('en-US')} نقطة`}
              onClick={() => setDrilldown('scope')}
            />
            <RadialGauge
              percent={demoPct}
              bigValue={`${demosDone}/${demoPoints.length}`}
              color="#f59e0b"
              label="إنجاز الديموهات الخمسة"
              sublabel="منى وعرفات"
              onClick={() => setDrilldown('demos')}
            />
            <RadialGauge
              percent={gatesPct}
              bigValue={`${closedGates}/${decisionGates.length}`}
              color="#0ea5e9"
              label="حسم بوابات القرار"
              sublabel="المعالم الحاكمة"
              onClick={() => setDrilldown('gates')}
            />
            <RadialGauge
              percent={99.9}
              bigValue="99.9%"
              color="#8b5cf6"
              label="دقة قراءة بطاقة نُسُك"
              sublabel="نتيجة تجارب الوزارة"
              onClick={() => onNavigate('operations')}
            />
          </div>

          <div className="xl:col-span-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-900 dark:text-white mb-2 text-center">
              توزيع النقاط حسب طبيعة الموقع ({totalPoints.toLocaleString('en-US')} نقطة)
            </div>
            <div className="h-44" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {categoryPieData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] mt-1">
              {categoryPieData.map((c) => (
                <div key={c.name} className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="truncate text-slate-600 dark:text-slate-300">{c.name}:</span>
                  <strong className="font-mono">{c.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CollapsibleCard>

      {/* Collapsible Block 2: 4 Executive Decisions Unlocking Execution */}
      <CollapsibleCard
        title="القرارات الحاكمة التي تفتح مسار التنفيذ"
        subtitle="يمكنك طي أو فتح هذا القسم أو تكبيره للاجتماعات، وتعديل أو إضافة أي قرار مباشرة"
        badge={`${approvedDecisions}/${state.executiveDecisions.length} معتمد`}
        icon={<ShieldAlert className="w-5 h-5" />}
        headerActions={
          <button
            onClick={() => setAddingDecision(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> قرار جديد
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {state.executiveDecisions.map((dec, idx) => {
            const nextStatus: Record<typeof dec.status, 'approved' | 'pending' | 'critical'> = {
              critical: 'pending',
              pending: 'approved',
              approved: 'critical',
            };
            return (
              <div
                key={dec.id}
                className={`rounded-2xl p-4 border-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between ${
                  dec.status === 'approved'
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800'
                    : dec.status === 'critical'
                    ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800'
                    : 'bg-amber-50/60 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="w-7 h-7 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-black flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          onMutate((s) => ({
                            ...s,
                            executiveDecisions: s.executiveDecisions.map((d) =>
                              d.id === dec.id ? { ...d, status: nextStatus[dec.status] } : d
                            ),
                          }))
                        }
                        className="cursor-pointer hover:opacity-80"
                        title="انقر لتبديل الحالة فورًا"
                      >
                        <StatusBadge status={dec.status} />
                      </button>
                      <button
                        onClick={() => setEditingDecision(dec)}
                        className="no-print p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-slate-500"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`حذف القرار "${dec.title}"؟`)) {
                            onMutate((s) => ({
                              ...s,
                              executiveDecisions: s.executiveDecisions.filter((d) => d.id !== dec.id),
                            }));
                          }
                        }}
                        className="no-print p-1 rounded hover:bg-rose-100 text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{dec.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{dec.description}</p>
                </div>
                <div className="mt-3.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">{dec.owner}</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{dec.deadline}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CollapsibleCard>

      {/* Collapsible Block 3: Interactive Charts (S-Curve + Filterable Multi-Site Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CollapsibleCard
          title="منحنى الإنجاز التراكمي (Baseline S-Curve)"
          subtitle="المخطط مقابل الفعلي وجاهزية المواقع (15 ديسمبر – 14 أبريل)"
          icon={<TrendingUp className="w-5 h-5" />}
        >
          <div className="h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sCurveData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #10b981', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="planned" name="المخطط التراكمي (Baseline)" stroke="#10b981" strokeWidth={3} fill="url(#plannedGrad)" />
                <Area type="monotone" dataKey="readiness" name="مواقع جاهزة للتركيب" stroke="#f59e0b" strokeWidth={2.5} fill="none" />
                <Area type="monotone" dataKey="actual" name="المنجز الفعلي" stroke="#0ea5e9" strokeWidth={3.5} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CollapsibleCard>

        <CollapsibleCard
          title="توزيع وجاهزية المواقع الميدانية"
          subtitle="فلتر تفاعلي سريع حسب فئة المواقع"
          icon={<LayoutGrid className="w-5 h-5" />}
          headerActions={
            <select
              value={zoneCategoryFilter}
              onChange={(e) => setZoneCategoryFilter(e.target.value as typeof zoneCategoryFilter)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="all">كل الفئات ({state.zones.length})</option>
              <option value="camps">المخيمات فقط</option>
              <option value="corridors">الممرات الشمسية</option>
              <option value="permanent">المواقع الدائمة</option>
              <option value="cameras">كاميرات الوزارة</option>
            </select>
          }
        >
          <div className="h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="مرصود" stackId="a" fill="#10b981" />
                <Bar dataKey="متبقي_مسح" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="جاهز_ميدانياً" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CollapsibleCard>
      </div>

      {/* Collapsible Block 4: 3 Data Pipelines */}
      <CollapsibleCard
        title="حالة مسارات البيانات والربط مع منصات الوزارة الثلاث"
        subtitle="فصل مسار قارئات نُسُك وحساسات البيئة عن مسار قبول فيديو الوزارة"
        badge="3 مسارات حية"
        icon={<Activity className="w-5 h-5" />}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {state.pipelines.map((pipe) => (
            <div
              key={pipe.id}
              className="bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between hover:border-emerald-500/40 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{pipe.name}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{pipe.owner}</p>
                    </div>
                  </div>
                  <StatusBadge status={pipe.status} />
                </div>

                <div className="mt-3 space-y-1.5">
                  {pipe.steps.map((st, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span className="w-5 h-5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{st}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/60">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">جاهزية المسار</span>
                  <span className="font-bold font-mono text-emerald-700 dark:text-emerald-400">{pipe.uptimePct}%</span>
                </div>
                <ProgressBar value={pipe.uptimePct} />
                <p className="mt-2 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-lg">
                  <strong>المطلوب إغلاقه:</strong> {pipe.openBlocker}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleCard>

      {/* Slide-Over Drilldown Drawer for Clicked KPIs */}
      <DrilldownDrawer
        open={Boolean(drilldown)}
        onClose={() => setDrilldown(null)}
        title={
          drilldown === 'scope'
            ? 'تفصيل نطاق العمل والرصد عبر المواقع'
            : drilldown === 'demos'
            ? 'تفصيل الديموهات الميدانية الخمسة'
            : drilldown === 'installed'
            ? 'موقف الجاهزية والتركيب والاعتماد'
            : drilldown === 'teams'
            ? 'توزيع الفرق الميدانية والفنيين'
            : drilldown === 'gates'
            ? 'بوابات القرار الحاكمة مع الوزارة والشركاء'
            : 'البلاغات التشغيلية المفتوحة (SLA)'
        }
        subtitle="بيانات حية قابلة للانتقال المباشر للتعديل"
      >
        <div className="space-y-3 text-xs">
          {(drilldown === 'scope' || drilldown === 'installed' || drilldown === 'teams') &&
            state.zones.map((z) => (
              <div key={z.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
                <div className="flex items-center justify-between font-bold text-sm text-slate-900 dark:text-white mb-1">
                  <span>{z.name}</span>
                  <span className="font-mono text-emerald-600">
                    {drilldown === 'teams'
                      ? `${z.teams} فرق (${z.totalTechs} فني)`
                      : drilldown === 'installed'
                      ? `مركّب ${z.installedPoints} · جاهز ${z.siteReadyPoints}`
                      : `${z.surveyedPoints} / ${z.totalPoints} مرصود`}
                  </span>
                </div>
                <ProgressBar
                  value={
                    drilldown === 'installed'
                      ? (z.installedPoints / Math.max(1, z.totalPoints)) * 100
                      : (z.surveyedPoints / Math.max(1, z.totalPoints)) * 100
                  }
                />
                <div className="text-[11px] text-slate-500 mt-1.5">{z.constraint}</div>
              </div>
            ))}

          {drilldown === 'demos' &&
            demoPoints.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{d.code}</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{d.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{d.notes}</div>
                </div>
                <StatusBadge status={d.stage === 'accepted' ? 'done' : 'at_risk'} />
              </div>
            ))}

          {drilldown === 'gates' &&
            decisionGates.map((m) => (
              <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{m.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {m.authority} · الموعد: <span className="font-mono font-semibold">{m.date}</span>
                  </div>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}

          {drilldown === 'tickets' &&
            openTickets.map((t) => (
              <div key={t.id} className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-rose-600">[{t.severity}] {t.id}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">{t.title}</div>
                <div className="text-[11px] text-slate-500 mt-1">المسؤول: {t.assignedTo} · النقطة: {t.pointCode}</div>
              </div>
            ))}

          <button
            onClick={() => {
              const target: NavTab =
                drilldown === 'gates'
                  ? 'schedule'
                  : drilldown === 'tickets'
                  ? 'operations'
                  : 'field';
              setDrilldown(null);
              onNavigate(target);
            }}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2 mt-4"
          >
            <Eye className="w-4 h-4" />
            الانتقال للوحدة المختصة للتعديل الكامل
          </button>
        </div>
      </DrilldownDrawer>

      {/* Modals */}
      <RecordEditorModal
        open={addingDecision || Boolean(editingDecision)}
        title={editingDecision ? 'تعديل القرار الحاكم' : 'إضافة قرار حاكم جديد'}
        fields={DECISION_FIELDS}
        initialValues={
          editingDecision
            ? { ...editingDecision }
            : { title: '', owner: 'وزارة الحج والعمرة', deadline: '2026-11-15', status: 'critical', description: '' }
        }
        onClose={() => {
          setAddingDecision(false);
          setEditingDecision(null);
        }}
        onSave={(vals) => {
          if (editingDecision) {
            onMutate((s) => ({
              ...s,
              executiveDecisions: s.executiveDecisions.map((d) =>
                d.id === editingDecision.id ? ({ ...d, ...vals } as ExecutiveDecision) : d
              ),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              executiveDecisions: [
                ...s.executiveDecisions,
                { id: Date.now(), ...(vals as Omit<ExecutiveDecision, 'id'>) },
              ],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={editingHeader}
        title="تعديل البيانات التعريفية للمشروع"
        fields={HEADER_FIELDS}
        initialValues={{
          projectTitle: state.projectTitle,
          season: state.season,
          ministryFilesPrepared: state.ministryFilesPrepared,
        }}
        onClose={() => setEditingHeader(false)}
        onSave={(vals) => {
          onMutate((s) => ({
            ...s,
            projectTitle: String(vals.projectTitle),
            season: String(vals.season),
            ministryFilesPrepared: Number(vals.ministryFilesPrepared),
          }));
        }}
      />
    </div>
  );
};
