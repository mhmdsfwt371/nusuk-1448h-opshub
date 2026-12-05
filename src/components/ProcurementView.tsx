import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Boxes,
  Camera,
  CheckCircle2,
  Edit3,
  PackageCheck,
  Plus,
  ShoppingCart,
  Sun,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  CameraModelRef,
  LocalQuoteItem,
  MilesightLot,
  ProcurementPackage,
  ProjectState,
  SeikoBatch,
} from '../types';
import { CollapsibleCard, ProgressBar, SectionHeader, StatusBadge } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

const SEIKO_ACCESSORIES = [
  { name: 'كابل 3D-FB بطول 5 متر', total: '3,700' },
  { name: 'موصل N-J Male Connector', total: '6,000' },
  { name: 'موصل SMA-J Male Connector', total: '4,000' },
  { name: 'وصلة مرنة Flexible Pigtail 10cm', total: '1,850' },
  { name: 'بكرة كابل 5D-FB بطول 200 متر', total: '100' },
];

const PACKAGE_FIELDS: EditorField[] = [
  { key: 'name', label: 'اسم حزمة المشتريات', type: 'text', required: true },
  { key: 'vendor', label: 'المورد / المصنّع', type: 'text', required: true },
  { key: 'scopeSummary', label: 'ملخص الكميات والنطاق', type: 'textarea', required: true },
  { key: 'currentDecision', label: 'القرار الحالي', type: 'text', required: true },
  { key: 'advancePaidPct', label: 'نسبة الدفعة المقدمة المدفوعة %', type: 'number' },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'validated', label: 'معتمد فنيًا' },
      { value: 'partial_paid', label: 'دفعة مقدمة جزئية' },
      { value: 'pending_dates', label: 'بانتظار مواعيد المورد' },
      { value: 'trial_only', label: 'تجربة (خارج الاعتمادية)' },
      { value: 'quote_only', label: 'عرض سعر فقط' },
    ],
  },
  { key: 'onCriticalPath', label: 'ضمن المسار الحرج للمشروع', type: 'checkbox' },
  { key: 'openAction', label: 'الإجراء المفتوح المطلوب إغلاقه', type: 'textarea', required: true },
];

const SEIKO_FIELDS: EditorField[] = [
  { key: 'batchNo', label: 'اسم / رقم الدفعة', type: 'text', required: true },
  { key: 'sharePct', label: 'نسبة الدفعة %', type: 'number', required: true },
  { key: 'dispatchDate', label: 'تاريخ الشحن من المصنع', type: 'date', required: true },
  { key: 'arrivalWindow', label: 'نافذة الوصول للمستودع', type: 'text', required: true },
  { key: 'readers4Port', label: 'عدد قارئات 4-Port', type: 'number', required: true },
  { key: 'readers8Port', label: 'عدد قارئات 8-Port', type: 'number', required: true },
  { key: 'antennasA9', label: 'عدد هوائيات A9 (9dBi)', type: 'number', required: true },
  { key: 'antennasA12', label: 'عدد هوائيات A12 (12dBi)', type: 'number', required: true },
  { key: 'receivedQty4Port', label: 'المستلم فعليًا (4-Port)', type: 'number' },
  { key: 'receivedQty8Port', label: 'المستلم فعليًا (8-Port)', type: 'number' },
  {
    key: 'status',
    label: 'حالة الدفعة',
    type: 'select',
    options: [
      { value: 'pending_po', label: 'بانتظار تفعيل PO' },
      { value: 'ordered', label: 'تم التعميد' },
      { value: 'in_production', label: 'قيد التصنيع' },
      { value: 'in_transit', label: 'في الشحن' },
      { value: 'received', label: 'تم الاستلام بالمستودع' },
    ],
  },
];

const IOT_FIELDS: EditorField[] = [
  { key: 'lotName', label: 'اسم الدفعة (IoT)', type: 'text', required: true },
  { key: 'dispatchDate', label: 'تاريخ الشحن', type: 'date', required: true },
  { key: 'arrivalDate', label: 'تاريخ الوصول', type: 'date', required: true },
  { key: 'gateways', label: 'عدد بوابات LoRaWAN', type: 'number', required: true },
  { key: 'sensors', label: 'عدد حساسات الحرارة والرطوبة', type: 'number', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'firmware_pending', label: 'بانتظار تأكيد Firmware' },
      { value: 'in_production', label: 'قيد التصنيع' },
      { value: 'in_transit', label: 'في الشحن' },
      { value: 'received', label: 'تم الاستلام' },
    ],
  },
  { key: 'blockerNote', label: 'ملاحظة / عائق التوريد', type: 'textarea' },
];

