import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bot,
  Building,
  CalendarClock,
  CloudLightning,
  Cpu,
  FileSpreadsheet,
  MapPin,
  Search,
  ShieldAlert,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ExecutionSubTab, ProjectState, SimpleNavTab } from '../types';

interface Props {
  open: boolean;
  lang?: 'ar' | 'en';
  state: ProjectState;
  onClose: () => void;
  onJump: (target: {
    tab: SimpleNavTab;
    tasksSub?: 'shokry' | 'portal_full';
    execSub?: ExecutionSubTab;
    searchTaskQuery?: string;
    searchRosterQuery?: string;
  }) => void;
  onExportExcel: () => void;
}

type SearchDomain = 'all' | 'vendors' | 'people' | 'tasks' | 'sites_assets' | 'risks';

interface SearchHit {
  id: string;
  domain: Exclude<SearchDomain, 'all'>;
  category: string;
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
  onSelect: () => void;
}

const DOMAIN_PILLS: { id: SearchDomain; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'vendors', label: 'الموردون والتوريد' },
  { id: 'people', label: 'الأشخاص والفرق' },
  { id: 'tasks', label: 'المهام (81)' },
  { id: 'sites_assets', label: 'المواقع والأصول' },
  { id: 'risks', label: 'المخاطر والقرارات' },
];

