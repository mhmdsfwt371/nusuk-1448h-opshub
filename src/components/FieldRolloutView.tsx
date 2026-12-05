import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  PackageOpen,
  Plus,
  Search,
  Smartphone,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { FieldPoint, PointStage, ProjectState, SiteZone } from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';
import { parsePointsSpreadsheet } from '../utils/exporters';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
  onOpenInMobileApp: (pointId: string) => void;
}

const STAGE_LABELS: Record<PointStage, string> = {
  surveyed: 'مرصودة ومُرمّزة',
  warehouse_ready: 'مهيأة بالمستودع',
  site_ready: 'الموقع جاهز (إطار/تصريح)',
  batch_released: 'أُطلقت العدة للفريق',
  installed: 'تم التركيب',
  accepted: 'مختبرة ومعتمدة',
  operational: 'قيد التشغيل الموسمي',
  dismantled: 'تم الفك والاسترداد',
};

const ZONE_FIELDS: EditorField[] = [
  { key: 'name', label: 'اسم الموقع (عربي)', type: 'text', required: true },
  { key: 'enName', label: 'اسم الموقع (إنجليزي)', type: 'text', required: true, dir: 'ltr' },
  {
    key: 'category',
    label: 'التصنيف',
    type: 'select',
    options: [
      { value: 'camps', label: 'مخيمات (Camps)' },
      { value: 'corridors', label: 'ممرات تفويج شمسية (Corridors)' },
      { value: 'permanent', label: 'مواقع دائمة (Permanent)' },
      { value: 'cameras', label: 'كاميرات الوزارة (Cameras)' },
    ],
  },
  {
    key: 'kitType',
    label: 'نوع الطقم الفني',
    type: 'select',
    options: [
      { value: 'camp_4port', label: 'طقم مخيم 4 منافذ + LED' },
      { value: 'corridor_8port_solar', label: 'طقم ممر 8 منافذ + طاقة شمسية' },
      { value: 'permanent_special', label: 'تجهيز موقع دائم خاص' },
      { value: 'camera_only', label: 'كاميرا وزارة وبث فيديو' },
    ],
  },
  { key: 'totalPoints', label: 'إجمالي النقاط المستهدفة', type: 'number', required: true },
  { key: 'surveyedPoints', label: 'النقاط المرصودة بالإحداثيات', type: 'number', required: true },
  { key: 'siteReadyPoints', label: 'النقاط الجاهزة ميدانيًا', type: 'number', required: true },
  { key: 'kitReleasedPoints', label: 'النقاط التي أُطلقت عدتها', type: 'number', required: true },
  { key: 'installedPoints', label: 'النقاط المركّبة', type: 'number', required: true },
  { key: 'acceptedPoints', label: 'النقاط المختبرة والمعتمدة', type: 'number', required: true },
  { key: 'dismantledPoints', label: 'النقاط المفكوكة بعد الموسم', type: 'number' },
  { key: 'teams', label: 'عدد فرق العمل المخصصة', type: 'number', required: true },
  { key: 'techsPerTeam', label: 'عدد الفنيين في الفريق', type: 'number', required: true },
  { key: 'totalTechs', label: 'إجمالي الفنيين بالموقع', type: 'number', required: true },
  { key: 'dailyRatePerTeam', label: 'الإنتاج اليومي لكل فريق (نقطة/يوم)', type: 'number', required: true },
  { key: 'plannedWorkDays', label: 'أيام العمل المخططة', type: 'number', required: true },
  { key: 'lat', label: 'خط العرض (GPS Latitude)', type: 'number' },
  { key: 'lng', label: 'خط الطول (GPS Longitude)', type: 'number' },
  { key: 'dismantleAfterSeason', label: 'يُفك ويُسترد بعد انتهاء موسم الحج', type: 'checkbox' },
  { key: 'reuse1447Eligible', label: 'مؤهل لإعادة استخدام أجهزة 1447هـ', type: 'checkbox' },
  { key: 'constraint', label: 'قيد التنفيذ الحاكم', type: 'textarea', required: true },
  { key: 'technicalFeature', label: 'الخاصية الفنية المميزة', type: 'textarea', required: true },
];

