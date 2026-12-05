import React from 'react';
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
} from 'recharts';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  MapPin,
  Printer,
  Radio,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { NavTab, ProjectState } from '../types';
import { KpiCard, ProgressBar, SectionHeader, StatusBadge } from './ui';
import { exportProjectToExcel, exportToPrimaveraXER } from '../utils/exporters';

interface Props {
  state: ProjectState;
  onUpdateDecisionStatus: (id: number, status: 'approved' | 'pending' | 'critical') => void;
  onNavigate: (tab: NavTab) => void;
}

function daysBetween(targetIso: string): number {
  const today = new Date();
  const target = new Date(targetIso);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const ExecutiveDashboard: React.FC<Props> = ({
  state,
  onUpdateDecisionStatus,
  onNavigate,
}) => {
  const totalPoints = state.zones.reduce((acc, z) => acc + z.totalPoints, 0);
  const totalSurveyed = state.zones.reduce((acc, z) => acc + z.surveyedPoints, 0);
  const totalSiteReady = state.zones.reduce((acc, z) => acc + z.siteReadyPoints, 0);
  const totalInstalled = state.zones.reduce((acc, z) => acc + z.installedPoints, 0);
  const totalAccepted = state.zones.reduce((acc, z) => acc + z.acceptedPoints, 0);
  const totalTeams = state.zones.reduce((acc, z) => acc + z.teams, 0);
  const totalTechs = state.zones.reduce((acc, z) => acc + z.totalTechs, 0);

  const demoPoints = state.points.filter((p) => p.isDemo);
  const demosDone = demoPoints.filter((p) => p.stage === 'installed' || p.stage === 'accepted' || p.stage === 'operational').length;

  const openDecisionGates = state.milestones.filter((m) => m.isDecisionGate && m.status !== 'done').length;
  const openTickets = state.tickets.filter((t) => t.status !== 'resolved').length;
  const p1Tickets = state.tickets.filter((t) => t.severity === 'P1' && t.status !== 'resolved').length;

  const daysToArafat = daysBetween('2027-05-15');
  const daysToCutoff = daysBetween('2027-04-14');
  const daysToFirmware = daysBetween('2026-12-10');

  // Planned S-Curve vs Actual Cumulative Progress (Dec 2026 - Apr 2027)
  // Reflects early Mina corridors + 1447H reuse, rapid Jan-Feb ramp, Ramadan/Eid slowdown (17 days loss), finish by 31 Mar + 15d reserve
  const sCurveData = [
    { label: 'ديسمبر 15', planned: 45, actual: totalInstalled + 4, readiness: totalSiteReady },
    { label: 'يناير 01', planned: 220, actual: totalInstalled > 50 ? totalInstalled : null, readiness: null },
    { label: 'يناير 15', planned: 540, actual: null, readiness: null },
    { label: 'فبراير 01', planned: 960, actual: null, readiness: null },
    { label: 'فبراير 15', planned: 1320, actual: null, readiness: null },
    { label: 'مارس 01 (رمضان)', planned: 1580, actual: null, readiness: null },
    { label: 'مارس 15 (عيد الفطر)', planned: 1740, actual: null, readiness: null },
    { label: 'مارس 31 (هدف الإغلاق)', planned: totalPoints, actual: null, readiness: null },
    { label: 'أبريل 14 (حد الإيقاف)', planned: totalPoints, actual: null, readiness: null },
  ];

  const zoneChartData = state.zones.map((z) => ({
    name: z.name.replace('مخيمات ', '').replace('محطات ', 'محطة '),
    مرصود: z.surveyedPoints,
    جاهز_ميدانياً: z.siteReadyPoints,
    مركب: z.installedPoints,
    متبقي_مسح: Math.max(0, z.totalPoints - z.surveyedPoints),
  }));

  const overallWeightedPct = Math.round(
    (totalSurveyed / Math.max(1, totalPoints)) * 20 +
      (totalSiteReady / Math.max(1, totalPoints)) * 20 +
      (totalInstalled / Math.max(1, totalPoints)) * 40 +
      (totalAccepted / Math.max(1, totalPoints)) * 20
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="غرفة القيادة التنفيذية — مشروع قارئات نُسُك 1448هـ"
        subtitle="شركة أفاقي لتقنية المعلومات · متابعة حية للجدول الزمني، الجاهزية الميدانية، التوريدات، ومسارات البيانات"
        actions={
          <>
            <button
              onClick={() => exportProjectToExcel(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              تصدير تقرير Excel الشامل
            </button>
            <button
              onClick={() => exportToPrimaveraXER(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              تصدير Primavera (.xer)
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold transition"
            >
              <Printer className="w-4 h-4" />
              طباعة إحاطة القيادة
            </button>
          </>
        }
      />

      {/* Strategic Countdown Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-nusuk-950 via-nusuk-900 to-slate-900 text-white p-5 sm:p-6 shadow-lg border border-emerald-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/20 border border-gold-400/30 text-gold-400 text-xs font-semibold mb-2">
              <CalendarClock className="w-3.5 h-3.5" />
              المرساة الحاكمة بتقويم أم القرى: يوم عرفة 9 ذو الحجة 1448هـ (15 مايو 2027)
            </div>
            <h3 className="text-lg sm:text-xl font-bold">
              التقدم الموزون العام للمنظومة: <span className="text-emerald-300">{overallWeightedPct}%</span>
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/80 mt-1 max-w-2xl">
              تم رصد وترميز <strong>{totalSurveyed.toLocaleString('en-US')}</strong> نقطة من أصل{' '}
              <strong>{totalPoints.toLocaleString('en-US')}</strong> عبر 11 موقعًا، وتركيب{' '}
              <strong>{demosDone} من {demoPoints.length}</strong> ديموهات، وتجهيز{' '}
              <strong>{state.ministryFilesPrepared}</strong> ملفًا للوزارة.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur rounded-xl px-3.5 py-2.5 text-center border border-white/10">
              <div className="text-xl sm:text-2xl font-bold text-gold-400">
                {daysToFirmware > 0 ? `${daysToFirmware} يوم` : 'اليوم!'}
              </div>
              <div className="text-[11px] text-emerald-100/80 mt-0.5">حسم Firmware IoT</div>
              <div className="text-[10px] text-gold-400/90">10 ديسمبر 2026</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-3.5 py-2.5 text-center border border-white/10">
              <div className="text-xl sm:text-2xl font-bold text-amber-300">{Math.max(0, daysToCutoff)} يوم</div>
              <div className="text-[11px] text-emerald-100/80 mt-0.5">آخر يوم تركيب</div>
              <div className="text-[10px] text-amber-200/90">14 أبريل 2027</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-3.5 py-2.5 text-center border border-white/10">
              <div className="text-xl sm:text-2xl font-bold text-emerald-300">{Math.max(0, daysToArafat)} يوم</div>
              <div className="text-[11px] text-emerald-100/80 mt-0.5">حتى يوم عرفة</div>
              <div className="text-[10px] text-emerald-200/90">15 مايو 2027</div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="نطاق العمل (11 موقعًا)"
          value={totalPoints.toLocaleString('en-US')}
          subtext={`مرصود ومُرمّز: ${totalSurveyed.toLocaleString('en-US')} (${Math.round((totalSurveyed / totalPoints) * 100)}%)`}
          icon={<MapPin className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          title="حالة الديموهات الميدانية"
          value={`${demosDone} / ${demoPoints.length}`}
          subtext="متبقي ديمو ممر عرفات"
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="gold"
        />
        <KpiCard
          title="النقاط المركّبة والمعتمدة"
          value={`${totalInstalled} / ${totalAccepted}`}
          subtext={`جاهز للتركيب حاليًا: ${totalSiteReady} نقطة`}
          icon={<Radio className="w-5 h-5" />}
          accent="sky"
        />
        <KpiCard
          title="فرق التركيب الميداني"
          value={`${totalTeams} فريقًا`}
          subtext={`${totalTechs} فنيًا · 30 يوم عمل متوازٍ`}
          icon={<Users className="w-5 h-5" />}
          accent="indigo"
        />
        <KpiCard
          title="بوابات القرار المفتوحة"
          value={`${openDecisionGates} / 7`}
          subtext="بيد الوزارة وكدانة وعلم"
          icon={<ShieldAlert className="w-5 h-5" />}
          accent={openDecisionGates > 0 ? 'rose' : 'emerald'}
        />
        <KpiCard
          title="بلاغات SLA والتكامل"
          value={openTickets}
          subtext={p1Tickets > 0 ? `${p1Tickets} بلاغ حرج P1 مفتوح` : 'لا توجد بلاغات P1'}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent={p1Tickets > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* 4 Executive Decisions Unlocking Execution */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              أربع قرارات تفتح مسار التنفيذ (بوابات التحكم الحاكمة)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اضغط على حالة أي قرار لتحديثه مباشرة — أي تأخير يستهلك هامش التركيب المتاح
            </p>
          </div>
          <button
            onClick={() => onNavigate('schedule')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            اختبار أثر التأخير على المسار الحرج ←
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {state.executiveDecisions.map((dec) => {
            const nextStatus: Record<typeof dec.status, 'approved' | 'pending' | 'critical'> = {
              critical: 'pending',
              pending: 'approved',
              approved: 'critical',
            };
            return (
              <div
                key={dec.id}
                className={`rounded-xl p-4 border transition ${
                  dec.status === 'approved'
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                    : dec.status === 'critical'
                    ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900'
                    : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center justify-center">
                    {dec.id}
                  </span>
                  <button
                    onClick={() => onUpdateDecisionStatus(dec.id, nextStatus[dec.status])}
                    title="انقر لتغيير حالة القرار"
                    className="cursor-pointer hover:opacity-80"
                  >
                    <StatusBadge status={dec.status} />
                  </button>
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{dec.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{dec.description}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{dec.owner}</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{dec.deadline}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row: S-Curve + 11 Zones Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* S-Curve */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              منحنى الإنجاز التراكمي (Baseline S-Curve)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              خطة تركيب {totalPoints.toLocaleString('en-US')} نقطة (15 ديسمبر 2026 – 31 مارس 2027) مع احتساب فاقد 17 يومًا لرمضان والعيد
            </p>
          </div>
          <div className="h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sCurveData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="planned"
                  name="المخطط التراكمي (Baseline)"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#plannedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  name="مواقع جاهزة للتركيب"
                  stroke="#c89b3c"
                  strokeWidth={2}
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="المنجز الفعلي"
                  stroke="#0284c7"
                  strokeWidth={3}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 11 Zones Breakdown */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                توزيع النقاط والجاهزية عبر المواقع الـ 11
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مقارنة المرصود بالإحداثيات مقابل الجاهز ميدانيًا والمركّب
              </p>
            </div>
            <button
              onClick={() => onNavigate('field')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              إدارة المواقع ←
            </button>
          </div>
          <div className="h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-22} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="مرصود" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="متبقي_مسح" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="جاهز_ميدانياً" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3 Data Pipelines Health + Procurement Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {state.pipelines.map((pipe) => (
          <div
            key={pipe.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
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
                    <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span>{st}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-500 dark:text-slate-400">جاهزية المسار</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">{pipe.uptimePct}%</span>
              </div>
              <ProgressBar value={pipe.uptimePct} />
              <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-lg">
                <strong>المطلوب إغلاقه:</strong> {pipe.openBlocker}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
