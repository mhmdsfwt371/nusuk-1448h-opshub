import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  CloudLightning,
  CloudUpload,
  ExternalLink,
  Filter,
  FolderSync,
  MapPin,
  Plus,
  Search,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PMTaskItem, ProjectState } from '../types';

interface Props {
  state: ProjectState;
  lang?: 'ar' | 'en';
  oneDrivePath: string;
  hasGitHubToken: boolean;
  initialSearchQuery?: string;
  onMutate: (updater: (prev: ProjectState) => ProjectState, updatedBy?: string) => void;
  onPushToGitHub: () => Promise<void>;
  onOpenFullPortal: () => void;
  onOpenSyncSetup: () => void;
}

const STATUS_CHOICES = ['قيد التنفيذ', 'مكتمل', 'قيد الانتظار', 'متأخر'];
const DEFAULT_MEMBERS = ['محمد شكري', 'مصطفى مجدي', 'سيد لاشين', 'محمد صفوت'];
const MEMBER_KEY = 'afaqy_nusuk_active_updater_name_v4';
const SHAREPOINT_URL =
  'https://afaqyitegy-my.sharepoint.com/:x:/r/personal/mohammed_safwat_afaqy_com/_layouts/15/Doc.aspx?sourcedoc=%7B4C076A18-9AA4-4A90-825F-96B9276B28C8%7D&file=%D8%A7%D9%84%D9%85%D9%87%D8%A7%D9%85%20-%2018-10-2026%20(4).xlsx&action=default&mobileredirect=true';

function parseTasksWorkbookBuffer(buf: ArrayBuffer): PMTaskItem[] {
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.includes('Sheet2') ? 'Sheet2' : wb.SheetNames[wb.SheetNames.length - 1];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: '' });
  let currentTrackHeader = 'مهام متابعة عامة';
  const tasks: PMTaskItem[] = [];

  for (let i = 2; i < rows.length; i++) {
    const r = rows[i] || [];
    const col0 = String(r[0] ?? '').trim();
    const col1 = String(r[1] ?? '').trim();
    const col2 = String(r[2] ?? '').trim();
    const col3 = String(r[3] ?? '').trim();
    if (!col0 && !col1 && !col2) continue;
    if (col0 && !col1 && !col2 && (col0.includes('مسار') || /^\d+\.\s/.test(col0))) {
      currentTrackHeader = col0.replace(/\(\d+\)/g, '').trim();
      continue;
    }
    tasks.push({
      id: `pmt-${i}`,
      wbsCode: col0 || `U-${tasks.length + 1}`,
      taskTitle: col1 || col2,
      subTask: col1 && col2 ? col2 : '',
      trackName: col3 || currentTrackHeader,
      deliverable: String(r[4] ?? '').trim(),
      trackCode: String(r[5] ?? '').trim() || 'PM-GEN',
      status: String(r[6] ?? '').trim() || 'قيد الانتظار',
      description: String(r[7] ?? '').trim(),
      owner: String(r[8] ?? '').trim() || 'مشترك',
      source: String(r[11] ?? '').trim(),
      latestUpdate: String(r[12] ?? '').trim(),
      observedDateGreg: String(r[13] ?? '').trim(),
      dueDateGreg: String(r[14] ?? '').trim(),
      notes: String(r[15] ?? '').trim(),
      ministryExpects: String(r[18] ?? '').trim(),
      afaqyExpects: String(r[19] ?? '').trim(),
    });
  }
  return tasks;
}

