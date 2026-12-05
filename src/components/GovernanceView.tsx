import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Plus,
  Server,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  ActionItem,
  AssumptionItem,
  HostingChecklistItem,
  ProjectState,
  RiskItem,
} from '../types';
import { SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  onUpdateRisk: (id: number, patch: Partial<RiskItem>) => void;
  onUpdateAssumption: (id: number, patch: Partial<AssumptionItem>) => void;
  onToggleSupport: (id: string) => void;
  onToggleAction: (id: string) => void;
  onAddAction: (item: ActionItem) => void;
  onSetHosting: (sel: 'undecided' | 'afaaqy' | 'elm') => void;
  onUpdateHostingCheck: (id: string, patch: Partial<HostingChecklistItem>) => void;
}

export const GovernanceView: React.FC<Props> = ({
  state,
  onUpdateRisk,
  onUpdateAssumption,
  onToggleSupport,
  onToggleAction,
  onAddAction,
  onSetHosting,
  onUpdateHostingCheck,
}) => {
  const [subTab, setSubTab] = useState<'team' | 'risks' | 'support' | 'hosting'>('team');
  const [newTask, setNewTask] = useState('');
  const [newOwner, setNewOwner] = useState('أفاقي');
  const [newDay, setNewDay] = useState('هذا الأسبوع');

  const riskStatusCycle: RiskItem['status'][] = ['open', 'mitigating', 'escalated', 'closed'];
  const assumCycle: AssumptionItem['status'][] = ['pending', 'confirmed', 'at_risk'];

  const totalStaff = state.staffing.reduce((s, x) => s + x.count, 0);

  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onAddAction({
      id: `act-${Date.now()}`,
      dayLabel: newDay.trim() || 'مهمة جديدة',
      task: newTask.trim(),
      owner: newOwner.trim() || 'أفاقي',
      done: false,
    });
    setNewTask('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="الحوكمة، الفريق، المخاطر الحرجة، ونقاط دعم الوزارة"
        subtitle="الهيكل التنظيمي للقيادة والفرق المركزية والميدانية، سجل المخاطر الـ 7 والافتراضات الـ 9، وطلبات الدعم والاستضافة"
      />

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'team', label: `الفريق والمسؤوليات (${totalStaff} فردًا)`, icon: Users },
          { id: 'risks', label: `المخاطر الحرجة (${state.risks.length}) والافتراضات (${state.assumptions.length})`, icon: ShieldAlert },
          { id: 'support', label: `نقاط دعم الوزارة (${state.ministrySupport.filter((s) => !s.done).length} مفتوحة) والمهام`, icon: ClipboardList },
          { id: 'hosting', label: 'مسار الاستضافة (أفاقي أم علم)', icon: Server },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                subTab === t.id
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: Leadership & Staffing */}
      {subTab === 'team' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {state.teamLeads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold mb-2">
                    {lead.contactTag}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{lead.name}</h4>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">{lead.role}</p>
                </div>
                <p className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {lead.scope}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-600" />
              خطة التوظيف والفرق المركزية والإشرافية والميدانية (إجمالي {totalStaff} كادرًا)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
              {['إدارة المشروع', 'البنية التحتية', 'البث وإنترنت الأشياء', 'التشغيل الميداني', 'مركز المراقبة (NOC)', 'المستودع والتهيئة'].map(
                (grp) => {
                  const items = state.staffing.filter((s) => s.group === grp);
                  const sum = items.reduce((a, b) => a + b.count, 0);
                  return (
                    <div
                      key={grp}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                        <span>{grp}</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400">{sum}</span>
                      </div>
                      <div className="space-y-1.5">
                        {items.map((it) => (
                          <div key={it.role}>
                            <div className="flex justify-between">
                              <span className="text-slate-700 dark:text-slate-300">{it.role}</span>
                              <span className="font-mono font-bold">{it.count}</span>
                            </div>
                            {it.note && <div className="text-[10px] text-slate-500 mt-0.5">{it.note}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: 7 Critical Risks + 9 Assumptions */}
      {subTab === 'risks' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 p-4 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <strong>تنبيه ترابط المخاطر الحرجة (#1 و #2):</strong> لا يكفي اعتماد تخصيص المخيمات قبل 15 نوفمبر وحده، بل يجب أن يتزامن معه إدراج شرط إلزام شركات الخدمة بإنهاء إنشاءات الإطارات المعدنية خلال شهر كامل ضمن العقود بمحضر جاهزية.
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              سجل المخاطر الحرجة وخطط المعالجة (7 مخاطر ذات أثر مباشر على المسار الحرج)
            </h3>
            <table className="w-full text-right text-xs min-w-[850px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">الخطر</th>
                  <th className="py-2 px-2">الأثر على المسار الحرج</th>
                  <th className="py-2 px-2">خطة المعالجة</th>
                  <th className="py-2 px-2">الجهة الممكّنة</th>
                  <th className="py-2 px-2 text-center">الشدة</th>
                  <th className="py-2 px-2 text-center">الحالة (انقر)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.risks.map((r) => {
                  const score = r.likelihood * r.severity;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-2 font-mono font-bold">{r.id}</td>
                      <td className="py-3 px-2 font-bold text-slate-900 dark:text-white max-w-xs">
                        {r.title}
                        {r.linkedNote && (
                          <div className="text-[10px] font-normal text-rose-600 dark:text-rose-400 mt-0.5">
                            {r.linkedNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300 max-w-xs">{r.impact}</td>
                      <td className="py-3 px-2 text-emerald-800 dark:text-emerald-300 max-w-xs">{r.mitigation}</td>
                      <td className="py-3 px-2 font-semibold">{r.enabler}</td>
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono font-bold ${
                            score >= 20
                              ? 'bg-rose-600 text-white'
                              : score >= 12
                              ? 'bg-amber-500 text-white'
                              : 'bg-sky-600 text-white'
                          }`}
                        >
                          {score}/25
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => {
                            const next = riskStatusCycle[(riskStatusCycle.indexOf(r.status) + 1) % riskStatusCycle.length];
                            onUpdateRisk(r.id, { status: next });
                          }}
                          className="cursor-pointer"
                        >
                          <StatusBadge status={r.status} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 9 Assumptions Register */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              سجل الافتراضات التخطيطية الـ 9 (لا رقم في الخطة بلا أساس معلن)
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              بيان الصلاحية: يجب تثبيت كل افتراض من الجهة المختصة قبل الموعد المحدد، وفي حال تغيّره يُحدّث الجدول الزمني المرتبط به.
            </p>
            <table className="w-full text-right text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">الافتراض التخطيطي</th>
                  <th className="py-2 px-2">الأساس</th>
                  <th className="py-2 px-2">الجهة التي تثبته</th>
                  <th className="py-2 px-2">موعد التثبيت</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.assumptions.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 px-2 font-mono font-bold">{a.id}</td>
                    <td className="py-2.5 px-2 font-bold text-slate-900 dark:text-white">{a.statement}</td>
                    <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">{a.basis}</td>
                    <td className="py-2.5 px-2 font-semibold">{a.authority}</td>
                    <td className="py-2.5 px-2 font-mono">{a.confirmBy}</td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        onClick={() => {
                          const next = assumCycle[(assumCycle.indexOf(a.status) + 1) % assumCycle.length];
                          onUpdateAssumption(a.id, { status: next });
                        }}
                        className="cursor-pointer"
                      >
                        <StatusBadge status={a.status} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Ministry Support Requests + Weekly Actions */}
      {subTab === 'support' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-4">
            {(['immediate', 'near', 'critical'] as const).map((tier) => {
              const list = state.ministrySupport.filter((s) => s.tier === tier);
              const header =
                tier === 'immediate'
                  ? 'دعم فوري (أغسطس – سبتمبر)'
                  : tier === 'near'
                  ? 'دعم قريب (سبتمبر – أكتوبر)'
                  : 'دعم حاسم (أكتوبر – ديسمبر — يفتح المسار الحرج)';
              const badgeColor =
                tier === 'critical'
                  ? 'text-rose-700 dark:text-rose-400'
                  : tier === 'near'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400';

              return (
                <div
                  key={tier}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm"
                >
                  <h4 className={`font-bold text-sm mb-3 ${badgeColor}`}>{header}</h4>
                  <div className="space-y-2 text-xs">
                    {list.map((item) => (
                      <label
                        key={item.id}
                        className={`flex items-start justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition ${
                          item.done
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 line-through opacity-75'
                            : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => onToggleSupport(item.id)}
                            className="mt-0.5 w-4 h-4 accent-emerald-600"
                          />
                          <span className="font-semibold text-slate-900 dark:text-white">{item.title}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 whitespace-nowrap">{item.authority}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Weekly Action Tracker */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm h-fit space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              خطة العمل العاجلة ومتابعة القرارات المفتوحة
            </h3>

            <form onSubmit={handleAddAction} className="space-y-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="أضف مهمة أو قرار متابعة جديد للفريق..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <div className="flex gap-2">
                <input
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  placeholder="المسؤول"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  placeholder="الموعد"
                  className="w-28 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  إضافة
                </button>
              </div>
            </form>

            <div className="space-y-2 text-xs">
              {state.actionItems.map((act) => (
                <label
                  key={act.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    act.done
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 opacity-70'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={act.done}
                    onChange={() => onToggleAction(act.id)}
                    className="mt-0.5 w-4 h-4 accent-emerald-600"
                  />
                  <div className="flex-1">
                    <div className={`font-semibold text-slate-900 dark:text-white ${act.done ? 'line-through' : ''}`}>
                      {act.task}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>المسؤول: {act.owner}</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">{act.dayLabel}</span>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 4: Hosting Track (AFAQY vs Elm) */}
      {subTab === 'hosting' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                حسم بيئة الاستضافة النهائية للنظام (أفاقي كما في 1447هـ أم النقل إلى بيئة شركة عَلم)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                الموعد المستهدف للحسم: 31 أكتوبر 2026 — تمضي أفاقي بالاستضافة الحالية مع حصر مستلزمات النقل لاستيعاب أي قرار دون أثر على الجدول.
              </p>
            </div>
            <div className="flex gap-2">
              {[
                { id: 'undecided', label: 'بانتظار الحسم' },
                { id: 'afaaqy', label: 'استضافة أفاقي (حالية)' },
                { id: 'elm', label: 'نقل لبيئة شركة علم' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onSetHosting(opt.id as 'undecided' | 'afaaqy' | 'elm')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    state.hostingSelection === opt.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">متطلب جاهزية الاستضافة والأمن السيبراني</th>
                  <th className="py-2.5 px-2 text-center">بيئة أفاقي</th>
                  <th className="py-2.5 px-2 text-center">بيئة شركة علم</th>
                  <th className="py-2.5 px-2">ملاحظات فنية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.hostingChecklist.map((hc) => (
                  <tr key={hc.id}>
                    <td className="py-3 px-2 font-bold text-slate-900 dark:text-white">{hc.label}</td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => onUpdateHostingCheck(hc.id, { afaaqyReady: !hc.afaaqyReady })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                          hc.afaaqyReady
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {hc.afaaqyReady ? 'جاهز' : 'غير جاهز'}
                      </button>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => onUpdateHostingCheck(hc.id, { elmReady: !hc.elmReady })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                          hc.elmReady
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {hc.elmReady ? 'جاهز' : 'معلّق'}
                      </button>
                    </td>
                    <td className="py-3 px-2 text-slate-500 dark:text-slate-400">{hc.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
