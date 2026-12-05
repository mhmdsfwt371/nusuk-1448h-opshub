import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2, X } from 'lucide-react';
import { StatusLevel } from '../types';

export const StatusBadge: React.FC<{
  status: StatusLevel | string;
  label?: string;
}> = ({ status, label }) => {
  const map: Record<string, { bg: string; text: string; dot: string; defaultLabel: string }> = {
    done: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500', defaultLabel: 'منجز' },
    approved: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500', defaultLabel: 'معتمد' },
    confirmed: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500', defaultLabel: 'مثبّت' },
    operational: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500 animate-pulse', defaultLabel: 'يعمل بكفاءة' },
    resolved: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500', defaultLabel: 'مُغلق' },
    received: { bg: 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', dot: 'bg-emerald-500', defaultLabel: 'تم الاستلام' },
    in_progress: { bg: 'bg-sky-100 dark:bg-sky-950/80 border-sky-300 dark:border-sky-700', text: 'text-sky-800 dark:text-sky-300', dot: 'bg-sky-500 animate-pulse', defaultLabel: 'قيد التنفيذ' },
    testing: { bg: 'bg-sky-100 dark:bg-sky-950/80 border-sky-300 dark:border-sky-700', text: 'text-sky-800 dark:text-sky-300', dot: 'bg-sky-500 animate-pulse', defaultLabel: 'قيد الاختبار' },
    in_production: { bg: 'bg-sky-100 dark:bg-sky-950/80 border-sky-300 dark:border-sky-700', text: 'text-sky-800 dark:text-sky-300', dot: 'bg-sky-500', defaultLabel: 'قيد التصنيع' },
    in_transit: { bg: 'bg-indigo-100 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700', text: 'text-indigo-800 dark:text-indigo-300', dot: 'bg-indigo-500 animate-pulse', defaultLabel: 'في الشحن' },
    dispatched: { bg: 'bg-indigo-100 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700', text: 'text-indigo-800 dark:text-indigo-300', dot: 'bg-indigo-500', defaultLabel: 'تم التوجيه' },
    mitigating: { bg: 'bg-sky-100 dark:bg-sky-950/80 border-sky-300 dark:border-sky-700', text: 'text-sky-800 dark:text-sky-300', dot: 'bg-sky-500', defaultLabel: 'قيد المعالجة' },
    pending: { bg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700', text: 'text-slate-700 dark:text-slate-300', dot: 'bg-slate-400', defaultLabel: 'بانتظار البدء' },
    pending_po: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700', text: 'text-amber-800 dark:text-amber-300', dot: 'bg-amber-500', defaultLabel: 'بانتظار تفعيل PO' },
    pending_dates: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700', text: 'text-amber-800 dark:text-amber-300', dot: 'bg-amber-500', defaultLabel: 'مواعيد معلّقة' },
    pending_signoff: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700', text: 'text-amber-800 dark:text-amber-300', dot: 'bg-amber-500', defaultLabel: 'بانتظار الاعتماد' },
    partial_paid: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700', text: 'text-amber-800 dark:text-amber-300', dot: 'bg-amber-500', defaultLabel: 'دفعة 10% جزئية' },
    validated: { bg: 'bg-teal-100 dark:bg-teal-950/80 border-teal-300 dark:border-teal-700', text: 'text-teal-800 dark:text-teal-300', dot: 'bg-teal-500', defaultLabel: 'معتمد فنيًا' },
    trial_only: { bg: 'bg-purple-100 dark:bg-purple-950/80 border-purple-300 dark:border-purple-700', text: 'text-purple-800 dark:text-purple-300', dot: 'bg-purple-500', defaultLabel: 'تجربة (خارج الاعتمادية)' },
    at_risk: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-400 dark:border-amber-700', text: 'text-amber-900 dark:text-amber-300', dot: 'bg-amber-500 animate-pulse', defaultLabel: 'في خطر / قرار مفتوح' },
    firmware_pending: { bg: 'bg-rose-100 dark:bg-rose-950/80 border-rose-400 dark:border-rose-700', text: 'text-rose-800 dark:text-rose-300', dot: 'bg-rose-500 animate-ping', defaultLabel: 'عائق Firmware < 10 ديسمبر' },
    blocked: { bg: 'bg-rose-100 dark:bg-rose-950/80 border-rose-400 dark:border-rose-700', text: 'text-rose-800 dark:text-rose-300', dot: 'bg-rose-500', defaultLabel: 'متوقف / عائق' },
    critical: { bg: 'bg-rose-100 dark:bg-rose-950/80 border-rose-400 dark:border-rose-700', text: 'text-rose-800 dark:text-rose-300', dot: 'bg-rose-500 animate-pulse', defaultLabel: 'قرار حرج' },
    escalated: { bg: 'bg-rose-100 dark:bg-rose-950/80 border-rose-400 dark:border-rose-700', text: 'text-rose-800 dark:text-rose-300', dot: 'bg-rose-500 animate-pulse', defaultLabel: 'مصعّد للقيادة' },
    open: { bg: 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700', text: 'text-amber-900 dark:text-amber-300', dot: 'bg-amber-500', defaultLabel: 'مفتوح' },
  };
  const cfg = map[status] ?? {
    bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-400',
    defaultLabel: status,
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {label ?? cfg.defaultLabel}
    </span>
  );
};

export const AnimatedNumber: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
}> = ({ value, suffix = '', prefix = '' }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const steps = 18;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      const progress = 1 - Math.pow(1 - step / steps, 3);
      setDisplay(Math.round(start + diff * progress));
      if (step >= steps) {
        setDisplay(value);
        clearInterval(timer);
      }
    }, 18);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString('en-US')}
      {suffix}
    </span>
  );
};

