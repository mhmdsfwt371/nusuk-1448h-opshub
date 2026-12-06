import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Plus,
  Server,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AssumptionItem,
  MinistrySupportItem,
  ProjectState,
  RiskItem,
  StaffingItem,
  TeamLead,
} from '../types';
import { CollapsibleCard, SectionHeader, StatusBadge } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

const LEAD_FIELDS: EditorField[] = [
  { key: 'name', label: 'الاسم الكامل', type: 'text', required: true },
  { key: 'contactTag', label: 'التصنيف القيادي', type: 'text', required: true },
  { key: 'role', label: 'الدور والمسؤولية (عربي)', type: 'text', required: true, colSpan: 2 },
  { key: 'scope', label: 'نطاق العمل التفصيلي', type: 'textarea', required: true },
];

const STAFF_FIELDS: EditorField[] = [
  {
    key: 'group',
    label: 'الإدارة / المجموعة',
    type: 'select',
    options: [
      { value: 'إدارة المشروع', label: 'إدارة المشروع' },
      { value: 'البنية التحتية', label: 'البنية التحتية' },
      { value: 'البث وإنترنت الأشياء', label: 'البث وإنترنت الأشياء' },
      { value: 'التشغيل الميداني', label: 'التشغيل الميداني' },
      { value: 'مركز المراقبة (NOC)', label: 'مركز المراقبة (NOC)' },
      { value: 'المستودع والتهيئة', label: 'المستودع والتهيئة' },
    ],
  },
  { key: 'role', label: 'المسمى الوظيفي', type: 'text', required: true },
  { key: 'count', label: 'العدد المطلوب', type: 'number', required: true },
  { key: 'note', label: 'ملاحظات الورديات / المهام', type: 'text' },
];

const RISK_FIELDS: EditorField[] = [
  { key: 'title', label: 'عنوان الخطر الحرج', type: 'text', required: true, colSpan: 2 },
  { key: 'enabler', label: 'الجهة الممكّنة للمعالجة', type: 'text', required: true },
  {
    key: 'status',
    label: 'حالة الخطر',
    type: 'select',
    options: [
      { value: 'escalated', label: 'مصعّد للقيادة' },
      { value: 'open', label: 'مفتوح' },
      { value: 'mitigating', label: 'قيد المعالجة' },
      { value: 'closed', label: 'مُغلق' },
    ],
  },
  { key: 'likelihood', label: 'الاحتمالية (1 إلى 5)', type: 'number', required: true },
  { key: 'severity', label: 'الأثر / الشدة (1 إلى 5)', type: 'number', required: true },
  { key: 'impact', label: 'الأثر على المسار الحرج', type: 'textarea', required: true },
  { key: 'mitigation', label: 'خطة المعالجة المعتمدة', type: 'textarea', required: true },
  { key: 'linkedNote', label: 'ملاحظة ترابط مع قرارات أخرى', type: 'text', colSpan: 2 },
];

const ASSUMPTION_FIELDS: EditorField[] = [
  { key: 'statement', label: 'نص الافتراض التخطيطي', type: 'text', required: true, colSpan: 2 },
  { key: 'basis', label: 'الأساس المرجعي', type: 'text', required: true },
  { key: 'authority', label: 'الجهة التي تثبته', type: 'text', required: true },
  { key: 'confirmBy', label: 'موعد التثبيت المستهدف', type: 'date', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'confirmed', label: 'مثبّت' },
      { value: 'pending', label: 'بانتظار التثبيت' },
      { value: 'at_risk', label: 'في خطر / متأخر' },
    ],
  },
];

const SUPPORT_FIELDS: EditorField[] = [
  { key: 'title', label: 'بند الدعم المطلوب من الوزارة / الشركاء', type: 'text', required: true, colSpan: 2 },
  { key: 'authority', label: 'الجهة المعنية', type: 'text', required: true },
  {
    key: 'tier',
    label: 'درجة الاستعجال',
    type: 'select',
    options: [
      { value: 'immediate', label: 'فوري (أغسطس – سبتمبر)' },
      { value: 'near', label: 'قريب (سبتمبر – أكتوبر)' },
      { value: 'critical', label: 'حاسم (أكتوبر – ديسمبر)' },
    ],
  },
];

