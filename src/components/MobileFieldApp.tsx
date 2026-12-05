import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  QrCode,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { FieldPoint, FieldPointChecklist, PointStage, ProjectState } from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  initialPointId: string | null;
  onSavePoint: (updated: FieldPoint) => void;
}

const CHECKLIST_ITEMS: { key: keyof FieldPointChecklist; label: string; group: string }[] = [
  { key: 'permitApproved', label: 'التصريح الميداني / نافذة سار معتمدة', group: 'جاهزية الموقع' },
  { key: 'frameHandoverSigned', label: 'محضر استلام الإطار المعدني موقّع من شركة الخدمة/كدانة', group: 'جاهزية الموقع' },
  { key: 'powerOrSolarReady', label: 'الطاقة الكهربائية أو منظومة الطاقة الشمسية 400W جاهزة', group: 'جاهزية الموقع' },
  { key: 'readerMounted', label: 'تركيب قارئ Seiko UHF وتوجيه الهوائيات (9dBi / 12dBi)', group: 'التركيب الميداني' },
  { key: 'cameraCalibrated', label: 'تركيب كاميرا العد AI + بطاقة 1TB وضبط الزاوية', group: 'التركيب الميداني' },
  { key: 'networkConnected', label: 'توصيل سويتش PoE + راوتر UR32 + شريحة الاتصال', group: 'التركيب الميداني' },
  { key: 'nusukPlatformVerified', label: 'التحقق من وصول القراءات والبث إلى منصة نُسُك المركزية', group: 'الاختبار والاعتماد' },
  { key: 'serviceCompanyHandover', label: 'توقيع محضر التسليم لشركة الخدمة (عهدة الموسم)', group: 'الاختبار والاعتماد' },
];

const STAGES: { value: PointStage; label: string }[] = [
  { value: 'surveyed', label: '1. مرصودة ومُرمّزة' },
  { value: 'warehouse_ready', label: '2. مهيأة بالمستودع' },
  { value: 'site_ready', label: '3. الموقع جاهز' },
  { value: 'batch_released', label: '4. أُطلقت العدة للفريق' },
  { value: 'installed', label: '5. تم التركيب' },
  { value: 'accepted', label: '6. مختبرة ومعتمدة' },
  { value: 'operational', label: '7. قيد التشغيل الحي' },
  { value: 'dismantled', label: '8. تم الفك والاسترداد' },
];