export const ShokryQuickUpdatePanel: React.FC<Props> = ({
  state,
  lang = 'ar',
  oneDrivePath,
  hasGitHubToken,
  initialSearchQuery,
  onMutate,
  onPushToGitHub,
  onOpenFullPortal,
  onOpenSyncSetup,
}) => {
  const isEn = lang === 'en';
  const [memberName, setMemberName] = useState<string>(() => {
    try {
      return localStorage.getItem(MEMBER_KEY) || 'محمد شكري';
    } catch {
      return 'محمد شكري';
    }
  });
  const [customNameMode, setCustomNameMode] = useState(false);
  const [customNameInput, setCustomNameInput] = useState('');

  const [filterMode, setFilterMode] = useState<'mine' | 'open' | 'all'>('open');
  const [query, setQuery] = useState(initialSearchQuery || '');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [pushing, setPushing] = useState(false);

  // Quick Add Task inline panel
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTrack, setNewTaskTrack] = useState('PM-03');
  const [newTaskDue, setNewTaskDue] = useState('');

  // Quick Zone Counter Update inline panel
  const [showZoneUpdate, setShowZoneUpdate] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState(state.zones[0]?.id || 'mina-camps');

  const xlsxInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearchQuery) {
      setQuery(initialSearchQuery);
      setFilterMode('all');
    }
  }, [initialSearchQuery]);

  const showNotice = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3800);
  };

  const selectMember = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setMemberName(clean);
    setCustomNameMode(false);
    setCustomNameInput('');
    try {
      localStorage.setItem(MEMBER_KEY, clean);
    } catch {}
  };

  const filteredTasks = useMemo(() => {
    return state.pmTasks.filter((t) => {
      if (filterMode === 'open' && t.status === 'مكتمل') return false;
      if (filterMode === 'mine') {
        const hay = `${t.owner} ${t.trackName} ${t.taskTitle} ${t.description}`.toLowerCase();
        const isFieldOrRole =
          hay.includes(memberName.toLowerCase()) ||
          hay.includes('شكري') ||
          hay.includes('شكرى') ||
          hay.includes('ميدان') ||
          hay.includes('مسح') ||
          hay.includes('تركيب') ||
          t.trackCode === 'PM-03' ||
          t.trackCode === 'PM-04';
        if (!isFieldOrRole) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          t.taskTitle.toLowerCase().includes(q) ||
          t.wbsCode.toLowerCase().includes(q) ||
          t.owner.toLowerCase().includes(q) ||
          t.trackCode.toLowerCase().includes(q) ||
          t.latestUpdate.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.pmTasks, filterMode, query, memberName]);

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
    showNotice(true, `✓ تم حفظ تحديث "${task.wbsCode}" باسم ${memberName}`);
  };

  const handleAddQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const nextNum = state.pmTasks.length + 1;
    const item: PMTaskItem = {
      id: `pmt-quick-${Date.now()}`,
      wbsCode: `NEW-${nextNum}`,
      taskTitle: newTaskTitle.trim(),
      subTask: '',
      trackName: 'تحديث ميداني مباشر',
      deliverable: '',
      trackCode: newTaskTrack,
      status: 'قيد التنفيذ',
      description: '',
      owner: memberName,
      source: 'إضافة مباشرة من الفريق',
      latestUpdate: `أُضيفت بواسطة ${memberName} بتاريخ ${new Date().toISOString().slice(0, 10)}`,
      observedDateGreg: new Date().toISOString().slice(0, 10),
      dueDateGreg: newTaskDue,
      notes: '',
      ministryExpects: '',
      afaqyExpects: '',
    };
    onMutate((prev) => ({ ...prev, pmTasks: [item, ...prev.pmTasks] }), memberName);
    setNewTaskTitle('');
    setNewTaskDue('');
    setShowAddTask(false);
    setFilterMode('all');
    showNotice(true, `✓ تمت إضافة المهمة الجديدة "${item.wbsCode}" باسم ${memberName}`);
  };

  const handleOneDriveDirectSync = async () => {
    if (window.nusukDesktop?.isElectron) {
      const res = await window.nusukDesktop.readOneDriveTasks(oneDrivePath);
      if (!res.ok || !res.base64) {
        showNotice(false, res.error || 'تعذر قراءة ملف OneDrive — يمكنك رفع الملف يدويًا بزر "رفع شيت Excel".');
        return;
      }
      const binary = atob(res.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const parsed = parseTasksWorkbookBuffer(bytes.buffer);
      if (parsed.length > 0) {
        onMutate((s) => ({ ...s, pmTasks: parsed }), `${memberName} (OneDrive)`);
        showNotice(true, `✓ تم سحب وتحديث ${parsed.length} مهمة مباشرة من شيت OneDrive!`);
      }
    } else {
      xlsxInputRef.current?.click();
    }
  };

  const handleXlsxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseTasksWorkbookBuffer(buf);
      if (parsed.length === 0) {
        showNotice(false, 'لم يتم العثور على مهام صالحة داخل الملف.');
      } else {
        onMutate((s) => ({ ...s, pmTasks: parsed }), `${memberName} (Excel)`);
        showNotice(true, `✓ تم استيراد وتحديث ${parsed.length} مهمة من الملف ${file.name}!`);
      }
    } catch {
      showNotice(false, 'تعذر قراءة ملف Excel — تأكد أنه بصيغة .xlsx.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePush = async () => {
    if (!hasGitHubToken) {
      showNotice(false, 'البيانات محفوظة على جهازك الآن. لتفعيل الرفع السحابي لباقي الفريق أدخل GitHub Token مرة واحدة في شاشة المزامنة.');
      return;
    }
    setPushing(true);
    try {
      await onPushToGitHub();
      showNotice(true, `✓ تم حفظ ورفع تحديثات ${memberName} لتظهر فورًا عند الجميع!`);
    } finally {
      setPushing(false);
    }
  };

  const selectedZone = state.zones.find((z) => z.id === selectedZoneId) || state.zones[0];

  return (
    <div className="space-y-5 animate-enter">
      {/* 1. Identity Strip: Shokry OR ANY Replacement / Team Member */}
      <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full accent-soft-bg accent-text text-xs font-black">
              <UserCheck className="w-3.5 h-3.5" />
              {isEn ? 'Dual Team Update Hub (Shokry or Any Backup)' : 'تحديث الفريق المزدوج (شكري أو أي بديل مكانه)'}
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              {isEn ? (
                <>
                  Welcome <span className="accent-text">{memberName}</span> — All Update Tools in One Place
                </>
              ) : (
                <>
                  مرحبًا <span className="accent-text">{memberName}</span> — كل أدوات التحديث في مكان واحد
                </>
              )}
            </h3>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Pick your name or add any backup member, and use BOTH channels: Direct updates below OR live OneDrive & Survey Portal sync.'
                : 'اختر اسمك أو أضف اسم أي بديل جديد ليُسجَّل كل تحديث باسمه، واستخدم الطريقتين معًا: التحديث المباشر هنا أو السحب من شيت OneDrive وبوابة المسح.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handlePush}
              disabled={pushing}
              className="px-4 py-2.5 rounded-xl accent-bg text-white text-xs font-black shadow-md hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <CloudUpload className="w-4 h-4" />
              {pushing ? (isEn ? 'Pushing...' : 'جاري الرفع...') : isEn ? 'Push Update to Team' : 'رفع التحديث للجميع (Push)'}
            </button>
            {!hasGitHubToken && (
              <button
                onClick={onOpenSyncSetup}
                className="px-3 py-2.5 rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-bold"
              >
                {isEn ? 'Setup GitHub Sync (Once)' : 'تفعيل مزامنة GitHub (مرة واحدة)'}
              </button>
            )}
          </div>
        </div>

        {/* Flexible Member / Replacement Picker */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-500 ml-1">المُحدّث الحالي:</span>
          {DEFAULT_MEMBERS.map((name) => (
            <button
              key={name}
              onClick={() => selectMember(name)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                memberName === name
                  ? 'accent-bg text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {name}
            </button>
          ))}
          {!DEFAULT_MEMBERS.includes(memberName) && (
            <span className="px-3 py-1 rounded-full text-xs font-bold accent-bg text-white shadow-sm">
              {memberName} (بديل)
            </span>
          )}
          {!customNameMode ? (
            <button
              onClick={() => setCustomNameMode(true)}
              className="px-3 py-1 rounded-full text-xs font-bold border border-dashed border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-emerald-500 inline-flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" /> اسم عضو / بديل آخر
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <input
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && selectMember(customNameInput)}
                placeholder="اكتب الاسم (مثلاً: أحمد علي)"
                className="px-3 py-1 rounded-full border border-emerald-400 bg-white dark:bg-slate-800 text-xs outline-none w-44"
                autoFocus
              />
              <button
                onClick={() => selectMember(customNameInput)}
                className="px-3 py-1 rounded-full accent-bg text-white text-xs font-bold"
              >
                اعتماد
              </button>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-2 shadow-md ${
            toast.ok ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast.text}
          </span>
          <button onClick={() => setToast(null)} className="underline text-[11px]">
            إغلاق
          </button>
        </div>
      )}

      {/* 2. BOTH UPDATE CHANNELS SIDE-BY-SIDE (الاتنين موجودين بوضوح!) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Channel A: Direct Updates Inside the App */}
        <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-black text-sm text-slate-900 dark:text-white">
              أولًا: التحديث المباشر من داخل البرنامج (فوري)
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
              ويب + EXE
            </span>
          </div>
          <p className="text-xs text-slate-500">
            أضف مهمة جديدة، حدّث أرقام موقع ميداني، أو غيّر حالة أي مهمة بالأسفل بضغطة واحدة.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setShowAddTask((v) => !v);
                setShowZoneUpdate(false);
              }}
              className="px-3.5 py-2 rounded-xl accent-bg text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> إضافة مهمة جديدة
            </button>
            <button
              onClick={() => {
                setShowZoneUpdate((v) => !v);
                setShowAddTask(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 accent-text" /> تحديث أرقام موقع سريع
            </button>
          </div>

          {showAddTask && (
            <form onSubmit={handleAddQuickTask} className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 animate-enter">
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="عنوان المهمة الجديدة (مثلاً: إنهاء تصاريح دخول ممر عرفات 2)..."
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={newTaskTrack}
                  onChange={(e) => setNewTaskTrack(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="PM-01">PM-01 تقني</option>
                  <option value="PM-02">PM-02 تشغيلي</option>
                  <option value="PM-03">PM-03 التركيب والميدان</option>
                  <option value="PM-04">PM-04 التوريد</option>
                  <option value="PM-05">PM-05 الاختبارات</option>
                  <option value="PM-06">PM-06 شركات الخدمة</option>
                  <option value="PM-08">PM-08 الاعتمادات</option>
                </select>
                <input
                  type="date"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button type="submit" className="px-4 py-1.5 rounded-xl accent-bg text-white text-xs font-black">
                  حفظ المهمة
                </button>
              </div>
            </form>
          )}

          {showZoneUpdate && selectedZone && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 animate-enter">
              <select
                value={selectedZone.id}
                onChange={(e) => setSelectedZoneId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                {state.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} (النطاق: {z.totalPoints})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'surveyedPoints' as const, label: 'المرصود' },
                  { key: 'siteReadyPoints' as const, label: 'جاهز للتركيب' },
                  { key: 'installedPoints' as const, label: 'المركّب' },
                ].map((f) => (
                  <label key={f.key} className="text-[11px] font-bold text-slate-500">
                    {f.label}
                    <input
                      type="number"
                      min={0}
                      max={selectedZone.totalPoints}
                      value={selectedZone[f.key]}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onMutate(
                          (prev) => ({
                            ...prev,
                            zones: prev.zones.map((z) => (z.id === selectedZone.id ? { ...z, [f.key]: val } : z)),
                          }),
                          memberName
                        );
                      }}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-black text-slate-900 dark:text-white"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Channel B: External Live Sources (OneDrive SharePoint Sheet + Survey Portal) */}
        <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-black text-sm text-slate-900 dark:text-white">
              ثانيًا: التحديث عبر شيت OneDrive وبوابة المسح (تلقائي)
            </div>
            <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-[10px] font-black">
              Survey + Excel
            </span>
          </div>
          <p className="text-xs text-slate-500">
            يقدر شكري أو أي بديل يعدّل في شيت SharePoint أو بوابة المسح كالمعتاد، ثم تسحب أحدث نسخة هنا بضغطة واحدة:
          </p>
          <input ref={xlsxInputRef} type="file" accept=".xlsx,.xls" onChange={handleXlsxUpload} className="hidden" />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleOneDriveDirectSync}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FolderSync className="w-4 h-4" />
              {window.nusukDesktop?.isElectron ? 'سحب شيت OneDrive الآن' : 'رفع شيت المهام (.xlsx)'}
            </button>
            {window.nusukDesktop?.isElectron && (
              <button
                onClick={() => xlsxInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> رفع ملف آخر
              </button>
            )}
            <a
              href={SHAREPOINT_URL}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1 hover:border-sky-500"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-500" /> فتح شيت SharePoint
            </a>
            <button
              onClick={onOpenFullPortal}
              className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
            >
              <CloudLightning className="w-3.5 h-3.5" /> سحب API بوابة survey
            </button>
          </div>
        </div>
      </div>

      {/* 3. Simple Filter & Search Bar for the 81 Tasks */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-xs font-bold">
          {[
            { id: 'mine' as const, label: 'مهام الميدان والفريق' },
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
            placeholder="ابحث برقم المهمة، اسمها، أو المسؤول..."
            className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      </div>

      {/* 4. Ultra-Simple Task Update Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTasks.slice(0, 24).map((task) => {
          const noteVal = draftNotes[task.id] ?? '';
          return (
            <div
              key={task.id}
              className="rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-emerald-400/60 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md accent-soft-bg accent-text text-[10px] font-black">
                      {task.trackCode}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{task.wbsCode}</span>
                  </div>
                  {task.dueDateGreg && (
                    <span className="text-[10px] text-slate-400 font-mono">الاستحقاق: {task.dueDateGreg}</span>
                  )}
                </div>
                <div className="font-bold text-sm text-slate-900 dark:text-white mt-1">{task.taskTitle}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">المسؤول: {task.owner || 'غير محدد'}</div>
                {task.latestUpdate && (
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1 rounded-lg">
                    آخر تحديث: {task.latestUpdate}
                  </div>
                )}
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

              {/* Quick 1-line Note Update */}
              <div className="flex gap-2">
                <input
                  value={noteVal}
                  onChange={(e) => setDraftNotes((p) => ({ ...p, [task.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && noteVal.trim()) {
                      updateTask(task, { latestUpdate: noteVal.trim() });
                      setDraftNotes((p) => ({ ...p, [task.id]: '' }));
                    }
                  }}
                  placeholder="اكتب تحديثًا جديدًا واضغط حفظ..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs"
                />
                <button
                  onClick={() => {
                    if (!noteVal.trim()) return;
                    updateTask(task, { latestUpdate: noteVal.trim() });
                    setDraftNotes((p) => ({ ...p, [task.id]: '' }));
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold shrink-0"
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
          يتم عرض أول 24 مهمة للتبسيط — استخدم مربع البحث بالأعلى للوصول الفوري لأي مهمة من أصل {filteredTasks.length}.
        </div>
      )}
    </div>
  );
};
