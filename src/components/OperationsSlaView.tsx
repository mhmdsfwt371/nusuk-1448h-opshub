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
  Clock,
  Edit3,
  Eye,
  FlaskConical,
  Plus,
  ShieldCheck,
  Trash2,
  Video,
  Wrench,
} from 'lucide-react';
import {
  DataPipeline,
  IncidentTicket,
  ProjectState,
  TicketStatus,
} from '../types';
import { CollapsibleCard, ProgressBar, SectionHeader, StatusBadge } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';

interface Props {
  state: ProjectState;
  initialSubTab?: 'tickets' | 'camp_control' | 'trials';
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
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

const TICKET_FIELDS: EditorField[] = [
  { key: 'title', label: 'عنوان البلاغ / العطل الميداني', type: 'text', required: true, colSpan: 2 },
  { key: 'pointCode', label: 'رمز النقطة', type: 'text', required: true, dir: 'ltr' },
  { key: 'assetSerial', label: 'السيريال المتأثر', type: 'text', dir: 'ltr' },
  {
    key: 'pipeline',
    label: 'المسار المتأثر',
    type: 'select',
    options: [
      { value: 'RFID & Counting', label: 'RFID & Counting' },
      { value: 'Environmental IoT', label: 'Environmental IoT' },
      { value: 'Ministry Video', label: 'Ministry Video' },
      { value: 'Power & Solar', label: 'Power & Solar' },
      { value: 'Network & SIM', label: 'Network & SIM' },
    ],
  },
  {
    key: 'severity',
    label: 'الأولوية (Severity)',
    type: 'select',
    options: [
      { value: 'P1', label: 'P1 — حرج' },
      { value: 'P2', label: 'P2 — عالي' },
      { value: 'P3', label: 'P3 — متوسط' },
      { value: 'P4', label: 'P4 — منخفض' },
    ],
  },
  { key: 'slaMinutes', label: 'مستهدف SLA (بالدقائق)', type: 'number', required: true },
  { key: 'elapsedMinutes', label: 'الزمن المنقضي (بالدقائق)', type: 'number', required: true },
  { key: 'assignedTo', label: 'الفريق / المسؤول المكلّف', type: 'text', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'open', label: 'مفتوح' },
      { value: 'dispatched', label: 'تم التوجيه' },
      { value: 'in_progress', label: 'قيد المعالجة' },
      { value: 'resolved', label: 'تم الحل والإغلاق' },
    ],
  },
  { key: 'resolutionNotes', label: 'ملاحظات الحل والمتابعة', type: 'textarea' },
];

const PIPELINE_FIELDS: EditorField[] = [
  { key: 'name', label: 'اسم المسار', type: 'text', required: true, colSpan: 2 },
  { key: 'owner', label: 'مالك المسار / المسؤول', type: 'text', required: true },
  { key: 'uptimePct', label: 'نسبة الجاهزية / الاستقرار %', type: 'number', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'operational', label: 'يعمل بكفاءة' },
      { value: 'testing', label: 'قيد الاختبار' },
      { value: 'pending_signoff', label: 'بانتظار الاعتماد' },
    ],
  },
  { key: 'openBlocker', label: 'المطلوب إغلاقه / العائق الحالي', type: 'textarea' },
];