export const MobileFieldApp: React.FC<Props> = ({ state, initialPointId, onSavePoint }) => {
  const [selectedId, setSelectedId] = useState<string>(initialPointId ?? state.points[0]?.id ?? '');
  const [draft, setDraft] = useState<FieldPoint | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>('');

  useEffect(() => {
    if (initialPointId) setSelectedId(initialPointId);
  }, [initialPointId]);

  useEffect(() => {
    const found = state.points.find((p) => p.id === selectedId) ?? state.points[0];
    if (found) setDraft({ ...found, checklist: { ...found.checklist } });
  }, [selectedId, state.points]);

  if (!draft) {
    return <div className="p-8 text-center text-sm text-slate-500">لا توجد نقاط مسجلة بعد.</div>;
  }

  const zone = state.zones.find((z) => z.id === draft.zoneId);
  const completedChecks = Object.values(draft.checklist).filter(Boolean).length;
  const checkPct = Math.round((completedChecks / CHECKLIST_ITEMS.length) * 100);

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('المتصفح لا يدعم GPS — تم الإبقاء على إحداثيات المسح.');
      return;
    }
    setGpsStatus('جاري التقاط الإحداثيات...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraft((prev) =>
          prev
            ? {
                ...prev,
                gpsLat: Number(pos.coords.latitude.toFixed(6)),
                gpsLng: Number(pos.coords.longitude.toFixed(6)),
              }
            : prev
        );
        setGpsStatus('تم تحديث إحداثيات GPS الميدانية بنجاح!');
      },
      () => {
        setGpsStatus('تعذر الوصول للـ GPS (تم استخدام إحداثيات المسح المسجلة للموقع).');
      },
      { timeout: 6000 }
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => (prev ? { ...prev, photoDataUrl: reader.result as string } : prev));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleQrSimulate = () => {
    const rand = Math.floor(1000 + Math.random() * 8999);
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            readerSerial: prev.readerSerial || `SK-4P-1448-${rand}`,
            cameraSerial: prev.cameraSerial || `MS-C8163-${rand}`,
            routerSerial: prev.routerSerial || `UR32-MK-${rand}`,
            switchSerial: prev.switchSerial || `POE-SW-${rand}`,
          }
        : prev
    );
    setSavedToast('تمت تعبئة الأرقام التسلسلية المقروءة (QR/Barcode Scan) — اضغط حفظ للتثبيت في CMDB.');
    setTimeout(() => setSavedToast(null), 4000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: FieldPoint = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onSavePoint(updated);
    setSavedToast(`تم حفظ تحديث النقطة ${updated.code} وتحديث سجل الأصول والموقع تلقائيًا!`);
    setTimeout(() => setSavedToast(null), 4000);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="تطبيق الفني الميداني (Power Apps Mobile Mode)"
        subtitle="واجهة ميدانية مبسطة لفريق مكة والفرق الـ 40 لتسجيل التركيب، مسح الأرقام التسلسلية، إحداثيات GPS، وصور التوثيق — تسمّع لحظيًا في لوحة القيادة"
      />

      {savedToast && (
        <div className="rounded-xl bg-emerald-600 text-white px-4 py-3 text-xs font-semibold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Point Selector */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-emerald-600" />
              اختر النقطة الميدانية
            </h3>
            <span className="text-[11px] text-slate-500">{state.points.length} نقطة</span>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pl-1">
            {state.points.map((pt) => {
              const active = pt.id === draft.id;
              const checks = Object.values(pt.checklist).filter(Boolean).length;
              return (
                <button
                  key={pt.id}
                  onClick={() => setSelectedId(pt.id)}
                  className={`w-full text-right p-3 rounded-xl border transition ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 shadow-sm'
                      : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">{pt.code}</span>
                    <span className="text-[11px] font-mono text-slate-500">{checks}/8</span>
                  </div>
                  <div className="font-semibold text-xs text-slate-900 dark:text-white mt-0.5 line-clamp-1">
                    {pt.name}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                    <span>{pt.assignedTeam}</span>
                    {pt.isDemo && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold">
                        ديمو
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Mobile Field Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-emerald-600/30 p-5 shadow-md space-y-5"
        >
          {/* Active Point Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  {draft.code}
                </span>
                <span className="text-xs text-slate-500">{zone?.name}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{draft.name}</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQrSimulate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold hover:opacity-90"
              >
                <QrCode className="w-4 h-4" />
                مسح QR للأجهزة
              </button>
              <StatusBadge status={checkPct === 100 ? 'done' : checkPct > 0 ? 'in_progress' : 'pending'} label={`جاهزية ${checkPct}%`} />
            </div>
          </div>

          {/* Stage + Supervisor */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">المرحلة التنفيذية</label>
              <select
                value={draft.stage}
                onChange={(e) => setDraft({ ...draft, stage: e.target.value as PointStage })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              >
                {STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">المشرف / الفني المحدّث</label>
              <input
                value={draft.updatedBy}
                onChange={(e) => setDraft({ ...draft, updatedBy: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">شركة الخدمة / الجهة</label>
              <input
                value={draft.serviceCompany}
                onChange={(e) => setDraft({ ...draft, serviceCompany: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* 8-Step Field QA Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                قائمة التحقق والاعتماد الميداني (8 بنود)
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {completedChecks} / {CHECKLIST_ITEMS.length}
              </span>
            </div>
            <ProgressBar value={checkPct} height="h-2.5" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {CHECKLIST_ITEMS.map((item) => {
                const checked = draft.checklist[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition text-xs ${
                      checked
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          checklist: { ...draft.checklist, [item.key]: e.target.checked },
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-600 rounded"
                    />
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{item.label}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{item.group}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Hardware Serial Numbers (Synced to CMDB) */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              الأرقام التسلسلية للأصول المركّبة (تُسجَّل تلقائيًا في CMDB)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {[
                { key: 'readerSerial', label: 'قارئ Seiko UHF RFID', ph: 'SK-4P-1448-XXXX' },
                { key: 'cameraSerial', label: 'كاميرا AI (1TB SD)', ph: 'MS-C8163-XXXX' },
                { key: 'routerSerial', label: 'راوتر UR32 4G LTE', ph: 'UR32-MK-XXXX' },
                { key: 'switchSerial', label: 'سويتش PoE Switch', ph: 'POE-SW-XXXX' },
                { key: 'simNumber', label: 'رقم شريحة البيانات SIM', ph: 'STC-IOT-XXXX' },
                { key: 'solarKitSerial', label: 'منظومة الطاقة الشمسية 400W', ph: 'SOL-400W-XXXX' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{f.label}</label>
                  <input
                    value={String(draft[f.key as keyof FieldPoint] ?? '')}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                    placeholder={f.ph}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Accuracy Calibration + GPS + Photo Proof */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="space-y-2.5 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-bold text-slate-900 dark:text-white">معايرة الدقة (مرجع تجارب الوزارة)</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">دقة RFID % (الهدف 99.9%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={draft.rfidAccuracy ?? ''}
                    onChange={(e) =>
                      setDraft({ ...draft, rfidAccuracy: e.target.value === '' ? null : Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">دقة كاميرا AI % (الهدف ≥97%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={draft.aiCountAccuracy ?? ''}
                    onChange={(e) =>
                      setDraft({ ...draft, aiCountAccuracy: e.target.value === '' ? null : Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[11px] text-slate-500">
                  GPS: {draft.gpsLat}, {draft.gpsLng}
                </span>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  التقاط موقعي
                </button>
              </div>
              {gpsStatus && <p className="text-[11px] text-sky-700 dark:text-sky-400">{gpsStatus}</p>}
            </div>

            <div className="space-y-2.5 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>صورة توثيق التركيب الميداني</span>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  التقاط / رفع صورة
                  <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              {draft.photoDataUrl ? (
                <img
                  src={draft.photoDataUrl}
                  alt="توثيق ميداني"
                  className="w-full h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="h-24 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-400">
                  لم تُرفع صورة توثيق بعد (تُحفظ محليًا بدون سحابة خارجية)
                </div>
              )}
            </div>
          </div>

          {/* Notes + Save */}
          <div className="space-y-3">
            <textarea
              rows={2}
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="ملاحظات الفني الميداني أو عوائق الكهرباء والإطار المعدني..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <Save className="w-4 h-4" />
              حفظ التقرير الميداني وتحديث لوحة القيادة و CMDB فورًا
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
