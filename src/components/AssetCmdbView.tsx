import React, { useMemo, useState } from 'react';
import { AlertTriangle, Cpu, Edit3, Plus, Recycle, Search, Tag, Trash2 } from 'lucide-react';
import { AssetItem, AssetStatus, ProjectState } from '../types';
import { CollapsibleCard, KpiCard, SectionHeader } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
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

const ASSET_FIELDS: EditorField[] = [
  { key: 'serialNumber', label: 'الرقم التسلسلي (Serial Number)', type: 'text', required: true, dir: 'ltr' },
  {
    key: 'category',
    label: 'الفئة',
    type: 'select',
    options: CATEGORIES.map((c) => ({ value: c, label: c })),
  },
  { key: 'model', label: 'الموديل والمواصفة', type: 'text', required: true },
  { key: 'batchRef', label: 'الدفعة / المصدر', type: 'text', required: true },
  {
    key: 'status',
    label: 'حالة الأصل',
    type: 'select',
    options: (Object.keys(ASSET_STATUS_LABELS) as AssetStatus[]).map((st) => ({
      value: st,
      label: ASSET_STATUS_LABELS[st],
    })),
  },
  { key: 'assignedPointCode', label: 'رمز النقطة المرتبطة', type: 'text', dir: 'ltr' },
  { key: 'simOrMac', label: 'رقم الشريحة SIM / MAC / IP', type: 'text', dir: 'ltr' },
  { key: 'lastCheckedAt', label: 'تاريخ آخر فحص', type: 'date' },
  { key: 'reusedFrom1447H', label: 'عتاد مُعاد استخدامه من موسم 1447هـ', type: 'checkbox', colSpan: 2 },
  { key: 'notes', label: 'ملاحظات الأصل', type: 'textarea' },
];

export const AssetCmdbView: React.FC<Props> = ({ state, onMutate, onRaiseTicketFromAsset }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [onlyReused, setOnlyReused] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AssetItem | null>(null);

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

  const counts = useMemo(
    () => ({
      total: state.assets.length,
      active: state.assets.filter((a) => a.status === 'installed_active').length,
      reused: state.assets.filter((a) => a.reusedFrom1447H).length,
      faulty: state.assets.filter((a) => a.status === 'faulty_rma').length,
    }),
    [state.assets]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="سجل الأصول التقنية بالأرقام التسلسلية (CMDB Asset Registry)"
        subtitle="إضافة وتعديل وحذف وتتبع كامل لكل قارئ، كاميرا، راوتر، شريحة SIM، ومنظومة شمسية"
        actions={
          <button
            onClick={() => setAdding(true)}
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

      <CollapsibleCard
        title="جدول الأصول المسجلة بالأرقام التسلسلية"
        subtitle="قابل للبحث، التصفية، التكبير ملء الشاشة، والتعديل المباشر"
        badge={`${filtered.length} أصل`}
        icon={<Cpu className="w-5 h-5" />}
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالرقم التسلسلي (Serial) أو MAC/SIM أو رمز النقطة..."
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
            <table className="w-full text-right text-xs min-w-[920px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">الرقم التسلسلي (Serial)</th>
                  <th className="py-2.5 px-2">الفئة والموديل</th>
                  <th className="py-2.5 px-2">الدفعة / المصدر</th>
                  <th className="py-2.5 px-2">النقطة المرتبطة</th>
                  <th className="py-2.5 px-2">SIM / MAC / IP</th>
                  <th className="py-2.5 px-2">الحالة</th>
                  <th className="py-2.5 px-2 text-center">إجراءات</th>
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
                        onChange={(e) =>
                          onMutate((s) => ({
                            ...s,
                            assets: s.assets.map((x) =>
                              x.id === a.id ? { ...x, status: e.target.value as AssetStatus } : x
                            ),
                          }))
                        }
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
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onRaiseTicketFromAsset(a)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold text-[11px]"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          بلاغ SLA
                        </button>
                        <button onClick={() => setEditing(a)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`حذف الأصل "${a.serialNumber}"؟`)) {
                              onMutate((s) => ({ ...s, assets: s.assets.filter((x) => x.id !== a.id) }));
                            }
                          }}
                          className="p-1 rounded hover:bg-rose-100 text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CollapsibleCard>

      <RecordEditorModal
        open={adding || Boolean(editing)}
        title={editing ? `تعديل الأصل: ${editing.serialNumber}` : 'تسجيل أصل تقني جديد في CMDB'}
        fields={ASSET_FIELDS}
        initialValues={
          editing
            ? { ...editing }
            : {
                serialNumber: '',
                category: 'RFID Reader 4-Port',
                model: 'Seiko SRSRU8-15 (Impinj E710)',
                batchRef: 'الدفعة 01 (Seiko)',
                status: 'warehouse_new',
                assignedPointCode: '',
                simOrMac: '',
                lastCheckedAt: new Date().toISOString().slice(0, 10),
                reusedFrom1447H: false,
                notes: '',
              }
        }
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSave={(vals) => {
          if (editing) {
            onMutate((s) => ({
              ...s,
              assets: s.assets.map((x) => (x.id === editing.id ? ({ ...x, ...vals } as AssetItem) : x)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              assets: [
                {
                  id: `ast-${Date.now()}`,
                  ...(vals as Omit<AssetItem, 'id'>),
                  serialNumber: String(vals.serialNumber).toUpperCase(),
                },
                ...s.assets,
              ],
            }));
          }
        }}
      />
    </div>
  );
};
