import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Filter,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { PMTaskItem, ProjectState } from '../types';

interface Props {
  state: ProjectState;
  onMutate: (updater: (prev: ProjectState) => ProjectState, updatedBy?: string) => void;
  onPushToGitHub: () => Promise<void>;
}

const STATUS_CHOICES = ['قيد التنفيذ', 'مكتمل', 'قيد الانتظار', 'متأخر'];

export const ShokryQuickUpdatePanel: React.FC<Props> = ({
  state,
  onMutate,
  onPushToGitHub,
}) => {
  const [memberName, setMemberName] = useState('محمد شكري');
  const [filterMode, setFilterMode] = useState<'mine' | 'open' | 'all'>('open');
  const [query, setQuery] = useState('');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [pushing, setPushing] = useState(false);

  const filteredTasks = useMemo(() => {
    return state.pmTasks.filter((t) => {
      if (filterMode === 'open' && t.status === 'مكتمل') return false;
      if (filterMode === 'mine') {
        const hay = `${t.owner} ${t.trackName} ${t.taskTitle} ${t.description}`.toLowerCase();
        const isFieldOrShokry =
          hay.includes('شكري') ||
          hay.includes('شكرى') ||
          hay.includes('ميدان') ||
          hay.includes('مسح') ||
          hay.includes('تركيب') ||
          t.trackCode === 'PM-03' ||
          t.trackCode === 'PM-04';
        if (!isFieldOrShokry) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          t.taskTitle.toLowerCase().includes(q) ||
          t.wbsCode.toLowerCase().includes(q) ||
          t.owner.toLowerCase().includes(q) ||
          t.trackCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.pmTasks, filterMode, query]);

  const updateTask = (task: PMTaskItem, patch: Partial<PMTaskItem>) => {
    const stamp = new Date().toISOString().slice(0, 10);
    onMutate(
      (prev) => ({
        ...prev,
        pmTasks: prev.pmTasks.map((t) =>
          t.id === task.id
            ? {
                ...t,
                ...patch,
                latestUpdate:
                  patch.latestUpdate !== undefined
                    ? `${patch.latestUpdate} (${memberName} - ${stamp})`
                    : t.latestUpdate,
              }
            : t
        ),
      }),
      memberName
    );
    setSavedToast(`✓ تم تحديث "${task.wbsCode}" باسم ${memberName}`);
    setTimeout(() => setSavedToast(null), 2600);
  };

  const handlePush = async () => {
    setPushing(true);
    try {
      await onPushToGitHub();
      setSavedToast(`✓ تم حفظ ورفع تحديثات ${memberName} لتظهر فورًا عند مدير المشروع!`);
      setTimeout(() => setSavedToast(null), 3500);
    } finally {
      setPushing(false);
    }
  };

  return (
    <div className="space-y-5 animate-enter">
      {/* Friendly Header for Shokry & Field Team */}
      <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-l from-amber-500/15 via-emerald-500/10 to-slate-900/5 dark:from-amber-500/15 dark:to-slate-900 border accent-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full accent-bg text-white text-xs font-extrabold">
            <UserCheck className="w-3.5 h-3.5" />
            شاشة التحديث السريع — بدون تعقيد
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            تحديث المهام الميدانية لشكري والفريق في 10 ثوانٍ
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            بيانات المسح تسحب تلقائيًا من <strong>survey.nusukcard.net</strong> وشيت المهام من <strong>OneDrive</strong> — وهنا يقدر شكري يعدّل أي حالة أو يكتب ملاحظة بضغطة واحدة ثم يضغط <strong>رفع التحديث</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
            aria-label="اسم المُحدّث"
          >
            <option value="محمد شكري">المُحدّث: محمد شكري</option>
            <option value="مصطفى مجدي">المُحدّث: مصطفى مجدي</option>
            <option value="سيد لاشين">المُحدّث: سيد لاشين</option>
            <option value="محمد صفوت">المُحدّث: محمد صفوت</option>
          </select>

          <button
            onClick={handlePush}
            disabled={pushing}
            className="px-4 py-2.5 rounded-xl accent-bg text-white text-xs font-black shadow-md hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <CloudUpload className="w-4 h-4" />
            {pushing ? 'جاري الرفع...' : 'رفع التحديث لمدير المشروع (Push)'}
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="rounded-2xl px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {savedToast}
        </div>
      )}

      {/* Simple Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-xs font-bold">
          {[
            { id: 'mine' as const, label: 'مهام شكري والميدان' },
            { id: 'open' as const, label: 'المفتوحة فقط' },
            { id: 'all' as const, label: `كل المهام (${state.pmTasks.length})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterMode(f.id)}
              className={`px-3.5 py-1.5 rounded-xl transition ${
                filterMode === f.id ? 'accent-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث برقم المهمة أو اسمها..."
            className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      </div>

      {/* Clean Simple Task Cards (No scary spreadsheet!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTasks.slice(0, 24).map((task) => {
          const noteVal = draftNotes[task.id] ?? '';
          return (
            <div
              key={task.id}
              className="rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md accent-soft-bg accent-text text-[10px] font-black">
                      {task.trackCode}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{task.wbsCode}</span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white mt-1">{task.taskTitle}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    المسؤول: {task.owner || 'غير محدد'} {task.dueDateGreg ? `· الاستحقاق: ${task.dueDateGreg}` : ''}
                  </div>
                </div>
              </div>

              {/* 1-Click Status Pills */}
              <div className="flex flex-wrap gap-1.5">
                {STATUS_CHOICES.map((st) => (
                  <button
                    key={st}
                    onClick={() => updateTask(task, { status: st })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                      task.status === st
                        ? st === 'مكتمل'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : st === 'متأخر'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'accent-bg text-white border-transparent'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Quick 1-line Update Input */}
              <div className="flex gap-2">
                <input
                  value={noteVal}
                  onChange={(e) => setDraftNotes((p) => ({ ...p, [task.id]: e.target.value }))}
                  placeholder={task.latestUpdate ? `آخر تحديث: ${task.latestUpdate.slice(0, 48)}...` : 'اكتب تحديثًا سريعًا من الميدان...'}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs"
                />
                <button
                  onClick={() => {
                    if (!noteVal.trim()) return;
                    updateTask(task, { latestUpdate: noteVal.trim() });
                    setDraftNotes((p) => ({ ...p, [task.id]: '' }));
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold shrink-0"
                >
                  حفظ
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTasks.length > 24 && (
        <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <Filter className="w-3.5 h-3.5" />
          يتم عرض أول 24 مهمة للتبسيط — استخدم مربع البحث للوصول لأي مهمة من أصل {filteredTasks.length} مهمة.
        </div>
      )}

      {/* Clear 3-Way Explanation Box for Shokry */}
      <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
        <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 accent-text" />
          كيف يعمل التحديث التلقائي مع شكري بدون أي شغل مكرر؟
        </div>
        <div>1. <strong>من بوابة survey.nusukcard.net:</strong> شكري وفريق المسح يشتغلون عليها عادي، والبرنامج يسحب الأرقام منها بالـ API.</div>
        <div>2. <strong>من شيت المهام المشترك على OneDrive:</strong> أي تعديل يعمله شكري في الشيت ينزل عندك تلقائيًا وتقرأه بضغطة زر واحدة.</div>
        <div>3. <strong>مباشرة من هنا (الويب):</strong> يفتح رابط GitHub Web، يعدّل حالة المهمة بالأسفل، ويضغط <strong>رفع التحديث (Push)</strong> فتظهر عندك فورًا على الـ `.exe`.</div>
      </div>
    </div>
  );
};
