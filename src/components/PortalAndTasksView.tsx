import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import * as XLSX from 'xlsx';
import {
  Building,
  CheckCircle2,
  ClipboardList,
  CloudLightning,
  Edit3,
  ExternalLink,
  FolderSync,
  Globe,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { PMTaskItem, PortalTelemetry, ProjectState } from '../types';
import {
  CollapsibleCard,
  KpiCard,
  ProgressBar,
  RadialGauge,
  SectionHeader,
  StatusBadge,
} from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';

interface Props {
  state: ProjectState;
  oneDrivePath: string;
  portalEmail: string;
  onSavePortalEmail: (email: string) => void;
  onSaveOneDrivePath: (p: string) => void;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

const SHAREPOINT_URL =
  'https://afaqyitegy-my.sharepoint.com/:x:/r/personal/mohammed_safwat_afaqy_com/_layouts/15/Doc.aspx?sourcedoc=%7B4C076A18-9AA4-4A90-825F-96B9276B28C8%7D&file=%D8%A7%D9%84%D9%85%D9%87%D8%A7%D9%85%20-%2018-10-2026%20(4).xlsx&action=default&mobileredirect=true';

const TASK_FIELDS: EditorField[] = [
  { key: 'wbsCode', label: 'رقم البند (#)', type: 'text', required: true, dir: 'ltr' },
  {
    key: 'trackCode',
    label: 'كود المسار',
    type: 'select',
    options: [
      { value: 'PM-01', label: 'PM-01 — 1. مسار تقني' },
      { value: 'PM-02', label: 'PM-02 — 2. مسار تشغيلي' },
      { value: 'PM-03', label: 'PM-03 — 3. مسار التركيب' },
      { value: 'PM-04', label: 'PM-04 — 4. مسار التوريد' },
      { value: 'PM-05', label: 'PM-05 — 5. مسار الاختبارات' },
      { value: 'PM-06', label: 'PM-06 — 6. مسار علاقات شركات' },
      { value: 'PM-07', label: 'PM-07 — 7. مسار المعرض السنوي' },
      { value: 'PM-08', label: 'PM-08 — 8. مسار الاعتمادات الفنية' },
      { value: 'PM-GEN', label: 'PM-GEN — مهام متابعة عامة' },
    ],
  },
  { key: 'taskTitle', label: 'المهمة الرئيسية', type: 'text', required: true, colSpan: 2 },
  { key: 'subTask', label: 'المهمة الفرعية (إن وجدت)', type: 'text', colSpan: 2 },
  { key: 'owner', label: 'الجهة المسؤولة', type: 'text', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'مكتمل', label: 'مكتمل' },
      { value: 'قيد التنفيذ', label: 'قيد التنفيذ' },
      { value: 'قيد الانتظار', label: 'قيد الانتظار' },
      { value: 'متأخر', label: 'متأخر عن الاستحقاق' },
    ],
  },
  { key: 'observedDateGreg', label: 'تاريخ الرصد (ميلادي)', type: 'text' },
  { key: 'dueDateGreg', label: 'تاريخ الاستحقاق (ميلادي)', type: 'text' },
  { key: 'deliverable', label: 'المخرج المطلوب من المهمة', type: 'textarea' },
  { key: 'latestUpdate', label: 'آخر تحديث للمهمة', type: 'textarea' },
  { key: 'ministryExpects', label: 'ما تنتظره الوزارة', type: 'text' },
  { key: 'afaqyExpects', label: 'ما تنتظره أفاقي', type: 'text' },
  { key: 'notes', label: 'ملاحظات الاجتماعات', type: 'textarea' },
];

