import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Box,
  Boxes,
  Camera,
  CheckCircle2,
  PackageCheck,
  ShoppingCart,
  Sun,
  Truck,
} from 'lucide-react';
import {
  LocalQuoteItem,
  MilesightLot,
  ProcurementPackage,
  ProjectState,
  SeikoBatch,
} from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  onUpdateSeikoBatch: (id: string, patch: Partial<SeikoBatch>) => void;
  onUpdateMilesightLot: (id: string, patch: Partial<MilesightLot>) => void;
  onUpdateLocalQuote: (id: string, patch: Partial<LocalQuoteItem>) => void;
  onUpdatePackage: (id: string, patch: Partial<ProcurementPackage>) => void;
}

const SEIKO_ACCESSORIES = [
  { name: 'كابل 3D-FB بطول 5 متر', total: '3,700' },
  { name: 'موصل N-J Male Connector', total: '6,000' },
  { name: 'موصل SMA-J Male Connector', total: '4,000' },
  { name: 'وصلة مرنة Flexible Pigtail 10cm', total: '1,850' },
  { name: 'بكرة كابل 5D-FB بطول 200 متر', total: '100' },
];

export const ProcurementView: React.FC<Props> = ({
  state,
  onUpdateSeikoBatch,
  onUpdateMilesightLot,
  onUpdateLocalQuote,
}) => {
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
    const gwRec = state.milesightLots
      .filter((l) => l.status === 'received')
      .reduce((s, l) => s + l.gateways, 0);
    const snRec = state.milesightLots
      .filter((l) => l.status === 'received')
      .reduce((s, l) => s + l.sensors, 0);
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

  // Smart Warehouse Kit Matcher (comparing warehouse/reused assets + received batches vs ready sites)
  const reused1447Count = state.assets.filter((a) => a.reusedFrom1447H).length;
  const readyMinaSites = state.zones
    .filter((z) => z.id === 'mina-camps' || z.id === 'mina-corridors')
    .reduce((s, z) => s + z.siteReadyPoints, 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="المشتريات وسلاسل الإمداد والمستودع (Procurement & Supply Chain)"
        subtitle="فصل واضح بين الاعتماد الفني، أوامر الشراء (PO)، الدفعات المالية، وجداول التوريد المعتمدة من Seiko و Milesight"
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
              أول شحنة (300 بوابة + 1,000 حساس بتاريخ 21 ديسمبر) مشروطة بتأكيد الـ Firmware قبل 10 ديسمبر. دُفعت 10% مقدمة على البوابات فقط — يلزم مطابقة كمية الـ PO المغطاة.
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

      {/* 5 Main Procurement Packages Decision Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          موقف حزم المشتريات الخمس والقرارات المفتوحة
        </h3>
        <table className="w-full text-right text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-2">الحزمة / المورد</th>
              <th className="py-2.5 px-2">النطاق المعتمد</th>
              <th className="py-2.5 px-2">القرار الحالي</th>
              <th className="py-2.5 px-2">ما زال مفتوحًا للإغلاق</th>
              <th className="py-2.5 px-2 text-center">الدفعة المقدمة</th>
              <th className="py-2.5 px-2 text-center">الحالة</th>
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
                <td className="py-3 px-2 text-center font-mono font-bold">
                  {pkg.advancePaidPct > 0 ? `${pkg.advancePaidPct}%` : '0%'}
                </td>
                <td className="py-3 px-2 text-center">
                  <StatusBadge status={pkg.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Seiko RFID 4-Batch Progressive Delivery + Accessories */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                جدول التوريد التدريجي لقارئات Seiko RFID (4 دفعات)
              </h3>
              <p className="text-xs text-slate-500">
                مدة الشحن والعبور: 10–15 يومًا تقويميًا · الكوابل والموصلات تتبع نفس نسب التوزيع (20% / 30% / 30% / 20%)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              المُستلم: {seikoTotals.rec4}/{seikoTotals.r4} (4P) · {seikoTotals.rec8}/{seikoTotals.r8} (8P)
            </span>
          </div>

          <table className="w-full text-right text-xs min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-2">الدفعة</th>
                <th className="py-2.5 px-2">تاريخ الشحن</th>
                <th className="py-2.5 px-2">وصول المستودع</th>
                <th className="py-2.5 px-2 text-center">4-Port</th>
                <th className="py-2.5 px-2 text-center">8-Port</th>
                <th className="py-2.5 px-2 text-center">هوائي A9</th>
                <th className="py-2.5 px-2 text-center">هوائي A12</th>
                <th className="py-2.5 px-2 text-center">الحالة (انقر للتحديث)</th>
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
                        onUpdateSeikoBatch(b.id, {
                          status: next,
                          receivedQty4Port: next === 'received' ? b.readers4Port : 0,
                          receivedQty8Port: next === 'received' ? b.readers8Port : 0,
                        });
                      }}
                      className="cursor-pointer hover:opacity-80"
                    >
                      <StatusBadge status={b.status} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold text-slate-900 dark:text-white">
                <td className="py-2.5 px-2" colSpan={3}>
                  الإجمالي الكلي (حتى 20 فبراير 2027)
                </td>
                <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.r4.toLocaleString('en-US')}</td>
                <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.r8.toLocaleString('en-US')}</td>
                <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.a9.toLocaleString('en-US')}</td>
                <td className="py-2.5 px-2 text-center font-mono">{seikoTotals.a12.toLocaleString('en-US')}</td>
                <td className="py-2.5 px-2 text-center font-mono">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Seiko Accessories & Warehouse Kit Matcher */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Box className="w-4 h-4 text-emerald-600" />
              ملحقات Seiko RFID (مرجع التوريد)
            </h4>
            <div className="space-y-2 text-xs">
              {SEIKO_ACCESSORIES.map((acc) => (
                <div
                  key={acc.name}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <span className="text-slate-700 dark:text-slate-300">{acc.name}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{acc.total}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-2xl p-4 shadow-md">
            <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
              <Boxes className="w-4 h-4" />
              مطابقة المستودع وإعادة استخدام 1447هـ
            </div>
            <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
              تتيح الخطة التقدم الفوري في <strong>مخيمات وممرات منى</strong> عبر إعادة استخدام أجهزة 1447هـ المفحوصة بالمستودع دون انتظار وصول الدفعة الأولى في 8 يناير!
            </p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-center">
              <div className="bg-white/10 rounded-xl p-2">
                <div className="text-lg font-bold font-mono text-emerald-300">{reused1447Count}</div>
                <div className="text-[10px] text-slate-300">أصول 1447هـ مسجلة بـ CMDB</div>
              </div>
              <div className="bg-white/10 rounded-xl p-2">
                <div className="text-lg font-bold font-mono text-amber-300">{readyMinaSites}</div>
                <div className="text-[10px] text-slate-300">موقع جاهز بمنى حاليًا</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Milesight IoT 3 Lots + Local Procurement Quotes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Milesight IoT */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                توريد مايلسايت لإنترنت الأشياء (Milesight IoT)
              </h3>
              <p className="text-xs text-slate-500">
                850 بوابة LoRaWAN + 10,000 حساس حرارة ورطوبة (البوابات تسبق الدفعة الأخيرة للحساسات)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400">
              {iotTotals.gwRec}/{iotTotals.gw} GW
            </span>
          </div>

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
                  <button
                    onClick={() => {
                      const next = iotCycle[(iotCycle.indexOf(lot.status) + 1) % iotCycle.length];
                      onUpdateMilesightLot(lot.id, { status: next });
                    }}
                    className="cursor-pointer hover:opacity-80"
                  >
                    <StatusBadge status={lot.status} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  <div className="bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 flex items-center justify-between">
                    <span className="text-slate-500">بوابات LoRaWAN</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {lot.gateways.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg px-3 py-1.5 flex items-center justify-between">
                    <span className="text-slate-500">حساسات حرارة/رطوبة</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {lot.sensors.toLocaleString('en-US')}
                    </span>
                  </div>
                </div>

                {lot.blockerNote && (
                  <p className="mt-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                    تنبيه: {lot.blockerNote}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-slate-500 mb-1">
              <span>إجمالي الحساسات المستلمة</span>
              <span className="font-mono font-bold">
                {iotTotals.snRec.toLocaleString('en-US')} / {iotTotals.sn.toLocaleString('en-US')}
              </span>
            </div>
            <ProgressBar value={(iotTotals.snRec / Math.max(1, iotTotals.sn)) * 100} colorClass="bg-sky-600" />
          </div>
        </div>

        {/* Local Quotes + Camera Models Reference */}
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Sun className="w-5 h-5 text-amber-500" />
              المشتريات المحلية (عروض أسعار دون أوامر شراء حتى الآن)
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              انقر على حالة أي بند لتحديثه عند إصدار أمر الشراء المحلي أو الاستلام
            </p>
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
                  <button
                    onClick={() => {
                      const next = localCycle[(localCycle.indexOf(lq.orderStatus) + 1) % localCycle.length];
                      onUpdateLocalQuote(lq.id, { orderStatus: next });
                    }}
                    className="cursor-pointer shrink-0"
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
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Camera className="w-4 h-4 text-indigo-600" />
              مرجع موديلات الكاميرات (1,555 في الجدول السابق — منفصلة عن جرد الوزارة)
            </h3>
            <p className="text-[11px] text-amber-700 dark:text-amber-300 mb-3">
              تنبيه حوكمة: تُقرأ هذه الأرقام ككميات توريد منفصلة ولا تُدمج تلقائيًا مع جرد كاميرات الوزارة القائمة (90 صيانة + 30/60 جديدة).
            </p>
            <div className="space-y-2 text-xs">
              {state.cameraModelRefs.map((cm) => (
                <div
                  key={cm.model}
                  className="flex items-start justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">{cm.model}</div>
                    <div className="text-[11px] text-slate-500">{cm.role}</div>
                  </div>
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0">
                    {cm.earlierQty.toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hardware Spec Cards from Technical Proposal */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          مكونات الطقم القياسي المعتمد من العرض الفني (مخيم مقابل ممر)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
            <div className="font-bold text-emerald-900 dark:text-emerald-200 mb-2">
              طقم المخيم القياسي (700 منى + 700 عرفات)
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pr-4">
              <li>1× قارئ UHF (SRSRU8-15 / Impinj E710 / 4 Ports / 865–868MHz EU)</li>
              <li>4× هوائيات Circular Polarized بقدرة 9 dBi (ممر ضيق، F/B ≥23dB) + كوابل 8م و10م</li>
              <li>1× كاميرا AI لعد الأشخاص (120dB Super WDR + Starlight 0.001Lux + 1TB SD + NDAA)</li>
              <li>1× شاشة Detection LED لعرض حالة التفويج والتنبيهات الفورية</li>
              <li>1× راوتر صناعي UR32 4G LTE + 1× سويتش PoE (65W / Extend 250m / Surge Protection)</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
            <div className="font-bold text-amber-900 dark:text-amber-200 mb-2">
              طقم الممر الشمسي المستقل (144 منى + 45 عرفات)
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pr-4">
              <li>1× قارئ UHF طويل المدى (8 Ports / دقة حتى 99% وقت الذروة)</li>
              <li>4 إلى 8× هوائيات 12 dBi حسب عرض الممر + كوابل 10م / 15م / 20م</li>
              <li>1× كاميرا Solar AI لعد الحجاج ورصد التكدس + تخزين محلي 1TB</li>
              <li>1× راوتر صناعي UR32 + 1× سويتش PoE</li>
              <li>1× منظومة طاقة شمسية 24/7: لوح 400W + بطارية 12V 200Ah + منظم MPPT + مروحة 12V + فلتر + قاطع</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
