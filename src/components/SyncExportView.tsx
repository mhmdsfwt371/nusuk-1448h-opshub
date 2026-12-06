import React, { useEffect, useRef, useState } from 'react';
import {
  CloudDownload,
  CloudUpload,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  Github,
  HardDrive,
  MonitorDown,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { GitHubSyncConfig, ProjectState } from '../types';
import { CollapsibleCard, SectionHeader } from './ui';
import {
  exportProjectToExcel,
  exportStateJSON,
  exportToMSProjectXML,
  exportToPrimaveraXER,
  importMasterExcelWorkbook,
} from '../utils/exporters';
import {
  pullStateFromGitHub,
  pullStateFromSelfHosted,
  pushStateToGitHub,
  pushStateToSelfHosted,
} from '../utils/githubSync';

interface Props {
  state: ProjectState;
  syncConfig: GitHubSyncConfig;
  onUpdateSyncConfig: (patch: Partial<GitHubSyncConfig>) => void;
  onReplaceState: (next: ProjectState) => void;
  onResetBaseline: () => void;
}

export const SyncExportView: React.FC<Props> = ({
  state,
  syncConfig,
  onUpdateSyncConfig,
  onReplaceState,
  onResetBaseline,
}) => {
  const [busy, setBusy] = useState(false);
  const [commitNote, setCommitNote] = useState('');
  const [cliConnected, setCliConnected] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const excelMasterRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.nusukDesktop?.getGitHubCliToken) {
      window.nusukDesktop.getGitHubCliToken().then((r) => {
        if (r.ok && r.token) setCliConnected(true);
      });
    }
  }, []);

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleMasterExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { nextState, summary } = await importMasterExcelWorkbook(file, state);
      onReplaceState(nextState);
      notify('ok', `تم استيراد وتحديث بيانات المشروع من ملف Excel بنجاح: ${summary}`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر استيراد ملف Excel');
    } finally {
      e.target.value = '';
    }
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt) as ProjectState;
      if (!parsed.zones || !parsed.phases) throw new Error('تنسيق غير متوافق');
      onReplaceState(parsed);
      notify('ok', `تم استعادة نسخة الفريق بنجاح من الملف ${file.name}!`);
    } catch {
      notify('err', 'الملف المختار ليس نسخة JSON صالحة من منظومة نُسُك 1448هـ.');
    } finally {
      e.target.value = '';
    }
  };

  const handleGitHubPull = async () => {
    setBusy(true);
    try {
      const { state: pulled, sha } = await pullStateFromGitHub(syncConfig);
      onReplaceState(pulled);
      onUpdateSyncConfig({ lastSyncedAt: new Date().toISOString(), lastSyncedSha: sha });
      notify('ok', 'تم سحب أحدث تحديثات الفريق من مستودع GitHub بنجاح (وتحديث الـ .exe والويب)!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل السحب من GitHub');
    } finally {
      setBusy(false);
    }
  };

  const handleGitHubPush = async () => {
    setBusy(true);
    try {
      const { syncedAt, newSha } = await pushStateToGitHub(syncConfig, state, commitNote);
      onUpdateSyncConfig({ lastSyncedAt: syncedAt, lastSyncedSha: newSha });
      setCommitNote('');
      notify('ok', 'تم حفظ ورفع تعديلاتك على مستودع GitHub بنجاح مع حماية عدم الكتابة العشوائية!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل الرفع على GitHub');
    } finally {
      setBusy(false);
    }
  };

  const handleSelfHostedPull = async () => {
    setBusy(true);
    try {
      const pulled = await pullStateFromSelfHosted(syncConfig.selfHostedApiUrl);
      onReplaceState(pulled);
      onUpdateSyncConfig({ lastSyncedAt: new Date().toISOString() });
      notify('ok', 'تم سحب البيانات الحية من خادم أفاقي المحلي بنجاح!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر الاتصال بالخادم المحلي');
    } finally {
      setBusy(false);
    }
  };

  const handleSelfHostedPush = async () => {
    setBusy(true);
    try {
      const ts = await pushStateToSelfHosted(syncConfig.selfHostedApiUrl, state);
      onUpdateSyncConfig({ lastSyncedAt: ts });
      notify('ok', 'تم حفظ التعديلات على خادم أفاقي المحلي!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل الحفظ على الخادم المحلي');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="مركز Excel الشامل، مزامنة GitHub، والتشغيل كـ (.exe + Web)"
        subtitle="عدّل بياناتك من داخل الواجهة أو عبر ملف Excel واحد شامل (17 شيت)، وزامنها بضغطة زر بين برنامج الـ Desktop (.exe) وصفحة الويب على GitHub"
      />

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border flex items-center justify-between ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="underline font-bold">
            إغلاق
          </button>
        </div>
      )}

      {/* Master Excel Round-Trip Hub */}
      <CollapsibleCard
        title="منظومة Excel الشاملة ذهابًا وإيابًا (17 شيت متكامل — Import & Export)"
        subtitle="صدّر ملف Excel الشامل، عدّل أي أرقام أو تواريخ أو أضف مئات الصفوف في أي شيت، ثم ارفعه ليحدّث البرنامج بالكامل"
        badge="17 Sheets"
        icon={<FileSpreadsheet className="w-5 h-5" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 flex flex-col justify-between">
            <div>
              <FileSpreadsheet className="w-6 h-6 text-emerald-700 dark:text-emerald-400 mb-2" />
              <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                تصدير واستيراد Excel الشامل
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                يشمل: كشف الفرق والأشخاص (79)، مهام الإدارة (81)، التوظيف الشهري، القرارات، المراحل، المعالم، المواقع، النقاط، المشتريات، سايكو، مايلسايت، المحلي، CMDB، البلاغات، المخاطر، والافتراضات.
              </p>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => exportProjectToExcel(state)}
                className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> تصدير
              </button>
              <input
                ref={excelMasterRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleMasterExcelUpload}
                className="hidden"
              />
              <button
                onClick={() => excelMasterRef.current?.click()}
                className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> استيراد
              </button>
            </div>
          </div>

          <button
            onClick={() => exportToPrimaveraXER(state)}
            className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 text-right transition flex flex-col justify-between"
          >
            <div>
              <Download className="w-6 h-6 text-slate-800 dark:text-slate-200 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">ملف Primavera P6 (.xer)</div>
              <p className="text-[11px] text-slate-500 mt-1">
                جدول WBS متكامل مع الأنشطة والمعالم والعلاقات لتسليمات الـ PMO في الوزارة.
              </p>
            </div>
            <span className="mt-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">تحميل .XER ←</span>
          </button>

          <button
            onClick={() => exportToMSProjectXML(state)}
            className="p-4 rounded-2xl border border-sky-200 dark:border-sky-900 bg-sky-50/50 dark:bg-sky-950/20 hover:bg-sky-100/70 text-right transition flex flex-col justify-between"
          >
            <div>
              <FileCode2 className="w-6 h-6 text-sky-700 dark:text-sky-400 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">ملف MS Project (.xml)</div>
              <p className="text-[11px] text-slate-500 mt-1">
                صيغة MSPDI XML تفتح مباشرة على Microsoft Project و Project Server.
              </p>
            </div>
            <span className="mt-3 text-xs font-bold text-sky-700 dark:text-sky-400">تحميل .XML ←</span>
          </button>

          <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col justify-between">
            <div>
              <FileJson className="w-6 h-6 text-amber-600 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">نسخة كاملة احتياطية (JSON)</div>
              <p className="text-[11px] text-slate-500 mt-1">شاملة الصور الميدانية وكافة الإعدادات.</p>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => exportStateJSON(state)}
                className="flex-1 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                حفظ ملف
              </button>
              <input ref={jsonInputRef} type="file" accept=".json" onChange={handleJsonImport} className="hidden" />
              <button
                onClick={() => jsonInputRef.current?.click()}
                className="flex-1 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-800 text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <Upload className="w-3 h-3" /> استعادة
              </button>
            </div>
          </div>
        </div>
      </CollapsibleCard>

      {/* GitHub Sync between Desktop .exe & Web */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <CollapsibleCard
            title="مزامنة البيانات بين برنامج الـ Desktop (.exe) وصفحة الويب عبر GitHub"
            subtitle="نظام مزامنة آمن مزود بحماية ذكية من الكتابة العشوائية (Conflict Guard) وسجل تعديلات بأسماء الفريق"
            badge={syncConfig.lastSyncedAt ? 'متصل' : 'جاهز للربط'}
            icon={<Github className="w-5 h-5" />}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">اسم المحدّث الحالي (يظهر في سجل GitHub)</label>
                  <input
                    value={syncConfig.authorName ?? ''}
                    onChange={(e) => onUpdateSyncConfig({ authorName: e.target.value })}
                    placeholder="مثال: محمد صفوت"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">اسم حساب GitHub (Owner)</label>
                  <input
                    value={syncConfig.owner}
                    onChange={(e) => onUpdateSyncConfig({ owner: e.target.value })}
                    placeholder="mhmdsfwt371"
                    dir="ltr"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">اسم المستودع (Repo)</label>
                  <input
                    value={syncConfig.repo}
                    onChange={(e) => onUpdateSyncConfig({ repo: e.target.value })}
                    placeholder="nusuk-1448h-opshub"
                    dir="ltr"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">الفرع ومسار الملف</label>
                  <div className="flex gap-1.5" dir="ltr">
                    <input
                      value={syncConfig.branch}
                      onChange={(e) => onUpdateSyncConfig({ branch: e.target.value })}
                      className="w-20 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                    <input
                      value={syncConfig.filePath}
                      onChange={(e) => onUpdateSyncConfig({ filePath: e.target.value })}
                      className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  {cliConnected && (
                    <div className="mb-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
                      ✓ متصل تلقائيًا بحساب GitHub الموثّق على هذا الجهاز (<code>gh auth</code>) — اضغط <strong>Push</strong> أو <strong>Pull</strong> مباشرة دون الحاجة لإدخال رمز أدناه!
                    </div>
                  )}
                  <label className="block font-semibold mb-1">
                    رمز الوصول الشخصي (مطلوب فقط لمتصفح الويب الخارجي — يُحفظ محليًا فقط)
                  </label>
                  <input
                    type="password"
                    value={syncConfig.token}
                    onChange={(e) => onUpdateSyncConfig({ token: e.target.value })}
                    placeholder="github_pat_..."
                    dir="ltr"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">ملاحظة التحديث (اختياري قبل الرفع)</label>
                  <input
                    value={commitNote}
                    onChange={(e) => setCommitNote(e.target.value)}
                    placeholder="مثال: تحديث وصول الدفعة الأولى لسايكو واعتماد ديمو عرفات"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  disabled={busy}
                  onClick={handleGitHubPull}
                  className="flex-1 py-3 rounded-xl bg-slate-900 dark:bg-slate-700 hover:opacity-90 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <CloudDownload className="w-4 h-4" />
                  1. سحب أحدث نسخة (Pull)
                </button>
                <button
                  disabled={busy}
                  onClick={handleGitHubPush}
                  className="flex-1 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <CloudUpload className="w-4 h-4" />
                  2. حفظ ورفع التحديث (Push)
                </button>
              </div>
            </div>
          </CollapsibleCard>
        </div>

        {/* Desktop .exe + PWA + Self-Host Info */}
        <div className="lg:col-span-5 space-y-5">
          <CollapsibleCard
            title="تشغيل البرنامج كـ (.exe على الديسكتوب) + (PWA ويب)"
            icon={<MonitorDown className="w-5 h-5" />}
          >
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                <div className="font-bold text-emerald-900 dark:text-emerald-200">
                  1. نسخة سطح المكتب للويندوز (NusukOpsHub-1448H.exe)
                </div>
                <p className="mt-1">
                  مبنية داخل مجلد <code>release-desktop/</code> وتضم وضعين من شريط القوائم العلوي: <strong>الوضع المدمج السريع (Offline + GitHub Sync)</strong> و<strong>الوضع السحابي المباشر (Live GitHub Web)</strong> الذي يعرض أي تعديل ترفعه على GitHub فورًا!
                </p>
              </div>
              <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                <div className="font-bold text-sky-900 dark:text-sky-200">
                  2. التثبيت من المتصفح بضغطة زر (PWA)
                </div>
                <p className="mt-1">
                  عند فتح رابط GitHub Pages من Chrome أو Edge، يظهر زر <strong>تثبيت على سطح المكتب</strong> لتنزيل أيقونة مستقلة على شريط المهام أو الجوال تتحدث تلقائيًا.
                </p>
              </div>
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title="خيار خادم أفاقي الداخلي (NCA On-Premise)"
            defaultOpen={false}
            icon={<Server className="w-5 h-5" />}
          >
            <div className="space-y-3 text-xs">
              <div className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                <ShieldCheck className="w-4 h-4" /> متاح متى رغبت بتشغيل سيرفر محلي مشترك
              </div>
              <input
                value={syncConfig.selfHostedApiUrl}
                onChange={(e) => onUpdateSyncConfig({ selfHostedApiUrl: e.target.value })}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
              <div className="flex gap-2">
                <button
                  disabled={busy}
                  onClick={handleSelfHostedPull}
                  className="flex-1 py-2 rounded-xl bg-sky-700 text-white font-bold inline-flex items-center justify-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> سحب محلي
                </button>
                <button
                  disabled={busy}
                  onClick={handleSelfHostedPush}
                  className="flex-1 py-2 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1"
                >
                  <HardDrive className="w-3.5 h-3.5" /> حفظ محلي
                </button>
              </div>
            </div>
          </CollapsibleCard>
        </div>
      </div>

      {/* Reset Baseline */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <div className="font-bold text-slate-900 dark:text-white">
            الحفظ التلقائي الفوري نشط · آخر تعديل:{' '}
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              {new Date(state.lastUpdated).toLocaleString('ar-SA')}
            </span>
          </div>
          <p className="text-slate-500 mt-0.5">
            يمكنك في أي وقت إعادة ضبط البيانات إلى خط الأساس الرسمي لحج 1448هـ المستخرج من وثائق المشروع.
          </p>
        </div>
        <button
          onClick={() => {
            if (window.confirm('هل تريد استعادة بيانات خط الأساس الرسمي 1448هـ وحذف التعديلات المحلية؟')) {
              onResetBaseline();
              notify('ok', 'تمت استعادة بيانات خط الأساس الرسمي لمشروع قارئات نُسُك 1448هـ.');
            }
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          استعادة خط الأساس الرسمي 1448هـ
        </button>
      </div>
    </div>
  );
};