export const RadialGauge: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label: string;
  sublabel?: string;
  bigValue?: string;
  onClick?: () => void;
}> = ({
  percent,
  size = 128,
  strokeWidth = 10,
  color = '#10b981',
  label,
  sublabel,
  bigValue,
  onClick,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      onClick={onClick}
      className={`group flex flex-col items-center p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:border-emerald-500/50' : ''
      }`}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out drop-shadow-sm"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight">
            {bigValue ?? `${Math.round(clamped)}%`}
          </span>
          {bigValue && (
            <span className="text-[11px] font-bold font-mono" style={{ color }}>
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      </div>
      <div className="mt-2.5 text-center">
        <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          {label}
        </div>
        {sublabel && <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sublabel}</div>}
      </div>
    </div>
  );
};

export const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'emerald' | 'gold' | 'sky' | 'rose' | 'indigo' | 'slate';
  large?: boolean;
  trendTag?: string;
  onClick?: () => void;
}> = ({ title, value, subtext, icon, accent = 'emerald', large = false, trendTag, onClick }) => {
  const accentMap = {
    emerald: {
      iconBox: 'from-emerald-500/20 to-emerald-500/5 text-emerald-600 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-700/60',
      glow: 'hover:border-emerald-500/60 hover:shadow-emerald-500/10',
      bar: 'bg-gradient-to-l from-emerald-500 to-teal-400',
    },
    gold: {
      iconBox: 'from-amber-500/20 to-amber-500/5 text-amber-600 dark:text-amber-300 border-amber-300/60 dark:border-amber-700/60',
      glow: 'hover:border-amber-500/60 hover:shadow-amber-500/10',
      bar: 'bg-gradient-to-l from-amber-500 to-yellow-400',
    },
    sky: {
      iconBox: 'from-sky-500/20 to-sky-500/5 text-sky-600 dark:text-sky-300 border-sky-300/60 dark:border-sky-700/60',
      glow: 'hover:border-sky-500/60 hover:shadow-sky-500/10',
      bar: 'bg-gradient-to-l from-sky-500 to-cyan-400',
    },
    rose: {
      iconBox: 'from-rose-500/20 to-rose-500/5 text-rose-600 dark:text-rose-300 border-rose-300/60 dark:border-rose-700/60',
      glow: 'hover:border-rose-500/60 hover:shadow-rose-500/10',
      bar: 'bg-gradient-to-l from-rose-600 to-pink-500',
    },
    indigo: {
      iconBox: 'from-indigo-500/20 to-indigo-500/5 text-indigo-600 dark:text-indigo-300 border-indigo-300/60 dark:border-indigo-700/60',
      glow: 'hover:border-indigo-500/60 hover:shadow-indigo-500/10',
      bar: 'bg-gradient-to-l from-indigo-500 to-violet-400',
    },
    slate: {
      iconBox: 'from-slate-500/15 to-slate-500/5 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700/60',
      glow: 'hover:border-slate-400 dark:hover:border-slate-600',
      bar: 'bg-slate-400',
    },
  }[accent];

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden bg-white dark:bg-slate-900/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-sm transition-all duration-300 ${
        accentMap.glow
      } ${onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-xl' : ''}`}
    >
      <div className={`absolute top-0 inset-x-0 h-1 ${accentMap.bar} opacity-85`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{title}</p>
          <p
            className={`mt-1.5 font-extrabold tracking-tight text-slate-900 dark:text-white font-mono ${
              large ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
          </p>
          {subtext && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>}
          {trendTag && (
            <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400">
              {trendTag}
            </span>
          )}
        </div>
        <div className={`p-3 rounded-2xl bg-gradient-to-br border shrink-0 transition-transform duration-300 group-hover:scale-110 ${accentMap.iconBox}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export const CollapsibleCard: React.FC<{
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, badge, icon, defaultOpen = true, headerActions, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  const [maximized, setMaximized] = useState(false);

  const cardBody = (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/85 dark:border-slate-800 shadow-sm transition-all duration-300 ${
        maximized ? 'fixed inset-4 z-50 flex flex-col overflow-hidden shadow-2xl border-emerald-500/60' : ''
      }`}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 select-none cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors rounded-t-2xl"
        onClick={() => !maximized && setOpen((o) => !o)}
      >
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              {badge && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300/50 dark:border-emerald-800">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 no-print" onClick={(e) => e.stopPropagation()}>
          {headerActions}
          <button
            type="button"
            onClick={() => {
              setMaximized((m) => !m);
              setOpen(true);
            }}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-slate-600 dark:text-slate-300 transition"
            title={maximized ? 'تصغير النافذة' : 'تكبير ملء الشاشة للعرض'}
          >
            {maximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {!maximized && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
              title={open ? 'طي القسم' : 'فتح القسم'}
            >
              {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {(open || maximized) && (
        <div className={`p-5 animate-enter ${maximized ? 'flex-1 overflow-y-auto' : ''}`}>{children}</div>
      )}
    </div>
  );

  if (maximized) {
    return (
      <>
        <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm" onClick={() => setMaximized(false)} />
        {cardBody}
      </>
    );
  }

  return cardBody;
};

export const DrilldownDrawer: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm no-print">
      <div className="flex-1" onClick={onClose} />
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full shadow-2xl flex flex-col animate-enter">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 bg-gradient-to-l from-emerald-950 to-slate-900 text-white">
          <div>
            <h3 className="text-lg font-bold">{title}</h3>
            {subtitle && <p className="text-xs text-emerald-200/80 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
    <div>
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{title}</h2>
      {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 no-print">{actions}</div>}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  colorClass?: string;
  height?: string;
}> = ({ value, colorClass = 'bg-gradient-to-l from-emerald-500 to-teal-500', height = 'h-2' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full ${height} bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden`}>
      <div
        className={`${height} ${colorClass} rounded-full transition-all duration-500`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