const LOCAL_FIELDS: EditorField[] = [
  { key: 'item', label: 'اسم البند المحلي', type: 'text', required: true },
  { key: 'qty', label: 'الكمية', type: 'number', required: true },
  { key: 'unit', label: 'الوحدة', type: 'text', required: true },
  {
    key: 'orderStatus',
    label: 'حالة الشراء',
    type: 'select',
    options: [
      { value: 'quoted_not_ordered', label: 'عرض سعر — لم يُصدر PO' },
      { value: 'po_issued', label: 'صدر أمر شراء محلي' },
      { value: 'delivered', label: 'تم التوريد للمستودع' },
    ],
  },
  { key: 'spec', label: 'المواصفات الفنية', type: 'textarea' },
];

export const ProcurementView: React.FC<Props> = ({ state, onMutate }) => {
  const [editPkg, setEditPkg] = useState<ProcurementPackage | null>(null);
  const [addPkg, setAddPkg] = useState(false);

  const [editSeiko, setEditSeiko] = useState<SeikoBatch | null>(null);
  const [addSeiko, setAddSeiko] = useState(false);

  const [editIot, setEditIot] = useState<MilesightLot | null>(null);
  const [addIot, setAddIot] = useState(false);

  const [editLocal, setEditLocal] = useState<LocalQuoteItem | null>(null);
  const [addLocal, setAddLocal] = useState(false);

  const seikoTotals = useMemo(() => {
    const r4 = state.seikoBatches.reduce((s, b) => s + b.readers4Port, 0);
    const r8 = state.seikoBatches.reduce((s, b) => s + b.readers8Port, 0);
    const a9 = state.seikoBatches.reduce((s, b) => s + b.antennasA9, 0);
    const a12 = state.seikoBatches.reduce((s, b) => s + b.antennasA12, 0);
    const rec4 = state.seikoBatches.reduce((s, b) => s + (b.status === 'received' ? b.readers4Port : b.receivedQty4Port), 0);
    const rec8 = state.seikoBatches.reduce((s, b) => s + (b.status === 'received' ? b.readers8Port : b.receivedQty8Port), 0);
    return { r4, r8, a9, a12, rec4, rec8 };
  }, [state.seikoBatches]);

  const iotTotals = useMemo(() => {
    const gw = state.milesightLots.reduce((s, l) => s + l.gateways, 0);
    const sn = state.milesightLots.reduce((s, l) => s + l.sensors, 0);
    const gwRec = state.milesightLots.filter((l) => l.status === 'received').reduce((s, l) => s + l.gateways, 0);
    const snRec = state.milesightLots.filter((l) => l.status === 'received').reduce((s, l) => s + l.sensors, 0);
    return { gw, sn, gwRec, snRec };
  }, [state.milesightLots]);

  const seikoCycle: SeikoBatch['status'][] = ['pending_po', 'ordered', 'in_production', 'in_transit', 'received'];
  const iotCycle: MilesightLot['status'][] = ['firmware_pending', 'in_production', 'in_transit', 'received'];
  const localCycle: LocalQuoteItem['orderStatus'][] = ['quoted_not_ordered', 'po_issued', 'delivered'];

  const localLabels: Record<LocalQuoteItem['orderStatus'], string> = {
    quoted_not_ordered: 'عرض سعر — لم يُصدر PO',
    po_issued: 'صدر أمر شراء محلي',
    delivered: 'تم التوريد للمستودع',
  };

  const reused1447Count = state.assets.filter((a) => a.reusedFrom1447H).length;
  const readyMinaSites = state.zones
    .filter((z) => z.id === 'mina-camps' || z.id === 'mina-corridors')
    .reduce((s, z) => s + z.siteReadyPoints, 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="المشتريات وسلاسل الإمداد والمستودع (Procurement & Supply Chain)"
        subtitle="كل الجداول قابلة للطي والتكبير والإضافة والتعديل الكامل (أوامر الشراء، الدفعات، التواريخ، والكميات)"
      />

      {/* Critical Supply Chain Blockers Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold text-rose-900 dark:text-rose-200">
              عائق فوري قبل 10 ديسمبر 2026: تأكيد Firmware مايلسايت IoT
            </div>
            <p className="text-rose-800/90 dark:text-rose-300/90 mt-1">
              أول شحنة (300 بوابة + 1,000 حساس بتاريخ 21 ديسمبر) مشروطة بتأكيد الـ Firmware قبل 10 ديسمبر. دُفعت 10% مقدمة على البوابات فقط.
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-4 flex items-start gap-3">
          <ShoppingCart className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold text-amber-900 dark:text-amber-200">
              محفّز إنتاج Seiko في 15 ديسمبر + مواعيد الكاميرات والشبكات المعلّقة
            </div>
            <p className="text-amber-800/90 dark:text-amber-300/90 mt-1">
              اعتمد 15 ديسمبر كموعد تفعيل إنتاج Seiko للدفعات الأربع، واستحصل على تواريخ كتابية لحزمة الكاميرات (1,555) وحزمة الشبكات (2,000 UR32 + 2,000 سويتش).
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible 1: Procurement Packages */}
      <CollapsibleCard
        title="حزم المشتريات الرئيسية والقرارات المفتوحة"
        subtitle="فصل الاعتماد الفني عن التعميد والشحن والدفعات المالية"
        badge={`${state.procurementPackages.length} حزم`}
        icon={<PackageCheck className="w-5 h-5" />}
        headerActions={
          <button
            onClick={() => setAddPkg(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> إضافة حزمة
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-2">الحزمة / المورد</th>
                <th className="py-2.5 px-2">النطاق المعتمد</th>
                <th className="py-2.5 px-2">القرار الحالي</th>
                <th className="py-2.5 px-2">ما زال مفتوحًا للإغلاق</th>
                <th className="py-2.5 px-2 text-center">الدفعة المقدمة</th>
                <th className="py-2.5 px-2 text-center">الحالة</th>
                <th className="py-2.5 px-2 text-center">تحكم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {state.procurementPackages.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-2">
                    <div className="font-bold text-slate-900 dark:text-white">{pkg.name}</div>
                    <div className="text-[11px] text-slate-500">{pkg.vendor}</div>
                  </td>
                  <td className="py-3 px-2 max-w-xs text-slate-700 dark:text-slate-300">{pkg.scopeSummary}</td>
                  <td className="py-3 px-2 font-medium text-slate-800 dark:text-slate-200">{pkg.currentDecision}</td>
                  <td className="py-3 px-2 text-amber-800 dark:text-amber-300 max-w-xs">{pkg.openAction}</td>
                  <td className="py-3 px-2 text-center font-mono font-bold">{pkg.advancePaidPct}%</td>
                  <td className="py-3 px-2 text-center">
                    <StatusBadge status={pkg.status} />
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setEditPkg(pkg)}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`حذف الحزمة "${pkg.name}"؟`)) {
                            onMutate((s) => ({
                              ...s,
                              procurementPackages: s.procurementPackages.filter((p) => p.id !== pkg.id),
                            }));
                          }
                        }}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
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
      </CollapsibleCard>

      {/* Collapsible 2: Seiko RFID Batches */}
      <CollapsibleCard
        title="جدول التوريد التدريجي لقارئات Seiko RFID والملحقات"
        subtitle="مدة العبور 10–15 يومًا تقويميًا · توزيع 20% / 30% / 30% / 20%"
        badge={`${seikoTotals.rec4 + seikoTotals.rec8} / ${seikoTotals.r4 + seikoTotals.r8} قارئ`}
        icon={<Truck className="w-5 h-5" />}
        headerActions={
          <button
            onClick={() => setAddSeiko(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> إضافة دفعة Seiko
          </button>
        }
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[660px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">الدفعة</th>
                  <th className="py-2.5 px-2">تاريخ الشحن</th>
                  <th className="py-2.5 px-2">وصول المستودع</th>
                  <th className="py-2.5 px-2 text-center">4-Port</th>
                  <th className="py-2.5 px-2 text-center">8-Port</th>
                  <th className="py-2.5 px-2 text-center">A9</th>
                  <th className="py-2.5 px-2 text-center">A12</th>
                  <th className="py-2.5 px-2 text-center">الحالة</th>
                  <th className="py-2.5 px-2 text-center">تحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.seikoBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-2 font-bold text-slate-900 dark:text-white">{b.batchNo}</td>
                    <td className="py-3 px-2 font-mono">{b.dispatchDate}</td>
                    <td className="py-3 px-2 font-semibold text-emerald-700 dark:text-emerald-400">{b.arrivalWindow}</td>
                    <td className="py-3 px-2 text-center font-mono font-bold">{b.readers4Port.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-center font-mono font-bold">{b.readers8Port.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-center font-mono">{b.antennasA9.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-center font-mono">{b.antennasA12.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => {
                          const next = seikoCycle[(seikoCycle.indexOf(b.status) + 1) % seikoCycle.length];
                          onMutate((s) => ({
                            ...s,
                            seikoBatches: s.seikoBatches.map((x) =>
                              x.id === b.id
                                ? {
                                    ...x,
                                    status: next,
                                    receivedQty4Port: next === 'received' ? x.readers4Port : 0,
                                    receivedQty8Port: next === 'received' ? x.readers8Port : 0,
                                  }
                                : x
                            ),
                          }));
                        }}
                        className="cursor-pointer hover:opacity-80"
                      >
                        <StatusBadge status={b.status} />
                      </button>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => setEditSeiko(b)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`حذف "${b.batchNo}"؟`)) {
                              onMutate((s) => ({
                                ...s,
                                seikoBatches: s.seikoBatches.filter((x) => x.id !== b.id),
                              }));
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
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                  <td className="py-2.5 px-2" colSpan={3}>
                    الإجمالي الكلي
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.r4.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.r8.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.a9.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.a12.toLocaleString('en-US')}</td>
                  <td className="py-2.5 px-2 text-center font-mono" colSpan={2}>
                    100%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-slate-800/40">
              <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5 mb-2.5">
                <Box className="w-4 h-4 text-emerald-600" />
                ملحقات Seiko RFID المعتمدة
              </h4>
              <div className="space-y-1.5 text-xs">
                {SEIKO_ACCESSORIES.map((acc) => (
                  <div key={acc.name} className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-700/60 last:border-0">
                    <span>{acc.name}</span>
                    <span className="font-mono font-bold">{acc.total}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-2xl p-4 shadow-md">
              <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                <Boxes className="w-4 h-4" />
                إعادة استخدام مخزون 1447هـ بمنى
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 text-center">
                <div className="bg-white/10 rounded-xl p-2">
                  <div className="text-lg font-bold font-mono text-emerald-300">{reused1447Count}</div>
                  <div className="text-[10px] text-slate-300">أصول 1447هـ بـ CMDB</div>
                </div>
                <div className="bg-white/10 rounded-xl p-2">
                  <div className="text-lg font-bold font-mono text-amber-300">{readyMinaSites}</div>
                  <div className="text-[10px] text-slate-300">موقع جاهز بمنى</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CollapsibleCard>

      {/* Collapsible 3: Milesight IoT + Local Quotes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CollapsibleCard
          title="دفعات مايلسايت (Milesight IoT)"
          subtitle={`${iotTotals.gw.toLocaleString('en-US')} بوابة + ${iotTotals.sn.toLocaleString('en-US')} حساس`}
          badge={`${iotTotals.gwRec}/${iotTotals.gw} GW`}
          headerActions={
            <button
              onClick={() => setAddIot(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> إضافة دفعة
            </button>
          }
        >
          <div className="space-y-3">
            {state.milesightLots.map((lot) => (
              <div
                key={lot.id}
                className={`p-3.5 rounded-xl border text-xs ${
                  lot.status === 'firmware_pending'
                    ? 'bg-rose-50/60 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800'
                    : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{lot.lotName}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      شحن: {lot.dispatchDate} → وصول: {lot.arrivalDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        const next = iotCycle[(iotCycle.indexOf(lot.status) + 1) % iotCycle.length];
                        onMutate((s) => ({
                          ...s,
                          milesightLots: s.milesightLots.map((l) => (l.id === lot.id ? { ...l, status: next } : l)),
                        }));
                      }}
                    >
                      <StatusBadge status={lot.status} />
                    </button>
                    <button onClick={() => setEditIot(lot)} className="p-1 rounded hover:bg-black/5">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`حذف "${lot.lotName}"؟`)) {
                          onMutate((s) => ({
                            ...s,
                            milesightLots: s.milesightLots.filter((l) => l.id !== lot.id),
                          }));
                        }
                      }}
                      className="p-1 rounded hover:bg-rose-100 text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  <div className="bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 flex justify-between">
                    <span className="text-slate-500">بوابات LoRaWAN</span>
                    <span className="font-mono font-bold">{lot.gateways.toLocaleString('en-US')}</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 flex justify-between">
                    <span className="text-slate-500">حساسات</span>
                    <span className="font-mono font-bold">{lot.sensors.toLocaleString('en-US')}</span>
                  </div>
                </div>
                {lot.blockerNote && (
                  <p className="mt-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">{lot.blockerNote}</p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3">
            <ProgressBar value={(iotTotals.snRec / Math.max(1, iotTotals.sn)) * 100} colorClass="bg-sky-600" />
          </div>
        </CollapsibleCard>

        <CollapsibleCard
          title="المشتريات المحلية والطاقة الشمسية"
          subtitle="مراوح، فلاتر، شاشات LED، ومنظومات 400W MPPT"
          badge={`${state.localQuotes.length} بنود`}
          icon={<Sun className="w-5 h-5" />}
          headerActions={
            <button
              onClick={() => setAddLocal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> إضافة بند محلي
            </button>
          }
        >
          <div className="space-y-2.5 text-xs">
            {state.localQuotes.map((lq) => (
              <div
                key={lq.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {lq.item}{' '}
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">
                      ({lq.qty.toLocaleString('en-US')} {lq.unit})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{lq.spec}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      const next = localCycle[(localCycle.indexOf(lq.orderStatus) + 1) % localCycle.length];
                      onMutate((s) => ({
                        ...s,
                        localQuotes: s.localQuotes.map((x) => (x.id === lq.id ? { ...x, orderStatus: next } : x)),
                      }));
                    }}
                  >
                    <StatusBadge
                      status={
                        lq.orderStatus === 'delivered'
                          ? 'done'
                          : lq.orderStatus === 'po_issued'
                          ? 'in_progress'
                          : 'at_risk'
                      }
                      label={localLabels[lq.orderStatus]}
                    />
                  </button>
                  <button onClick={() => setEditLocal(lq)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`حذف البند "${lq.item}"؟`)) {
                        onMutate((s) => ({ ...s, localQuotes: s.localQuotes.filter((x) => x.id !== lq.id) }));
                      }
                    }}
                    className="p-1 rounded hover:bg-rose-100 text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleCard>
      </div>

      {/* Collapsible 4: Camera Reference & Standard Kits */}
      <CollapsibleCard
        title="مرجع موديلات الكاميرات ومواصفات الأطقم القياسية (من العرض الفني)"
        subtitle="قابلة للطي والفتح السريع أثناء الاجتماعات الفنية"
        defaultOpen={false}
        icon={<Camera className="w-5 h-5" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900">
            <div className="font-bold text-indigo-900 dark:text-indigo-200 mb-2">موديلات الكاميرات (منفصلة عن جرد الوزارة)</div>
            <div className="space-y-2">
              {state.cameraModelRefs.map((cm: CameraModelRef) => (
                <div key={cm.model} className="flex justify-between border-b border-indigo-200/40 pb-1">
                  <div>
                    <div className="font-mono font-bold">{cm.model}</div>
                    <div className="text-[10px] text-slate-500">{cm.role}</div>
                  </div>
                  <span className="font-mono font-bold">{cm.earlierQty}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
            <div className="font-bold text-emerald-900 dark:text-emerald-200 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> طقم المخيم القياسي (4-Port)
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pr-4">
              <li>1× قارئ UHF (SRSRU8-15 / Impinj E710 / 4 Ports)</li>
              <li>4× هوائيات 9 dBi + كوابل 8م و10م</li>
              <li>1× كاميرا AI لعد الأشخاص (1TB SD + 120dB WDR)</li>
              <li>1× شاشة Detection LED + راوتر UR32 + سويتش PoE</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
            <div className="font-bold text-amber-900 dark:text-amber-200 mb-2 flex items-center gap-1.5">
              <Sun className="w-4 h-4" /> طقم الممر الشمسي المستقل (8-Port)
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pr-4">
              <li>1× قارئ UHF طويل المدى (8 Ports) + 4–8 هوائيات 12 dBi</li>
              <li>1× كاميرا Solar AI + تخزين محلي 1TB</li>
              <li>1× راوتر UR32 + سويتش PoE</li>
              <li>1× لوح 400W + بطارية 12V 200Ah + MPPT + مروحة وفلتر</li>
            </ul>
          </div>
        </div>
      </CollapsibleCard>

      {/* Modals */}
      <RecordEditorModal
        open={addPkg || Boolean(editPkg)}
        title={editPkg ? 'تعديل حزمة المشتريات' : 'إضافة حزمة مشتريات جديدة'}
        fields={PACKAGE_FIELDS}
        initialValues={
          editPkg
            ? { ...editPkg }
            : {
                name: '',
                vendor: '',
                scopeSummary: '',
                currentDecision: '',
                openAction: '',
                advancePaidPct: 0,
                status: 'pending_dates',
                onCriticalPath: true,
              }
        }
        onClose={() => {
          setAddPkg(false);
          setEditPkg(null);
        }}
        onSave={(vals) => {
          if (editPkg) {
            onMutate((s) => ({
              ...s,
              procurementPackages: s.procurementPackages.map((p) =>
                p.id === editPkg.id ? ({ ...p, ...vals } as ProcurementPackage) : p
              ),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              procurementPackages: [
                ...s.procurementPackages,
                { id: `pkg-${Date.now()}`, ...(vals as Omit<ProcurementPackage, 'id'>) },
              ],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addSeiko || Boolean(editSeiko)}
        title={editSeiko ? 'تعديل دفعة Seiko RFID' : 'إضافة دفعة Seiko جديدة'}
        fields={SEIKO_FIELDS}
        initialValues={
          editSeiko
            ? { ...editSeiko }
            : {
                batchNo: 'دفعة إضافية',
                sharePct: 10,
                dispatchDate: '2027-02-10',
                arrivalWindow: '20–25 فبراير 2027',
                readers4Port: 100,
                readers8Port: 20,
                antennasA9: 400,
                antennasA12: 160,
                receivedQty4Port: 0,
                receivedQty8Port: 0,
                status: 'pending_po',
              }
        }
        onClose={() => {
          setAddSeiko(false);
          setEditSeiko(null);
        }}
        onSave={(vals) => {
          if (editSeiko) {
            onMutate((s) => ({
              ...s,
              seikoBatches: s.seikoBatches.map((b) => (b.id === editSeiko.id ? ({ ...b, ...vals } as SeikoBatch) : b)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              seikoBatches: [
                ...s.seikoBatches,
                {
                  id: `sk-${Date.now()}`,
                  arrivalStart: String(vals.dispatchDate),
                  arrivalEnd: String(vals.dispatchDate),
                  ...(vals as Omit<SeikoBatch, 'id' | 'arrivalStart' | 'arrivalEnd'>),
                },
              ],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addIot || Boolean(editIot)}
        title={editIot ? 'تعديل دفعة Milesight IoT' : 'إضافة دفعة IoT جديدة'}
        fields={IOT_FIELDS}
        initialValues={
          editIot
            ? { ...editIot }
            : {
                lotName: 'دفعة جديدة — IoT',
                dispatchDate: '2027-01-30',
                arrivalDate: '2027-02-10',
                gateways: 100,
                sensors: 1000,
                status: 'in_production',
                blockerNote: '',
              }
        }
        onClose={() => {
          setAddIot(false);
          setEditIot(null);
        }}
        onSave={(vals) => {
          if (editIot) {
            onMutate((s) => ({
              ...s,
              milesightLots: s.milesightLots.map((l) => (l.id === editIot.id ? ({ ...l, ...vals } as MilesightLot) : l)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              milesightLots: [...s.milesightLots, { id: `ms-${Date.now()}`, ...(vals as Omit<MilesightLot, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addLocal || Boolean(editLocal)}
        title={editLocal ? 'تعديل بند مشتريات محلي' : 'إضافة بند مشتريات محلي'}
        fields={LOCAL_FIELDS}
        initialValues={
          editLocal
            ? { ...editLocal }
            : { item: '', qty: 100, unit: 'قطعة', orderStatus: 'quoted_not_ordered', spec: '' }
        }
        onClose={() => {
          setAddLocal(false);
          setEditLocal(null);
        }}
        onSave={(vals) => {
          if (editLocal) {
            onMutate((s) => ({
              ...s,
              localQuotes: s.localQuotes.map((x) => (x.id === editLocal.id ? ({ ...x, ...vals } as LocalQuoteItem) : x)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              localQuotes: [...s.localQuotes, { id: `lq-${Date.now()}`, ...(vals as Omit<LocalQuoteItem, 'id'>) }],
            }));
          }
        }}
      />
    </div>
  );
};
