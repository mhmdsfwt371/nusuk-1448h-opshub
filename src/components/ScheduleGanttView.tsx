import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  FileCode2,
  FileSpreadsheet,
  Filter,
  GitBranch,
  Plus,
  Sliders,
  Trash2,
} from 'lucide-react';
import { ExecutionWindow, Milestone, ProjectPhase, ProjectState, StatusLevel } from '../types';
import { SectionHeader, StatusBadge } from './ui';
import { EditorField, RecordEditorModal } from './RecordEditorModal';
import {
  exportProjectToExcel,
  exportToMSProjectXML,
  exportToPrimaveraXER,
} from '../utils/exporters';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

const TIMELINE_START = new Date('2026-08-01').getTime();
const TIMELINE_END = new Date('2027-07-05').getTime();
const TOTAL_SPAN = TIMELINE_END - TIMELINE_START;

function pctOffset(dateStr: string): number {
  const t = new Date(dateStr).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.min(100, ((t - TIMELINE_START) / TOTAL_SPAN) * 100));
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const PHASE_FIELDS: EditorField[] = [
  { key: 'stageNum', label: 'رقم المرحلة', type: 'number', required: true },
  { key: 'owner', label: 'الجهة المسؤولة', type: 'text', required: true },
  { key: 'name', label: 'اسم المرحلة (عربي)', type: 'text', required: true },
  { key: 'enName', label: 'اسم المرحلة (إنجليزي لـ Primavera)', type: 'text', required: true, dir: 'ltr' },
  { key: 'startDate', label: 'تاريخ البدء', type: 'date', required: true },
  { key: 'endDate', label: 'تاريخ الانتهاء', type: 'date', required: true },
  { key: 'calendarDays', label: 'الأيام التقويمية', type: 'number', required: true },
  { key: 'workingDays', label: 'أيام العمل الفعلية (0 إن لم ينطبق)', type: 'number' },
  { key: 'holidayLossDays', label: 'أيام الفاقد والعطلات', type: 'number' },
  { key: 'progress', label: 'نسبة الإنجاز % (0 - 100)', type: 'number', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'pending', label: 'بانتظار البدء' },
      { value: 'in_progress', label: 'قيد التنفيذ' },
      { value: 'at_risk', label: 'في خطر / قرار مفتوح' },
      { value: 'done', label: 'منجز' },
      { value: 'blocked', label: 'متوقف / عائق' },
    ],
  },
  { key: 'isCritical', label: 'ضمن المسار الحرج (Critical Path)', type: 'checkbox' },
  { key: 'isControlGate', label: 'بوابة تحكم رئيسية (Control Gate)', type: 'checkbox' },
  { key: 'notes', label: 'ملاحظات وتفاصيل المرحلة', type: 'textarea' },
];

const MILESTONE_FIELDS: EditorField[] = [
  { key: 'title', label: 'عنوان المعلم الرئيسي', type: 'text', required: true, colSpan: 2 },
  { key: 'date', label: 'التاريخ المستهدف', type: 'date', required: true },
  { key: 'authority', label: 'الجهة صاحبة القرار / التنفيذ', type: 'text', required: true },
  {
    key: 'status',
    label: 'الحالة',
    type: 'select',
    options: [
      { value: 'pending', label: 'بانتظار البدء' },
      { value: 'in_progress', label: 'قيد التنفيذ' },
      { value: 'at_risk', label: 'في خطر / قرار مفتوح' },
      { value: 'done', label: 'منجز' },
    ],
  },
  { key: 'isDecisionGate', label: 'نقطة قرار حاكمة (Decision Gate)', type: 'checkbox' },
  { key: 'notes', label: 'ملاحظات المتابعة', type: 'textarea' },
];

const WINDOW_FIELDS: EditorField[] = [
  { key: 'name', label: 'اسم النافذة الزمنية', type: 'text', required: true, colSpan: 2 },
  { key: 'startDate', label: 'تاريخ البدء', type: 'date', required: true },
  { key: 'endDate', label: 'تاريخ الانتهاء', type: 'date', required: true },
  { key: 'rule', label: 'الضابط المنظم للأعمال', type: 'textarea', required: true },
];

