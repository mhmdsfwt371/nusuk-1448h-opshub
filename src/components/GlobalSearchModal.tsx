import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  CloudLightning,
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

interface SearchHit {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
  onSelect: () => void;
}

export const GlobalSearchModal: React.FC<Props> = ({
  open,
  state,
  onClose,
  onJump,
  onExportExcel,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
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
        id: 'sc-shokry',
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
        id: 'sc-portal',
        category: 'اختصارات سريعة',
        title: 'بوابة المسح الميداني (survey.nusukcard.net) والـ 81 مهمة',
        subtitle: `الممسوح منذ أغسطس: ${state.portalTelemetry.surveyedFromAugust} · العوائق: ${state.portalTelemetry.withObstaclesCount}`,
        icon: CloudLightning,
        onSelect: () => {
          onJump({ tab: 'tasks_survey', tasksSub: 'portal_full' });
          onClose();
        },
      },
      {
        id: 'sc-meeting',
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
        category: 'اختصارات سريعة',
        title: 'تصدير ملف Excel الشامل (16 شيت)',
        subtitle: 'تحميل كافة جداول المشروع فورًا في ملف إكسل واحد',
        icon: FileSpreadsheet,
        onSelect: () => {
          onExportExcel();
          onClose();
        },
      },
    ];

    if (!q) return shortcuts;

    const results: SearchHit[] = [];

    // 1. Search Team Roster (79 members)
    for (const m of state.teamRoster || []) {
      const hay = `${m.aux} ${m.nameAr} ${m.nameEn} ${m.branch} ${m.branchEn} ${m.role} ${m.assignedTeam}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `tm-${m.id}`,
          category: 'كشف الفرق والأشخاص',
          title: `${m.nameAr} ${m.nameEn ? `(${m.nameEn})` : ''}`,
          subtitle: `${m.aux ? `Aux: ${m.aux} · ` : ''}${m.branch} · ${m.role}`,
          badge: m.branch,
          icon: Users,
          onSelect: () => {
            onJump({ tab: 'execution', execSub: 'team_roster', searchRosterQuery: m.aux || m.nameAr });
            onClose();
          },
        });
      }
      if (results.length >= 8) break;
    }

    // 2. Search 81 PM Tasks
    for (const t of state.pmTasks) {
      const hay = `${t.wbsCode} ${t.taskTitle} ${t.subTask} ${t.owner} ${t.trackCode} ${t.trackName} ${t.latestUpdate} ${t.status}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `task-${t.id}`,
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
      if (results.length >= 10) break;
    }

    // 2. Search 11 Zones
    for (const z of state.zones) {
      const hay = `${z.name} ${z.enName} ${z.constraint} ${z.technicalFeature}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `zone-${z.id}`,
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

    // 3. Search Executive Decisions
    for (const d of state.executiveDecisions) {
      const hay = `${d.title} ${d.owner} ${d.description} ${d.deadline}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `dec-${d.id}`,
          category: 'القرارات القيادية',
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

    // 4. Search Procurement Packages & Seiko/Milesight
    for (const p of state.procurementPackages) {
      const hay = `${p.name} ${p.vendor} ${p.scopeSummary} ${p.openAction}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `proc-${p.id}`,
          category: 'التوريد والمشتريات',
          title: p.name,
          subtitle: `المورد: ${p.vendor} · ${p.scopeSummary}`,
          badge: 'توريد',
          icon: Truck,
          onSelect: () => {
            onJump({ tab: 'execution', execSub: 'procurement' });
            onClose();
          },
        });
      }
    }

    // 5. Search Shortcuts
    for (const sc of shortcuts) {
      if (`${sc.title} ${sc.subtitle}`.toLowerCase().includes(q)) {
        results.push(sc);
      }
    }

    return results.slice(0, 14);
  }, [query, state, onJump, onClose, onExportExcel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4 no-print"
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
            placeholder="ابحث عن أي مهمة، موقع (منى/عرفات/الحرم)، مورد (Seiko/Milesight)، أو قرار..."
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

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1.5">
          {hits.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              لا توجد نتائج مطابقة لـ «{query}» — جرّب كلمة أخرى مثل: منى، الحرم، كاميرا، PM-03، Seiko.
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
          <span>اضغط على أي نتيجة للوصول للمعلومة وتحديثها فورًا</span>
          <span className="font-mono">ESC للإغلاق</span>
        </div>
      </div>
    </div>
  );
};