export const GlobalSearchModal: React.FC<Props> = ({
  open,
  lang = 'ar',
  state,
  onClose,
  onJump,
  onExportExcel,
}) => {
  const isEn = lang === 'en';
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<SearchDomain>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setDomain('all');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();

    const shortcuts: SearchHit[] = [
      {
        id: 'sc-vendors',
        domain: 'vendors',
        category: 'اختصارات سريعة',
        title: 'الموردون والدفعات (Seiko · Milesight · China Way · المحلي)',
        subtitle: 'متابعة 4 دفعات سايكو + 3 دفعات مايلسايت + العروض المحلية والكاميرات',
        badge: 'توريد',
        icon: Truck,
        onSelect: () => {
          onJump({ tab: 'execution', execSub: 'procurement' });
          onClose();
        },
      },
      {
        id: 'sc-roster',
        domain: 'people',
        category: 'اختصارات سريعة',
        title: `كشف الفرق والأشخاص (${(state.teamRoster || []).length} شخصًا ومرشحًا)`,
        subtitle: 'بحث وتعديل وإضافة بالاسم أو Aux أو الفرع (الرياض · جدة · دمام · مكة)',
        badge: 'فرق',
        icon: Users,
        onSelect: () => {
          onJump({ tab: 'execution', execSub: 'team_roster' });
          onClose();
        },
      },
      {
        id: 'sc-shokry',
        domain: 'tasks',
        category: 'اختصارات سريعة',
        title: 'تحديث المهام السريع (شكري أو أي بديل مكانه)',
        subtitle: 'تحديث حالة المهام، إضافة مهمة جديدة، أو السحب من OneDrive وبوابة المسح',
        icon: UserCheck,
        onSelect: () => {
          onJump({ tab: 'tasks_survey', tasksSub: 'shokry' });
          onClose();
        },
      },
      {
        id: 'sc-meeting',
        domain: 'tasks',
        category: 'اختصارات سريعة',
        title: 'مساعد اجتماعات الأحد والأربعاء الذكي',
        subtitle: 'استماع وترجمة وتحديث تلقائي للمهام من الاجتماعات',
        icon: Bot,
        onSelect: () => {
          onJump({ tab: 'meetings' });
          onClose();
        },
      },
      {
        id: 'sc-excel',
        domain: 'sites_assets',
        category: 'اختصارات سريعة',
        title: 'تصدير ملف Excel الشامل (كل جداول المشروع)',
        subtitle: 'تحميل كافة الجداول فورًا في ملف إكسل واحد',
        icon: FileSpreadsheet,
        onSelect: () => {
          onExportExcel();
          onClose();
        },
      },
    ];

    if (!q && domain === 'all') return shortcuts;

    const results: SearchHit[] = [];
    const matches = (text: string) => !q || text.toLowerCase().includes(q);

    // 1. VENDORS, PACKAGES, SEIKO BATCHES, MILESIGHT LOTS, LOCAL QUOTES, CAMERAS
    if (domain === 'all' || domain === 'vendors') {
      for (const p of state.procurementPackages) {
        if (matches(`${p.name} ${p.vendor} ${p.scopeSummary} ${p.currentDecision} ${p.openAction}`)) {
          results.push({
            id: `proc-${p.id}`,
            domain: 'vendors',
            category: 'حزمة توريد ومورد',
            title: `${p.vendor} — ${p.name}`,
            subtitle: `${p.scopeSummary} · ${p.openAction}`,
            badge: p.vendor,
            icon: Truck,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'procurement' });
              onClose();
            },
          });
        }
      }
      for (const b of state.seikoBatches) {
        if (matches(`seiko سايكو ${b.batchNo} ${b.dispatchDate} ${b.arrivalWindow} ${b.status}`)) {
          results.push({
            id: `seiko-${b.id}`,
            domain: 'vendors',
            category: 'دفعة Seiko RFID',
            title: `Seiko — ${b.batchNo} (${b.readers4Port} قارئ 4-port + ${b.readers8Port} قارئ 8-port)`,
            subtitle: `الشحن: ${b.dispatchDate} · الوصول للمخزن: ${b.arrivalWindow}`,
            badge: 'Seiko',
            icon: Truck,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'procurement' });
              onClose();
            },
          });
        }
      }
      for (const l of state.milesightLots) {
        if (matches(`milesight مايلسايت iot ${l.lotName} ${l.arrivalDate} ${l.blockerNote || ''}`)) {
          results.push({
            id: `ms-${l.id}`,
            domain: 'vendors',
            category: 'دفعة Milesight IoT',
            title: `Milesight — ${l.lotName} (${l.gateways} بوابة + ${l.sensors.toLocaleString('en-US')} حساس)`,
            subtitle: `الوصول: ${l.arrivalDate} ${l.blockerNote ? `· ${l.blockerNote}` : ''}`,
            badge: 'Milesight',
            icon: Truck,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'procurement' });
              onClose();
            },
          });
        }
      }
      for (const lq of state.localQuotes) {
        if (matches(`محلي عروض ${lq.item} ${lq.spec} ${lq.qty}`)) {
          results.push({
            id: `lq-${lq.id}`,
            domain: 'vendors',
            category: 'توريد وعرض محلي',
            title: `${lq.item} (${lq.qty.toLocaleString('en-US')} ${lq.unit})`,
            subtitle: `${lq.spec} · الحالة: ${lq.orderStatus === 'quoted_not_ordered' ? 'عرض سعر فقط' : lq.orderStatus}`,
            badge: 'محلي',
            icon: Truck,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'procurement' });
              onClose();
            },
          });
        }
      }
      for (const cm of state.cameraModelRefs) {
        if (matches(`كاميرا camera ${cm.model} ${cm.role} ${cm.notes}`)) {
          results.push({
            id: `cam-${cm.model}`,
            domain: 'vendors',
            category: 'موديلات الكاميرات',
            title: `${cm.model} (${cm.earlierQty} وحدة)`,
            subtitle: `${cm.role} · ${cm.notes}`,
            badge: 'كاميرات',
            icon: Truck,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'procurement' });
              onClose();
            },
          });
        }
      }
    }

    // 2. TEAM ROSTER (79 MEMBERS)
    if (domain === 'all' || domain === 'people') {
      for (const m of state.teamRoster || []) {
        if (matches(`${m.aux} ${m.nameAr} ${m.nameEn} ${m.branch} ${m.branchEn} ${m.role} ${m.assignedTeam}`)) {
          results.push({
            id: `tm-${m.id}`,
            domain: 'people',
            category: 'كشف الفرق والأشخاص',
            title: `${m.nameAr}${m.nameEn ? ` (${m.nameEn})` : ''}`,
            subtitle: `${m.aux ? `Aux: ${m.aux} · ` : ''}${m.branch} · ${m.role} · ${m.assignedTeam}`,
            badge: m.branch,
            icon: Users,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'team_roster', searchRosterQuery: m.aux || m.nameAr });
              onClose();
            },
          });
        }
        if (domain === 'all' && results.filter((r) => r.domain === 'people').length >= 6) break;
      }
    }

    // 3. PM TASKS (81 TASKS)
    if (domain === 'all' || domain === 'tasks') {
      for (const t of state.pmTasks) {
        if (matches(`${t.wbsCode} ${t.taskTitle} ${t.subTask} ${t.owner} ${t.trackCode} ${t.trackName} ${t.latestUpdate} ${t.status}`)) {
          results.push({
            id: `task-${t.id}`,
            domain: 'tasks',
            category: 'شيت المهام (تعديل فوري)',
            title: `${t.wbsCode} — ${t.taskTitle}`,
            subtitle: `المسؤول: ${t.owner} · الحالة: ${t.status}`,
            badge: t.trackCode,
            icon: UserCheck,
            onSelect: () => {
              onJump({ tab: 'tasks_survey', tasksSub: 'shokry', searchTaskQuery: t.wbsCode });
              onClose();
            },
          });
        }
        if (domain === 'all' && results.filter((r) => r.domain === 'tasks').length >= 6) break;
      }
    }

    // 4. ZONES, ASSETS (CMDB), TICKETS, SERVICE COMPANIES, MILESTONES
    if (domain === 'all' || domain === 'sites_assets') {
      for (const z of state.zones) {
        if (matches(`${z.name} ${z.enName} ${z.constraint} ${z.technicalFeature}`)) {
          results.push({
            id: `zone-${z.id}`,
            domain: 'sites_assets',
            category: 'المواقع الميدانية',
            title: z.name,
            subtitle: `النطاق: ${z.totalPoints} · مرصود: ${z.surveyedPoints} · مركّب: ${z.installedPoints}`,
            badge: 'موقع',
            icon: MapPin,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'field' });
              onClose();
            },
          });
        }
      }
      for (const a of state.assets) {
        if (matches(`${a.serialNumber} ${a.category} ${a.model} ${a.assignedPointCode} ${a.simOrMac} ${a.batchRef}`)) {
          results.push({
            id: `ast-${a.id}`,
            domain: 'sites_assets',
            category: 'سجل الأصول CMDB',
            title: `${a.serialNumber} — ${a.category}`,
            subtitle: `${a.model} · النقطة: ${a.assignedPointCode || 'المستودع'}`,
            badge: 'CMDB',
            icon: Cpu,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'assets' });
              onClose();
            },
          });
        }
      }
      for (const tk of state.tickets) {
        if (matches(`${tk.id} ${tk.title} ${tk.pointCode} ${tk.severity} ${tk.assignedTo} ${tk.pipeline}`)) {
          results.push({
            id: `tk-${tk.id}`,
            domain: 'sites_assets',
            category: 'بلاغات غرفة العمليات SLA',
            title: `${tk.id} (${tk.severity}) — ${tk.title}`,
            subtitle: `النقطة: ${tk.pointCode} · المسؤول: ${tk.assignedTo}`,
            badge: tk.severity,
            icon: Activity,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'operations' });
              onClose();
            },
          });
        }
      }
      for (const co of state.portalTelemetry.topCompanies) {
        if (matches(`شركة خدمة ${co.name}`)) {
          results.push({
            id: `co-${co.name}`,
            domain: 'sites_assets',
            category: 'شركة خدمة (بوابة المسح)',
            title: co.name,
            subtitle: `${co.sites} موقعًا مسجلًا على بوابة survey.nusukcard.net`,
            badge: 'شركة خدمة',
            icon: Building,
            onSelect: () => {
              onJump({ tab: 'tasks_survey', tasksSub: 'portal_full' });
              onClose();
            },
          });
        }
      }
      for (const ml of state.milestones) {
        if (matches(`${ml.title} ${ml.date} ${ml.authority} ${ml.notes}`)) {
          results.push({
            id: `ml-${ml.id}`,
            domain: 'sites_assets',
            category: 'معلم زمني رئيسي',
            title: `${ml.date} — ${ml.title}`,
            subtitle: `الجهة: ${ml.authority}`,
            badge: 'معلم',
            icon: CalendarClock,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'schedule' });
              onClose();
            },
          });
        }
      }
    }

    // 5. RISKS & EXECUTIVE DECISIONS
    if (domain === 'all' || domain === 'risks') {
      for (const d of state.executiveDecisions) {
        if (matches(`${d.title} ${d.owner} ${d.description} ${d.deadline}`)) {
          results.push({
            id: `dec-${d.id}`,
            domain: 'risks',
            category: 'قرار قيادي',
            title: d.title,
            subtitle: `المسؤول: ${d.owner} · الموعد: ${d.deadline}`,
            badge: 'قرار',
            icon: ShieldAlert,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'governance' });
              onClose();
            },
          });
        }
      }
      for (const r of state.risks) {
        if (matches(`${r.title} ${r.mitigation} ${r.severity}`)) {
          results.push({
            id: `risk-${r.id}`,
            domain: 'risks',
            category: 'سجل المخاطر',
            title: r.title,
            subtitle: `خطة التخفيف: ${r.mitigation}`,
            badge: `خطورة ${r.severity}/5`,
            icon: ShieldAlert,
            onSelect: () => {
              onJump({ tab: 'execution', execSub: 'governance' });
              onClose();
            },
          });
        }
      }
    }

    return results.slice(0, 20);
  }, [query, domain, state, onJump, onClose, onExportExcel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 accent-text shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search vendor (Seiko/Milesight), staff/Aux, task, serial, zone, or risk...'
                : 'ابحث باسم مورد (Seiko/Milesight)، موظف/Aux، مهمة، سيريال، موقع، أو خطر...'
            }
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="إغلاق البحث"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Domain Filter Pills */}
        <div className="px-4 py-2 bg-slate-50/80 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, ar: 'الكل', en: 'All' },
            { id: 'vendors' as const, ar: 'الموردون والتوريد', en: 'Vendors & Supply' },
            { id: 'people' as const, ar: 'الأشخاص والفرق', en: 'Staff & Teams' },
            { id: 'tasks' as const, ar: 'المهام (81)', en: 'Tasks (81)' },
            { id: 'sites_assets' as const, ar: 'المواقع والأصول', en: 'Zones & Assets' },
            { id: 'risks' as const, ar: 'المخاطر والقرارات', en: 'Risks & Decisions' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setDomain(p.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                domain === p.id
                  ? 'accent-bg text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {isEn ? p.en : p.ar}
            </button>
          ))}
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-3 space-y-1.5">
          {hits.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              لا توجد نتائج مطابقة لـ «{query}» — جرّب: Seiko، Milesight، كمال، 1012، منى، الحرم، Firmware، أو P1.
            </div>
          ) : (
            hits.map((h) => {
              const Icon = h.icon;
              return (
                <button
                  key={h.id}
                  onClick={h.onSelect}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/80 text-right transition group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="p-2 rounded-xl accent-soft-bg accent-text shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400">{h.category}</span>
                        {h.badge && (
                          <span className="px-1.5 py-0.5 rounded-md accent-soft-bg accent-text text-[10px] font-black">
                            {h.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                        {h.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{h.subtitle}</div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:accent-text shrink-0 transition" />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>{isEn ? 'Click any result to jump and edit immediately' : 'اضغط على أي نتيجة للانتقال الفوري وتحديثها'}</span>
          <span className="font-mono">{hits.length} {isEn ? 'results · ESC to close' : 'نتيجة · ESC للإغلاق'}</span>
        </div>
      </div>
    </div>
  );
};
