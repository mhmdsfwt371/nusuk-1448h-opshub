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
      if (e.key === (isEn ? 'ArrowRight' : 'ArrowLeft')) setSlideIdx((s) => Math.min(4, s + 1));
      if (e.key === (isEn ? 'ArrowLeft' : 'ArrowRight')) setSlideIdx((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [designMode, isEn]);

  const arafat = diffParts(ARAFAT_TS, nowTs);
  const cutoff = diffParts(CUTOFF_TS, nowTs);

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
  const activeStaffCount = (state.teamRoster || []).filter((m) => m.status === 'active').length;
  const openP1 = state.tickets.filter((t) => t.severity === 'P1' && t.status !== 'resolved').length;

  const radarAlerts = [
    ...(openDecisions > 0
      ? [
          {
            id: 'dec',
            tone: 'amber' as const,
            label: isEn ? `${openDecisions} Open Leadership Decisions` : `${openDecisions} قرارات قيادية مفتوحة`,
            onClick: () => onJumpExec('governance'),
          },
        ]
      : []),
    ...(haramChecks < 3
      ? [
          {
            id: 'haram',
            tone: 'sky' as const,
            label: isEn ? `Haram 15 Dec Gate: ${haramChecks}/3 Ready` : `بوابة الحرم 15 ديسمبر: ${haramChecks}/3 جاهز`,
            onClick: () => onNavigate('overview'),
          },
        ]
      : []),
    {
      id: 'firmware',
      tone: 'rose' as const,
      label: isEn ? 'Milesight Firmware Condition (Before 10 Dec)' : 'شرط Firmware مايلسايت (قبل 10 ديسمبر)',
      onClick: () => onJumpExec('procurement'),
    },
    ...(openCandidates > 0
      ? [
          {
            id: 'cand',
            tone: 'emerald' as const,
            label: isEn ? `${openCandidates} Open Candidate Slots` : `${openCandidates} شاغر مرشح للتوزيع`,
            onClick: () => onJumpExec('team_roster'),
          },
        ]
      : []),
    ...(openP1 > 0
      ? [
          {
            id: 'p1',
            tone: 'rose' as const,
            label: isEn ? `${openP1} Critical P1 Ticket(s)` : `${openP1} بلاغ P1 حرج مفتوح`,
            onClick: () => onJumpExec('operations'),
          },
        ]
      : []),
  ];

  const toggleHaramCheck = (key: 'permissionsReady' | 'stockReady' | 'crewReady') => {
    onMutate((s) => ({
      ...s,
      haramEarlyStart: { ...s.haramEarlyStart, [key]: !s.haramEarlyStart[key] },
    }));
  };

  const staffingChartData = state.monthlyStaffing.map((m) => ({
    month: isEn
      ? m.enMonth.replace(' 2026', '').replace(' 2027', '')
      : m.month.replace(' 2026', '').replace(' 2027', ''),
    teamsVal: m.teams,
    techsVal: m.technicians,
  }));

  const zoneTopData = state.zones.slice(0, 7).map((z) => ({
    name: isEn ? z.enName.split(' ')[0] : z.name.replace('مخيمات ', '').replace('محطات ', ''),
    surveyedVal: z.surveyedPoints,
    scopeVal: z.totalPoints,
  }));

  const iotTotal = portal.iotSensorsBound + portal.iotGatewaysBound;
  const nvrLabel = state.minaCameraDemo.nvrRunningInMina
    ? isEn
      ? 'NVR Running in Mina'
      : 'NVR يعمل في منى'
    : isEn
    ? 'NVR Pending Setup'
    : 'NVR قيد التجهيز';

  const haramItems = [
    {
      key: 'permissionsReady' as const,
      label: isEn ? 'Holy Haram Access & Work Permits' : 'اعتماد تصاريح الحرم المكي',
    },
    {
      key: 'stockReady' as const,
      label: isEn ? 'Equipment Stock Ready for Early Start' : 'جاهزية مخزون الأجهزة للبدء المبكر',
    },
    {
      key: 'crewReady' as const,
      label: isEn ? 'Field Crew Ready (1 Team / 4 Techs)' : `جاهزية الطاقم (${state.haramEarlyStart.crewSpec})`,
    },
  ];

  const kpiCards = [
    {
      id: 'survey' as const,
      title: isEn ? 'Field Survey (Portal)' : 'المسح الميداني (البوابة)',
      big: portal.surveyedFromAugust.toLocaleString('en-US'),
      sub: isEn
        ? `Points surveyed since Aug · ${portal.totalPortalScope.toLocaleString('en-US')} portal scope`
        : `نقطة ممسوحة منذ أغسطس · ${portal.totalPortalScope.toLocaleString('en-US')} نطاق البوابة`,
      pct: surveyPct,
      detail: isEn
        ? [
            `Visited sites: ${portal.visitedCount.toLocaleString('en-US')} (${surveyPct}%)`,
            `1447H reactivation: ${portal.reactivation1447.toLocaleString('en-US')} points`,
            `Logged obstacles: ${portal.withObstaclesCount.toLocaleString('en-US')} (power/access/mounts)`,
            `Service companies: ${portal.serviceCompaniesTotal} · IoT bound: ${iotTotal.toLocaleString('en-US')}`,
          ]
        : [
            `تمت الزيارة: ${portal.visitedCount.toLocaleString('en-US')} موقع (${surveyPct}%)`,
            `إعادة تفعيل 1447هـ: ${portal.reactivation1447.toLocaleString('en-US')} نقطة`,
            `العوائق المرصودة: ${portal.withObstaclesCount.toLocaleString('en-US')} عائق (كهرباء/اتصال/تراخيص)`,
            `شركات الخدمة: ${portal.serviceCompaniesTotal} شركة · أجهزة IoT: ${iotTotal.toLocaleString('en-US')}`,
          ],
      actionLabel: isEn ? 'Open Survey Portal & Tasks →' : 'فتح بوابة المسح والمهام ←',
      action: () => onNavigate('tasks_survey'),
    },
    {
      id: 'tasks' as const,
      title: isEn ? 'Unified Tasks Sheet (OneDrive)' : 'شيت المهام الموحّد (OneDrive)',
      big: `${doneTasks} / ${totalTasks}`,
      sub: isEn
        ? `${taskPct}% complete · ${activeTasks} in progress · ${lateTasks} overdue`
        : `نسبة الإنجاز ${taskPct}% · ${activeTasks} قيد التنفيذ · ${lateTasks} متأخر`,
      pct: taskPct,
      detail: isEn
        ? [
            `Active PM tracks: 8 tracks (PM-01 to PM-08)`,
            `Completed tasks: ${doneTasks} (${taskPct}%)`,
            `Live sync via OneDrive or Quick Team Update`,
            `Last updated by: ${state.lastUpdatedBy || 'Mohamed Safwat'}`,
          ]
        : [
            `المسارات النشطة: 8 مسارات رئيسية (PM-01 إلى PM-08)`,
            `المهام المكتملة: ${doneTasks} مهمة (${taskPct}%)`,
            `تحديث مباشر من شيت OneDrive أو وضع شكري السريع`,
            `آخر تحديث بواسطة: ${state.lastUpdatedBy || 'محمد صفوت'}`,
          ],
      actionLabel: isEn ? 'Quick Team Update (Shokry / Backup) →' : 'تحديث المهام السريع (شكري / بديل) ←',
      action: onOpenShokryMode,
    },
    {
      id: 'field' as const,
      title: isEn ? 'Demo & Holy Haram Readiness' : 'جاهزية الديمو والحرم المكي',
      big: `${haramChecks} / 3`,
      sub: isEn
        ? `Haram 15 Dec Gate · Mina Demo (${state.minaCameraDemo.ministryCameras} Cams + ${state.minaCameraDemo.lprCameras} LPR)`
        : `بوابة بدء الحرم 15 ديسمبر · ديمو منى (${state.minaCameraDemo.ministryCameras} كاميرات + ${state.minaCameraDemo.lprCameras} LPR)`,
      pct: Math.round((haramChecks / 3) * 100),
      detail: isEn
        ? [
            `Mina Demo: ${state.minaCameraDemo.ministryCameras} Ministry cams + ${state.minaCameraDemo.lprCameras} LPR + ${nvrLabel}`,
            `Holy Haram (15 Dec): ${haramChecks} of 3 checks ready`,
            `Field demos: 4 of 5 installed (1 Arafat corridor open)`,
          ]
        : [
            `ديمو كاميرات منى: ${state.minaCameraDemo.ministryCameras} كاميرات وزارة + ${state.minaCameraDemo.lprCameras} LPR + ${nvrLabel}`,
            `حالة الحرم المكي (15 ديسمبر): ${haramChecks} من 3 شروط جاهزة`,
            `الديموهات الميدانية: 4 من 5 مكتملة (ممر عرفات قيد الاستكمال)`,
          ],
      actionLabel: isEn ? 'Open Zones & Map →' : 'فتح المواقع والخريطة ←',
      action: () => onJumpExec('field'),
    },
    {
      id: 'supply' as const,
      title: isEn ? 'Team Roster & Field Force' : 'كشف الفرق والقوى الميدانية',
      big: `${activeStaffCount} + ${openCandidates}`,
      sub: isEn
        ? `Active staff + Candidates · Plan: 19 Teams / 73 Techs / 9 Eng`
        : `موظف حالي + مرشح جديد · الخطة: 19 فريقًا / 73 فنيًا / 9 مهندسين`,
      pct: 74,
      detail: isEn
        ? [
            `Total Roster: ${(state.teamRoster || []).length} people (Riyadh · Jeddah · Dammam · Makkah)`,
            `Monthly ramp-up: 2 teams (Dec) → 19 teams (Apr–May)`,
            `Supply: Seiko 1,850 readers · Milesight 850 gateways + 10,000 sensors`,
            `Open leadership decisions: ${openDecisions}`,
          ]
        : [
            `إجمالي كشف الأشخاص: ${(state.teamRoster || []).length} فردًا (الرياض · جدة · دمام · القيادة ومكة)`,
            `خطة التدرج الشهري: من 2 فريق (ديسمبر) إلى 19 فريقًا (أبريل - مايو)`,
            `توريد Seiko RFID: 1,850 قارئ · Milesight IoT: 850 بوابة و 10,000 حساس`,
            `قرارات قيادية مفتوحة للمتابعة: ${openDecisions} قرارات`,
          ],
      actionLabel: isEn ? 'Open Team Roster (Edit / Add) →' : 'فتح كشف الفرق والأشخاص (تعديل وإضافة) ←',
      action: () => onJumpExec('team_roster'),
    },
  ];

  /* =========================================================================
     DESIGN 4: BOARDROOM STORY MODE (Interactive 5-Slide Executive Deck)
     ========================================================================= */
  if (designMode === 'story') {
    const slides = [
      {
        tag: isEn ? 'Slide 1 of 5 · Executive Snapshot' : 'شريحة 1 من 5 · الصورة التنفيذية',
        title: isEn ? 'Nusuk Card Readers 1448H — Executive Summary at a Glance' : 'مشروع قارئات نُسُك 1448هـ — الموقف العام بلمحة واحدة',
        content: (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 rounded-3xl border-2 accent-border bg-slate-50 dark:bg-slate-900/70">
                <div className="text-xs font-bold text-slate-500">
                  {isEn ? 'Countdown to Arafat Day (15 May 2027)' : 'المتبقي على يوم عرفة (15 مايو 2027)'}
                </div>
                <div className="text-5xl font-black accent-text mt-2 font-mono">
                  {arafat.days} {isEn ? 'Days' : 'يوم'}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {isEn ? 'Fixed Umm Al-Qura governing anchor' : 'المرساة الحاكمة غير القابلة للتعديل'}
                </div>
              </div>
              <div className="p-6 rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  {isEn ? 'Installation Cutoff (14 Apr 2027)' : 'حد إيقاف الأعمال (14 أبريل 2027)'}
                </div>
                <div className="text-5xl font-black text-amber-600 dark:text-amber-400 mt-2 font-mono">
                  {cutoff.days} {isEn ? 'Days' : 'يوم'}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {isEn ? 'Ready-sites completion target: 31 Mar 2027' : 'هدف إغلاق التركيبات الميدانية 31 مارس 2027'}
                </div>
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
        tag: isEn ? 'Slide 2 of 5 · Field Survey Portal' : 'شريحة 2 من 5 · بوابة المسح الميداني',
        title: isEn ? 'Live Field Survey Telemetry — survey.nusukcard.net' : 'بيانات بوابة survey.nusukcard.net الميدانية',
        content: (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl accent-soft-bg border accent-border">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {isEn ? 'Surveyed Since August' : 'الممسوح منذ أغسطس'}
                  </div>
                  <div className="text-4xl font-black accent-text mt-1">{portal.surveyedFromAugust.toLocaleString('en-US')}</div>
                </div>
                <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
                  <div className="text-xs font-bold text-slate-500">{isEn ? 'Active Portal Scope' : 'نطاق البوابة النشط'}</div>
                  <div className="text-4xl font-black text-slate-900 dark:text-white mt-1">{portal.totalPortalScope.toLocaleString('en-US')}</div>
                </div>
                <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-400">{isEn ? 'Logged Obstacles' : 'إجمالي العوائق'}</div>
                  <div className="text-4xl font-black text-rose-600 dark:text-rose-400 mt-1">{portal.withObstaclesCount}</div>
                </div>
                <div className="p-5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                  <div className="text-xs font-bold text-sky-700 dark:text-sky-400">{isEn ? 'Bound IoT Devices' : 'أجهزة IoT مربوطة'}</div>
                  <div className="text-4xl font-black text-sky-600 dark:text-sky-400 mt-1">{iotTotal.toLocaleString('en-US')}</div>
                </div>
              </div>
              <button
                onClick={() => onNavigate('tasks_survey')}
                className="px-5 py-2.5 rounded-xl accent-bg text-white text-xs font-bold shadow-md hover:opacity-95"
              >
                {isEn ? 'Open Portal API Connector →' : 'فتح شاشة الربط المباشر مع البوابة ←'}
              </button>
            </div>
            <div className="h-72 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="text-xs font-bold mb-3 text-slate-600 dark:text-slate-300">
                {isEn ? 'Points Scope by Key Zone' : 'نطاق النقاط حسب المناطق الرئيسية'}
              </div>
              <ResponsiveContainer width="100%" height="88%">
                <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis width={48} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="scopeVal" name={isEn ? 'Scope' : 'النطاق'} fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="surveyedVal" name={isEn ? 'Surveyed' : 'مرصود'} fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ),
      },
      {
        tag: isEn ? 'Slide 3 of 5 · Unified Tasks (81)' : 'شريحة 3 من 5 · شيت المهام (81 مهمة)',
        title: isEn ? `PM & Technical Tasks Progress — ${taskPct}% Complete` : `تقدم المهام الإدارية والفنية — ${taskPct}% مكتمل`,
        content: (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex flex-col items-center justify-center p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
              <RadialGauge
                percent={taskPct}
                label={isEn ? 'Tasks Done' : 'إنجاز المهام'}
                sublabel={isEn ? `${doneTasks} of ${totalTasks}` : `${doneTasks} من ${totalTasks}`}
                size={160}
              />
              <button
                onClick={onOpenShokryMode}
                className="mt-4 px-4 py-2 rounded-xl accent-bg text-white text-xs font-bold"
              >
                {isEn ? 'Quick Team Update (Shokry / Backup)' : 'تحديث سريع للمهام (شكري / أي بديل)'}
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
                    <div className="text-[11px] text-slate-500">
                      {done} / {items.length} {isEn ? 'tasks' : 'مهمة'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        tag: isEn ? 'Slide 4 of 5 · Mina Demo & Holy Haram' : 'شريحة 4 من 5 · ديمو منى وبوابة الحرم المكي',
        title: isEn ? 'Mina Ministry Camera Demo + Holy Haram Early Start (15 Dec)' : 'ديمو كاميرات الوزارة بمنى + شرط البدء المبكر بالحرم (15 ديسمبر)',
        content: (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
              <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 font-black text-base">
                <Camera className="w-5 h-5" /> {isEn ? 'Ministry Camera Demo in Mina' : 'ديمو كاميرات الوزارة في منى'}
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-3xl font-black text-indigo-600">{state.minaCameraDemo.ministryCameras}</div>
                  <div className="text-[11px] text-slate-500">{isEn ? 'Ministry Cams' : 'كاميرات وزارة'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-3xl font-black text-indigo-600">{state.minaCameraDemo.lprCameras}</div>
                  <div className="text-[11px] text-slate-500">{isEn ? 'LPR Cams' : 'كاميرات LPR'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-800">
                  <div className="text-sm font-black text-emerald-600 mt-1">{isEn ? 'NVR Active' : 'NVR يعمل'}</div>
                  <div className="text-[11px] text-slate-500">{isEn ? 'Ministry Bldg' : 'مبنى الوزارة'}</div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{state.minaCameraDemo.coordinationStatus}</p>
            </div>

            <div className="p-6 rounded-3xl border accent-border accent-soft-bg space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-black text-base text-slate-900 dark:text-white">
                  {isEn ? 'Holy Haram Early Start Gate' : 'بوابة البدء المبكر بالحرم المكي'}
                </span>
                <span className="px-3 py-1 rounded-full accent-bg text-white text-xs font-bold">
                  {isEn ? '15 Dec 2026' : '15 ديسمبر 2026'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isEn ? 'Click any check below to toggle readiness live:' : 'اضغط على أي شرط لتحديث جاهزيته مباشرة أمام القيادة:'}
              </p>
              <div className="space-y-2.5">
                {haramItems.map((chk) => {
                  const val = state.haramEarlyStart[chk.key];
                  return (
                    <button
                      key={chk.key}
                      onClick={() => toggleHaramCheck(chk.key)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-xs font-bold transition ${
                        val
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>{chk.label}</span>
                      <span>{val ? (isEn ? '✓ Ready' : '✓ جاهز') : isEn ? '○ Pending' : '○ بانتظار الاعتماد'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ),
      },
      {
        tag: isEn ? 'Slide 5 of 5 · Field Crews & Monthly Ramp-Up' : 'شريحة 5 من 5 · القوى الميدانية والتدرج الشهري',
        title: isEn ? 'Monthly Crew Ramp-Up (19 Teams / 73 Techs / 9 Engineers)' : 'تدرّج الفرق الميدانية (19 فريقًا / 73 فنيًا / 9 مهندسين)',
        content: (
          <div className="h-80 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis width={44} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="techsVal" name={isEn ? 'Technicians' : 'فنيون'} stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.15} strokeWidth={2.5} />
                <Area type="monotone" dataKey="teamsVal" name={isEn ? 'Teams' : 'فرق'} stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.25} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ),
      },
    ];

    const current = slides[slideIdx];
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-enter">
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
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
              disabled={slideIdx === 0}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              {isEn ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              {isEn ? 'Prev' : 'السابق'}
            </button>
            <button
              onClick={() => setSlideIdx((s) => Math.min(slides.length - 1, s + 1))}
              disabled={slideIdx === slides.length - 1}
              className="px-3 py-1.5 rounded-xl accent-bg text-white text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              {isEn ? 'Next' : 'التالي'}
              {isEn ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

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
        <div className="glass-surface rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full accent-soft-bg accent-text text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              {isEn ? 'Modern Glass View · Zero Clutter' : 'العرض الزجاجي المبسط · بدون أي تكرار'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-2">
              {isEn ? 'Nusuk Card Readers 1448H' : 'مشروع قارئات نُسُك 1448هـ'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {isEn
                ? 'Pick any spotlight pill below — synced live with Survey Portal & OneDrive.'
                : 'اختر الزاوية التي تريد التركيز عليها من الأزرار بالأسفل — كل البيانات تسحب من البوابة و OneDrive.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-white/60 dark:border-slate-700 text-center">
              <div className="text-2xl font-black accent-text font-mono">{arafat.days}</div>
              <div className="text-[11px] font-bold text-slate-500">{isEn ? 'Days to Arafat' : 'يوم لعرفة'}</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-white/60 dark:border-slate-700 text-center">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">{taskPct}%</div>
              <div className="text-[11px] font-bold text-slate-500">{isEn ? 'Tasks Done' : 'إنجاز المهام'}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'summary' as const, label: isEn ? '4 Key KPIs' : 'ملخص الأرقام الأربعة' },
            { id: 'survey' as const, label: isEn ? 'Survey Portal (2,630 pts)' : 'بوابة المسح (2,630 نقطة)' },
            { id: 'mina_haram' as const, label: isEn ? 'Mina Demo & Haram (15 Dec)' : 'ديمو منى والحرم (15 ديسمبر)' },
            { id: 'crews' as const, label: isEn ? 'Crew Ramp-Up (19 Teams)' : 'تدرج الفرق الميدانية (19 فريقًا)' },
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
                <button onClick={c.action} className={`text-xs font-extrabold accent-text hover:underline ${isEn ? 'text-left' : 'text-right'}`}>
                  {c.actionLabel}
                </button>
              </div>
            ))}
          </div>
        )}

        {glassPill === 'survey' && (
          <div className="glass-surface rounded-3xl p-6 space-y-5 animate-enter">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {isEn ? 'Field Survey Status — survey.nusukcard.net' : 'الموقف الميداني — survey.nusukcard.net'}
              </h3>
              <button onClick={() => onNavigate('tasks_survey')} className="px-4 py-2 rounded-full accent-bg text-white text-xs font-bold">
                {isEn ? 'Live Portal Sync →' : 'تحديث حي من البوابة ←'}
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black accent-text">{portal.surveyedFromAugust.toLocaleString('en-US')}</div>
                <div className="text-[11px] text-slate-500">{isEn ? 'Surveyed Since Aug' : 'ممسوح منذ أغسطس'}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-slate-900 dark:text-white">{portal.visitedCount.toLocaleString('en-US')}</div>
                <div className="text-[11px] text-slate-500">{isEn ? `Visited (${surveyPct}%)` : `تمت زيارته (${surveyPct}%)`}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-rose-600">{portal.withObstaclesCount}</div>
                <div className="text-[11px] text-slate-500">{isEn ? 'Open Obstacles' : 'عوائق قيد المعالجة'}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 text-center">
                <div className="text-2xl font-black text-sky-600">{portal.serviceCompaniesTotal}</div>
                <div className="text-[11px] text-slate-500">{isEn ? 'Service Companies' : 'شركة خدمة مشمولة'}</div>
              </div>
            </div>
          </div>
        )}

        {glassPill === 'mina_haram' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-enter">
            <div className="glass-surface rounded-3xl p-6 space-y-3">
              <div className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-5 h-5 accent-text" />
                {isEn ? 'Mina Ministry Camera Demo' : 'ديمو كاميرات الوزارة بمنى'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isEn ? (
                  <>
                    Installed <strong>{state.minaCameraDemo.ministryCameras} Ministry cameras</strong> +{' '}
                    <strong>{state.minaCameraDemo.lprCameras} LPR cameras</strong> with <strong>{nvrLabel}</strong>.
                  </>
                ) : (
                  <>
                    تم تركيب <strong>{state.minaCameraDemo.ministryCameras} كاميرات وزارة</strong> +{' '}
                    <strong>{state.minaCameraDemo.lprCameras} كاميرات LPR</strong> مع جهاز <strong>{nvrLabel}</strong>.
                  </>
                )}
              </p>
              <div className="text-xs text-slate-500">{state.minaCameraDemo.coordinationStatus}</div>
            </div>
            <div className="glass-surface rounded-3xl p-6 space-y-3">
              <div className="font-black text-base text-slate-900 dark:text-white">
                {isEn ? 'Holy Haram Early Start (15 Dec 2026)' : 'بوابة الحرم المكي (15 ديسمبر 2026)'}
              </div>
              <div className="space-y-2">
                {haramItems.map((c) => (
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
                    <span>{state.haramEarlyStart[c.key] ? (isEn ? '✓ Ready' : '✓ مكتمل') : isEn ? 'Click to confirm' : 'اضغط للتأكيد'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {glassPill === 'crews' && (
          <div className="glass-surface rounded-3xl p-6 h-80 animate-enter">
            <div className="text-sm font-black text-slate-900 dark:text-white mb-3">
              {isEn ? 'Monthly Crew Ramp-Up (Dec 2026 → Jul 2027)' : 'خطة تصاعد الفرق الميدانية (ديسمبر 2026 ← يوليو 2027)'}
            </div>
            <ResponsiveContainer width="100%" height="86%">
              <AreaChart data={staffingChartData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis width={44} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="teamsVal" name={isEn ? 'Teams' : 'فرق'} stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.25} strokeWidth={3} />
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
        <div className="warroom-tile rounded-2xl px-4 py-2.5 flex items-center gap-3 overflow-hidden">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg accent-bg text-white text-[11px] font-black shrink-0">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE HUD
          </span>
          <div className="flex-1 overflow-hidden text-xs text-slate-200 font-medium">
            <div className="animate-ticker">
              {isEn ? (
                <>
                  <span className="mx-6">• Surveyed since Aug: {portal.surveyedFromAugust.toLocaleString('en-US')} pts</span>
                  <span className="mx-6">• OneDrive Tasks: {doneTasks}/{totalTasks} ({taskPct}%)</span>
                  <span className="mx-6">• Mina Demo: 6 Ministry Cams + 3 LPR + NVR Running</span>
                  <span className="mx-6">• Haram 15 Dec Gate: {haramChecks}/3 Checks</span>
                  <span className="mx-6">• Field Plan: 19 Teams / 73 Techs / 9 Engineers</span>
                </>
              ) : (
                <>
                  <span className="mx-6">• المسح منذ أغسطس: {portal.surveyedFromAugust.toLocaleString('en-US')} نقطة</span>
                  <span className="mx-6">• شيت المهام OneDrive: {doneTasks}/{totalTasks} ({taskPct}%)</span>
                  <span className="mx-6">• ديمو منى: 6 كاميرات وزارة + 3 LPR + NVR يعمل</span>
                  <span className="mx-6">• بوابة الحرم 15 ديسمبر: {haramChecks}/3 شروط</span>
                  <span className="mx-6">• القوة الميدانية: 19 فريقًا / 73 فنيًا / 9 مهندسين</span>
                </>
              )}
            </div>
          </div>
          <button
            onClick={() => setTvMode((v) => !v)}
            className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold shrink-0 inline-flex items-center gap-1.5"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            {tvMode ? (isEn ? 'Exit TV Mode' : 'إغلاق TV Mode') : 'TV Mode'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 warroom-tile rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {isEn ? 'Live Countdown to Arafat Day — 15 May 2027' : 'العد التنازلي اللحظي ليوم عرفة — 15 مايو 2027'}
              </div>
              <div className="text-xl font-black text-white mt-1">
                {isEn ? 'Nusuk 1448H Operations War-Room' : 'غرفة عمليات قارئات نُسُك 1448هـ'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {isEn ? (
                  <>
                    Install Cutoff in <strong className="text-amber-300">{cutoff.days} days</strong> · Last edit:{' '}
                    {state.lastUpdatedBy || 'Mohamed Safwat'}
                  </>
                ) : (
                  <>
                    حد إيقاف الأعمال: بعد <strong className="text-amber-300">{cutoff.days} يوم</strong> · آخر تحديث بواسطة:{' '}
                    {state.lastUpdatedBy || 'محمد صفوت'}
                  </>
                )}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              {[
                { v: arafat.days, l: isEn ? 'DAYS' : 'يوم' },
                { v: arafat.hours, l: isEn ? 'HRS' : 'ساعة' },
                { v: arafat.mins, l: isEn ? 'MIN' : 'دقيقة' },
                { v: arafat.secs, l: isEn ? 'SEC' : 'ثانية' },
              ].map((t) => (
                <div key={t.l} className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-700">
                  <div className="text-xl font-black accent-text">{String(t.v).padStart(2, '0')}</div>
                  <div className="text-[10px] text-slate-400">{t.l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="warroom-tile rounded-3xl p-5 flex items-center justify-around">
            <RadialGauge
              percent={surveyPct}
              label={isEn ? 'Survey' : 'المسح'}
              sublabel={isEn ? `${portal.visitedCount} sites` : `${portal.visitedCount} موقع`}
              size={96}
            />
            <RadialGauge
              percent={taskPct}
              label={isEn ? 'Tasks' : 'المهام'}
              sublabel={`${doneTasks}/${totalTasks}`}
              size={96}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${bentoFocus === 'chart' ? 'lg:col-span-12' : 'lg:col-span-7'} warroom-tile rounded-3xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-white">
                  {isEn ? 'Readiness & Ramp-Up Telemetry' : 'مؤشر الجاهزية والتدرج'}
                </span>
                <div className="inline-flex rounded-lg bg-slate-950 p-0.5 text-[11px]">
                  <button
                    onClick={() => setChartTab('staffing')}
                    className={`px-2.5 py-1 rounded-md font-bold ${chartTab === 'staffing' ? 'accent-bg text-white' : 'text-slate-400'}`}
                  >
                    {isEn ? 'Monthly Crews' : 'الفرق الشهرية'}
                  </button>
                  <button
                    onClick={() => setChartTab('zones')}
                    className={`px-2.5 py-1 rounded-md font-bold ${chartTab === 'zones' ? 'accent-bg text-white' : 'text-slate-400'}`}
                  >
                    {isEn ? 'Zones' : 'المناطق'}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setBentoFocus((f) => (f === 'chart' ? 'none' : 'chart'))}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                title={isEn ? 'Expand / Collapse' : 'تكبير / تصغير'}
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
                    <Area type="monotone" dataKey="teamsVal" name={isEn ? 'Teams' : 'فرق'} stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.28} strokeWidth={2.5} />
                  </AreaChart>
                ) : (
                  <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis width={48} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                    <Bar dataKey="surveyedVal" name={isEn ? 'Surveyed' : 'مرصود'} fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${bentoFocus === 'chart' ? 'lg:col-span-12' : 'lg:col-span-5'} warroom-tile rounded-3xl p-5 flex flex-col justify-between gap-4`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-white">
                  {isEn ? 'Haram Gate (15 Dec) + Mina Demo' : 'بوابة الحرم (15 ديسمبر) + ديمو منى'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                  <span dir="ltr">{haramChecks}/3</span> {isEn ? 'Ready' : 'جاهز'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
                {isEn ? (
                  <>
                    Mina Demo: <strong className="text-white">{state.minaCameraDemo.ministryCameras} Ministry cams</strong> +{' '}
                    <strong className="text-white">{state.minaCameraDemo.lprCameras} LPR</strong> + {nvrLabel}.
                  </>
                ) : (
                  <>
                    ديمو منى: <strong className="text-white">{state.minaCameraDemo.ministryCameras} كاميرات وزارة</strong> +{' '}
                    <strong className="text-white">{state.minaCameraDemo.lprCameras} LPR</strong> + {nvrLabel}.
                  </>
                )}
              </div>
              <div className="space-y-2">
                {haramItems.map((chk) => (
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
                {isEn ? 'Team Update' : 'تحديث سريع (شكري)'}
              </button>
              <button onClick={() => onNavigate('tasks_survey')} className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold">
                {isEn ? 'Portal & Tasks' : 'البوابة والمهام'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     DESIGN 1 (DEFAULT): ROYAL EXECUTIVE (Wide Banner + Click-to-Expand KPIs)
     ========================================================================= */
  return (
    <div className="space-y-6 animate-enter">
      {/* Wide, Uncluttered Royal Hero Banner — Never Squeezed in AR or EN! */}
      <div className="rounded-3xl p-6 sm:p-7 bg-gradient-to-l from-slate-900 via-emerald-950 to-slate-900 text-white shadow-xl border border-emerald-500/20 space-y-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isEn
                ? 'Nusuk Card Readers 1448H · AFAQY Information Technology'
                : 'مشروع قارئات بطاقة نُسُك 1448هـ · أفاقي لتقنية المعلومات'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            {isEn
              ? `Executive Overview — Arafat Day in ${arafat.days} Days`
              : `الملخص التنفيذي المبسّط — يوم عرفة بعد ${arafat.days} يومًا`}
          </h2>
          <p className="text-xs text-emerald-100/80">
            {isEn
              ? `Install Cutoff: 14 Apr 2027 (${cutoff.days} days) · Click any card below to inspect details cleanly.`
              : `حد إيقاف الأعمال: 14 أبريل 2027 (بعد ${cutoff.days} يومًا) · اضغط على أي بطاقة بالأسفل لعرض تفاصيلها فورًا بدون زحام.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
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

      {/* Smart PM Action Radar Strip */}
      <div className="rounded-2xl px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-200">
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

      {/* Bottom Clean 2-Column Executive Focus */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white">
                {isEn ? 'Interactive Visual Metric' : 'المؤشر المرئي التفاعلي'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEn
                  ? 'Switch in 1 click between Monthly Crew Ramp-Up and Zone Survey Coverage'
                  : 'بدّل بضغطة واحدة بين خطة تصاعد الفرق وتغطية المناطق'}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
              <button
                onClick={() => setChartTab('staffing')}
                className={`px-3 py-1 rounded-lg transition ${chartTab === 'staffing' ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isEn ? 'Crew Ramp-Up (19 Teams)' : 'تصاعد الفرق (19 فريقًا)'}
              </button>
              <button
                onClick={() => setChartTab('zones')}
                className={`px-3 py-1 rounded-lg transition ${chartTab === 'zones' ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isEn ? 'Survey by Zone' : 'المسح حسب المنطقة'}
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
                  <Area type="monotone" dataKey="teamsVal" name={isEn ? 'Teams' : 'فرق'} stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.22} strokeWidth={3} />
                </AreaChart>
              ) : (
                <BarChart data={zoneTopData} margin={{ top: 8, right: 12, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis width={48} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="scopeVal" name={isEn ? 'Scope' : 'النطاق'} fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="surveyedVal" name={isEn ? 'Surveyed' : 'مرصود'} fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 accent-text shrink-0" />
                <span>{isEn ? 'Holy Haram Gate (15 Dec) & Mina Demo' : 'بوابة الحرم المكي (15 ديسمبر) وديمو منى'}</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full accent-soft-bg accent-text text-xs font-extrabold inline-flex items-center gap-1 shrink-0">
                <span dir="ltr">{haramChecks}/3</span>
                <span>{isEn ? 'Ready' : 'جاهز'}</span>
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span>
                  {isEn ? (
                    <>
                      <strong>Mina Camera Demo:</strong> {state.minaCameraDemo.ministryCameras} Ministry cams +{' '}
                      {state.minaCameraDemo.lprCameras} LPR + {nvrLabel}.
                    </>
                  ) : (
                    <>
                      <strong>ديمو كاميرات منى:</strong> {state.minaCameraDemo.ministryCameras} كاميرات وزارة +{' '}
                      {state.minaCameraDemo.lprCameras} كاميرات LPR + {nvrLabel}.
                    </>
                  )}
                </span>
                <button
                  onClick={() => setEditingMinaDemo((v) => !v)}
                  className="px-2 py-0.5 rounded-lg accent-soft-bg accent-text text-[11px] font-bold shrink-0"
                >
                  {editingMinaDemo ? (isEn ? 'Done' : 'تم') : isEn ? 'Quick Edit' : 'تعديل سريع'}
                </button>
              </div>
              {editingMinaDemo && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className="text-[11px] font-bold">
                    {isEn ? 'Ministry Cameras' : 'كاميرات الوزارة'}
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
                    {isEn ? 'LPR Cameras' : 'كاميرات LPR'}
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
                    {isEn ? 'Developer Coordination Note' : 'ملاحظة التنسيق البرمجي'}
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
              {haramItems.map((chk) => {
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
                    <span>{ok ? (isEn ? '✓ Ready' : '✓ جاهز') : isEn ? 'Click to confirm' : 'اضغط للتأكيد'}</span>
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
