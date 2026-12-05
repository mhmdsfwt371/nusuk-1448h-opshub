import React, { useMemo, useState } from 'react';
import { AlertTriangle, Cpu, Plus, Recycle, Search, Tag } from 'lucide-react';
import { AssetItem, AssetStatus, ProjectState } from '../types';
import { KpiCard, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  onAddAsset: (asset: AssetItem) => void;
  onUpdateAsset: (id: string, patch: Partial<AssetItem>) => void;
  onRaiseTicketFromAsset: (asset: AssetItem) => void;
}

const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  warehouse_new: 'مستودع (جديد)',
  reused_1447h: 'مستودع (معاد من 1447هـ)',
  pre_configured: 'مهيأ ومبرمج بالمستودع',
  dispatched_field: 'مسلّم لفريق ميداني',
  installed_active: 'مركّب ويعمل بالموقع',
  faulty_rma: 'عطلان / صيانة RMA',
  returned_post_hajj: 'مسترد بعد الموسم',
};

const CATEGORIES: AssetItem['category'][] = [
  'RFID Reader 4-Port',
  'RFID Reader 8-Port',
  'AI Counting Camera',
  'Industrial Router UR32',
  'PoE Switch',
  'LoRaWAN Gateway',
  'Temp/Humidity Sensor',
  'Solar Kit 400W',
  'LED Detection Screen',
];

export const AssetCmdbView: React.FC<Props> = ({
  state,
  onAddAsset,
  onUpdateAsset,
  onRaiseTicketFromAsset,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [onlyReused, setOnlyReused] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [serial, setSerial] = useState('');
  const [category, setCategory] = useState<AssetItem['category']>('RFID Reader 4-Port');
  const [model, setModel] = useState('Seiko SRSRU8-15 (Impinj E710)');
  const [batchRef, setBatchRef] = useState('الدفعة 01 (Seiko)');
  const [reused, setReused] = useState(false);
  const [simOrMac, setSimOrMac] = useState('');
  const [pointCode, setPointCode] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (onlyReused && !a.reusedFrom1447H) return false;
      if (!q) return true;
      return (
        a.serialNumber.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.assignedPointCode.toLowerCase().includes(q) ||
        a.simOrMac.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [state.assets, search, statusFilter, onlyReused]);

  const counts = useMemo(() => {
    return {
      total: state.assets.length,
      active: state.assets.filter((a) => a.status === 'installed_active').length,
      reused: state.assets.filter((a) => a.reusedFrom1447H).length,
      faulty: state.assets.filter((a) => a.status === 'faulty_rma').length,
    };
  }, [state.assets]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serial.trim()) return;
    onAddAsset({
      id: `ast-${Date.now()}`,
      serialNumber: serial.trim().toUpperCase(),
      category,
      model: model.trim() || category,
      batchRef: batchRef.trim() || 'مخزون 1448هـ',
      status: reused ? 'reused_1447h' : 'warehouse_new',
      reusedFrom1447H: reused,
      assignedPointCode: pointCode.trim().toUpperCase(),
      simOrMac: simOrMac.trim(),
      lastCheckedAt: new Date().toISOString().slice(0, 10),
      notes: 'مسجل عبر وحدة CMDB',
    });
    setSerial('');
    setSimOrMac('');
    setPointCode('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="سجل الأصول التقنية بالأرقام التسلسلية (CMDB Asset Registry)"
        subtitle="بديل ServiceNow CMDB — تتبع كل قارئ، كاميرا، راوتر، شريحة SIM، ومنظومة شمسية من المستودع حتى الفك والاسترداد"
        actions={
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            تسجيل أصل / سيريال جديد
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="الأصول المسجلة بـ CMDB" value={counts.total} subtext="مرتبطة تلقائيًا بتطبيق الفني" icon={<Cpu className="w-5 h-5" />} accent="emerald" />
        <KpiCard title="أصول مركّبة وتعمل بالميدان" value={counts.active} subtext="متصلة بنقاط مُرمّزة" icon={<Tag className="w-5 h-5" />} accent="sky" />
        <KpiCard title="عتاد مُعاد استخدامه من 1447هـ" value={counts.reused} subtext="أولوية مخيمات وممرات منى" icon={<Recycle className="w-5 h-5" />} accent="gold" />
        <KpiCard title="أجهزة عطلانة / RMA" value={counts.faulty} subtext="تتطلب استبدال فوري" icon={<AlertTriangle className="w-5 h-5" />} accent={counts.faulty > 0 ? 'rose' : 'slate'} />
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالرقم التسلسلي (Serial) أو MAC/SIM أو رمز النقطة أو الموديل..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="all">كل الحالات</option>
            {(Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map((st) => (
              <option key={st} value={st}>
                {ASSET_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
          <button
            onClick={() => setOnlyReused((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
              onlyReused
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            إعادة استخدام 1447هـ فقط
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-2">الرقم التسلسلي (Serial)</th>
                <th className="py-2.5 px-2">الفئة والموديل</th>
                <th className="py-2.5 px-2">الدفعة / المصدر</th>
                <th className="py-2.5 px-2">النقطة المرتبطة</th>
                <th className="py-2.5 px-2">SIM / MAC / IP</th>
                <th className="py-2.5 px-2">تغيير الحالة</th>
                <th className="py-2.5 px-2 text-center">بلاغ صيانة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {a.serialNumber}
                    {a.reusedFrom1447H && (
                      <span className="mr-1.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px]">
                        1447هـ
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    <div className="font-bold text-slate-900 dark:text-white">{a.category}</div>
                    <div className="text-[11px] text-slate-500">{a.model}</div>
                  </td>
                  <td className="py-3 px-2 text-slate-600 dark:text-slate-300">{a.batchRef}</td>
                  <td className="py-3 px-2 font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {a.assignedPointCode || '— (بالمستودع)'}
                  </td>
                  <td className="py-3 px-2 font-mono text-[11px] text-slate-500">{a.simOrMac || '—'}</td>
                  <td className="py-3 px-2">
                    <select
                      value={a.status}
                      onChange={(e) => onUpdateAsset(a.id, { status: e.target.value as AssetStatus })}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold"
                    >
                      {(Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {ASSET_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <button
                      onClick={() => onRaiseTicketFromAsset(a)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold text-[11px]"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      فتح بلاغ SLA
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Asset Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-5 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">تسجيل أصل تقني جديد في CMDB</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 font-bold">
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">الرقم التسلسلي (Serial Number)</label>
                <input
                  required
                  value={serial}
                  onChange={(e) => setSerial(e.target.value)}
                  placeholder="مثال: SK-4P-1448-0450"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">الفئة</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssetItem['category'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">الموديل</label>
                <input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">الدفعة / المصدر</label>
                  <input
                    value={batchRef}
                    onChange={(e) => setBatchRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">رمز النقطة (اختياري)</label>
                  <input
                    value={pointCode}
                    onChange={(e) => setPointCode(e.target.value)}
                    placeholder="MN-CMP-018-A"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">MAC / IP / SIM</label>
                <input
                  value={simOrMac}
                  onChange={(e) => setSimOrMac(e.target.value)}
                  placeholder="SIM STC-IOT-... أو MAC..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={reused}
                  onChange={(e) => setReused(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>أصل مُعاد استخدامه من موسم 1447هـ (أولوية منى)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
              >
                تسجيل الأصل
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