export const OperationsSlaView: React.FC<Props> = ({
  state,
  initialSubTab = 'tickets',
  onMutate,
}) => {
  const [subTab, setSubTab] = useState<'tickets' | 'camp_control' | 'trials'>(initialSubTab);
  const [addingTicket, setAddingTicket] = useState(false);
  const [editingTicket, setEditingTicket] = useState<IncidentTicket | null>(null);
  const [editingPipe, setEditingPipe] = useState<DataPipeline | null>(null);

  const [selectedCampCode, setSelectedCampCode] = useState('DEMO-MN-CMP-01');
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [ledBannerMode, setLedBannerMode] = useState<'allow' | 'wait' | 'crowd_alert'>('allow');

  const pipeStatusCycle: DataPipeline['status'][] = ['operational', 'testing', 'pending_signoff'];
  const ticketStatusCycle: TicketStatus[] = ['open', 'dispatched', 'in_progress', 'resolved'];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="غرفة العمليات وبلاغات SLA والتكامل التقني (ServiceNow FSM + QA)"
        subtitle="تحكم كامل في مسارات البيانات، بلاغات الصيانة الميدانية، لوحة التحكم الكامل بالمخيم، ونتائج التجارب"
        actions={
          <button
            onClick={() => setAddingTicket(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            فتح بلاغ عطل / صيانة (SLA)
          </button>
        }
      />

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

      {subTab === 'tickets' && (
        <div className="space-y-5">
          <CollapsibleCard
            title="مسارات البيانات والربط مع منصات الوزارة"
            subtitle="اضغط على الحالة للتبديل أو أيقونة ✎ لتعديل مالك المسار ونسبة الجاهزية"
            badge="3 مسارات"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {state.pipelines.map((p) => (
                <div
                  key={p.id}
                  className="bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">المسؤول: {p.owner}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          const next = pipeStatusCycle[(pipeStatusCycle.indexOf(p.status) + 1) % pipeStatusCycle.length];
                          onMutate((s) => ({
                            ...s,
                            pipelines: s.pipelines.map((x) => (x.id === p.id ? { ...x, status: next } : x)),
                          }));
                        }}
                      >
                        <StatusBadge status={p.status} />
                      </button>
                      <button onClick={() => setEditingPipe(p)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.steps.map((s, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-1 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700"
                      >
                        {i + 1}. {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/40 rounded-lg px-2.5 py-1.5">
                    {p.openBlocker}
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title="لوحة بلاغات الصيانة والدعم الميداني (SLA Live Dispatch)"
            subtitle="قابلة للتكبير ملء الشاشة في غرفة المراقبة NOC"
            badge={`${state.tickets.length} بلاغات`}
            icon={<Activity className="w-5 h-5" />}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[880px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-2">رقم البلاغ</th>
                    <th className="py-2.5 px-2">الأولوية</th>
                    <th className="py-2.5 px-2">الوصف والمسار</th>
                    <th className="py-2.5 px-2">النقطة / السيريال</th>
                    <th className="py-2.5 px-2">مؤشر SLA</th>
                    <th className="py-2.5 px-2">الفريق المكلّف</th>
                    <th className="py-2.5 px-2 text-center">الحالة</th>
                    <th className="py-2.5 px-2 text-center">تحكم</th>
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
                              onMutate((s) => ({
                                ...s,
                                tickets: s.tickets.map((x) => (x.id === t.id ? { ...x, status: next } : x)),
                              }));
                            }}
                            className="cursor-pointer hover:opacity-80"
                          >
                            <StatusBadge status={t.status} />
                          </button>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => setEditingTicket(t)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`حذف البلاغ "${t.id}"؟`)) {
                                  onMutate((s) => ({ ...s, tickets: s.tickets.filter((x) => x.id !== t.id) }));
                                }
                              }}
                              className="p-1 rounded hover:bg-rose-100 text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CollapsibleCard>
        </div>
      )}

      {/* Sub-tab 2: Full Camp Control Interface */}
      {subTab === 'camp_control' && (
        <CollapsibleCard
          title="واجهة التحكم الكامل للمخيم (Full Camp Control — العرض الفني ص50)"
          subtitle="نسبة الإشغال، سجل البطاقات بالتوقيت، شاشة الـ LED، الكاميرا الحية، وجدول التفويج"
          icon={<Eye className="w-5 h-5" />}
          headerActions={
            <select
              value={selectedCampCode}
              onChange={(e) => setSelectedCampCode(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
            >
              {state.points.map((p) => (
                <option key={p.id} value={p.code}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  نسبة الإشغال اللحظي داخل المخيم
                </div>
                <div className="flex items-end justify-between mt-2">
                  <span className="text-3xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">78.4%</span>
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
                  <button onClick={() => setLedBannerMode('allow')} className="py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-semibold">
                    سماح تفويج
                  </button>
                  <button onClick={() => setLedBannerMode('wait')} className="py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 font-semibold">
                    إشعار موعد
                  </button>
                  <button onClick={() => setLedBannerMode('crowd_alert')} className="py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 font-semibold">
                    إيقاف مؤقت
                  </button>
                </div>
              </div>

              <button
                onClick={() => setCameraModalOpen((v) => !v)}
                className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
              >
                <Video className="w-4 h-4" />
                {cameraModalOpen ? 'إغلاق معاينة بث كاميرا المخيم' : 'فتح بث كاميرا العد AI بالمخيم مباشرة'}
              </button>
            </div>

            <div className="lg:col-span-8 space-y-4">
              {cameraModalOpen && (
                <div className="rounded-xl bg-slate-950 text-white p-4 border border-sky-500/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      بث حي تجريبي — كاميرا AI (MS-C8163-PE · H.265+ · 1TB Local Backup)
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">
                      النقطة: {selectedCampCode} · معدل الإطارات 25fps · دقة العد البصري 97.5% · متصل بمنصة الفيديو.
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
                    LIVE STREAM OK
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 overflow-x-auto">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-2.5">
                  سجل حركة الدخول والخروج بأرقام بطاقات نُسُك (Card History Log)
                </h4>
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
                        <td className="py-2 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400">{row.cardId}</td>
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
          </div>
        </CollapsibleCard>
      )}

      {/* Sub-tab 3: Trials */}
      {subTab === 'trials' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <CollapsibleCard title="تطور دقة القراءة عبر التجارب الثلاث (80% → 99.9%)">
              <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={TRIAL_CHART_DATA}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="rfid" name="دقة قراءة بطاقة نُسُك RFID %" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="camera" name="دقة كاميرا العد AI %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CollapsibleCard>

            <CollapsibleCard title="مقارنة أنواع الكاميرات في تجربة المخيم الأولى">
              <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={CAMERA_COMPARE_DATA}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="model" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="accuracy" name="دقة العد %" fill="#c89b3c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CollapsibleCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {state.trials.map((tr) => (
              <div key={tr.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{tr.date}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                    {tr.participants} مشاركًا
                  </span>
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{tr.title}</h4>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{tr.keyFinding}</p>
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-bold mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> التوصيات:
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-500 list-disc pr-4">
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

      {/* Modals */}
      <RecordEditorModal
        open={addingTicket || Boolean(editingTicket)}
        title={editingTicket ? `تعديل البلاغ: ${editingTicket.id}` : 'فتح بلاغ صيانة / عطل جديد (SLA)'}
        fields={TICKET_FIELDS}
        initialValues={
          editingTicket
            ? { ...editingTicket }
            : {
                title: '',
                pointCode: 'DEMO-MN-CMP-01',
                assetSerial: '',
                pipeline: 'RFID & Counting',
                severity: 'P1',
                slaMinutes: 30,
                elapsedMinutes: 0,
                assignedTo: 'مصطفى مجدي (فريق مكة الميداني)',
                status: 'open',
                resolutionNotes: '',
              }
        }
        onClose={() => {
          setAddingTicket(false);
          setEditingTicket(null);
        }}
        onSave={(vals) => {
          if (editingTicket) {
            onMutate((s) => ({
              ...s,
              tickets: s.tickets.map((t) => (t.id === editingTicket.id ? ({ ...t, ...vals } as IncidentTicket) : t)),
            }));
          } else {
            const matched = state.points.find((p) => p.code === String(vals.pointCode).toUpperCase());
            onMutate((s) => ({
              ...s,
              tickets: [
                {
                  id: `INC-1448-${String(s.tickets.length + 1).padStart(3, '0')}`,
                  zoneId: matched?.zoneId ?? 'mina-camps',
                  createdAt: new Date().toISOString(),
                  ...(vals as Omit<IncidentTicket, 'id' | 'zoneId' | 'createdAt'>),
                },
                ...s.tickets,
              ],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={Boolean(editingPipe)}
        title="تعديل مسار البيانات والتكامل"
        fields={PIPELINE_FIELDS}
        initialValues={editingPipe ? { ...editingPipe } : {}}
        onClose={() => setEditingPipe(null)}
        onSave={(vals) => {
          if (!editingPipe) return;
          onMutate((s) => ({
            ...s,
            pipelines: s.pipelines.map((p) => (p.id === editingPipe.id ? ({ ...p, ...vals } as DataPipeline) : p)),
          }));
        }}
      />
    </div>
  );
};