export const ScheduleGanttView: React.FC<Props> = ({ state, onMutate }) => {
  const [allocDelayDays, setAllocDelayDays] = useState(0);
  const [poDelayDays, setPoDelayDays] = useState(0);
  const [teamProductivityPct, setTeamProductivityPct] = useState(100);
  const [onlyDecisionGates, setOnlyDecisionGates] = useState(false);

  const [editingPhase, setEditingPhase] = useState<ProjectPhase | null>(null);
  const [addingPhase, setAddingPhase] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [addingMilestone, setAddingMilestone] = useState(false);
  const [editingWindow, setEditingWindow] = useState<ExecutionWindow | null>(null);

  const sim = useMemo(() => {
    const governingDelay = Math.max(allocDelayDays, poDelayDays);
    const requiredWorkDays = Math.ceil(30 / (teamProductivityPct / 100));
    const availableWorkDaysBeforeMar31 = Math.max(0, 90 - Math.round(governingDelay * 0.84));
    const marginWorkDays = availableWorkDaysBeforeMar31 - requiredWorkDays;

    const projectedStart = addDays('2026-12-15', governingDelay);
    const projectedInstallCalDays = Math.ceil(requiredWorkDays * 1.189);
    const projectedFinish = addDays(projectedStart, projectedInstallCalDays);

    const mar31 = new Date('2027-03-31').getTime();
    const apr14 = new Date('2027-04-14').getTime();
    const finishMs = new Date(projectedFinish).getTime();

    let verdict: 'safe' | 'buffer_used' | 'breach' = 'safe';
    if (finishMs > apr14) verdict = 'breach';
    else if (finishMs > mar31) verdict = 'buffer_used';

    const availCalToApr14 = Math.max(1, Math.round((apr14 - new Date(projectedStart).getTime()) / 86400000));
    const availWorkToApr14 = Math.max(1, Math.floor(availCalToApr14 / 1.189));
    const neededTeams = Math.ceil((40 * requiredWorkDays) / availWorkToApr14);

    return {
      governingDelay,
      requiredWorkDays,
      marginWorkDays,
      projectedStart,
      projectedFinish,
      verdict,
      extraTeamsNeeded: Math.max(0, neededTeams - 40),
    };
  }, [allocDelayDays, poDelayDays, teamProductivityPct]);

  const months = [
    { label: 'أغسطس 26', date: '2026-08-01' },
    { label: 'أكتوبر 26', date: '2026-10-01' },
    { label: 'ديسمبر 26', date: '2026-12-01' },
    { label: 'فبراير 27', date: '2027-02-01' },
    { label: 'أبريل 27', date: '2027-04-01' },
    { label: 'مايو 27 (عرفة)', date: '2027-05-15' },
    { label: 'يوليو 27', date: '2027-07-01' },
  ];

  const filteredMilestones = onlyDecisionGates
    ? state.milestones.filter((m) => m.isDecisionGate)
    : state.milestones;

  const statusCycle: StatusLevel[] = ['pending', 'in_progress', 'at_risk', 'done'];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="الجدول الزمني الرئيسي والمسار الحرج (Primavera P6 / MS Project Engine)"
        subtitle="تحكم كامل في إضافة وتعديل وحذف المراحل، النوافذ الزمنية، والمعالم الرئيسية — مع محاكي المسار الحرج وتصدير P6"
        actions={
          <>
            <button
              onClick={() => setAddingPhase(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              إضافة مرحلة (WBS)
            </button>
            <button
              onClick={() => exportToPrimaveraXER(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shadow-sm"
            >
              <Download className="w-4 h-4" />
              Primavera (.xer)
            </button>
            <button
              onClick={() => exportToMSProjectXML(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold shadow-sm"
            >
              <FileCode2 className="w-4 h-4" />
              MS Project (.xml)
            </button>
            <button
              onClick={() => exportProjectToExcel(state)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel
            </button>
          </>
        }
      />

      {/* Interactive Critical Path Delay Simulator */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                محاكي أثر التأخير على المسار الحرج (What-If CPM Simulator)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختبر فورًا أثر تأخر التخصيص (15 نوفمبر) أو أوامر الشراء (15 أكتوبر) أو كفاءة الفرق على حد الإيقاف (14 أبريل 2027)
              </p>
            </div>
          </div>
          {(allocDelayDays > 0 || poDelayDays > 0 || teamProductivityPct !== 100) && (
            <button
              onClick={() => {
                setAllocDelayDays(0);
                setPoDelayDays(0);
                setTeamProductivityPct(100);
              }}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 underline"
            >
              إعادة الضبط للخطة المعتمدة
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>تأخير تخصيص المخيمات (بعد 15 نوفمبر 2026)</span>
                <span className="text-rose-600 dark:text-rose-400 font-mono">+{allocDelayDays} يوم</span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                value={allocDelayDays}
                onChange={(e) => setAllocDelayDays(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>تأخير التوريد والشحن (بعد 15 ديسمبر 2026)</span>
                <span className="text-amber-600 dark:text-amber-400 font-mono">+{poDelayDays} يوم</span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                value={poDelayDays}
                onChange={(e) => setPoDelayDays(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>إنتاجية فرق التركيب الميداني (المعيار = 100% / 30 يوم عمل)</span>
                <span className="text-sky-600 dark:text-sky-400 font-mono">{teamProductivityPct}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={140}
                step={5}
                value={teamProductivityPct}
                onChange={(e) => setTeamProductivityPct(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>
          </div>

          <div
            className={`lg:col-span-5 rounded-xl p-4 border ${
              sim.verdict === 'safe'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                : sim.verdict === 'buffer_used'
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm mb-2">
              {sim.verdict === 'safe' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertOctagon className={`w-5 h-5 ${sim.verdict === 'breach' ? 'text-rose-600' : 'text-amber-600'}`} />
              )}
              <span>
                {sim.verdict === 'safe'
                  ? 'آمن — داخل هدف الإغلاق (31 مارس 2027)'
                  : sim.verdict === 'buffer_used'
                  ? 'تحذير — تم استهلاك الاحتياطي الزمني (1–14 أبريل)!'
                  : 'خطر حرج — اختراق موعد إيقاف الأعمال (14 أبريل 2027)!'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs mt-2">
              <div className="bg-white/80 dark:bg-slate-900/60 p-2.5 rounded-lg">
                <div className="text-slate-500">بدء التركيب المتوقع</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{sim.projectedStart}</div>
              </div>
              <div className="bg-white/80 dark:bg-slate-900/60 p-2.5 rounded-lg">
                <div className="text-slate-500">نهاية التركيب المتوقعة</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{sim.projectedFinish}</div>
              </div>
              <div className="bg-white/80 dark:bg-slate-900/60 p-2.5 rounded-lg">
                <div className="text-slate-500">أيام العمل المطلوبة</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{sim.requiredWorkDays} يوم عمل</div>
              </div>
              <div className="bg-white/80 dark:bg-slate-900/60 p-2.5 rounded-lg">
                <div className="text-slate-500">الهامش المتبقي قبل 31 مارس</div>
                <div
                  className={`font-bold mt-0.5 ${
                    sim.marginWorkDays >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'
                  }`}
                >
                  {sim.marginWorkDays >= 0 ? `+${sim.marginWorkDays} يوم عمل` : `${sim.marginWorkDays} يوم عجز`}
                </div>
              </div>
            </div>
            {sim.verdict === 'breach' && (
              <p className="mt-2.5 text-xs font-semibold text-rose-800 dark:text-rose-300">
                توصية الإنقاذ الفورية: إضافة <strong>+{sim.extraTeamsNeeded}</strong> فريق تركيب إضافي فوق الـ 40 فريقًا، وتقديم ممرات منى المستقلة عن التخصيص.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4 Governing Mashaer Execution Windows (Editable!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {state.windows.map((win) => {
          const styles = {
            emerald: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
            amber: 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
            orange: 'border-orange-300 dark:border-orange-800 bg-orange-50/70 dark:bg-orange-950/30 text-orange-900 dark:text-orange-200',
            rose: 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200',
          }[win.color];

          return (
            <div key={win.id} className={`rounded-xl border p-3.5 ${styles}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm">{win.name}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingWindow(win)}
                    className="p-1 rounded hover:bg-black/10"
                    title="تعديل النافذة الزمنية"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <Calendar className="w-4 h-4 opacity-70" />
                </div>
              </div>
              <div className="font-mono text-xs font-semibold mt-1">
                {win.startDate} → {win.endDate}
              </div>
              <p className="text-xs opacity-90 mt-1.5">{win.rule}</p>
            </div>
          );
        })}
      </div>

      {/* Visual Gantt Chart + Full Phase CRUD */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                مخطط جانت التفاعلي (Gantt Chart — {state.phases.length} مراحل)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يمكنك تعديل نسبة الإنجاز بالسحب، أو فتح نافذة التعديل لتغيير التواريخ والمسؤوليات
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-rose-600 inline-block" /> مسار حرج (CPM)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> مسار موازٍ
            </span>
          </div>
        </div>

        <div className="min-w-[880px]">
          <div className="grid grid-cols-12 gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
            <div className="col-span-4">المرحلة / المسؤول</div>
            <div className="col-span-5 relative h-5" dir="ltr">
              {months.map((m) => (
                <span
                  key={m.label}
                  style={{ left: `${pctOffset(m.date)}%` }}
                  className="absolute -translate-x-1/2 whitespace-nowrap text-[10px]"
                >
                  {m.label}
                </span>
              ))}
            </div>
            <div className="col-span-3 text-center">الإنجاز / الحالة / تحكم</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.phases.map((p) => {
              const left = pctOffset(p.startDate);
              const right = pctOffset(p.endDate);
              const width = Math.max(2.5, right - left);
              const barColor = p.isCritical ? 'bg-rose-600' : 'bg-emerald-600';

              return (
                <div
                  key={p.id}
                  className="grid grid-cols-12 gap-2 py-3 items-center hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1"
                >
                  <div className="col-span-4 pr-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {p.stageNum}
                      </span>
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{p.name}</span>
                      {p.isControlGate && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold">
                          بوابة
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {p.owner} · <span className="font-mono">{p.startDate} → {p.endDate}</span>
                    </div>
                  </div>

                  <div className="col-span-5 relative h-7 bg-slate-100/80 dark:bg-slate-800/70 rounded-lg overflow-hidden" dir="ltr">
                    <div
                      title="يوم عرفة 15 مايو 2027"
                      style={{ left: `${pctOffset('2027-05-15')}%` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-gold-500/80 z-10"
                    />
                    <div
                      title="حد إيقاف الأعمال 14 أبريل 2027"
                      style={{ left: `${pctOffset('2027-04-14')}%` }}
                      className="absolute top-0 bottom-0 w-0.5 border-r border-dashed border-rose-500 z-10"
                    />
                    <div
                      style={{ left: `${left}%`, width: `${width}%` }}
                      title={`${p.name}: ${p.startDate} → ${p.endDate} (${p.progress}%)`}
                      className={`absolute top-1 bottom-1 rounded-md ${barColor}/25 border ${
                        p.isCritical ? 'border-rose-500/70' : 'border-emerald-500/70'
                      } overflow-hidden`}
                    >
                      <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${p.progress}%` }} />
                    </div>
                  </div>

                  <div className="col-span-3 flex items-center justify-between gap-1.5 pl-1">
                    <div className="flex items-center gap-1">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={p.progress}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onMutate((s) => ({
                            ...s,
                            phases: s.phases.map((ph) =>
                              ph.id === p.id
                                ? {
                                    ...ph,
                                    progress: val,
                                    status: val === 100 ? 'done' : val > 0 ? 'in_progress' : 'pending',
                                  }
                                : ph
                            ),
                          }));
                        }}
                        className="w-14 accent-emerald-600 cursor-pointer"
                      />
                      <span className="font-mono text-[11px] font-bold w-8">{p.progress}%</span>
                    </div>

                    <button
                      onClick={() => {
                        const next = statusCycle[(statusCycle.indexOf(p.status) + 1) % statusCycle.length];
                        onMutate((s) => ({
                          ...s,
                          phases: s.phases.map((ph) => (ph.id === p.id ? { ...ph, status: next } : ph)),
                        }));
                      }}
                      className="cursor-pointer"
                    >
                      <StatusBadge status={p.status} />
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => setEditingPhase(p)}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                        title="تعديل المرحلة"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`حذف المرحلة "${p.name}"؟`)) {
                            onMutate((s) => ({ ...s, phases: s.phases.filter((ph) => ph.id !== p.id) }));
                          }
                        }}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
                        title="حذف المرحلة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Milestones Weekly Tracker (Full CRUD!) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              المعالم الرئيسية ({state.milestones.length} معلمًا) — الرصد الأسبوعي للـ PMO
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              إمكانية إضافة معالم جديدة أو تعديل التواريخ والجهات المسؤولة وحالات الاعتماد
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setAddingMilestone(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> إضافة معلم
            </button>
            <button
              onClick={() => setOnlyDecisionGates((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                onlyDecisionGates
                  ? 'bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-200'
                  : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              {onlyDecisionGates ? 'عرض بوابات القرار فقط' : 'تصفية: بوابات القرار'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">المعلم الرئيسي</th>
                <th className="py-2.5 px-2">الموعد الحاكم</th>
                <th className="py-2.5 px-2">الجهة صاحبة القرار</th>
                <th className="py-2.5 px-2">التصنيف</th>
                <th className="py-2.5 px-2">الحالة</th>
                <th className="py-2.5 px-2">ملاحظات المتابعة</th>
                <th className="py-2.5 px-2 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredMilestones.map((m, idx) => (
                <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-2 font-mono font-bold text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-2 font-bold text-slate-900 dark:text-white">{m.title}</td>
                  <td className="py-3 px-2 font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {m.date}
                  </td>
                  <td className="py-3 px-2 font-medium text-slate-700 dark:text-slate-300">{m.authority}</td>
                  <td className="py-3 px-2">
                    {m.isDecisionGate ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 font-semibold text-[11px]">
                        نقطة قرار حاكمة
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px]">
                        معلم تنفيذي
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    <button
                      onClick={() => {
                        const next = statusCycle[(statusCycle.indexOf(m.status) + 1) % statusCycle.length];
                        onMutate((s) => ({
                          ...s,
                          milestones: s.milestones.map((ms) => (ms.id === m.id ? { ...ms, status: next } : ms)),
                        }));
                      }}
                      className="cursor-pointer hover:opacity-80"
                    >
                      <StatusBadge status={m.status} />
                    </button>
                  </td>
                  <td className="py-3 px-2 text-slate-500 dark:text-slate-400 max-w-xs">{m.notes}</td>
                  <td className="py-3 px-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setEditingMilestone(m)}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                        title="تعديل"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`حذف المعلم "${m.title}"؟`)) {
                            onMutate((s) => ({ ...s, milestones: s.milestones.filter((ms) => ms.id !== m.id) }));
                          }
                        }}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
                        title="حذف"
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
      </div>

      {/* Modals */}
      <RecordEditorModal
        open={addingPhase || Boolean(editingPhase)}
        title={editingPhase ? 'تعديل المرحلة الزمنية (WBS)' : 'إضافة مرحلة زمنية جديدة'}
        fields={PHASE_FIELDS}
        initialValues={
          editingPhase
            ? { ...editingPhase, workingDays: editingPhase.workingDays ?? 0 }
            : {
                stageNum: state.phases.length,
                owner: 'أفاقي',
                name: '',
                enName: '',
                startDate: '2026-12-15',
                endDate: '2027-03-31',
                calendarDays: 30,
                workingDays: 25,
                holidayLossDays: 0,
                progress: 0,
                status: 'pending',
                isCritical: false,
                isControlGate: false,
                notes: '',
              }
        }
        onClose={() => {
          setAddingPhase(false);
          setEditingPhase(null);
        }}
        onSave={(vals) => {
          const formatted = {
            ...vals,
            workingDays: Number(vals.workingDays) > 0 ? Number(vals.workingDays) : null,
          };
          if (editingPhase) {
            onMutate((s) => ({
              ...s,
              phases: s.phases.map((ph) =>
                ph.id === editingPhase.id ? ({ ...ph, ...formatted } as ProjectPhase) : ph
              ),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              phases: [...s.phases, { id: `ph-${Date.now()}`, ...(formatted as Omit<ProjectPhase, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={addingMilestone || Boolean(editingMilestone)}
        title={editingMilestone ? 'تعديل المعلم الرئيسي' : 'إضافة معلم رئيسي جديد'}
        fields={MILESTONE_FIELDS}
        initialValues={
          editingMilestone
            ? { ...editingMilestone }
            : {
                title: '',
                date: '2026-12-15',
                authority: 'أفاقي والوزارة',
                status: 'pending',
                isDecisionGate: false,
                notes: '',
              }
        }
        onClose={() => {
          setAddingMilestone(false);
          setEditingMilestone(null);
        }}
        onSave={(vals) => {
          if (editingMilestone) {
            onMutate((s) => ({
              ...s,
              milestones: s.milestones.map((m) =>
                m.id === editingMilestone.id ? ({ ...m, ...vals } as Milestone) : m
              ),
            }));
          } else {
            onMutate((s) => ({
              ...s,
              milestones: [...s.milestones, { id: Date.now(), ...(vals as Omit<Milestone, 'id'>) }],
            }));
          }
        }}
      />

      <RecordEditorModal
        open={Boolean(editingWindow)}
        title="تعديل ضوابط نافذة العمل بالمشاعر"
        fields={WINDOW_FIELDS}
        initialValues={editingWindow ? { ...editingWindow } : {}}
        onClose={() => setEditingWindow(null)}
        onSave={(vals) => {
          if (!editingWindow) return;
          onMutate((s) => ({
            ...s,
            windows: s.windows.map((w) => (w.id === editingWindow.id ? ({ ...w, ...vals } as ExecutionWindow) : w)),
          }));
        }}
      />
    </div>
  );
};