function parseSheet2BufferToTasks(buf: ArrayBuffer): PMTaskItem[] {
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.includes('Sheet2') ? 'Sheet2' : wb.SheetNames[wb.SheetNames.length - 1];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: '' });
  let currentTrackHeader = 'مهام متابعة عامة';
  const tasks: PMTaskItem[] = [];

  for (let i = 2; i < rows.length; i++) {
    const r = rows[i] || [];
    const col0 = String(r[0] ?? '').trim();
    const col1 = String(r[1] ?? '').trim();
    const col2 = String(r[2] ?? '').trim();
    const col3 = String(r[3] ?? '').trim();
    if (!col0 && !col1 && !col2) continue;
    if (col0 && !col1 && !col2 && (col0.includes('مسار') || /^\d+\.\s/.test(col0))) {
      currentTrackHeader = col0.replace(/\(\d+\)/g, '').trim();
      continue;
    }
    tasks.push({
      id: `pmt-${i}`,
      wbsCode: col0 || `U-${tasks.length + 1}`,
      taskTitle: col1 || col2,
      subTask: col1 && col2 ? col2 : '',
      trackName: col3 || currentTrackHeader,
      deliverable: String(r[4] ?? '').trim(),
      trackCode: String(r[5] ?? '').trim() || 'PM-GEN',
      status: String(r[6] ?? '').trim() || 'قيد الانتظار',
      description: String(r[7] ?? '').trim(),
      owner: String(r[8] ?? '').trim() || 'مشترك',
      source: String(r[11] ?? '').trim(),
      latestUpdate: String(r[12] ?? '').trim(),
      observedDateGreg: String(r[13] ?? '').trim(),
      dueDateGreg: String(r[14] ?? '').trim(),
      notes: String(r[15] ?? '').trim(),
      ministryExpects: String(r[18] ?? '').trim(),
      afaqyExpects: String(r[19] ?? '').trim(),
    });
  }
  return tasks;
}

