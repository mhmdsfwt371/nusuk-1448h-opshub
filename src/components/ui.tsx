import React from 'react';
import { StatusLevel } from '../types';

export const StatusBadge: React.FC<{
  status: StatusLevel | string;
  label?: string;
}> = ({ status, label }) => {
  const map: Record<string, { bg: string; text: string; defaultLabel: string }> = {
    done: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'منجز' },
    approved: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'معتمد' },
    confirmed: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'مثبّت' },
    operational: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'يعمل بكفاءة' },
    resolved: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'مُغلق' },
    received: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', defaultLabel: 'تم الاستلام' },
    in_progress: { bg: 'bg-sky-100 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800', text: 'text-sky-800 dark:text-sky-300', defaultLabel: 'قيد التنفيذ' },
    testing: { bg: 'bg-sky-100 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800', text: 'text-sky-800 dark:text-sky-300', defaultLabel: 'قيد الاختبار' },
    in_production: { bg: 'bg-sky-100 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800', text: 'text-sky-800 dark:text-sky-300', defaultLabel: 'قيد التصنيع' },
    in_transit: { bg: 'bg-indigo-100 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800', text: 'text-indigo-800 dark:text-indigo-300', defaultLabel: 'في الشحن' },
    dispatched: { bg: 'bg-indigo-100 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800', text: 'text-indigo-800 dark:text-indigo-300', defaultLabel: 'تم التوجيه' },
    mitigating: { bg: 'bg-sky-100 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800', text: 'text-sky-800 dark:text-sky-300', defaultLabel: 'قيد المعالجة' },
    pending: { bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700', text: 'text-slate-700 dark:text-slate-300', defaultLabel: 'بانتظار البدء' },
    pending_po: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-300', defaultLabel: 'بانتظار تفعيل PO' },
    pending_dates: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-300', defaultLabel: 'مواعيد معلّقة' },
    pending_signoff: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-300', defaultLabel: 'بانتظار الاعتماد' },
    partial_paid: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-300', defaultLabel: 'دفعة 10% جزئية' },
    validated: { bg: 'bg-teal-100 dark:bg-teal-950/70 border-teal-200 dark:border-teal-800', text: 'text-teal-800 dark:text-teal-300', defaultLabel: 'معتمد فنيًا' },
    trial_only: { bg: 'bg-purple-100 dark:bg-purple-950/70 border-purple-200 dark:border-purple-800', text: 'text-purple-800 dark:text-purple-300', defaultLabel: 'تجربة (خارج الاعتمادية)' },
    at_risk: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700', text: 'text-amber-900 dark:text-amber-300', defaultLabel: 'في خطر / قرار مفتوح' },
    firmware_pending: { bg: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', text: 'text-rose-800 dark:text-rose-300', defaultLabel: 'عائق Firmware < 10 ديسمبر' },
    blocked: { bg: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', text: 'text-rose-800 dark:text-rose-300', defaultLabel: 'متوقف / عائق' },
    critical: { bg: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', text: 'text-rose-800 dark:text-rose-300', defaultLabel: 'قرار حرج' },
    escalated: { bg: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', text: 'text-rose-800 dark:text-rose-300', defaultLabel: 'مصعّد للقيادة' },
    open: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800', text: 'text-amber-900 dark:text-amber-300', defaultLabel: 'مفتوح' },
  };
  const cfg = map[status] ?? {
    bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    defaultLabel: status,
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.bg} ${cfg.text}`}>
      {label ?? cfg.defaultLabel}
    </span>
  );
};

export const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'emerald' | 'gold' | 'sky' | 'rose' | 'indigo' | 'slate';
}> = ({ title, value, subtext, icon, accent = 'emerald' }) => {
  const accentMap = {
    emerald: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50',
    gold: 'from-amber-500/15 to-amber-500/5 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50',
    sky: 'from-sky-500/15 to-sky-500/5 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-800/50',
    rose: 'from-rose-500/15 to-rose-500/5 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/50',
    indigo: 'from-indigo-500/15 to-indigo-500/5 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/50',
    slate: 'from-slate-500/10 to-slate-500/5 text-slate-700 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/50',
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {subtext && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>}
        </div>
        <div className={`p-2.5 rounded-xl bg-gradient-to-br border ${accentMap[accent]}`}>{icon}</div>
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
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 no-print">{actions}</div>}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  colorClass?: string;
  height?: string;
}> = ({ value, colorClass = 'bg-emerald-600', height = 'h-2' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full ${height} bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden`}>
      <div
        className={`${height} ${colorClass} rounded-full transition-all duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
