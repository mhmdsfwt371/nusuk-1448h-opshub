import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  MapPin,
  Radio,
  Smartphone,
  TrainFront,
  Users,
} from 'lucide-react';
import { ProjectState, SiteZone } from '../types';
import { ProgressBar, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  onOpenInMobileApp: (pointId: string) => void;
  onOpenCampControl: () => void;
}

export const MashaerMapView: React.FC<Props> = ({
  state,
  onOpenInMobileApp,
  onOpenCampControl,
}) => {
  const [layer, setLayer] = useState<'all' | 'camps' | 'corridors' | 'permanent' | 'cameras'>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('mina-camps');

  const visibleZones = state.zones.filter((z) => layer === 'all' || z.category === layer);
  const selectedZone: SiteZone =
    state.zones.find((z) => z.id === selectedZoneId) ?? state.zones[0];

  const zonePoints = state.points.filter((p) => p.zoneId === selectedZone.id);
  const zoneTickets = state.tickets.filter(
    (t) => t.zoneId === selectedZone.id && t.status !== 'resolved'
  );

  const markerColor = (z: SiteZone) => {
    const hasOpenTicket = state.tickets.some((t) => t.zoneId === z.id && t.status !== 'resolved');
    if (hasOpenTicket) return { fill: '#e11d48', ring: 'rgba(225,29,72,0.35)' };
    if (z.installedPoints > 0) return { fill: '#059669', ring: 'rgba(5,150,105,0.35)' };
    if (z.category === 'corridors') return { fill: '#d97706', ring: 'rgba(217,119,6,0.35)' };
    return { fill: '#0284c7', ring: 'rgba(2,132,199,0.35)' };
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="خريطة المشاعر المقدسة ومكة الحية (Command Center Map)"
        subtitle="خريطة تشغيلية تعمل 100% دون اتصال بالخارج (NCA Compliant) لتتبع المواقع الـ 11، مسار قطار سار، الديموهات، والبلاغات اللحظية"
        actions={
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'الكل (11)' },
              { id: 'camps', label: 'المخيمات (1,400)' },
              { id: 'corridors', label: 'الممرات الشمسية (189)' },
              { id: 'permanent', label: 'مواقع دائمة (224)' },
              { id: 'cameras', label: 'كاميرات الوزارة (120)' },
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setLayer(btn.id as typeof layer)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  layer === btn.id
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Interactive Geographic Schematic Map */}
        <div className="xl:col-span-8 bg-slate-950 rounded-2xl border border-slate-800 p-4 shadow-lg overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-3 px-1">
            <div className="flex items-center gap-2 font-semibold">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>محور مكة المكرمة ← منى والجمرات ← مزدلفة ← مشعر عرفات</span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> مركّب/ديمو
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> ممرات شمسية
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> بلاغ مفتوح
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" /> مرصود
              </span>
            </div>
          </div>

          <div className="relative w-full aspect-[16/10] bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/80 rounded-xl border border-slate-800 overflow-hidden">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              {/* Topographic Grid */}
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.3" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid)" />

              {/* Holy Zones Soft Polygons */}
              {/* Haram Zone */}
              <ellipse cx="13" cy="46" rx="9" ry="14" fill="rgba(16,185,129,0.08)" stroke="rgba(16,185,129,0.35)" strokeWidth="0.4" strokeDasharray="1.5 1" />
              <text x="13" y="29" textAnchor="middle" fill="#6ee7b7" fontSize="2.4" fontWeight="700">المسجد الحرام</text>

              {/* Mina Zone */}
              <rect x="26" y="24" width="28" height="36" rx="8" fill="rgba(245,158,11,0.07)" stroke="rgba(245,158,11,0.3)" strokeWidth="0.4" strokeDasharray="1.5 1" />
              <text x="40" y="21.5" textAnchor="middle" fill="#fcd34d" fontSize="2.6" fontWeight="700">مشعر منى والجمرات</text>

              {/* Muzdalifah Transit Band */}
              <rect x="56" y="42" width="8" height="24" rx="3" fill="rgba(148,163,184,0.08)" stroke="rgba(148,163,184,0.25)" strokeWidth="0.3" />
              <text x="60" y="39.5" textAnchor="middle" fill="#94a3b8" fontSize="2.1">مزدلفة</text>

              {/* Arafat Zone */}
              <rect x="66" y="40" width="28" height="44" rx="10" fill="rgba(14,165,233,0.08)" stroke="rgba(56,189,248,0.35)" strokeWidth="0.4" strokeDasharray="1.5 1" />
              <text x="80" y="37.5" textAnchor="middle" fill="#7dd3fc" fontSize="2.6" fontWeight="700">مشعر عرفات ونمرة</text>

              {/* SAR Mashaer Metro Rail Line */}
              <path
                d="M 29 38 Q 42 54 49 54 T 61 58 T 83 77"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.9"
                strokeDasharray="2.2 1.2"
              />
              <text x="58" y="64" textAnchor="middle" fill="#38bdf8" fontSize="2">مسار قطار المشاعر (SAR)</text>

              {/* Tafweej Corridors Path */}
              <path
                d="M 13 46 L 29 38 L 44 32 L 74 48"
                fill="none"
                stroke="#c89b3c"
                strokeWidth="0.6"
                opacity="0.7"
              />

              {/* Interactive Zone Markers */}
              {visibleZones.map((z) => {
                const c = markerColor(z);
                const isSelected = z.id === selectedZone.id;
                return (
                  <g
                    key={z.id}
                    transform={`translate(${z.mapX}, ${z.mapY})`}
                    onClick={() => setSelectedZoneId(z.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isSelected ? 5.2 : 3.6}
                      fill={c.ring}
                      className={isSelected ? 'animate-pulse' : ''}
                    />
                    <circle
                      r={isSelected ? 2.8 : 2.1}
                      fill={c.fill}
                      stroke="#ffffff"
                      strokeWidth={isSelected ? 0.7 : 0.45}
                    />
                    <text
                      y={isSelected ? -4.5 : -3.4}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={isSelected ? '2.5' : '2.05'}
                      fontWeight={isSelected ? '700' : '600'}
                    >
                      {z.name}
                    </text>
                    <text
                      y={5.3}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="1.8"
                    >
                      {z.totalPoints} نقطة
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 px-1">
            <span className="flex items-center gap-1.5">
              <TrainFront className="w-3.5 h-3.5 text-sky-400" />
              محطات قطار منى وعرفات (108 نقاط): عمل حصري داخل نوافذ سار (SAR) المعتمدة
            </span>
            <span>انقر على أي موقع في الخريطة لعرض تفاصيله ونقاطه</span>
          </div>
        </div>

        {/* Right: Selected Zone Live Inspector */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                {selectedZone.lat.toFixed(4)}°N, {selectedZone.lng.toFixed(4)}°E
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedZone.name}</h3>
              <p className="text-xs text-slate-500">{selectedZone.enName}</p>
            </div>
            <StatusBadge
              status={selectedZone.dismantleAfterSeason ? 'at_risk' : 'done'}
              label={selectedZone.dismantleAfterSeason ? 'موسمي (يُفك)' : 'دائم (لا يُفك)'}
            />
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">{selectedZone.totalPoints}</div>
              <div className="text-[11px] text-slate-500">إجمالي النقاط</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
              <div className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400">
                {selectedZone.surveyedPoints}
              </div>
              <div className="text-[11px] text-slate-500">مرصود ومُرمّز</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40">
              <div className="text-lg font-bold font-mono text-sky-700 dark:text-sky-400">
                {selectedZone.installedPoints}
              </div>
              <div className="text-[11px] text-slate-500">مركّب حاليًا</div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-500">نسبة الرصد الميداني</span>
              <span className="font-bold">
                {Math.round((selectedZone.surveyedPoints / Math.max(1, selectedZone.totalPoints)) * 100)}%
              </span>
            </div>
            <ProgressBar
              value={(selectedZone.surveyedPoints / Math.max(1, selectedZone.totalPoints)) * 100}
            />
          </div>

          <div className="space-y-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl">
            <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
              <Users className="w-4 h-4 text-emerald-600" />
              <span>
                {selectedZone.teams} فرق عمل · {selectedZone.totalTechs} فنيًا ({selectedZone.dailyRatePerTeam} نقطة/يوم · {selectedZone.plannedWorkDays} يوم عمل)
              </span>
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              <strong>قيد التنفيذ:</strong> {selectedZone.constraint}
            </div>
            <div className="text-slate-600 dark:text-slate-300">
              <strong>المواصفة الفنية:</strong> {selectedZone.technicalFeature}
            </div>
          </div>

          {/* Open Tickets in Zone */}
          {zoneTickets.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-1.5">
              <div className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                بلاغات مفتوحة في هذا الموقع ({zoneTickets.length})
              </div>
              {zoneTickets.map((t) => (
                <div key={t.id} className="text-[11px] text-rose-700 dark:text-rose-200">
                  • [{t.severity}] {t.title}
                </div>
              ))}
            </div>
          )}

          {/* Coded Points in Zone */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-600" />
                النقاط النشطة والديموهات ({zonePoints.length})
              </span>
            </div>
            {zonePoints.length === 0 ? (
              <p className="text-xs text-slate-500">لم تُسجّل نقاط فردية مفصلة لهذا الموقع بعد — يمكنك إضافتها أو استيرادها من سجل النقاط.</p>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {zonePoints.map((pt) => (
                  <div
                    key={pt.id}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        {pt.code}
                        {pt.stage === 'accepted' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{pt.name}</div>
                    </div>
                    <button
                      onClick={() => onOpenInMobileApp(pt.id)}
                      className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 shrink-0"
                      title="فتح في وضع الفني"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct Jump to Full Camp Control Panel (PDF Page 50) */}
          <button
            onClick={onOpenCampControl}
            className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-700 hover:opacity-90 text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" />
            فتح لوحة التحكم الكامل بالمخيم (الإشغال + سجل البطاقات + الكاميرا الحية)
          </button>
        </div>
      </div>
    </div>
  );
};