export const PortalAndTasksView: React.FC<Props> = ({
  state,
  oneDrivePath,
  portalEmail,
  onSavePortalEmail,
  onSaveOneDrivePath,
  onMutate,
}) => {
  const [mainTab, setMainTab] = useState<'portal' | 'tasks'>('portal');
  const [password, setPassword] = useState('');
  const [hasSavedCreds, setHasSavedCreds] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (window.nusukDesktop?.loadPortalCreds) {
      window.nusukDesktop.loadPortalCreds().then((res) => {
        if (res.ok && res.hasSavedPassword) {
          setHasSavedCreds(true);
          if (res.email && !portalEmail) onSavePortalEmail(res.email);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tasks filters & CRUD
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [q, setQ] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [editingTask, setEditingTask] = useState<PMTaskItem | null>(null);
  const taskFileInputRef = useRef<HTMLInputElement>(null);

  const pt: PortalTelemetry = state.portalTelemetry;

  // Compute live task metrics
  const taskStats = useMemo(() => {
    const all = state.pmTasks;
    const done = all.filter((t) => t.status.includes('مكتمل')).length;
    const inProg = all.filter((t) => t.status.includes('التنفيذ')).length;
    const waiting = all.filter((t) => !t.status.includes('مكتمل') && !t.status.includes('التنفيذ')).length;
    const pct = Math.round((done / Math.max(1, all.length)) * 100);

    const byParty = (keyword: string) => {
      const list = all.filter((t) => t.owner.includes(keyword) || (keyword === 'أفاقي' && t.owner.includes('افاقى')));
      const d = list.filter((t) => t.status.includes('مكتمل')).length;
      return { total: list.length, done: d, open: list.length - d };
    };

    return {
      total: all.length,
      done,
      inProg,
      waiting,
      pct,
      afaqy: byParty('أفاقي'),
      ministry: byParty('الوزارة'),
      elm: byParty('علم'),
      tafweej: byParty('التفويج'),
    };
  }, [state.pmTasks]);

  const filteredTasks = useMemo(() => {
    const query = q.trim().toLowerCase();
    return state.pmTasks.filter((t) => {
      if (trackFilter !== 'all' && t.trackCode !== trackFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'done' && !t.status.includes('مكتمل')) return false;
        if (statusFilter === 'in_progress' && !t.status.includes('التنفيذ')) return false;
        if (statusFilter === 'waiting' && (t.status.includes('مكتمل') || t.status.includes('التنفيذ'))) return false;
      }
      if (ownerFilter !== 'all' && !t.owner.includes(ownerFilter)) return false;
      if (!query) return true;
      return (
        t.wbsCode.toLowerCase().includes(query) ||
        t.taskTitle.toLowerCase().includes(query) ||
        t.subTask.toLowerCase().includes(query) ||
        t.latestUpdate.toLowerCase().includes(query) ||
        t.ministryExpects.toLowerCase().includes(query) ||
        t.afaqyExpects.toLowerCase().includes(query)
      );
    });
  }, [state.pmTasks, trackFilter, statusFilter, ownerFilter, q]);

  // Live API Pull from https://survey.nusukcard.net/api
  const handlePortalApiSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalEmail.trim() || (!password && !hasSavedCreds)) {
      setNotice({ ok: false, msg: 'أدخل البريد الإلكتروني وكلمة المرور الخاصة ببوابة survey.nusukcard.net أولاً.' });
      return;
    }
    setSyncBusy(true);
    setNotice(null);
    try {
      // 1. If running inside NusukOpsHub-1448H.exe (Electron IPC), bypasses CORS natively & remembers encrypted creds
      if (window.nusukDesktop?.syncPortalApi) {
        const res = await window.nusukDesktop.syncPortalApi({
          portalUrl: pt.portalUrl,
          email: portalEmail.trim(),
          password,
          remember: true,
        });
        if (!res.ok) throw new Error(res.error || 'فشل الاتصال بالبوابة');
        if (password) setHasSavedCreds(true);
        onMutate((s) => ({
          ...s,
          portalTelemetry: {
            ...s.portalTelemetry,
            ...(res.summary ?? {}),
            lastApiSyncAt: new Date().toISOString(),
          },
        }));
        setNotice({
          ok: true,
          msg: `✓ تم السحب الحي عبر API بوابة survey.nusukcard.net بنجاح وحفظ الحساب مشفرًا على جهازك! (${JSON.stringify(res.rawCounts ?? {})})`,
        });
        return;
      }

      // 2. Otherwise try local server proxy (/api/portal-sync)
      const proxyRes = await fetch('/api/portal-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portalUrl: pt.portalUrl, email: portalEmail.trim(), password }),
      });
      if (!proxyRes.ok) {
        throw new Error(
          'ملاحظة: متصفحات الويب العامة تمنع الاتصال المباشر (CORS) مع survey.nusukcard.net — افتح البرنامج من نسخة سطح المكتب (NusukOpsHub-1448H.exe) أو الخادم المحلي للسحب المباشر عبر API ثم اضغط Push لتحديث الويب!'
        );
      }
      const data = await proxyRes.json();
      if (!data.ok) throw new Error(data.error || 'تعذر تسجيل الدخول في البوابة');
      onMutate((s) => ({
        ...s,
        portalTelemetry: {
          ...s.portalTelemetry,
          ...(data.summary ?? {}),
          lastApiSyncAt: new Date().toISOString(),
        },
      }));
      setNotice({ ok: true, msg: 'تم تحديث جميع مؤشرات بوابة survey.nusukcard.net عبر الـ API بنجاح!' });
    } catch (err) {
      setNotice({ ok: false, msg: err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالبوابة' });
    } finally {
      setSyncBusy(false);
    }
  };

  // 1-Click Sync from local OneDrive synced Excel file (inside .exe)
  const handleOneDriveDirectSync = async () => {
    if (!window.nusukDesktop?.readOneDriveTasks) {
      taskFileInputRef.current?.click();
      return;
    }
    setSyncBusy(true);
    try {
      const res = await window.nusukDesktop.readOneDriveTasks(oneDrivePath);
      if (!res.ok || !res.base64) throw new Error(res.error || 'تعذر قراءة ملف OneDrive');
      const bin = atob(res.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = parseSheet2BufferToTasks(bytes.buffer);
      if (parsed.length === 0) throw new Error('لم يُعثر على صفوف مهام في الملف');
      onMutate((s) => ({ ...s, pmTasks: parsed }));
      setNotice({
        ok: true,
        msg: `تمت المزامنة الحية مباشرة من ملف OneDrive على جهازك (${parsed.length} مهمة محدثة)!`,
      });
    } catch (err) {
      setNotice({ ok: false, msg: err instanceof Error ? err.message : 'تعذر قراءة ملف OneDrive' });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleUploadTasksExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseSheet2BufferToTasks(buf);
      if (parsed.length === 0) throw new Error('الملف لا يحتوي على جدول مهام متوافق');
      onMutate((s) => ({ ...s, pmTasks: parsed }));
      setNotice({ ok: true, msg: `تم استيراد ${parsed.length} مهمة من الملف ${file.name} بنجاح!` });
    } catch (err) {
      setNotice({ ok: false, msg: err instanceof Error ? err.message : 'فشل قراءة ملف المهام' });
    } finally {
      e.target.value = '';
    }
  };

  const cycleTaskStatus = (t: PMTaskItem) => {
    const order = ['قيد الانتظار', 'قيد التنفيذ', 'مكتمل', 'متأخر'];
    const currIdx = order.findIndex((s) => t.status.includes(s));
    const next = order[(currIdx + 1) % order.length];
    onMutate((s) => ({
      ...s,
      pmTasks: s.pmTasks.map((x) => (x.id === t.id ? { ...x, status: next } : x)),
    }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="الربط الحي مع بوابة المسح (survey.nusukcard.net) وشيت المهام الموحد"
        subtitle="تكامل مباشر مع API بوابة قارئات أفاقي (V48.2) ومزامنة حية مع ملف المهام الموحد (81 مهمة عبر 8 مسارات) على OneDrive / SharePoint"
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href="https://survey.nusukcard.net/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:opacity-90"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              فتح بوابة survey.nusukcard.net
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
            <a
              href={SHAREPOINT_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              فتح شيت المهام على SharePoint
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          </div>
        }
      />

      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold border flex items-center justify-between gap-3 ${
            notice.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
          }`}
        >
          <span>{notice.msg}</span>
          <button onClick={() => setNotice(null)} className="font-bold underline shrink-0">
            إغلاق
          </button>
        </div>
      )}

      {/* Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setMainTab('portal')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${
            mainTab === 'portal'
              ? 'bg-gradient-to-l from-emerald-600 to-emerald-700 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <CloudLightning className="w-4 h-4" />
          1. بيانات وربط API بوابة المسح (survey.nusukcard.net — {pt.totalPortalScope.toLocaleString('en-US')} نقطة)
        </button>
        <button
          onClick={() => setMainTab('tasks')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${
            mainTab === 'tasks'
              ? 'bg-gradient-to-l from-emerald-600 to-emerald-700 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          2. شيت المهام الحي عبر المسارات الـ 8 ({taskStats.done}/{taskStats.total} مكتمل — {taskStats.pct}%)
        </button>
      </div>

      {/* ================= TAB 1: LIVE PORTAL API & TELEMETRY ================= */}
      {mainTab === 'portal' && (
        <div className="space-y-6">
          {/* Live API Connector Card */}
          <CollapsibleCard
            title="موصل الـ API المباشر مع بوابة المسح (POST /api/auth/login + /api/db/query)"
            subtitle={`آخر تحديث مسجل من البوابة (${pt.portalVersion}): ${new Date(pt.lastApiSyncAt).toLocaleString('ar-SA')}`}
            badge="API READY"
            icon={<Server className="w-5 h-5" />}
          >
            <form onSubmit={handlePortalApiSync} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end text-xs">
              <div className="lg:col-span-4">
                <label className="block font-semibold mb-1">البريد الإلكتروني في بوابة survey.nusukcard.net</label>
                <input
                  type="email"
                  value={portalEmail}
                  onChange={(e) => onSavePortalEmail(e.target.value)}
                  placeholder="name@afaqy.com"
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="lg:col-span-4">
                <label className="block font-semibold mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-500" />{' '}
                  {hasSavedCreds
                    ? '✓ كلمة المرور محفوظة ومشفّرة على جهازك (اضغط سحب مباشر)'
                    : 'كلمة المرور (تُحفظ مشفرة على جهازك فقط — لا تُرفع على GitHub)'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={hasSavedCreds ? 'محفوظة ومشفرة محلياً — اتركه فارغاً للسحب المباشر' : '••••••••'}
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="lg:col-span-4">
                <button
                  type="submit"
                  disabled={syncBusy}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncBusy ? 'animate-spin' : ''}`} />
                  سحب الأرقام الحية الآن عبر API البوابة
                </button>
              </div>
            </form>
            <p className="text-[11px] text-slate-500 mt-2.5">
              <strong>كيف يعمل الربط هندسيًا؟</strong> البوابة تستخدم واجهات <code>POST /api/auth/login</code> و <code>POST /api/db/query</code> لمجموعات (<code>sites, recs, inss, tasks, teams, maints, dismantles</code>) مع حماية Same-Origin؛ لذلك يقوم برنامج سطح المكتب <strong>NusukOpsHub-1448H.exe</strong> بسحبها مباشرة من السيرفر دون عوائق CORS، وعند ضغط <code>Push</code> تتحدث صفحة الويب على GitHub بنفس اللحظة.
            </p>
          </CollapsibleCard>

          {/* Portal Live KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard
              title="نقاط ممسوحة منذ أغسطس"
              value={pt.surveyedFromAugust}
              subtext="إجمالي الرصد التراكمي الميداني"
              icon={<CheckCircle2 className="w-5 h-5" />}
              accent="emerald"
            />
            <KpiCard
              title="نطاق بوابة المسح المعتمد"
              value={pt.totalPortalScope}
              subtext={`851 إعادة 1447هـ + 1,230 جديد`}
              icon={<Globe className="w-5 h-5" />}
              accent="sky"
            />
            <KpiCard
              title="الزيارات الميدانية المنجزة"
              value={`${pt.visitedCount} / ${pt.totalPortalScope}`}
              subtext="متبقي 7 مواقع فقط لم تُزر!"
              icon={<CheckCircle2 className="w-5 h-5" />}
              accent="gold"
            />
            <KpiCard
              title="خالية من العوائق"
              value={pt.obstacleFreeCount}
              subtext={`مقابل ${pt.withObstaclesCount} بها عوائق`}
              icon={<ShieldAlert className="w-5 h-5" />}
              accent="rose"
            />
            <KpiCard
              title="شركات الخدمة بالبوابة"
              value={pt.serviceCompaniesTotal}
              subtext={`${pt.assignedCompanySites.toLocaleString('en-US')} موقع مرتبط`}
              icon={<Building className="w-5 h-5" />}
              accent="indigo"
            />
            <KpiCard
              title="حساسات وجيت واي مربوطة"
              value={pt.iotSensorsBound + pt.iotGatewaysBound}
              subtext={`${pt.iotSensorsBound.toLocaleString('en-US')} حساس + ${pt.iotGatewaysBound} GW`}
              icon={<CloudLightning className="w-5 h-5" />}
              accent="emerald"
            />
          </div>

          {/* Workflow Funnel + Zone Completion Gauges */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7">
              <CollapsibleCard
                title="قمع سير العمل الهندسي على البوابة (Workflow Pipeline)"
                subtitle="يكشف بوضوح الاختناق الحالي في طابور اعتماد المهندسين (1,752 نقطة)"
                badge="تحليل الاختناقات"
              >
                <div className="space-y-3 text-xs">
                  {pt.workflowFunnel.map((wf) => {
                    const pct = Math.round((wf.count / Math.max(1, pt.totalPortalScope)) * 100);
                    return (
                      <div key={wf.stage} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span className="text-slate-900 dark:text-white">{wf.stage}</span>
                          <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400">
                            {wf.count.toLocaleString('en-US')} ({pct}%)
                          </span>
                        </div>
                        <ProgressBar
                          value={pct}
                          colorClass={wf.count > 1000 ? 'bg-amber-500' : 'bg-emerald-600'}
                        />
                        {wf.note && <div className="text-[11px] text-amber-700 dark:text-amber-300 mt-1">{wf.note}</div>}
                      </div>
                    );
                  })}
                </div>
              </CollapsibleCard>
            </div>

            <div className="xl:col-span-5">
              <CollapsibleCard
                title="اكتمال المسح حسب النطاق على البوابة"
                subtitle="عرفات ومنى والحرم والتفويج 100%"
                badge="99% إجمالي"
              >
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <RadialGauge percent={99} bigValue="99%" color="#10b981" label="إجمالي المسح بالبوابة" sublabel="2,062 / 2,082" size={112} />
                  <RadialGauge
                    percent={Math.round((pt.obstacleFreeCount / Math.max(1, pt.totalPortalScope)) * 100)}
                    bigValue={pt.obstacleFreeCount.toLocaleString('en-US')}
                    color="#0ea5e9"
                    label="جاهز بلا عوائق"
                    sublabel="من أصل 2,082"
                    size={112}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  {pt.portalZoneBreakdown.map((z) => (
                    <div key={z.zone} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <span className="font-semibold">{z.zone}</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {z.done}/{z.total} ({z.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </CollapsibleCard>
            </div>
          </div>

          {/* Obstacles Chart + Top Service Companies */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <CollapsibleCard
              title="تحليل العوائق الميدانية المرصودة (996 موقعًا بها عوائق)"
              subtitle="630 موقعًا يفتقر لسطح تثبيت ويحتاج عمود أو هيكل معدني (مدخل مباشر لمسار PM-08)"
            >
              <div className="h-72" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pt.obstaclesBreakdown} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="label" type="category" width={190} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="count" name="عدد المواقع" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CollapsibleCard>

            <CollapsibleCard
              title="أكبر شركات تقديم الخدمة من حيث المواقع المسندة (من أصل 213 شركة)"
              subtitle="إجمالي المواقع المربوطة بشركات الخدمة: 1,314 موقعًا"
            >
              <div className="h-72" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pt.topCompanies}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="sites" name="عدد المواقع" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CollapsibleCard>
          </div>
        </div>
      )}

      {/* ================= TAB 2: 81 UNIFIED TASKS ACROSS 8 PM TRACKS ================= */}
      {mainTab === 'tasks' && (
        <div className="space-y-6">
          {/* OneDrive Sync Bar */}
          <CollapsibleCard
            title="المزامنة المباشرة مع شيت المهام على OneDrive / SharePoint"
            subtitle="في نسخة الـ (.exe) يمكنك قراءة الملف المربوط بـ OneDrive على اللابتوب بضغطة زر واحدة كلما حدّثه الفريق!"
            badge={`${taskStats.total} مهمة`}
            icon={<FolderSync className="w-5 h-5" />}
          >
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-end text-xs">
              <div className="flex-1">
                <label className="block font-semibold mb-1">مسار ملف المهام المحلي المتزامن مع OneDrive على جهازك</label>
                <input
                  value={oneDrivePath}
                  onChange={(e) => onSaveOneDrivePath(e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  onClick={handleOneDriveDirectSync}
                  disabled={syncBusy}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <RefreshCw className={`w-4 h-4 ${syncBusy ? 'animate-spin' : ''}`} />
                  مزامنة حية من OneDrive
                </button>
                <input
                  ref={taskFileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleUploadTasksExcel}
                  className="hidden"
                />
                <button
                  onClick={() => taskFileInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  رفع ملف المهام (.xlsx)
                </button>
                <button
                  onClick={() => setAddingTask(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  إضافة مهمة جديدة
                </button>
              </div>
            </div>
          </CollapsibleCard>

          {/* Party Scorecards (Mirroring Dashboard Sheet of المهام - 18-10-2026) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-900 to-slate-900 text-white border border-emerald-600/40 shadow-md">
              <div className="text-xs text-emerald-300 font-bold">نسبة إنجاز المهام الكلية</div>
              <div className="text-3xl font-black font-mono mt-1">{taskStats.pct}%</div>
              <div className="text-[11px] text-slate-300 mt-1">
                {taskStats.done} مكتمل · {taskStats.inProg} تنفيذ · {taskStats.waiting} انتظار
              </div>
            </div>
            {[
              { label: 'مهام أفاقي', data: taskStats.afaqy, filterKey: 'أفاقي', color: 'border-emerald-300 dark:border-emerald-800' },
              { label: 'مهام الوزارة', data: taskStats.ministry, filterKey: 'الوزارة', color: 'border-amber-300 dark:border-amber-800' },
              { label: 'مهام شركة علم', data: taskStats.elm, filterKey: 'علم', color: 'border-sky-300 dark:border-sky-800' },
              { label: 'إدارة التفويج', data: taskStats.tafweej, filterKey: 'التفويج', color: 'border-indigo-300 dark:border-indigo-800' },
            ].map((card) => (
              <div
                key={card.label}
                onClick={() => setOwnerFilter((prev) => (prev === card.filterKey ? 'all' : card.filterKey))}
                className={`cursor-pointer rounded-2xl p-4 bg-white dark:bg-slate-900 border-2 transition hover:-translate-y-0.5 ${
                  ownerFilter === card.filterKey ? 'ring-2 ring-emerald-500' : ''
                } ${card.color}`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                  <span>{card.label}</span>
                  <span className="font-mono">{card.data.total} مهمة</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1.5">
                  {card.data.done} <span className="text-xs font-normal text-emerald-600">مكتمل</span>
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-semibold">
                  متبقي للمتابعة: {card.data.open}
                </div>
              </div>
            ))}
          </div>

          {/* 8 PM Tracks Filter Pills + Search */}
          <CollapsibleCard
            title={`سجل المهام الموحد للمشروع (${filteredTasks.length} معروضة من أصل ${taskStats.total})`}
            subtitle="اضغط على حالة أي مهمة لتبديلها فورًا، أو اضغط ✎ لتعديل التحديثات وما تنتظره الوزارة وأفاقي"
            icon={<ClipboardList className="w-5 h-5" />}
          >
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { code: 'all', label: 'كل المسارات' },
                  { code: 'PM-01', label: '1. مسار تقني (PM-01)' },
                  { code: 'PM-02', label: '2. مسار تشغيلي (PM-02)' },
                  { code: 'PM-03', label: '3. التركيب (PM-03)' },
                  { code: 'PM-05', label: '5. الاختبارات (PM-05)' },
                  { code: 'PM-06', label: '6. علاقات شركات (PM-06)' },
                  { code: 'PM-07', label: '7. المعرض (PM-07)' },
                  { code: 'PM-08', label: '8. الاعتمادات الفنية (PM-08)' },
                  { code: 'PM-GEN', label: 'متابعات عامة' },
                ].map((tr) => (
                  <button
                    key={tr.code}
                    onClick={() => setTrackFilter(tr.code)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      trackFilter === tr.code
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="ابحث برقم المهمة (مثل 1.6.1 أو 8.2)، العنوان، التحديث، أو ما تنتظره أفاقي/الوزارة..."
                    className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="all">كل الحالات</option>
                  <option value="waiting">قيد الانتظار / متأخرة</option>
                  <option value="in_progress">قيد التنفيذ</option>
                  <option value="done">مكتملة</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs min-w-[1040px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2.5 px-2">#</th>
                      <th className="py-2.5 px-2">المسار</th>
                      <th className="py-2.5 px-2">المهمة / المهمة الفرعية</th>
                      <th className="py-2.5 px-2">المسؤول</th>
                      <th className="py-2.5 px-2">آخر تحديث وملاحظات</th>
                      <th className="py-2.5 px-2">المعلّق (الوزارة / أفاقي)</th>
                      <th className="py-2.5 px-2 text-center">الحالة</th>
                      <th className="py-2.5 px-2 text-center">تحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredTasks.map((t) => {
                      const stKey = t.status.includes('مكتمل')
                        ? 'done'
                        : t.status.includes('التنفيذ')
                        ? 'in_progress'
                        : t.status.includes('متأخر')
                        ? 'blocked'
                        : 'at_risk';

                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {t.wbsCode}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-[10px]">
                              {t.trackCode}
                            </span>
                          </td>
                          <td className="py-3 px-2 max-w-xs">
                            <div className="font-bold text-slate-900 dark:text-white">{t.taskTitle}</div>
                            {t.subTask && (
                              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium mt-0.5">
                                ↳ {t.subTask}
                              </div>
                            )}
                            {t.deliverable && (
                              <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{t.deliverable}</div>
                            )}
                          </td>
                          <td className="py-3 px-2 font-semibold whitespace-nowrap">{t.owner}</td>
                          <td className="py-3 px-2 max-w-xs text-slate-600 dark:text-slate-300">
                            <div>{t.latestUpdate || t.description || '—'}</div>
                            {t.dueDateGreg && (
                              <div className="text-[10px] text-slate-400 mt-0.5">الاستحقاق: {t.dueDateGreg}</div>
                            )}
                          </td>
                          <td className="py-3 px-2 max-w-[220px] space-y-1">
                            {t.ministryExpects && (
                              <div className="px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px]">
                                <strong>الوزارة تنتظر:</strong> {t.ministryExpects}
                              </div>
                            )}
                            {t.afaqyExpects && (
                              <div className="px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-[10px]">
                                <strong>أفاقي تنتظر:</strong> {t.afaqyExpects}
                              </div>
                            )}
                            {!t.ministryExpects && !t.afaqyExpects && <span className="text-slate-400">—</span>}
                          </td>
                          <td className="py-3 px-2 text-center">
                            <button onClick={() => cycleTaskStatus(t)} className="cursor-pointer hover:opacity-80">
                              <StatusBadge status={stKey} label={t.status} />
                            </button>
                          </td>
                          <td className="py-3 px-2 text-center">
                            <div className="inline-flex items-center gap-1">
                              <button onClick={() => setEditingTask(t)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`حذف المهمة "${t.taskTitle}"؟`)) {
                                    onMutate((s) => ({ ...s, pmTasks: s.pmTasks.filter((x) => x.id !== t.id) }));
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
            </div>
          </CollapsibleCard>
        </div>
      )}

      {/* Task Editor Modal */}
      <RecordEditorModal
        open={addingTask || Boolean(editingTask)}
        title={editingTask ? `تعديل المهمة: ${editingTask.wbsCode}` : 'إضافة مهمة جديدة لشيت المهام الموحد'}
        fields={TASK_FIELDS}
        initialValues={
          editingTask
            ? { ...editingTask }
            : {
                wbsCode: `${state.pmTasks.length + 1}`,
                trackCode: 'PM-02',
                taskTitle: '',
                subTask: '',
                owner: 'أفاقي',
                status: 'قيد التنفيذ',
                observedDateGreg: 'الأحد، 6 ديسمبر 2026',
                dueDateGreg: '',
                deliverable: '',
                latestUpdate: '',
                ministryExpects: '',
                afaqyExpects: '',
                notes: '',
              }
        }
        onClose={() => {
          setAddingTask(false);
          setEditingTask(null);
        }}
        onSave={(vals) => {
          if (editingTask) {
            onMutate((s) => ({
              ...s,
              pmTasks: s.pmTasks.map((x) => (x.id === editingTask.id ? ({ ...x, ...vals } as PMTaskItem) : x)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              pmTasks: [
                {
                  id: `pmt-${Date.now()}`,
                  trackName: String(vals.trackCode),
                  description: '',
                  source: 'إدارة المشروع',
                  ...(vals as Omit<PMTaskItem, 'id' | 'trackName' | 'description' | 'source'>),
                },
                ...s.pmTasks,
              ],
            }));
          }
        }}
      />
    </div>
  );
};
