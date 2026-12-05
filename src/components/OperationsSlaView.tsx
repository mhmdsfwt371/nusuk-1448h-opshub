import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FlaskConical,
  Plus,
  ShieldCheck,
  Video,
  Wrench,
} from 'lucide-react';
import {
  DataPipeline,
  IncidentTicket,
  ProjectState,
  TicketSeverity,
  TicketStatus,
} from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  initialSubTab?: 'tickets' | 'camp_control' | 'trials';
  onAddTicket: (t: IncidentTicket) => void;
  onUpdateTicket: (id: string, patch: Partial<IncidentTicket>) => void;
  onUpdatePipeline: (id: string, patch: Partial<DataPipeline>) => void;
}

const SAMPLE_CARD_HISTORY = [
  { cardId: 'NSK-1448-882410', pilgrim: 'حاج رقم #882410 — بعثة إندونيسيا', dir: 'دخول المخيم', time: '09:42:18', match: 'مطابق (RFID + AI)' },
  { cardId: 'NSK-1448-882411', pilgrim: 'حاج رقم #882411 — بعثة إندونيسيا', dir: 'دخول المخيم', time: '09:42:19', match: 'مطابق (RFID + AI)' },
  { cardId: 'NSK-1448-704192', pilgrim: 'حاج رقم #704192 — حملة داخلية', dir: 'خروج للتفويج', time: '09:41:50', match: 'مطابق (RFID + AI)' },
  { cardId: 'UNREAD-CAM-01', pilgrim: 'شخص مرّ بمظلة مفتوحة (تنبيه بصري)', dir: 'دخول المخيم', time: '09:40:12', match: 'تنبيه: بطاقة داخل الجيب/مظلة' },
];

const TRIAL_CHART_DATA = [
  { name: 'تجربة 1 (منى - قديم)', rfid: 80, camera: 90 },
  { name: 'تجربة 2 (الوزارة 11 شخص)', rfid: 99.9, camera: 97 },
  { name: 'تجربة 3 (الوزارة 40 عشوائي)', rfid: 99.9, camera: 97 },
  { name: 'تجربة 3 (الوزارة 40 صفوف)', rfid: 99.9, camera: 97.5 },
];

const CAMERA_COMPARE_DATA = [
  { model: 'IP (ms-c2964 / AI)', accuracy: 90 },
  { model: 'VS121', accuracy: 87 },
  { model: 'Fisheye (مستبعد)', accuracy: 27 },
];