export const GovernanceView: React.FC<Props> = ({ state, onMutate }) => {
  const [subTab, setSubTab] = useState<'team' | 'risks' | 'support' | 'hosting'>('team');
  const [newTask, setNewTask] = useState('');
  const [newOwner, setNewOwner] = useState('أفاقي');
  const [newDay, setNewDay] = useState('هذا الأسبوع');

  const [editLead, setEditLead] = useState<TeamLead | null>(null);
  const [addLead, setAddLead] = useState(false);

  const [addStaff, setAddStaff] = useState(false);
  const [editStaffIdx, setEditStaffIdx] = useState<number | null>(null);

  const [editRisk, setEditRisk] = useState<RiskItem | null>(null);
  const [addRisk, setAddRisk] = useState(false);

  const [editAssum, setEditAssum] = useState<AssumptionItem | null>(null);
  const [addAssum, setAddAssum] = useState(false);

  const [addSupport, setAddSupport] = useState(false);

  const riskStatusCycle: RiskItem['status'][] = ['open', 'mitigating', 'escalated', 'closed'];
  const assumCycle: AssumptionItem['status'][] = ['pending', 'confirmed', 'at_risk'];

  const totalStaff = state.staffing.reduce((s, x) => s + x.count, 0);

  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onMutate((s) => ({
      ...s,
      actionItems: [
        {
          id: `act-${Date.now()}`,
          dayLabel: newDay.trim() || 'مهمة جديدة',
          task: newTask.trim(),
          owner: newOwner.trim() || 'أفاقي',
          done: false,
        },
        ...s.actionItems,
      ],
    }));
    setNewTask('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="الحوكمة، الفريق، المخاطر الحرجة، ونقاط دعم الوزارة"
        subtitle="إدارة كاملة (إضافة / تعديل / حذف / طي وتكبير) لفريق القيادة، التوظيف، المخاطر، الافتراضات، وقرارات الوزارة"
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'team', label: `الفريق والمسؤوليات (${totalStaff} فردًا)`, icon: Users },
          { id: 'risks', label: `المخاطر (${state.risks.length}) والافتراضات (${state.assumptions.length})`, icon: ShieldAlert },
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

      {/* Sub-tab 1: Team & Staffing */}
      {subTab === 'team' && (
        <div className="space-y-5">
          <CollapsibleCard
            title="قيادات المشروع ونقاط الاتصال الرئيسية"
            badge={`${state.teamLeads.length} قادة`}
            icon={<Users className="w-5 h-5" />}
            headerActions={
              <button
                onClick={() => setAddLead(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة مسؤول
              </button>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {state.teamLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                        {lead.contactTag}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button onClick={() => setEditLead(lead)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`حذف "${lead.name}"؟`)) {
                              onMutate((s) => ({ ...s, teamLeads: s.teamLeads.filter((x) => x.id !== lead.id) }));
                            }
                          }}
                          className="p-1 rounded hover:bg-rose-100 text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{lead.name}</h4>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">{lead.role}</p>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                    {lead.scope}
                  </p>
                </div>
              ))}
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title={`خطة التوظيف والفرق المركزية والميدانية (إجمالي ${totalStaff} كادرًا)`}
            icon={<Building2 className="w-5 h-5" />}
            headerActions={
              <button
                onClick={() => setAddStaff(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة بند وظيفي
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
              {['إدارة المشروع', 'البنية التحتية', 'البث وإنترنت الأشياء', 'التشغيل الميداني', 'مركز المراقبة (NOC)', 'المستودع والتهيئة'].map(
                (grp) => {
                  const items = state.staffing
                    .map((item, idx) => ({ item, idx }))
                    .filter((x) => x.item.group === grp);
                  const sum = items.reduce((a, b) => a + b.item.count, 0);
                  return (
                    <div
                      key={grp}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                        <span>{grp}</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400">{sum}</span>
                      </div>
                      <div className="space-y-2">
                        {items.map(({ item, idx }) => (
                          <div key={`${item.role}-${idx}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-700 dark:text-slate-300">{item.role}</span>
                              <div className="flex items-center gap-1">
                                <span className="font-mono font-bold">{item.count}</span>
                                <button onClick={() => setEditStaffIdx(idx)} className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400">
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    onMutate((s) => ({
                                      ...s,
                                      staffing: s.staffing.filter((_, i) => i !== idx),
                                    }));
                                  }}
                                  className="p-0.5 rounded hover:bg-rose-100 text-rose-400"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            {item.note && <div className="text-[10px] text-slate-500 mt-0.5">{item.note}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </CollapsibleCard>

          {/* NEW: Field Crews by Work Area (Slide 12) + Monthly Ramp-Up Plan (Slides 13-14) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-5">
              <CollapsibleCard
                title="الفرق الميدانية حسب منطقة العمل (40 فريق / 150 فني / 19 مهندس)"
                subtitle="موارد تخطيطية تُفعّل عند تحقق شرط البدء لكل منطقة"
                badge="5 مناطق"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2 px-2">المنطقة</th>
                        <th className="py-2 px-2 text-center">الفرق</th>
                        <th className="py-2 px-2 text-center">الفنيون</th>
                        <th className="py-2 px-2 text-center">المهندسون</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {state.areaCrews.map((ac) => (
                        <tr key={ac.id}>
                          <td className="py-2.5 px-2">
                            <div className="font-bold text-slate-900 dark:text-white">{ac.area}</div>
                            <div className="text-[10px] text-slate-500">{ac.startCondition}</div>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold">{ac.teams}</td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-emerald-600">{ac.technicians}</td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-sky-600">{ac.engineers}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CollapsibleCard>
            </div>

            <div className="xl:col-span-7">
              <CollapsibleCard
                title="خطة الاحتياج والتدرج الشهري للفرق (ديسمبر 2026 ← يوليو 2027)"
                subtitle="تفعيل تدريجي مرتبط بوصول شحنات مايلسايت وسايكو وجاهزية المواقع، ثم الفك في يونيو"
                badge="التدرج الشهري"
              >
                <div className="h-56 mb-4" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={state.monthlyStaffing}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="enMonth" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="technicians" name="الفنيون (Technicians)" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="teams" name="الفرق (Teams)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="engineers" name="المهندسون (Engineers)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
                  {state.monthlyStaffing.map((ms) => (
                    <div
                      key={ms.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{ms.month}: </span>
                        <span className="text-slate-600 dark:text-slate-300">{ms.workAndSupplyCondition}</span>
                      </div>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {ms.teams} فرق / {ms.technicians} فني / {ms.engineers} م
                      </span>
                    </div>
                  ))}
                </div>
              </CollapsibleCard>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Risks & Assumptions */}
      {subTab === 'risks' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 p-4 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <strong>تنبيه ترابط المخاطر الحرجة (#1 و #2):</strong> لا يكفي اعتماد تخصيص المخيمات قبل 15 نوفمبر وحده، بل يجب أن يتزامن معه إدراج شرط إلزام شركات الخدمة بإنهاء إنشاءات الإطارات المعدنية خلال شهر كامل ضمن العقود بمحضر جاهزية.
            </div>
          </div>

          <CollapsibleCard
            title="سجل المخاطر الحرجة وخطط المعالجة"
            badge={`${state.risks.length} مخاطر`}
            icon={<ShieldAlert className="w-5 h-5" />}
            headerActions={
              <button
                onClick={() => setAddRisk(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة خطر
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[880px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">الخطر</th>
                    <th className="py-2 px-2">الأثر على المسار الحرج</th>
                    <th className="py-2 px-2">خطة المعالجة</th>
                    <th className="py-2 px-2">الجهة الممكّنة</th>
                    <th className="py-2 px-2 text-center">الشدة</th>
                    <th className="py-2 px-2 text-center">الحالة</th>
                    <th className="py-2 px-2 text-center">تحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {state.risks.map((r, idx) => {
                    const score = r.likelihood * r.severity;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-2 font-mono font-bold">{idx + 1}</td>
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
                              onMutate((s) => ({
                                ...s,
                                risks: s.risks.map((x) => (x.id === r.id ? { ...x, status: next } : x)),
                              }));
                            }}
                          >
                            <StatusBadge status={r.status} />
                          </button>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => setEditRisk(r)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`حذف الخطر "${r.title}"؟`)) {
                                  onMutate((s) => ({ ...s, risks: s.risks.filter((x) => x.id !== r.id) }));
                                }
                              }}
                              className="p-1 rounded hover:bg-rose-100 text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title="سجل الافتراضات التخطيطية (لا رقم في الخطة بلا أساس معلن)"
            badge={`${state.assumptions.length} افتراضات`}
            headerActions={
              <button
                onClick={() => setAddAssum(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة افتراض
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">الافتراض التخطيطي</th>
                    <th className="py-2 px-2">الأساس</th>
                    <th className="py-2 px-2">الجهة التي تثبته</th>
                    <th className="py-2 px-2">موعد التثبيت</th>
                    <th className="py-2 px-2 text-center">الحالة</th>
                    <th className="py-2 px-2 text-center">تحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {state.assumptions.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-2 font-mono font-bold">{idx + 1}</td>
                      <td className="py-2.5 px-2 font-bold text-slate-900 dark:text-white">{a.statement}</td>
                      <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">{a.basis}</td>
                      <td className="py-2.5 px-2 font-semibold">{a.authority}</td>
                      <td className="py-2.5 px-2 font-mono">{a.confirmBy}</td>
                      <td className="py-2.5 px-2 text-center">
                        <button
                          onClick={() => {
                            const next = assumCycle[(assumCycle.indexOf(a.status) + 1) % assumCycle.length];
                            onMutate((s) => ({
                              ...s,
                              assumptions: s.assumptions.map((x) => (x.id === a.id ? { ...x, status: next } : x)),
                            }));
                          }}
                        >
                          <StatusBadge status={a.status} />
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => setEditAssum(a)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm('حذف هذا الافتراض؟')) {
                                onMutate((s) => ({ ...s, assumptions: s.assumptions.filter((x) => x.id !== a.id) }));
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
          </CollapsibleCard>
        </div>
      )}

      {/* Sub-tab 3: Ministry Support & Actions */}
      {subTab === 'support' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setAddSupport(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة نقطة دعم وزاري
              </button>
            </div>
            {(['immediate', 'near', 'critical'] as const).map((tier) => {
              const list = state.ministrySupport.filter((s) => s.tier === tier);
              const header =
                tier === 'immediate'
                  ? 'دعم فوري (أغسطس – سبتمبر)'
                  : tier === 'near'
                  ? 'دعم قريب (سبتمبر – أكتوبر)'
                  : 'دعم حاسم (أكتوبر – ديسمبر — يفتح المسار الحرج)';

              return (
                <CollapsibleCard key={tier} title={header} badge={`${list.filter((x) => x.done).length}/${list.length}`}>
                  <div className="space-y-2 text-xs">
                    {list.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-start justify-between gap-3 p-2.5 rounded-xl border transition ${
                          item.done
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 opacity-75'
                            : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() =>
                              onMutate((s) => ({
                                ...s,
                                ministrySupport: s.ministrySupport.map((m) =>
                                  m.id === item.id ? { ...m, done: !m.done } : m
                                ),
                              }))
                            }
                            className="mt-0.5 w-4 h-4 accent-emerald-600"
                          />
                          <span className={`font-semibold text-slate-900 dark:text-white ${item.done ? 'line-through' : ''}`}>
                            {item.title}
                          </span>
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-slate-500">{item.authority}</span>
                          <button
                            onClick={() =>
                              onMutate((s) => ({
                                ...s,
                                ministrySupport: s.ministrySupport.filter((m) => m.id !== item.id),
                              }))
                            }
                            className="p-1 text-rose-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CollapsibleCard>
              );
            })}
          </div>

          <div className="xl:col-span-5">
            <CollapsibleCard title="سجل المهام العاجلة والقرارات المفتوحة" badge={`${state.actionItems.filter((a) => !a.done).length} قائمة`}>
              <form onSubmit={handleAddAction} className="space-y-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl mb-3">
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
                    <Plus className="w-3.5 h-3.5" /> إضافة
                  </button>
                </div>
              </form>

              <div className="space-y-2 text-xs">
                {state.actionItems.map((act) => (
                  <div
                    key={act.id}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border ${
                      act.done
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 opacity-70'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={act.done}
                      onChange={() =>
                        onMutate((s) => ({
                          ...s,
                          actionItems: s.actionItems.map((a) => (a.id === act.id ? { ...a, done: !a.done } : a)),
                        }))
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-600 cursor-pointer"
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
                    <button
                      onClick={() =>
                        onMutate((s) => ({
                          ...s,
                          actionItems: s.actionItems.filter((a) => a.id !== act.id),
                        }))
                      }
                      className="p-1 text-rose-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </CollapsibleCard>
          </div>
        </div>
      )}

      {/* Sub-tab 4: Hosting */}
      {subTab === 'hosting' && (
        <CollapsibleCard
          title="حسم بيئة الاستضافة النهائية للنظام (أفاقي أم شركة علم)"
          subtitle="الموعد المستهدف للحسم: 31 أكتوبر 2026"
          icon={<Server className="w-5 h-5" />}
          headerActions={
            <div className="flex gap-1.5">
              {[
                { id: 'undecided', label: 'بانتظار الحسم' },
                { id: 'afaaqy', label: 'استضافة أفاقي' },
                { id: 'elm', label: 'نقل لشركة علم' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    onMutate((s) => ({ ...s, hostingSelection: opt.id as 'undecided' | 'afaaqy' | 'elm' }))
                  }
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                    state.hostingSelection === opt.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          }
        >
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
                        onClick={() =>
                          onMutate((s) => ({
                            ...s,
                            hostingChecklist: s.hostingChecklist.map((h) =>
                              h.id === hc.id ? { ...h, afaaqyReady: !h.afaaqyReady } : h
                            ),
                          }))
                        }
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
                        onClick={() =>
                          onMutate((s) => ({
                            ...s,
                            hostingChecklist: s.hostingChecklist.map((h) =>
                              h.id === hc.id ? { ...h, elmReady: !h.elmReady } : h
                            ),
                          }))
                        }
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
        </CollapsibleCard>
      )}

      {/* Modals */}
      <RecordEditorModal
        open={addLead || Boolean(editLead)}
        title={editLead ? 'تعديل مسؤول القيادة' : 'إضافة مسؤول قيادي جديد'}
        fields={LEAD_FIELDS}
        initialValues={editLead ? { ...editLead } : { name: '', contactTag: 'إدارة المشروع', role: '', scope: '' }}
        onClose={() => {
          setAddLead(false);
          setEditLead(null);
        }}
        onSave={(vals) => {
          if (editLead) {
            onMutate((s) => ({
              ...s,
              teamLeads: s.teamLeads.map((x) => (x.id === editLead.id ? ({ ...x, ...vals } as TeamLead) : x)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              teamLeads: [...s.teamLeads, { id: `tl-${Date.now()}`, ...(vals as Omit<TeamLead, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addStaff || editStaffIdx !== null}
        title={editStaffIdx !== null ? 'تعديل البند الوظيفي' : 'إضافة بند وظيفي جديد'}
        fields={STAFF_FIELDS}
        initialValues={
          editStaffIdx !== null && state.staffing[editStaffIdx]
            ? { ...state.staffing[editStaffIdx] }
            : { group: 'إدارة المشروع', role: '', count: 1, note: '' }
        }
        onClose={() => {
          setAddStaff(false);
          setEditStaffIdx(null);
        }}
        onSave={(vals) => {
          if (editStaffIdx !== null) {
            onMutate((s) => ({
              ...s,
              staffing: s.staffing.map((it, i) => (i === editStaffIdx ? (vals as unknown as StaffingItem) : it)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              staffing: [...s.staffing, vals as unknown as StaffingItem],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addRisk || Boolean(editRisk)}
        title={editRisk ? 'تعديل الخطر الحرج' : 'إضافة خطر جديد لسجل المخاطر'}
        fields={RISK_FIELDS}
        initialValues={
          editRisk
            ? { ...editRisk }
            : {
                title: '',
                enabler: 'الوزارة',
                status: 'open',
                likelihood: 3,
                severity: 4,
                impact: '',
                mitigation: '',
                linkedNote: '',
              }
        }
        onClose={() => {
          setAddRisk(false);
          setEditRisk(null);
        }}
        onSave={(vals) => {
          const clamped = {
            ...vals,
            likelihood: Math.max(1, Math.min(5, Number(vals.likelihood))) as 1 | 2 | 3 | 4 | 5,
            severity: Math.max(1, Math.min(5, Number(vals.severity))) as 1 | 2 | 3 | 4 | 5,
          };
          if (editRisk) {
            onMutate((s) => ({
              ...s,
              risks: s.risks.map((r) => (r.id === editRisk.id ? ({ ...r, ...clamped } as RiskItem) : r)),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              risks: [...s.risks, { id: Date.now(), ...(clamped as Omit<RiskItem, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addAssum || Boolean(editAssum)}
        title={editAssum ? 'تعديل الافتراض التخطيطي' : 'إضافة افتراض تخطيطي جديد'}
        fields={ASSUMPTION_FIELDS}
        initialValues={
          editAssum
            ? { ...editAssum }
            : { statement: '', basis: '', authority: 'الوزارة', confirmBy: '2026-12-31', status: 'pending' }
        }
        onClose={() => {
          setAddAssum(false);
          setEditAssum(null);
        }}
        onSave={(vals) => {
          if (editAssum) {
            onMutate((s) => ({
              ...s,
              assumptions: s.assumptions.map((a) =>
                a.id === editAssum.id ? ({ ...a, ...vals } as AssumptionItem) : a
              ),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              assumptions: [...s.assumptions, { id: Date.now(), ...(vals as Omit<AssumptionItem, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addSupport}
        title="إضافة نقطة دعم مطلوبة من الوزارة / الشركاء"
        fields={SUPPORT_FIELDS}
        initialValues={{ title: '', authority: 'الوزارة', tier: 'critical' }}
        onClose={() => setAddSupport(false)}
        onSave={(vals) => {
          const tier = vals.tier as MinistrySupportItem['tier'];
          const tierLabel =
            tier === 'immediate'
              ? 'فوري (أغسطس – سبتمبر)'
              : tier === 'near'
              ? 'قريب (سبتمبر – أكتوبر)'
              : 'حاسم (أكتوبر – ديسمبر)';
          onMutate((s) => ({
            ...s,
            ministrySupport: [
              ...s.ministrySupport,
              {
                id: `ms-${Date.now()}`,
                tier,
                tierLabel,
                title: String(vals.title),
                authority: String(vals.authority),
                done: false,
              },
            ],
          }));
        }}
      />
    </div>
  );
};
