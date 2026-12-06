import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudLightning,
  Copy,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Presentation,
  Radio,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AccentPalette, DesignMode, ExecutionSubTab, ProjectState, SimpleNavTab } from '../types';
import { RadialGauge } from './ui';

interface Props {
  state: ProjectState;
  designMode: DesignMode;
  accent: AccentPalette;
  lang: 'ar' | 'en';
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
  onNavigate: (tab: SimpleNavTab) => void;
  onJumpExec: (sub: ExecutionSubTab) => void;
  onOpenShokryMode: () => void;
  onCopyDailyBrief: () => void;
}

const ARAFAT_TS = new Date('2027-05-15T06:00:00+03:00').getTime();
const CUTOFF_TS = new Date('2027-04-14T23:59:59+03:00').getTime();

function diffParts(targetTs: number, nowTs: number) {
  const diff = Math.max(0, targetTs - nowTs);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
  };
}

export const OverviewStudio: React.FC<Props> = ({
  state,
  designMode,
  lang,
  onMutate,
  onNavigate,
  onJumpExec,
  onOpenShokryMode,
  onCopyDailyBrief,
}) => {
  const isEn = lang === 'en';
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [expandedKpi, setExpandedKpi] = useState<'survey' | 'tasks' | 'field' | 'supply' | null>(null);
  const [chartTab, setChartTab] = useState<'staffing' | 'zones'>('staffing');
  const [tvMode, setTvMode] = useState(false);
  const [bentoFocus, setBentoFocus] = useState<'none' | 'chart' | 'demo' | 'tasks'>('none');
  const [glassPill, setGlassPill] = useState<'summary' | 'survey' | 'mina_haram' | 'crews'>('summary');
  const [slideIdx, setSlideIdx] = useState(0);
  const [editingMinaDemo, setEditingMinaDemo] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (designMode !== 'story') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setSlideIdx((s) => Math.min(4, s + 1));
      if (e.key === 'ArrowRight') setSlideIdx((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [designMode]);

  const arafat = diffParts(ARAFAT_TS, nowTs);
  const cutoff = diffParts(CUTOFF_TS, nowTs);

  // Core aggregated metrics (Single Source of Truth — zero repetition!)
  const totalTasks = state.pmTasks.length;
  const doneTasks = state.pmTasks.filter((t) => t.status === 'مكتمل').length;
  const taskPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const activeTasks = state.pmTasks.filter((t) => t.status === 'قيد التنفيذ').length;
  const lateTasks = state.pmTasks.filter((t) => t.status.includes('متأخر')).length;

  const portal = state.portalTelemetry;
  const surveyPct = Math.min(100, Math.round((portal.visitedCount / Math.max(1, portal.totalPortalScope)) * 100));
  const haramChecks = [
    state.haramEarlyStart.permissionsReady,
    state.haramEarlyStart.stockReady,
    state.haramEarlyStart.crewReady,
  ].filter(Boolean).length;
  const openDecisions = state.executiveDecisions.filter((d) => d.status !== 'approved').length;
  const openCandidates = (state.teamRoster || []).filter((m) => m.status === 'candidate').length;
  const openP1 = state.tickets.filter((t) => t.severity === 'P1' && t.status !== 'resolved').length;

  const radarAlerts = [
    ...(openDecisions > 0
      ? [{
          id: 'dec',
          tone: 'amber' as const,
          label: isEn ? `${openDecisions} Open Leadership Decisions` : `${openDecisions} قرارات قيادية مفتوحة`,
          onClick: () => onJumpExec('governance'),
        }]
      : []),
    ...(haramChecks < 3
      ? [{
          id: 'haram',
          tone: 'sky' as const,
          label: isEn ? `Haram 15 Dec Gate: ${haramChecks}/3 Ready` : `بوابة الحرم 15 ديسمبر: ${haramChecks}/3 جاهز`,
          onClick: () => onNavigate('overview'),
        }]
      : []),
    {
      id: 'firmware',
      tone: 'rose' as const,
      label: isEn ? 'Milesight Firmware Condition (Before 10 Dec)' : 'شرط Firmware مايلسايت (قبل 10 ديسمبر)',
      onClick: () => onJumpExec('procurement'),
    },
    ...(openCandidates > 0
      ? [{
          id: 'cand',
          tone: 'emerald' as const,
          label: isEn ? `${openCandidates} Open Candidate Slots` : `${openCandidates} شاغر مرشح للتوزيع`,
          onClick: () => onJumpExec('team_roster'),
        }]
      : []),
    ...(openP1 > 0
      ? [{
          id: 'p1',
          tone: 'rose' as const,
          label: isEn ? `${openP1} Critical P1 Ticket(s)` : `${openP1} بلاغ P1 حرج مفتوح`,
          onClick: () => onJumpExec('operations'),
        }]
      : []),
  ];

  const toggleHaramCheck = (key: 'permissionsReady' | 'stockReady' | 'crewReady') => {
    onMutate((s) => ({
      ...s,
      haramEarlyStart: { ...s.haramEarlyStart, [key]: !s.haramEarlyStart[key] },
    }));
  };

  const staffingChartData = state.monthlyStaffing.map((m) => ({
    month: m.month.replace(' 2026', '').replace(' 2027', ''),
    فرق: m.teams,
    فنيون: m.technicians,
  }));

  const zoneTopData = state.zones.slice(0, 7).map((z) => ({
    name: z.name.replace('مخيمات ', '').replace('محطات ', ''),
    مرصود: z.surveyedPoints,
    النطاق: z.totalPoints,
  }));

  const iotTotal = portal.iotSensorsBound + portal.iotGatewaysBound;
  const nvrLabel = state.minaCameraDemo.nvrRunningInMina ? 'NVR يعمل في منى' : 'NVR قيد التجهيز';

  const kpiCards = [
    {
      id: 'survey' as const,
      title: 'المسح الميداني (البوابة)',
      big: portal.surveyedFromAugust.toLocaleString('en-US'),
      sub: `نقطة ممسوحة منذ أغسطس · ${portal.totalPortalScope.toLocaleString('en-US')} نطاق البوابة`,
      pct: surveyPct,
      detail: [
        `تمت الزيارة: ${portal.visitedCount.toLocaleString('en-US')} موقع (${surveyPct}%)`,
        `إعادة تفعيل 1447هـ: ${portal.reactivation1447.toLocaleString('en-US')} نقطة`,
        `العوائق المرصودة: ${portal.withObstaclesCount.toLocaleString('en-US')} عائق (كهرباء/اتصال/تراخيص)`,
        `شركات الخدمة: ${portal.serviceCompaniesTotal} شركة · أجهزة IoT: ${iotTotal.toLocaleString('en-US')}`,
      ],
      actionLabel: 'فتح بوابة المسح والمهام ←',
      action: () => onNavigate('tasks_survey'),
    },
    {
      id: 'tasks' as const,
      title: 'شيت المهام الموحّد (OneDrive)',
      big: `${doneTasks} / ${totalTasks}`,
      sub: `نسبة الإنجاز ${taskPct}% · ${activeTasks} قيد التنفيذ · ${lateTasks} متأخر`,
      pct: taskPct,
      detail: [
        `المسارات النشطة: 8 مسارات رئيسية (PM-01 إلى PM-08)`,
        `المهام المكتملة: ${doneTasks} مهمة (${taskPct}%)`,
        `تحديث مباشر من شيت OneDrive أو وضع شكري السريع`,
        `آخر تحديث بواسطة: ${state.lastUpdatedBy || 'محمد صفوت'}`,
      ],
      actionLabel: 'تحديث المهام السريع (شكري / بديل) ←',
      action: onOpenShokryMode,
    },
    {
      id: 'field' as const,
      title: 'جاهزية الديمو والحرم المكي',
      big: `${haramChecks} / 3`,
      sub: `بوابة بدء الحرم 15 ديسمبر · ديمو منى (${state.minaCameraDemo.ministryCameras} كاميرات + ${state.minaCameraDemo.lprCameras} LPR)`,
      pct: Math.round((haramChecks / 3) * 100),
      detail: [
        `ديمو كاميرات منى: ${state.minaCameraDemo.ministryCameras} كاميرات وزارة + ${state.minaCameraDemo.lprCameras} LPR + ${nvrLabel}`,
        `حالة الحرم المكي (15 ديسمبر): ${haramChecks} من 3 شروط جاهزة`,
        `الديموهات الميدانية: 4 من 5 مكتملة (ممر عرفات قيد الاستكمال)`,
      ],
      actionLabel: 'فتح المواقع والخريطة ←',
      action: () => onNavigate('execution'),
    },
    {
      id: 'supply' as const,
      title: 'كشف الفرق والقوى الميدانية',
      big: `${(state.teamRoster || []).filter((m) => m.status === 'active').length} + ${(state.teamRoster || []).filter((m) => m.status === 'candidate').length}`,
      sub: `موظف حالي + مرشح جديد · الخطة: 19 فريقًا / 73 فنيًا / 9 مهندسين`,
      pct: 74,
      detail: [
        `إجمالي كشف الأشخاص: ${(state.teamRoster || []).length} فردًا (الرياض · جدة · دمام · القيادة ومكة)`,
        `خطة التدرج الشهري: من 2 فريق (ديسمبر) إلى 19 فريقًا (أبريل - مايو)`,
        `توريد Seiko RFID: 1,850 قارئ · Milesight IoT: 850 بوابة و 10,000 حساس`,
        `قرارات قيادية مفتوحة للمتابعة: ${openDecisions} قرارات`,
      ],
      actionLabel: 'فتح كشف الفرق والأشخاص (تعديل وإضافة) ←',
      action: () => onNavigate('execution'),
    },
  ];

  /* =========================================================================
     DESIGN 4: BOARDROOM STORY MODE (Interactive 5-Slide Executive Deck)
     ========================================================================= */
  if (designMode === 'story') {
    const slides = [
      {
        tag: 'شريحة 1 من 5 · الصورة التنفيذية',
        title: 'مشروع قارئات نُسُك 1448هـ — الموقف العام بلمحة واحدة',
        content: (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 rounded-3xl border-2 accent-border bg-slate-50 dark:bg-slate-900/70">
                <div className="text-xs font-bold text-slate-500">المتبقي على يوم عرفة (15 مايو 2027)</div>
                <div className="text-5xl font-black accent-text mt-2 font-mono">{arafat.days} يوم</div>
                <div className="text-xs text-slate-500 mt-1">المرساة الحاكمة غير القابلة للتعديل</div>
              </div>
              <div className="p-6 rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                <div className="text-xs font-bold text-amber-700 dark:text-amber-400">حد إيقاف الأعمال (14 أبريل 2027)</div>
                <div className="text-5xl font-black text-amber-600 dark:text-amber-400 mt-2 font-mono">{cutoff.days} يوم</div>
                <div className="text-xs text-slate-500 mt-1">هدف إغلاق التركيبات الميدانية 31 مارس 2027</div>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {kpiCards.map((c) => (
                <div key={c.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="text-xs font-bold text-slate-500">{c.title}</div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">{c.big}</div>
                  <div className="text-[11px] text-slate-500 mt-1">{c.sub}</div>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        tag: 'شريحة 2 من 5 · بوابة المسح الميداني',
        title: 'بيانات بوابة survey.nusukcard.net الميدانية',
        content: (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl accent-soft-bg border accent-border">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">المسوح منذ أغسطس</div>
                  <div className="text-4xl font-black accent-text mt-1">{portal.surveyedFromAugust.toLocaleString('en-US')}</div>
                </div>
                <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
                  <div className="text-xs font-bold text-slate-500">نطاق البوابة النشط</div>
                  <div className="text-4xl font-black text-slate-900 dark:text-white mt-1">{portal.totalPortalScope.toLocaleString('en-US')}</div>
                </div>
                <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-400">إجمالي العوائق</div>
                  <div className="text-4xl font-black text-rose-600 dark:text-rose-400 mt-1">{portal.withObstaclesCount}</div>
                </div>
                <div className="p-5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                  <div className="text-xs font-bold text-sky-700 dark:text-sky-400">أجهزة IoT مربوطة</div>
                  <div className="text-4xl font-black text-sky-600 dark:text-sky-400 mt-1">{iotTotal.toLocaleString('en-US')}</div>
                </div>
              </div>
              <button
                onClick={() => onNavigate('tasks_survey')}
                className="px-5 py-2.5 rounded-xl accent-bg text-white text-xs font-bold shadow-md hover:opacity-95"
              >
                فتح شاشة الربط المباشر مع البوابة ←
              </button>
            </div>
            <div className="h-72 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="text-xs font-bold mb-3 text-slate-600 dark:text-slate-300">نطاق النقاط حسب المناطق الرئيسية</div>
              <ResponsiveContainer width="100%" height="88%">
                <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis width={48} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="النطاق" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="مرصود" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ),
      },
      {
        tag: 'شريحة 3 من 5 · شيت المهام (81 مهمة)',
        title: `تقدم المهام الإدارية والفنية — ${taskPct}% مكتمل`,
        content: (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex flex-col items-center justify-center p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
              <RadialGauge percent={taskPct} label="إنجاز المهام" sublabel={`${doneTasks} من ${totalTasks}`} size={160} />
              <button
                onClick={onOpenShokryMode}
                className="mt-4 px-4 py-2 rounded-xl accent-bg text-white text-xs font-bold"
              >
                تحديث سريع للمهام (شكري / أي بديل)
              </button>
            </div>
            <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['PM-01', 'PM-02', 'PM-03', 'PM-04', 'PM-05', 'PM-06', 'PM-07', 'PM-08'].map((code) => {
                const items = state.pmTasks.filter((t) => t.trackCode === code);
                const done = items.filter((t) => t.status === 'مكتمل').length;
                const p = items.length ? Math.round((done / items.length) * 100) : 0;
                return (
                  <div key={code} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                    <div className="text-xs font-black accent-text">{code}</div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{p}%</div>
                    <div className="text-[11px] text-slate-500">{done} / {items.length} مهمة</div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        tag: 'شريحة 4 من 5 · ديمو منى وبوابة الحرم المكي',
        title: 'ديمو كاميرات الوزارة بمنى + شرط البدء المبكر بالحرم (15 ديسمبر)',
        content: (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
              <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 font-black text-base">
                <Camera className="w-5 h-5" /> ديمو كاميرات الوزارة في منى
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-3xl font-black text-indigo-600">{state.minaCameraDemo.ministryCameras}</div>
                  <div className="text-[11px] text-slate-500">كاميرات وزارة</div>
                </div>
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-3xl font-black text-indigo-600">{state.minaCameraDemo.lprCameras}</div>
                  <div className="text-[11px] text-slate-500">كاميرات LPR</div>
                </div>
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-sm font-black text-emerald-600 mt-1">NVR يعمل</div>
                  <div className="text-[11px] text-slate-500">مبنى الوزارة</div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{state.minaCameraDemo.coordinationStatus}</p>
            </div>

            <div className="p-6 rounded-3xl border accent-border accent-soft-bg space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-black text-base text-slate-900 dark:text-white">بوابة البدء المبكر بالحرم المكي</span>
                <span className="px-3 py-1 rounded-full accent-bg text-white text-xs font-bold">15 ديسمبر 2026</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">اضغط على أي شرط لتحديث جاهزيته مباشرة أمام القيادة:</p>
              <div className="space-y-2.5">
                {[
                  { key: 'permissionsReady' as const, label: 'اعتماد تصاريح العمل والدخول للحرم المكي' },
                  { key: 'stockReady' as const, label: 'جاهزية مخزون الأجهزة والكوابل للبدء الفوري' },
                  { key: 'crewReady' as const, label: `جاهزية الطاقم الميداني (${state.haramEarlyStart.crewSpec})` },
                ].map((chk) => {
                  const val = state.haramEarlyStart[chk.key];
                  return (
                    <button
                      key={chk.key}
                      onClick={() => toggleHaramCheck(chk.key)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-right text-xs font-bold transition ${
                        val
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>{chk.label}</span>
                      <span>{val ? '✓ جاهز' : '○ بانتظار الاعتماد'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ),
      },
      {
        tag: 'شريحة 5 من 5 · القوى الميدانية والتدرج الشهري',
        title: 'تدرّج الفرق الميدانية (19 فريقًا / 73 فنيًا / 9 مهندسين)',
        content: (
          <div className="h-80 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis width={44} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="فنيون" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.15} strokeWidth={2.5} />
                <Area type="monotone" dataKey="فرق" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.25} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ),
      },
    ];

    const current = slides[slideIdx];
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-enter">
        {/* Slide Progress Dots */}
        <div className="flex items-center justify-between gap-3 bg-slate-100 dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Presentation className="w-4 h-4 accent-text" />
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">{current.tag}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlideIdx(i)}
                className={`h-2.5 rounded-full transition-all ${
                  i === slideIdx ? 'w-10 accent-bg' : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                }`}
                aria-label={`شريحة ${i + 1}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
              disabled={slideIdx === 0}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ArrowRight className="w-3.5 h-3.5" /> السابق
            </button>
            <button
              onClick={() => setSlideIdx((s) => Math.min(slides.length - 1, s + 1))}
              disabled={slideIdx === slides.length - 1}
              className="px-3 py-1.5 rounded-xl accent-bg text-white text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              التالي <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Slide Canvas */}
        <div className="p-6 sm:p-10 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xl space-y-6 min-h-[470px]">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-snug">
            {current.title}
          </h2>
          {current.content}
        </div>
      </div>
    );
  }

  /* =========================================================================
     DESIGN 3: MODERN GLASS MODE (Minimalist Spotlight Pills + Frosted Cards)
     ========================================================================= */
  if (designMode === 'glass') {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-enter pb-16">
        {/* Clean Floating Glass Hero */}
        <div className="glass-surface rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full accent-soft-bg accent-text text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" /> العرض الزجاجي المبسط · بدون أي تكرار
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-2">
              مشروع قارئات نُسُك 1448هـ
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              اختر الزاوية التي تريد التركيز عليها من الأزرار بالأسفل — كل البيانات تسحب من البوابة و OneDrive.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-white/60 dark:border-slate-700 text-center">
              <div className="text-2xl font-black accent-text font-mono">{arafat.days}</div>
              <div className="text-[11px] font-bold text-slate-500">يوم لعرفة</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-white/60 dark:border-slate-700 text-center">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">{taskPct}%</div>
              <div className="text-[11px] font-bold text-slate-500">إنجاز المهام</div>
            </div>
          </div>
        </div>

        {/* Interactive Spotlight Pill Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'summary' as const, label: 'ملخص الأرقام الأربعة' },
            { id: 'survey' as const, label: 'بوابة المسح (2,630 نقطة)' },
            { id: 'mina_haram' as const, label: 'ديمو منى والحرم (15 ديسمبر)' },
            { id: 'crews' as const, label: 'تدرج الفرق الميدانية (19 فريقًا)' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setGlassPill(p.id)}
              className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all ${
                glassPill === p.id
                  ? 'accent-bg text-white shadow-lg scale-105'
                  : 'glass-surface text-slate-700 dark:text-slate-200 hover:scale-102'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Focused Spotlight Content (Shows ONLY one clean section at a time!) */}
        {glassPill === 'summary' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-enter">
            {kpiCards.map((c) => (
              <div key={c.id} className="glass-surface rounded-3xl p-6 flex flex-col justify-between gap-4 hover:-translate-y-1 transition">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{c.title}</div>
                    <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{c.big}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{c.sub}</div>
                  </div>
                  <RadialGauge percent={c.pct} label="" size={72} />
                </div>
                <button onClick={c.action} className="text-xs font-extrabold accent-text hover:underline text-right">
                  {c.actionLabel}
                </button>
              </div>
            ))}
          </div>
        )}

        {glassPill === 'survey' && (
          <div className="glass-surface rounded-3xl p-6 space-y-5 animate-enter">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-black text-base text-slate-900 dark:text-white">الموقف الميداني — survey.nusukcard.net</h3>
              <button onClick={() => onNavigate('tasks_survey')} className="px-4 py-2 rounded-full accent-bg text-white text-xs font-bold">
                تحديث حي من البوابة ←
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black accent-text">{portal.surveyedFromAugust.toLocaleString('en-US')}</div>
                <div className="text-[11px] text-slate-500">ممسوح منذ أغسطس</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-slate-900 dark:text-white">{portal.visitedCount.toLocaleString('en-US')}</div>
                <div className="text-[11px] text-slate-500">تمت زيارته ({surveyPct}%)</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-rose-600">{portal.withObstaclesCount}</div>
                <div className="text-[11px] text-slate-500">عوائق قيد المعالجة</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-sky-600">{portal.serviceCompaniesTotal}</div>
                <div className="text-[11px] text-slate-500">شركة خدمة مشمولة</div>
              </div>
            </div>
          </div>
        )}

        {glassPill === 'mina_haram' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-enter">
            <div className="glass-surface rounded-3xl p-6 space-y-3">
              <div className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-5 h-5 accent-text" /> ديمو كاميرات الوزارة بمنى
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                تم تركيب <strong>{state.minaCameraDemo.ministryCameras} كاميرات وزارة</strong> +{' '}
                <strong>{state.minaCameraDemo.lprCameras} كاميرات LPR</strong> مع جهاز{' '}
                <strong>{nvrLabel}</strong>.
              </p>
              <div className="text-xs text-slate-500">{state.minaCameraDemo.coordinationStatus}</div>
            </div>
            <div className="glass-surface rounded-3xl p-6 space-y-3">
              <div className="font-black text-base text-slate-900 dark:text-white">بوابة الحرم المكي (15 ديسمبر 2026)</div>
              <div className="space-y-2">
                {[
                  { key: 'permissionsReady' as const, label: 'التصاريح المعتمدة' },
                  { key: 'stockReady' as const, label: 'جاهزية المخزون' },
                  { key: 'crewReady' as const, label: `جاهزية الطاقم (${state.haramEarlyStart.crewSpec})` },
                ].map((c) => (
                  <button
                    key={c.key}
                    onClick={() => toggleHaramCheck(c.key)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
                      state.haramEarlyStart[c.key]
                        ? 'accent-bg text-white'
                        : 'bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>{c.label}</span>
                    <span>{state.haramEarlyStart[c.key] ? '✓ مكتمل' : 'اضغط للتأكيد'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {glassPill === 'crews' && (
          <div className="glass-surface rounded-3xl p-6 h-80 animate-enter">
            <div className="text-sm font-black text-slate-900 dark:text-white mb-3">
              خطة تصاعد الفرق الميدانية (ديسمبر 2026 ← يوليو 2027)
            </div>
            <ResponsiveContainer width="100%" height="86%">
              <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis width={44} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="فرق" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.25} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    );
  }

  /* =========================================================================
     DESIGN 2: CYBER WAR-ROOM HUD (Live Ticker + Bento Grid + TV Wall Mode)
     ========================================================================= */
  if (designMode === 'warroom') {
    return (
      <div className={`space-y-5 animate-enter ${tvMode ? 'fixed inset-0 z-50 canvas-warroom p-6 overflow-y-auto' : ''}`}>
        {/* Live Operations HUD Strip */}
        <div className="warroom-tile rounded-2xl px-4 py-2.5 flex items-center gap-3 overflow-hidden">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg accent-bg text-white text-[11px] font-black shrink-0">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE HUD
          </span>
          <div className="flex-1 overflow-hidden text-xs text-slate-200 font-medium">
            <div className="animate-ticker">
              <span className="mx-6">• المسح منذ أغسطس: {portal.surveyedFromAugust.toLocaleString('en-US')} نقطة</span>
              <span className="mx-6">• شيت المهام OneDrive: {doneTasks}/{totalTasks} ({taskPct}%)</span>
              <span className="mx-6">• ديمو منى: 6 كاميرات وزارة + 3 LPR + NVR يعمل</span>
              <span className="mx-6">• بوابة الحرم 15 ديسمبر: {haramChecks}/3 شروط</span>
              <span className="mx-6">• القوة الميدانية: 40 فريقًا / 150 فنيًا / 19 مهندسًا</span>
            </div>
          </div>
          <button
            onClick={() => setTvMode((v) => !v)}
            className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold shrink-0 inline-flex items-center gap-1.5"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            {tvMode ? 'إغلاق TV Mode' : 'TV Mode'}
          </button>
        </div>

        {/* Live Second-by-Second Countdown HUD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 warroom-tile rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> العد التنازلي اللحظي ليوم عرفة — 15 مايو 2027
              </div>
              <div className="text-xl font-black text-white mt-1">غرفة عمليات قارئات نُسُك 1448هـ</div>
              <div className="text-xs text-slate-400 mt-1">
                حد إيقاف الأعمال: بعد <strong className="text-amber-300">{cutoff.days} يوم</strong> · آخر تحديث بواسطة: {state.lastUpdatedBy || 'محمد صفوت'}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              {[
                { v: arafat.days, l: 'يوم' },
                { v: arafat.hours, l: 'ساعة' },
                { v: arafat.mins, l: 'دقيقة' },
                { v: arafat.secs, l: 'ثانية' },
              ].map((t) => (
                <div key={t.l} className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-700">
                  <div className="text-xl font-black accent-text">{String(t.v).padStart(2, '0')}</div>
                  <div className="text-[10px] text-slate-400">{t.l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="warroom-tile rounded-3xl p-5 flex items-center justify-around">
            <RadialGauge percent={surveyPct} label="المسح" sublabel={`${portal.visitedCount} موقع`} size={96} />
            <RadialGauge percent={taskPct} label="المهام" sublabel={`${doneTasks}/${totalTasks}`} size={96} />
          </div>
        </div>

        {/* Interactive Focusable Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${bentoFocus === 'chart' ? 'lg:col-span-12' : 'lg:col-span-7'} warroom-tile rounded-3xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-white">مؤشر الجاهزية والتدرج</span>
                <div className="inline-flex rounded-lg bg-slate-950 p-0.5 text-[11px]">
                  <button
                    onClick={() => setChartTab('staffing')}
                    className={`px-2.5 py-1 rounded-md font-bold ${chartTab === 'staffing' ? 'accent-bg text-white' : 'text-slate-400'}`}
                  >
                    الفرق الشهرية
                  </button>
                  <button
                    onClick={() => setChartTab('zones')}
                    className={`px-2.5 py-1 rounded-md font-bold ${chartTab === 'zones' ? 'accent-bg text-white' : 'text-slate-400'}`}
                  >
                    المناطق
                  </button>
                </div>
              </div>
              <button
                onClick={() => setBentoFocus((f) => (f === 'chart' ? 'none' : 'chart'))}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                title="تكبير / تصغير"
              >
                {bentoFocus === 'chart' ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
            <div className={bentoFocus === 'chart' ? 'h-96' : 'h-64'}>
              <ResponsiveContainer width="100%" height="100%">
                {chartTab === 'staffing' ? (
                  <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis width={44} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                    <Area type="monotone" dataKey="فرق" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.28} strokeWidth={2.5} />
                  </AreaChart>
                ) : (
                  <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis width={48} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                    <Bar dataKey="مرصود" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${bentoFocus === 'chart' ? 'lg:col-span-12' : 'lg:col-span-5'} warroom-tile rounded-3xl p-5 flex flex-col justify-between gap-4`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-white">بوابة الحرم (15 ديسمبر) + ديمو منى</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                  {haramChecks}/3 جاهز
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
                ديمو منى: <strong className="text-white">{state.minaCameraDemo.ministryCameras} كاميرات وزارة</strong> +{' '}
                <strong className="text-white">{state.minaCameraDemo.lprCameras} LPR</strong> + NVR يعمل حاليًا.
              </div>
              <div className="space-y-2">
                {[
                  { key: 'permissionsReady' as const, label: 'تصاريح الحرم المكي' },
                  { key: 'stockReady' as const, label: 'جاهزية المخزون' },
                  { key: 'crewReady' as const, label: 'جاهزية الطاقم (1 فريق / 4 فنيين)' },
                ].map((chk) => (
                  <button
                    key={chk.key}
                    onClick={() => toggleHaramCheck(chk.key)}
                    className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                      state.haramEarlyStart[chk.key]
                        ? 'accent-bg text-white border-transparent'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <span>{chk.label}</span>
                    <span>{state.haramEarlyStart[chk.key] ? '✓' : '○'}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={onOpenShokryMode} className="flex-1 py-2.5 rounded-xl accent-bg text-white text-xs font-extrabold">
                تحديث سريع (شكري)
              </button>
              <button onClick={() => onNavigate('tasks_survey')} className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold">
                البوابة والمهام
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     DESIGN 1 (DEFAULT): ROYAL EXECUTIVE (Clean, Calm, Click-to-Expand KPI Cards)
     ========================================================================= */
  return (
    <div className="space-y-6 animate-enter">
      {/* Calm Royal Executive Header Banner */}
      <div className="rounded-3xl p-6 sm:p-7 bg-gradient-to-l from-slate-900 via-emerald-950 to-slate-900 text-white shadow-xl border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isEn ? 'Nusuk Card Readers 1448H · AFAQY Information Technology' : 'مشروع قارئات بطاقة نُسُك 1448هـ · أفاقي لتقنية المعلومات'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            {isEn ? `Executive Overview — Arafat Day in ${arafat.days} Days` : `الملخص التنفيذي المبسّط — يوم عرفة بعد ${arafat.days} يومًا`}
          </h2>
          <p className="text-xs text-emerald-100/80">
            {isEn
              ? `Install Cutoff: 14 Apr 2027 (${cutoff.days} days) · Click any card below to inspect details cleanly.`
              : `حد إيقاف الأعمال: 14 أبريل 2027 (بعد ${cutoff.days} يومًا) · اضغط على أي بطاقة بالأسفل لعرض تفاصيلها فورًا بدون زحام.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={onCopyDailyBrief}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-md transition inline-flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            {isEn ? 'Copy WhatsApp / Email Brief' : 'نسخ تقرير واتساب / إيميل اليوم'}
          </button>
          <button
            onClick={onOpenShokryMode}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-md transition inline-flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" />
            {isEn ? 'Team Update (Shokry / Backup)' : 'تحديث الفريق (شكري / بديل)'}
          </button>
          <button
            onClick={() => onNavigate('tasks_survey')}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition inline-flex items-center gap-1.5"
          >
            <CloudLightning className="w-4 h-4" />
            {isEn ? 'Portal & OneDrive' : 'البوابة و OneDrive'}
          </button>
        </div>
      </div>

      {/* Smart PM Action Radar Strip (What needs attention today?) */}
      <div className="rounded-2xl px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-200 ml-1">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          {isEn ? 'PM Action Radar:' : 'رادار القرارات اليوم:'}
        </span>
        {radarAlerts.map((al) => (
          <button
            key={al.id}
            onClick={al.onClick}
            className={`px-3 py-1 rounded-full text-[11px] font-extrabold border transition hover:scale-[1.02] ${
              al.tone === 'rose'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                : al.tone === 'amber'
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                : al.tone === 'sky'
                ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
            }`}
          >
            {al.label}
          </button>
        ))}
      </div>

      {/* 4 Interactive Click-to-Expand Executive KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const isOpen = expandedKpi === card.id;
          return (
            <div
              key={card.id}
              onClick={() => setExpandedKpi(isOpen ? null : card.id)}
              className={`cursor-pointer rounded-3xl p-5 bg-white dark:bg-slate-900 border transition-all shadow-sm hover:shadow-md ${
                isOpen ? 'accent-border ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{card.title}</div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-1.5">{card.big}</div>
                </div>
                <span className="p-1.5 rounded-xl accent-soft-bg accent-text">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{card.sub}</p>

              {/* Progress bar */}
              <div className="mt-3 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full accent-bg rounded-full transition-all" style={{ width: `${card.pct}%` }} />
              </div>

              {isOpen && (
                <div
                  className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 animate-enter"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {card.detail.map((d, idx) => (
                      <li key={idx}>• {d}</li>
                    ))}
                  </ul>
                  <button onClick={card.action} className="w-full mt-2 py-2 rounded-xl accent-bg text-white text-xs font-bold">
                    {card.actionLabel}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Clean 2-Column Executive Focus (Zero Duplication) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white">المؤشر المرئي التفاعلي</h3>
              <p className="text-[11px] text-slate-500">بدّل بضغطة واحدة بين خطة تصاعد الفرق وتغطية المناطق</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
              <button
                onClick={() => setChartTab('staffing')}
                className={`px-3 py-1 rounded-lg transition ${chartTab === 'staffing' ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                تصاعد الفرق (19 فريقًا)
              </button>
              <button
                onClick={() => setChartTab('zones')}
                className={`px-3 py-1 rounded-lg transition ${chartTab === 'zones' ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                المسح حسب المنطقة
              </button>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'staffing' ? (
                <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis width={44} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="فرق" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.22} strokeWidth={3} />
                </AreaChart>
              ) : (
                <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis width={48} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="النطاق" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="مرصود" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 accent-text" />
                بوابة الحرم المكي (15 ديسمبر) وديمو منى
              </h3>
              <span className="px-2.5 py-0.5 rounded-full accent-soft-bg accent-text text-xs font-extrabold inline-flex items-center gap-1">
                <span dir="ltr">{haramChecks}/3</span>
                <span>جاهز</span>
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span>
                  <strong>ديمو كاميرات منى:</strong> {state.minaCameraDemo.ministryCameras} كاميرات وزارة +{' '}
                  {state.minaCameraDemo.lprCameras} كاميرات LPR + {nvrLabel}.
                </span>
                <button
                  onClick={() => setEditingMinaDemo((v) => !v)}
                  className="px-2 py-0.5 rounded-lg accent-soft-bg accent-text text-[11px] font-bold shrink-0"
                >
                  {editingMinaDemo ? 'تم' : 'تعديل سريع'}
                </button>
              </div>
              {editingMinaDemo && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className="text-[11px] font-bold">
                    كاميرات الوزارة
                    <input
                      type="number"
                      min={0}
                      value={state.minaCameraDemo.ministryCameras}
                      onChange={(e) =>
                        onMutate((s) => ({
                          ...s,
                          minaCameraDemo: { ...s.minaCameraDemo, ministryCameras: Number(e.target.value) || 0 },
                        }))
                      }
                      className="mt-0.5 w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
                    />
                  </label>
                  <label className="text-[11px] font-bold">
                    كاميرات LPR
                    <input
                      type="number"
                      min={0}
                      value={state.minaCameraDemo.lprCameras}
                      onChange={(e) =>
                        onMutate((s) => ({
                          ...s,
                          minaCameraDemo: { ...s.minaCameraDemo, lprCameras: Number(e.target.value) || 0 },
                        }))
                      }
                      className="mt-0.5 w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
                    />
                  </label>
                  <label className="col-span-2 text-[11px] font-bold">
                    ملاحظة التنسيق البرمجي
                    <input
                      value={state.minaCameraDemo.coordinationStatus}
                      onChange={(e) =>
                        onMutate((s) => ({
                          ...s,
                          minaCameraDemo: { ...s.minaCameraDemo, coordinationStatus: e.target.value },
                        }))
                      }
                      className="mt-0.5 w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {[
                { key: 'permissionsReady' as const, label: 'اعتماد تصاريح الحرم المكي' },
                { key: 'stockReady' as const, label: 'جاهزية مخزون الأجهزة للبدء المبكر' },
                { key: 'crewReady' as const, label: `جاهزية الطاقم (${state.haramEarlyStart.crewSpec})` },
              ].map((chk) => {
                const ok = state.haramEarlyStart[chk.key];
                return (
                  <button
                    key={chk.key}
                    onClick={() => toggleHaramCheck(chk.key)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-bold transition ${
                      ok
                        ? 'accent-bg text-white border-transparent'
                        : 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{chk.label}</span>
                    <span>{ok ? '✓ جاهز' : 'اضغط للتأكيد'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