export const OperationsSlaView: React.FC<Props> = ({
  state,
  initialSubTab = 'tickets',
  onAddTicket,
  onUpdateTicket,
  onUpdatePipeline,
}) => {
  const [subTab, setSubTab] = useState<'tickets' | 'camp_control' | 'trials'>(initialSubTab);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [selectedCampCode, setSelectedCampCode] = useState('DEMO-MN-CMP-01');
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [ledBannerMode, setLedBannerMode] = useState<'allow' | 'wait' | 'crowd_alert'>('allow');

  // New Ticket Form
  const [title, setTitle] = useState('');
  const [pointCode, setPointCode] = useState('DEMO-MN-CMP-01');
  const [assetSerial, setAssetSerial] = useState('');
  const [pipeline, setPipeline] = useState<IncidentTicket['pipeline']>('RFID & Counting');
  const [severity, setSeverity] = useState<TicketSeverity>('P1');
  const [assignedTo, setAssignedTo] = useState('مصطفى مجدي (فريق مكة الميداني)');

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const slaMap: Record<TicketSeverity, number> = { P1: 30, P2: 120, P3: 360, P4: 720 };
    const matchedPoint = state.points.find((p) => p.code === pointCode);
    onAddTicket({
      id: `INC-1448-${String(state.tickets.length + 1).padStart(3, '0')}`,
      title: title.trim(),
      pointCode: pointCode.trim().toUpperCase(),
      zoneId: matchedPoint?.zoneId ?? 'mina-camps',
      assetSerial: assetSerial.trim() || 'غير محدد',
      pipeline,
      severity,
      slaMinutes: slaMap[severity],
      elapsedMinutes: 0,
      assignedTo,
      status: 'open',
      createdAt: new Date().toISOString(),
      resolutionNotes: 'تم فتح البلاغ وتوجيه التنبيه للفريق المختص.',
    });
    setTitle('');
    setAssetSerial('');
    setShowNewTicket(false);
  };

  const pipeStatusCycle: DataPipeline['status'][] = ['operational', 'testing', 'pending_signoff'];
  const ticketStatusCycle: TicketStatus[] = ['open', 'dispatched', 'in_progress', 'resolved'];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="غرفة العمليات وبلاغات SLA والتكامل التقني (ServiceNow FSM + QA)"
        subtitle="مراقبة مسارات البيانات الثلاثة، إدارة أعطال الميدان بـ SLA صارم وقت الذروة، التحكم الكامل بالمخيم، ومرجع تجارب القراءة الـ 3"
        actions={
          <button
            onClick={() => setShowNewTicket(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            فتح بلاغ عطل / صيانة (SLA)
          </button>
        }
      />

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'tickets', label: `بلاغات SLA ومسارات الربط (${state.tickets.filter((t) => t.status !== 'resolved').length} مفتوح)`, icon: Wrench },
          { id: 'camp_control', label: 'لوحة التحكم الكامل بالمخيم (متطلب العرض الفني ص50)', icon: Eye },
          { id: 'trials', label: 'أرشيف تجارب دقة قراءة نُسُك (التجارب 1–3)', icon: FlaskConical },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                subTab === t.id
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: Pipelines + SLA Tickets */}
      {subTab === 'tickets' && (
        <div className="space-y-5">
          {/* 3 Pipelines Interactive Health */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {state.pipelines.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">المسؤول: {p.owner}</p>
                  </div>
                  <button
                    onClick={() => {
                      const next = pipeStatusCycle[(pipeStatusCycle.indexOf(p.status) + 1) % pipeStatusCycle.length];
                      onUpdatePipeline(p.id, { status: next });
                    }}
                    title="انقر لتحديث حالة المسار"
                    className="cursor-pointer"
                  >
                    <StatusBadge status={p.status} />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.steps.map((s, i) => (
                    <span
                      key={i}
                      className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {i + 1}. {s}
                    </span>
                  ))}
                </div>
                <div className="mt-3 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-2.5 py-1.5">
                  {p.openBlocker}
                </div>
              </div>
            ))}
          </div>

          {/* SLA Tickets Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Activity className="w-5 h-5 text-rose-600" />
              لوحة بلاغات الصيانة والدعم الميداني (SLA Live Dispatch)
            </h3>
            <table className="w-full text-right text-xs min-w-[850px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">رقم البلاغ</th>
                  <th className="py-2.5 px-2">الأولوية</th>
                  <th className="py-2.5 px-2">الوصف والمسار</th>
                  <th className="py-2.5 px-2">النقطة / السيريال</th>
                  <th className="py-2.5 px-2">مؤشر SLA</th>
                  <th className="py-2.5 px-2">الفريق المكلّف</th>
                  <th className="py-2.5 px-2 text-center">الحالة (انقر)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.tickets.map((t) => {
                  const slaRatio = Math.min(100, Math.round((t.elapsedMinutes / Math.max(1, t.slaMinutes)) * 100));
                  const sevColor =
                    t.severity === 'P1'
                      ? 'bg-rose-600 text-white'
                      : t.severity === 'P2'
                      ? 'bg-amber-500 text-white'
                      : 'bg-sky-600 text-white';

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-2 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {t.id}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[11px] ${sevColor}`}>
                          {t.severity}
                        </span>
                      </td>
                      <td className="py-3 px-2 max-w-xs">
                        <div className="font-bold text-slate-900 dark:text-white">{t.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.pipeline} · {t.resolutionNotes}
                        </div>
                      </td>
                      <td className="py-3 px-2 font-mono text-[11px]">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">{t.pointCode}</div>
                        <div className="text-slate-400">{t.assetSerial}</div>
                      </td>
                      <td className="py-3 px-2 w-36">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {t.elapsedMinutes}د
                          </span>
                          <span className="font-mono text-slate-500">حد {t.slaMinutes}د</span>
                        </div>
                        <ProgressBar
                          value={slaRatio}
                          colorClass={
                            t.status === 'resolved'
                              ? 'bg-emerald-500'
                              : slaRatio > 80
                              ? 'bg-rose-600'
                              : 'bg-amber-500'
                          }
                        />
                      </td>
                      <td className="py-3 px-2 font-medium text-slate-700 dark:text-slate-300">{t.assignedTo}</td>
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => {
                            const next = ticketStatusCycle[(ticketStatusCycle.indexOf(t.status) + 1) % ticketStatusCycle.length];
                            onUpdateTicket(t.id, { status: next });
                          }}
                          className="cursor-pointer hover:opacity-80"
                        >
                          <StatusBadge status={t.status} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Full Camp Control Interface (PDF Page 50 requirement!) */}
      {subTab === 'camp_control' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  نموذج واجهة التحكم الكامل للمخيم (Full Camp Control — العرض الفني ص50)
                </h3>
                <p className="text-xs text-slate-500">
                  دخول منفصل لكل مخيم، نسبة الإشغال اللحظي، سجل بطاقات الدخول والخروج بالتوقيت، زر فتح كاميرا المخيم، وجدول التفويج والتحكم بشاشة الـ LED
                </p>
              </div>
              <select
                value={selectedCampCode}
                onChange={(e) => setSelectedCampCode(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
              >
                {state.points.map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Occupancy + LED Sign Controller */}
              <div className="lg:col-span-4 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    نسبة الإشغال اللحظي داخل المخيم
                  </div>
                  <div className="flex items-end justify-between mt-2">
                    <span className="text-3xl font-bold font-mono text-emerald-700 dark:text-emerald-300">78.4%</span>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-300">1,960 / 2,500 حاج</span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={78.4} height="h-3" />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                    <span>تطابق RFID/AI: 99.6%</span>
                    <span>حرارة المخيم (IoT): 24.5°C</span>
                  </div>
                </div>

                {/* LED Detection Screen Remote Control */}
                <div className="p-4 rounded-xl bg-slate-950 text-white border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-gold-400">التحكم بشاشة البوابة (Detection LED Screen)</div>
                  <div
                    className={`p-3 rounded-lg text-center font-bold text-sm border ${
                      ledBannerMode === 'allow'
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : ledBannerMode === 'wait'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-rose-600/20 border-rose-500 text-rose-300'
                    }`}
                  >
                    {ledBannerMode === 'allow'
                      ? '✓ مسموح بالتفويج الآن — يرجى تعليق بطاقة نُسُك وطي المظلة'
                      : ledBannerMode === 'wait'
                      ? '⏳ موعد الفوج التالي بعد 15 دقيقة — الرجاء الانتظار'
                      : '⛔ غير مسموح بالتفويج حاليًا — تكدس بالممر المؤدي للجمرات'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <button
                      onClick={() => setLedBannerMode('allow')}
                      className="py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-semibold"
                    >
                      سماح تفويج
                    </button>
                    <button
                      onClick={() => setLedBannerMode('wait')}
                      className="py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 font-semibold"
                    >
                      إشعار موعد
                    </button>
                    <button
                      onClick={() => setLedBannerMode('crowd_alert')}
                      className="py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 font-semibold"
                    >
                      إيقاف مؤقت
                    </button>
                  </div>
                </div>

                {/* Live Camera Launch Button */}
                <button
                  onClick={() => setCameraModalOpen((v) => !v)}
                  className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                >
                  <Video className="w-4 h-4" />
                  {cameraModalOpen ? 'إغلاق معاينة بث كاميرا المخيم' : 'فتح بث كاميرا العد AI بالمخيم مباشرة'}
                </button>
              </div>

              {/* Card Entry/Exit History + Tafweej Schedule */}
              <div className="lg:col-span-8 space-y-4">
                {cameraModalOpen && (
                  <div className="rounded-xl bg-slate-950 text-white p-4 border border-sky-500/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        بث حي تجريبي — كاميرا AI (MS-C8163-PE · H.265+ · 1TB Local Backup)
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        النقطة: {selectedCampCode} · معدل الإطارات 25fps · دقة العد البصري 97.5% · حالة البث: متصل بمنصة الفيديو المعتمدة.
                      </p>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
                      LIVE RTSP/HLS READY
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-2.5">
                    سجل حركة الدخول والخروج بأرقام بطاقات نُسُك (Card History Log)
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2 px-2">رقم بطاقة نُسُك</th>
                          <th className="py-2 px-2">البيان</th>
                          <th className="py-2 px-2">الاتجاه</th>
                          <th className="py-2 px-2">التوقيت</th>
                          <th className="py-2 px-2">المطابقة البصرية</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {SAMPLE_CARD_HISTORY.map((row) => (
                          <tr key={row.cardId}>
                            <td className="py-2 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              {row.cardId}
                            </td>
                            <td className="py-2 px-2">{row.pilgrim}</td>
                            <td className="py-2 px-2 font-semibold">{row.dir}</td>
                            <td className="py-2 px-2 font-mono">{row.time}</td>
                            <td className="py-2 px-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  row.match.includes('تنبيه')
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                }`}
                              >
                                {row.match}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tafweej Schedule */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-2">
                    جدول التفويج المرتبط بالمخيم (Tafweej Schedule)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      { group: 'الفوج الأول (رمي جمرة العقبة)', time: '06:30 – 07:30', count: '650 حاج', status: 'done' },
                      { group: 'الفوج الثاني (الممر الشمالي)', time: '09:30 – 10:30', count: '700 حاج', status: 'in_progress' },
                      { group: 'الفوج الثالث (الفترة المسائية)', time: '16:00 – 17:00', count: '610 حاج', status: 'pending' },
                    ].map((g) => (
                      <div key={g.group} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{g.time}</span>
                          <StatusBadge status={g.status} />
                        </div>
                        <div className="font-bold text-slate-900 dark:text-white">{g.group}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{g.count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Technical Validation Trials 1–3 Archive */}
      {subTab === 'trials' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                تطور دقة القراءة عبر التجارب الثلاث (من 80% إلى 99.9%)
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                نتائج تجارب أفاقي بمنى ومبنى وزارة الحج (سبتمبر – ديسمبر 2025) بعد اعتماد 4 هوائيات 9dBi
              </p>
              <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={TRIAL_CHART_DATA}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="rfid" name="دقة قراءة بطاقة نُسُك RFID %" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="camera" name="دقة كاميرا العد AI %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                مقارنة أنواع الكاميرات في تجربة المخيم الأولى (30 حركة)
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                تفوّق كاميرات IP المخصصة (90% ثم 97.5% بعد المعايرة) واستبعاد كاميرات Fisheye (27% فقط)
              </p>
              <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={CAMERA_COMPARE_DATA}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                    <XAxis dataKey="model" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="accuracy" name="دقة العد %" fill="#c89b3c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {state.trials.map((tr) => (
              <div
                key={tr.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{tr.date}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                      {tr.participants} مشاركًا
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{tr.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{tr.location}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
                      <div className="text-[10px] text-slate-500">دقة RFID</div>
                      <div className="font-bold text-emerald-700 dark:text-emerald-300">{tr.rfidReadRate}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40">
                      <div className="text-[10px] text-slate-500">دقة الكاميرا</div>
                      <div className="font-bold text-sky-700 dark:text-sky-300">{tr.cameraAccuracy}</div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tr.keyFinding}</p>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    توصيات التشغيل المعتمدة:
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400 list-disc pr-4">
                    {tr.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Ticket Modal */}
      {showNewTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTicket}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-5 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                فتح بلاغ صيانة / عطل ميداني (SLA)
              </h3>
              <button type="button" onClick={() => setShowNewTicket(false)} className="text-slate-400 font-bold">
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">عنوان البلاغ / العطل</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: انقطاع بث كاميرا العد في بوابة مخيم 18 منى"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">رمز النقطة</label>
                  <input
                    value={pointCode}
                    onChange={(e) => setPointCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">السيريال المتأثر</label>
                  <input
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                    placeholder="SK-4P-..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">المسار المتأثر</label>
                  <select
                    value={pipeline}
                    onChange={(e) => setPipeline(e.target.value as IncidentTicket['pipeline'])}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="RFID & Counting">RFID & Counting</option>
                    <option value="Environmental IoT">Environmental IoT</option>
                    <option value="Ministry Video">Ministry Video</option>
                    <option value="Power & Solar">Power & Solar</option>
                    <option value="Network & SIM">Network & SIM</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">الأولوية (SLA)</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as TicketSeverity)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  >
                    <option value="P1">P1 — حرج (30 دقيقة)</option>
                    <option value="P2">P2 — عالي (ساعتان)</option>
                    <option value="P3">P3 — متوسط (6 ساعات)</option>
                    <option value="P4">P4 — منخفض (12 ساعة)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">توجيه البلاغ إلى</label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="مصطفى مجدي (فريق مكة الميداني)">مصطفى مجدي (فريق مكة الميداني)</option>
                  <option value="محمد شكري (مدير العمليات الميدانية)">محمد شكري (مدير العمليات الميدانية)</option>
                  <option value="سيد لاشين (اختبارات البرمجيات والتكامل)">سيد لاشين (اختبارات البرمجيات والتكامل)</option>
                  <option value="محمد صفوت (مدير المشروع)">محمد صفوت (مدير المشروع)</option>
                  <option value="محمد شعراوي (تنسيق الوزارة)">محمد شعراوي (تنسيق الوزارة)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewTicket(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                فتح وتوجيه البلاغ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