export const FieldRolloutView: React.FC<Props> = ({ state, onMutate, onOpenInMobileApp }) => {
  const [subTab, setSubTab] = useState<'zones' | 'demos' | 'points' | 'dismantle'>('zones');
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingZone, setEditingZone] = useState<SiteZone | null>(null);
  const [addingZone, setAddingZone] = useState(false);
  const [editingPoint, setEditingPoint] = useState<FieldPoint | null>(null);
  const [addingPoint, setAddingPoint] = useState(false);

  const pointFields: EditorField[] = useMemo(
    () => [
      { key: 'code', label: 'رمز النقطة (Code)', type: 'text', required: true, dir: 'ltr' },
      {
        key: 'zoneId',
        label: 'الموقع',
        type: 'select',
        options: state.zones.map((z) => ({ value: z.id, label: z.name })),
      },
      { key: 'name', label: 'اسم / وصف النقطة', type: 'text', required: true, colSpan: 2 },
      {
        key: 'stage',
        label: 'المرحلة الحالية',
        type: 'select',
        options: (Object.keys(STAGE_LABELS) as PointStage[]).map((st) => ({
          value: st,
          label: STAGE_LABELS[st],
        })),
      },
      { key: 'assignedTeam', label: 'الفريق المكلّف', type: 'text' },
      { key: 'supervisor', label: 'المشرف الميداني', type: 'text' },
      { key: 'serviceCompany', label: 'شركة الخدمة / الجهة', type: 'text' },
      { key: 'readerSerial', label: 'سيريال قارئ RFID', type: 'text', dir: 'ltr' },
      { key: 'cameraSerial', label: 'سيريال كاميرا AI', type: 'text', dir: 'ltr' },
      { key: 'routerSerial', label: 'سيريال راوتر UR32', type: 'text', dir: 'ltr' },
      { key: 'simNumber', label: 'رقم شريحة SIM', type: 'text', dir: 'ltr' },
      { key: 'gpsLat', label: 'خط العرض (Lat)', type: 'number' },
      { key: 'gpsLng', label: 'خط الطول (Lng)', type: 'number' },
      { key: 'isDemo', label: 'نقطة نموذجية (Demo Site)', type: 'checkbox', colSpan: 2 },
      { key: 'notes', label: 'ملاحظات', type: 'textarea' },
    ],
    [state.zones]
  );

  const totals = useMemo(() => {
    const totalPts = state.zones.reduce((s, z) => s + z.totalPoints, 0);
    const surveyed = state.zones.reduce((s, z) => s + z.surveyedPoints, 0);
    const ready = state.zones.reduce((s, z) => s + z.siteReadyPoints, 0);
    const released = state.zones.reduce((s, z) => s + z.kitReleasedPoints, 0);
    const installed = state.zones.reduce((s, z) => s + z.installedPoints, 0);
    const accepted = state.zones.reduce((s, z) => s + z.acceptedPoints, 0);
    const teams = state.zones.reduce((s, z) => s + z.teams, 0);
    const techs = state.zones.reduce((s, z) => s + z.totalTechs, 0);
    const dismantleTarget = state.zones
      .filter((z) => z.dismantleAfterSeason)
      .reduce((s, z) => s + z.totalPoints, 0);
    const permanentPts = state.zones
      .filter((z) => !z.dismantleAfterSeason)
      .reduce((s, z) => s + z.totalPoints, 0);
    return {
      totalPts,
      surveyed,
      ready,
      released,
      installed,
      accepted,
      teams,
      techs,
      dismantleTarget,
      permanentPts,
    };
  }, [state.zones]);

  const demoPoints = state.points.filter((p) => p.isDemo);
  const filteredPoints = state.points.filter((p) => {
    const matchesZone = zoneFilter === 'all' || p.zoneId === zoneFilter;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.readerSerial.toLowerCase().includes(q) ||
      p.assignedTeam.toLowerCase().includes(q);
    return matchesZone && matchesQ;
  });

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parsePointsSpreadsheet(file);
      onMutate((s) => ({ ...s, points: [...parsed, ...s.points] }));
      setImportNotice(`تم استيراد ${parsed.length} نقطة مُرمّزة بنجاح من الملف ${file.name}`);
      setSubTab('points');
    } catch {
      setImportNotice('تعذر قراءة الملف — تأكد أنه ملف Excel (.xlsx) أو CSV سليم.');
    } finally {
      e.target.value = '';
    }
  };

  const adjustZoneField = (
    z: SiteZone,
    field: 'siteReadyPoints' | 'kitReleasedPoints' | 'installedPoints' | 'acceptedPoints' | 'dismantledPoints',
    delta: number
  ) => {
    const next = Math.max(0, Math.min(z.totalPoints, z[field] + delta));
    onMutate((s) => ({
      ...s,
      zones: s.zones.map((zn) => (zn.id === z.id ? { ...zn, [field]: next } : zn)),
    }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="النشر الميداني والمواقع والفرق (Sitetracker Rollout Engine)"
        subtitle="إدارة كاملة (إضافة / تعديل / حذف / استيراد Excel) للمواقع، الفرق الميدانية، الديموهات، والنقاط المُرمّزة"
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleBulkUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 text-xs font-semibold"
            >
              <Upload className="w-4 h-4" />
              استيراد نقاط المسح (Excel/CSV)
            </button>
            <button
              onClick={() => setAddingZone(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              إضافة موقع جديد
            </button>
            <button
              onClick={() => setAddingPoint(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              إضافة نقطة مُرمّزة
            </button>
          </>
        }
      />

      {importNotice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{importNotice}</span>
          <button onClick={() => setImportNotice(null)} className="font-bold underline">
            إغلاق
          </button>
        </div>
      )}

      {/* 4-Step Deployment Workflow Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            step: '01',
            title: 'جاهزية المستودع',
            desc: 'فحص وتهيئة الأجهزة وإعادة استخدام عتاد 1447هـ بمنى',
            stat: `${totals.surveyed.toLocaleString('en-US')} نقطة مرصودة`,
            color: 'border-slate-200 dark:border-slate-800',
          },
          {
            step: '02',
            title: 'جاهزية الموقع',
            desc: 'التصاريح، الطاقة، التخصيص، ومحضر الإطار المعدني',
            stat: `${totals.ready} موقع جاهز`,
            color: 'border-amber-200 dark:border-amber-900',
          },
          {
            step: '03',
            title: 'إطلاق الدفعة (Batch)',
            desc: 'مطابقة العدة المفحوصة مع المواقع الجاهزة وتوجيه الفريق',
            stat: `${totals.released} عدة مطلقة`,
            color: 'border-sky-200 dark:border-sky-900',
          },
          {
            step: '04',
            title: 'التركيب والاختبار والاعتماد',
            desc: 'تركيب وربط واختبار دقة وتوقيع التسليم لشركة الخدمة',
            stat: `${totals.installed} مركّب · ${totals.accepted} معتمد`,
            color: 'border-emerald-300 dark:border-emerald-900',
          },
        ].map((item) => (
          <div key={item.step} className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-sm ${item.color}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                مرحلة {item.step}
              </span>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{item.stat}</span>
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-2">{item.title}</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'zones', label: `المواقع (${state.zones.length}) والفرق (${totals.teams} فريق / ${totals.techs} فني)` },
          { id: 'demos', label: `الديموهات (${demoPoints.filter((d) => d.stage === 'accepted' || d.stage === 'installed').length}/${demoPoints.length})` },
          { id: 'points', label: `سجل النقاط المُرمّزة (${state.points.length})` },
          { id: 'dismantle', label: `الفك والاسترداد (${totals.dismantleTarget.toLocaleString('en-US')} يُفك / ${totals.permanentPts} دائم)` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              subTab === t.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sub-tab 1: Zones Matrix */}
      {subTab === 'zones' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[1060px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-2">الموقع</th>
                <th className="py-2.5 px-2 text-center">إجمالي النقاط</th>
                <th className="py-2.5 px-2 text-center">مرصود</th>
                <th className="py-2.5 px-2 text-center">جاهز ميدانيًا</th>
                <th className="py-2.5 px-2 text-center">مركّب</th>
                <th className="py-2.5 px-2 text-center">معتمد</th>
                <th className="py-2.5 px-2 text-center">الفرق / الفنيون</th>
                <th className="py-2.5 px-2 text-center">الإنتاج/يوم</th>
                <th className="py-2.5 px-2">القيد والخاصية الفنية</th>
                <th className="py-2.5 px-2 text-center">تحكم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {state.zones.map((z) => {
                const installPct = Math.round((z.installedPoints / Math.max(1, z.totalPoints)) * 100);
                return (
                  <tr key={z.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-2">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {z.name}
                        {z.reuse1447Eligible && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px]">
                            1447هـ
                          </span>
                        )}
                      </div>
                      <div className="mt-1 w-28">
                        <ProgressBar value={installPct} height="h-1.5" />
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-900 dark:text-white">
                      {z.totalPoints}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                      {z.surveyedPoints}
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => adjustZoneField(z, 'siteReadyPoints', -5)}
                          className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold w-8 text-center">{z.siteReadyPoints}</span>
                        <button
                          onClick={() => adjustZoneField(z, 'siteReadyPoints', 5)}
                          className="w-5 h-5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => adjustZoneField(z, 'installedPoints', -1)}
                          className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold w-8 text-center text-sky-700 dark:text-sky-400">
                          {z.installedPoints}
                        </span>
                        <button
                          onClick={() => adjustZoneField(z, 'installedPoints', 1)}
                          className="w-5 h-5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => adjustZoneField(z, 'acceptedPoints', -1)}
                          className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold w-8 text-center text-emerald-700 dark:text-emerald-400">
                          {z.acceptedPoints}
                        </span>
                        <button
                          onClick={() => adjustZoneField(z, 'acceptedPoints', 1)}
                          className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className="font-bold">{z.teams}</span> فرق · <span className="text-slate-500">{z.totalTechs} فني</span>
                    </td>
                    <td className="py-3 px-2 text-center font-mono">
                      {z.dailyRatePerTeam}/يوم ({z.plannedWorkDays}ي)
                    </td>
                    <td className="py-3 px-2 max-w-xs">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">{z.constraint}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{z.technicalFeature}</div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setEditingZone(z)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                          title="تعديل بيانات الموقع والفرق"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`حذف الموقع "${z.name}"؟`)) {
                              onMutate((s) => ({ ...s, zones: s.zones.filter((zn) => zn.id !== z.id) }));
                            }
                          }}
                          className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
                          title="حذف الموقع"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                <td className="py-3 px-2">الإجمالي ({state.zones.length} موقعًا)</td>
                <td className="py-3 px-2 text-center font-mono">{totals.totalPts.toLocaleString('en-US')}</td>
                <td className="py-3 px-2 text-center font-mono text-emerald-700 dark:text-emerald-400">
                  {totals.surveyed.toLocaleString('en-US')}
                </td>
                <td className="py-3 px-2 text-center font-mono">{totals.ready}</td>
                <td className="py-3 px-2 text-center font-mono text-sky-700 dark:text-sky-400">{totals.installed}</td>
                <td className="py-3 px-2 text-center font-mono text-emerald-700 dark:text-emerald-400">{totals.accepted}</td>
                <td className="py-3 px-2 text-center">
                  {totals.teams} فريق / {totals.techs} فني
                </td>
                <td className="py-3 px-2 text-center font-mono">30 يوم (توازي)</td>
                <td className="py-3 px-2 text-[11px] font-normal text-slate-500" colSpan={2}>
                  اضغط (✎) لتعديل الأعداد الإجمالية أو الفرق أو خصائص أي موقع
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Sub-tab 2: Demo Sites */}
      {subTab === 'demos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {demoPoints.map((pt) => {
            const done = pt.stage === 'accepted' || pt.stage === 'installed' || pt.stage === 'operational';
            return (
              <div
                key={pt.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-slate-900 shadow-sm ${
                  done ? 'border-emerald-200 dark:border-emerald-800' : 'border-amber-300 dark:border-amber-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">{pt.code}</span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{pt.name}</h4>
                  </div>
                  <div className="flex items-center gap-1">
                    <StatusBadge status={done ? 'done' : 'at_risk'} label={done ? 'مركّب ومعتمد' : 'قيد الاستكمال'} />
                    <button
                      onClick={() => setEditingPoint(pt)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                      title="تعديل"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-2">
                    <div className="text-slate-400 text-[10px]">قارئ RFID</div>
                    <div className="font-mono font-semibold truncate">{pt.readerSerial || '—'}</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-2">
                    <div className="text-slate-400 text-[10px]">كاميرا AI</div>
                    <div className="font-mono font-semibold truncate">{pt.cameraSerial || '—'}</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-2">
                    <div className="text-slate-400 text-[10px]">دقة قراءة RFID</div>
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">
                      {pt.rfidAccuracy ? `${pt.rfidAccuracy}%` : 'بانتظار الاختبار'}
                    </div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-2">
                    <div className="text-slate-400 text-[10px]">دقة عد الكاميرا</div>
                    <div className="font-bold text-sky-700 dark:text-sky-400">
                      {pt.aiCountAccuracy ? `${pt.aiCountAccuracy}%` : 'بانتظار الاختبار'}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{pt.notes}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">المشرف: {pt.supervisor}</span>
                  <button
                    onClick={() => onOpenInMobileApp(pt.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    فتح في وضع الفني
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 3: Coded Points Registry */}
      {subTab === 'points' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالكود أو الاسم أو السيريال أو الفريق..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="all">كل المواقع ({state.zones.length})</option>
              {state.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">رمز النقطة</th>
                  <th className="py-2.5 px-2">الاسم والموقع</th>
                  <th className="py-2.5 px-2">المرحلة الحالية</th>
                  <th className="py-2.5 px-2">قائمة الفحص</th>
                  <th className="py-2.5 px-2">سيريال القارئ / الراوتر</th>
                  <th className="py-2.5 px-2">الفريق / المشرف</th>
                  <th className="py-2.5 px-2 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredPoints.map((pt) => {
                  const zone = state.zones.find((z) => z.id === pt.zoneId);
                  const checks = Object.values(pt.checklist).filter(Boolean).length;
                  return (
                    <tr key={pt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {pt.code}
                        {pt.isDemo && (
                          <span className="mr-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                            DEMO
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-bold text-slate-900 dark:text-white">{pt.name}</div>
                        <div className="text-[11px] text-slate-500">{zone?.name}</div>
                      </td>
                      <td className="py-3 px-2">
                        <StatusBadge
                          status={
                            pt.stage === 'accepted' || pt.stage === 'operational'
                              ? 'done'
                              : pt.stage === 'installed' || pt.stage === 'batch_released'
                              ? 'in_progress'
                              : 'pending'
                          }
                          label={STAGE_LABELS[pt.stage]}
                        />
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1.5">
                          <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="font-mono font-bold">{checks}/8</span>
                        </div>
                      </td>
                      <td className="py-3 px-2 font-mono text-[11px]">
                        <div>R: {pt.readerSerial || '—'}</div>
                        <div className="text-slate-400">Net: {pt.routerSerial || '—'}</div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium">{pt.assignedTeam}</div>
                        <div className="text-[11px] text-slate-500">{pt.supervisor}</div>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onOpenInMobileApp(pt.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 font-semibold"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            للفني
                          </button>
                          <button
                            onClick={() => setEditingPoint(pt)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                            title="تعديل"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`حذف النقطة "${pt.code}"؟`)) {
                                onMutate((s) => ({ ...s, points: s.points.filter((p) => p.id !== pt.id) }));
                              }
                            }}
                            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
                            title="حذف"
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
      )}

      {/* Sub-tab 4: Dismantling */}
      {subTab === 'dismantle' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-l from-slate-900 to-emerald-950 text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-gold-400 font-semibold flex items-center gap-1.5">
                <PackageOpen className="w-4 h-4" />
                ما بعد الموسم · بدء الفك ثالث أيام العيد (18/20 مايو 2027) حتى إقفال المشروع (1 يوليو 2027)
              </div>
              <h3 className="text-lg font-bold mt-1">
                45 يومًا للفك والجرد والمطابقة وإعادة التخزين (بمحاضر رسمية وتقرير ختامي)
              </h3>
            </div>
            <div className="flex gap-3 shrink-0">
              <div className="bg-white/10 rounded-xl px-4 py-2.5 text-center">
                <div className="text-xl font-bold text-amber-300">{totals.dismantleTarget.toLocaleString('en-US')}</div>
                <div className="text-[11px] text-slate-200">نقطة تُفك وتُسترد</div>
              </div>
              <div className="bg-white/10 rounded-xl px-4 py-2.5 text-center">
                <div className="text-xl font-bold text-emerald-300">{totals.permanentPts}</div>
                <div className="text-[11px] text-slate-200">نقطة دائمة لا تُفك</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-900 p-5 shadow-sm">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <Wrench className="w-4 h-4 text-amber-600" />
                مواقع تُفك تجهيزاتها بعد مغادرة الحجاج ({totals.dismantleTarget.toLocaleString('en-US')} نقطة)
              </h4>
              <div className="space-y-3">
                {state.zones
                  .filter((z) => z.dismantleAfterSeason)
                  .map((z) => {
                    const pct = Math.round((z.dismantledPoints / Math.max(1, z.totalPoints)) * 100);
                    return (
                      <div key={z.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-bold text-slate-900 dark:text-white">{z.name}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => adjustZoneField(z, 'dismantledPoints', -10)}
                              className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-bold"
                            >
                              -
                            </button>
                            <span className="font-mono font-bold">
                              {z.dismantledPoints} / {z.totalPoints} ({pct}%)
                            </span>
                            <button
                              onClick={() => adjustZoneField(z, 'dismantledPoints', 10)}
                              className="w-5 h-5 rounded bg-amber-600 text-white font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <ProgressBar value={pct} colorClass="bg-amber-500" />
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900 p-5 shadow-sm">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                مواقع دائمة لا تُفك وتُوثّق بمحاضر إقفال ({totals.permanentPts} نقطة)
              </h4>
              <div className="space-y-2.5">
                {state.zones
                  .filter((z) => !z.dismantleAfterSeason)
                  .map((z) => (
                    <div
                      key={z.id}
                      className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{z.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{z.technicalFeature}</div>
                      </div>
                      <span className="font-mono font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 shrink-0">
                        {z.totalPoints} نقطة
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <RecordEditorModal
        open={addingZone || Boolean(editingZone)}
        title={editingZone ? `تعديل موقع: ${editingZone.name}` : 'إضافة موقع ميداني جديد'}
        fields={ZONE_FIELDS}
        initialValues={
          editingZone
            ? { ...editingZone }
            : {
                name: '',
                enName: '',
                category: 'camps',
                kitType: 'camp_4port',
                totalPoints: 50,
                surveyedPoints: 0,
                siteReadyPoints: 0,
                kitReleasedPoints: 0,
                installedPoints: 0,
                acceptedPoints: 0,
                dismantledPoints: 0,
                teams: 1,
                techsPerTeam: 4,
                totalTechs: 4,
                dailyRatePerTeam: 2,
                plannedWorkDays: 25,
                lat: 21.41,
                lng: 39.89,
                dismantleAfterSeason: true,
                reuse1447Eligible: false,
                constraint: '',
                technicalFeature: '',
              }
        }
        onClose={() => {
          setAddingZone(false);
          setEditingZone(null);
        }}
        onSave={(vals) => {
          if (editingZone) {
            onMutate((s) => ({
              ...s,
              zones: s.zones.map((z) => (z.id === editingZone.id ? ({ ...z, ...vals } as SiteZone) : z)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              zones: [
                ...s.zones,
                {
                  id: `zone-${Date.now()}`,
                  mapX: 50,
                  mapY: 50,
                  ...(vals as Omit<SiteZone, 'id' | 'mapX' | 'mapY'>),
                },
              ],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addingPoint || Boolean(editingPoint)}
        title={editingPoint ? `تعديل النقطة: ${editingPoint.code}` : 'إضافة نقطة ميدانية مُرمّزة'}
        fields={pointFields}
        initialValues={
          editingPoint
            ? { ...editingPoint }
            : {
                code: '',
                zoneId: state.zones[0]?.id ?? 'mina-camps',
                name: '',
                stage: 'surveyed',
                assignedTeam: 'فريق مكة الميداني (أ)',
                supervisor: 'مصطفى مجدي',
                serviceCompany: 'بانتظار التخصيص',
                readerSerial: '',
                cameraSerial: '',
                routerSerial: '',
                simNumber: '',
                gpsLat: 21.4133,
                gpsLng: 39.8933,
                isDemo: false,
                notes: '',
              }
        }
        onClose={() => {
          setAddingPoint(false);
          setEditingPoint(null);
        }}
        onSave={(vals) => {
          if (editingPoint) {
            onMutate((s) => ({
              ...s,
              points: s.points.map((p) =>
                p.id === editingPoint.id
                  ? ({ ...p, ...vals, updatedAt: new Date().toISOString() } as FieldPoint)
                  : p
              ),
            }));
          } else {
            const created: FieldPoint = {
              id: `pt-${Date.now()}`,
              switchSerial: '',
              solarKitSerial: '',
              ledSerial: '',
              rfidAccuracy: null,
              aiCountAccuracy: null,
              checklist: {
                permitApproved: false,
                frameHandoverSigned: false,
                powerOrSolarReady: false,
                readerMounted: false,
                cameraCalibrated: false,
                networkConnected: false,
                nusukPlatformVerified: false,
                serviceCompanyHandover: false,
              },
              updatedAt: new Date().toISOString(),
              updatedBy: String(vals.supervisor || 'مدير المشروع'),
              ...(vals as Omit<
                FieldPoint,
                | 'id'
                | 'switchSerial'
                | 'solarKitSerial'
                | 'ledSerial'
                | 'rfidAccuracy'
                | 'aiCountAccuracy'
                | 'checklist'
                | 'updatedAt'
                | 'updatedBy'
              >),
            };
            onMutate((s) => ({ ...s, points: [created, ...s.points] }));
          }
        }}
      />
    </div>
  );
};
