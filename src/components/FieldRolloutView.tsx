import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  PackageOpen,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  Upload,
  Users,
  Wrench,
} from 'lucide-react';
import { FieldPoint, PointStage, ProjectState, SiteZone } from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';
import { parsePointsSpreadsheet } from '../utils/exporters';

interface Props {
  state: ProjectState;
  onUpdateZone: (id: string, patch: Partial<SiteZone>) => void;
  onAddPoint: (pt: FieldPoint) => void;
  onImportPoints: (pts: FieldPoint[]) => void;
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

export const FieldRolloutView: React.FC<Props> = ({
  state,
  onUpdateZone,
  onAddPoint,
  onImportPoints,
  onOpenInMobileApp,
}) => {
  const [subTab, setSubTab] = useState<'zones' | 'demos' | 'points' | 'dismantle'>('zones');
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newZoneId, setNewZoneId] = useState('mina-camps');
  const [newTeam, setNewTeam] = useState('فريق مكة الميداني (أ)');
  const [newSupervisor, setNewSupervisor] = useState('مصطفى مجدي');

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
    const dismantleDone = state.zones
      .filter((z) => z.dismantleAfterSeason)
      .reduce((s, z) => s + z.dismantledPoints, 0);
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
      dismantleDone,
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
      onImportPoints(parsed);
      setImportNotice(`تم استيراد ${parsed.length} نقطة مُرمّزة بنجاح من الملف ${file.name}`);
      setSubTab('points');
    } catch {
      setImportNotice('تعذر قراءة الملف — تأكد أنه ملف Excel (.xlsx) أو CSV سليم.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreatePoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    const zone = state.zones.find((z) => z.id === newZoneId);
    const pt: FieldPoint = {
      id: `pt-${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      zoneId: newZoneId,
      name: newName.trim(),
      isDemo: false,
      stage: 'surveyed',
      assignedTeam: newTeam,
      supervisor: newSupervisor,
      serviceCompany: 'بانتظار التخصيص',
      gpsLat: zone?.lat ?? 21.4133,
      gpsLng: zone?.lng ?? 39.8933,
      readerSerial: '',
      cameraSerial: '',
      routerSerial: '',
      switchSerial: '',
      simNumber: '',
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
      notes: '',
      updatedAt: new Date().toISOString(),
      updatedBy: newSupervisor,
    };
    onAddPoint(pt);
    setNewCode('');
    setNewName('');
    setShowAddModal(false);
    setSubTab('points');
  };

  const adjustZoneField = (
    z: SiteZone,
    field: 'siteReadyPoints' | 'kitReleasedPoints' | 'installedPoints' | 'acceptedPoints' | 'dismantledPoints',
    delta: number
  ) => {
    const next = Math.max(0, Math.min(z.totalPoints, z[field] + delta));
    onUpdateZone(z.id, { [field]: next });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="النشر الميداني والمواقع الـ 11 والفرق الـ 40 (Sitetracker Rollout Engine)"
        subtitle="مسار التنفيذ القياسي من 4 خطوات: جاهزية المستودع ← جاهزية الموقع ← إطلاق الدفعة ← التركيب والاختبار والاعتماد"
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
              onClick={() => setShowAddModal(true)}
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
          <div
            key={item.step}
            className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-sm ${item.color}`}
          >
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
          { id: 'zones', label: `المواقع الـ 11 والفرق (${totals.teams} فريق / ${totals.techs} فني)` },
          { id: 'demos', label: `حالة الديموهات الخمسة (${demoPoints.filter((d) => d.stage === 'accepted' || d.stage === 'installed').length}/5)` },
          { id: 'points', label: `سجل النقاط المُرمّزة (${state.points.length})` },
          { id: 'dismantle', label: `الفك والاسترداد ما بعد الموسم (${totals.dismantleTarget.toLocaleString('en-US')} يُفك / ${totals.permanentPts} دائم)` },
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

      {/* Sub-tab 1: 11 Zones Matrix */}
      {subTab === 'zones' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm overflow-x-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              أطول مسار تركيب: <strong>30 يوم عمل</strong> بالفرق الـ 40 بالتوازي (المتاح 90 يوم عمل = هامش 60 يومًا). ممرات منى لا تعتمد على التخصيص وتُقدّم مبكرًا.
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              استخدم (+ / -) لتحديث الإنجاز الميداني اليومي لكل موقع مباشرة
            </span>
          </div>
          <table className="w-full text-right text-xs min-w-[1000px]">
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
                <th className="py-2.5 px-2 text-center">أيام العمل</th>
                <th className="py-2.5 px-2">القيد والخاصية الفنية</th>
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
                            إعادة 1447هـ
                          </span>
                        )}
                      </div>
                      <div className="mt-1 w-32">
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
                          className="w-5 h-5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 hover:bg-amber-200 font-bold"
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
                          className="w-5 h-5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 hover:bg-sky-200 font-bold"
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
                          className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-200 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className="font-bold">{z.teams}</span> فرق ·{' '}
                      <span className="text-slate-500">{z.totalTechs} فني</span>
                    </td>
                    <td className="py-3 px-2 text-center font-mono">{z.dailyRatePerTeam} نقطة/فريق</td>
                    <td className="py-3 px-2 text-center font-mono font-semibold">{z.plannedWorkDays} يوم</td>
                    <td className="py-3 px-2 max-w-xs">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">{z.constraint}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{z.technicalFeature}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                <td className="py-3 px-2">الإجمالي (11 موقعًا)</td>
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
                <td className="py-3 px-2 text-center">—</td>
                <td className="py-3 px-2 text-center font-mono">30 يوم (توازي)</td>
                <td className="py-3 px-2 text-[11px] font-normal text-slate-500">
                  التنسيق نشط مع الوزارة وبدء التواصل مع كدانة
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Sub-tab 2: 5 Demo Sites */}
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
                  <StatusBadge status={done ? 'done' : 'at_risk'} label={done ? 'مركّب ومعتمد' : 'الديمو المتبقي'} />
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
                    تحديث في وضع الفني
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
                placeholder="ابحث بالكود (مثل DEMO-MN-CMP-01) أو الاسم أو السيريال أو الفريق..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="all">كل المواقع الـ 11</option>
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
                  <th className="py-2.5 px-2 text-center">إجراء</th>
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
                        <button
                          onClick={() => onOpenInMobileApp(pt.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 font-semibold"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          فتح للفني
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

      {/* Sub-tab 4: Post-Hajj Dismantling & Reverse Logistics */}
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
              <p className="text-xs text-slate-300 mt-1">
                في حال تأخر إتاحة الفك من إدارة الحشود وكدانة، تُرحّل كامل مدة الفك بنفس عدد الأيام تلقائيًا.
              </p>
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
            {/* Dismantle Sites */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-900 p-5 shadow-sm">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <Wrench className="w-4 h-4 text-amber-600" />
                مواقع تُفك تجهيزاتها بعد مغادرة الحجاج (4 مواقع — {totals.dismantleTarget.toLocaleString('en-US')} نقطة)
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

            {/* Permanent Sites */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900 p-5 shadow-sm">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                مواقع دائمة لا تُفك وتُوثّق بمحاضر إقفال (7 مواقع — {totals.permanentPts} نقطة)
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
                        {z.totalPoints} نقطة دائمة
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Coded Point Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePoint}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                تسجيل نقطة ميدانية مُرمّزة جديدة
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">رمز النقطة (Code)</label>
                <input
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="مثال: MN-CMP-045-B"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">وصف النقطة</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="مثال: مخيم 45 منى — البوابة الشمالية"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">الموقع</label>
                <select
                  value={newZoneId}
                  onChange={(e) => setNewZoneId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {state.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">الفريق الميداني</label>
                  <input
                    value={newTeam}
                    onChange={(e) => setNewTeam(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">المشرف</label>
                  <input
                    value={newSupervisor}
                    onChange={(e) => setNewSupervisor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                حفظ النقطة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
