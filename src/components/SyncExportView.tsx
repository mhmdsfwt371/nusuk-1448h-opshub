import React, { useRef, useState } from 'react';
import {
  CloudDownload,
  CloudUpload,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  Github,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { GitHubSyncConfig, ProjectState } from '../types';
import { SectionHeader } from './ui';
import {
  exportProjectToExcel,
  exportStateJSON,
  exportToMSProjectXML,
  exportToPrimaveraXER,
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
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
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
      const pulled = await pullStateFromGitHub(syncConfig);
      onReplaceState(pulled);
      onUpdateSyncConfig({ lastSyncedAt: new Date().toISOString() });
      notify('ok', 'تم سحب أحدث تحديثات الفريق من مستودع GitHub بنجاح!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل السحب من GitHub');
    } finally {
      setBusy(false);
    }
  };

  const handleGitHubPush = async () => {
    setBusy(true);
    try {
      const ts = await pushStateToGitHub(syncConfig, state);
      onUpdateSyncConfig({ lastSyncedAt: ts });
      notify('ok', 'تم رفع وحفظ تحديثات الفريق على مستودع GitHub الخاص بنجاح!');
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
      notify('ok', 'تم سحب البيانات الحية من خادم أفاقي المحلي (On-Premise) بنجاح!');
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
      notify('ok', 'تم حفظ التعديلات على خادم أفاقي المحلي (On-Premise) ومشاركتها مع كل الفريق!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل الحفظ على الخادم المحلي');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="مركز التصدير، العمل الجماعي، والمزامنة السيادية (GitHub & On-Premise)"
        subtitle="مصمم بمرونة كاملة ليعمل على GitHub Pages فورًا، أو بمزامنة مستودع GitHub خاص، أو على خادم أفاقي الداخلي داخل المملكة (موافق لضوابط NCA)"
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

      {/* Exports Grid (Primavera, MS Project, Excel, JSON) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
          <Download className="w-5 h-5 text-emerald-600" />
          تصدير التقارير الرسمية للـ PMO والوزارة (بضغطة زر)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          مهما كان النظام الذي يطلبه مكتب إدارة المشاريع في الوزارة (Primavera أو MS Project أو Excel)، يمكنك التصدير فورًا من نفس البيانات المحدثة.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => exportProjectToExcel(state)}
            className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100/70 text-right transition"
          >
            <FileSpreadsheet className="w-6 h-6 text-emerald-700 dark:text-emerald-400 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-white">ملف Excel الشامل (.xlsx)</div>
            <p className="text-[11px] text-slate-500 mt-1">
              8 أوراق عمل: الجدول، المعالم، الـ11 موقعًا، النقاط، سايكو/مايلسايت، CMDB، البلاغات، والمخاطر.
            </p>
          </button>

          <button
            onClick={() => exportToPrimaveraXER(state)}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 text-right transition"
          >
            <Download className="w-6 h-6 text-slate-800 dark:text-slate-200 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-white">ملف Primavera P6 (.xer)</div>
            <p className="text-[11px] text-slate-500 mt-1">
              جدول WBS متكامل مع الأنشطة والـ15 معلمًا والعلاقات التسلسلية لتسليمات الـ PMO.
            </p>
          </button>

          <button
            onClick={() => exportToMSProjectXML(state)}
            className="p-4 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/50 dark:bg-sky-950/20 hover:bg-sky-100/70 text-right transition"
          >
            <FileCode2 className="w-6 h-6 text-sky-700 dark:text-sky-400 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-white">ملف MS Project (.xml)</div>
            <p className="text-[11px] text-slate-500 mt-1">
              صيغة MSPDI XML قياسية تفتح مباشرة على Microsoft Project و Project Server.
            </p>
          </button>

          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col justify-between">
            <div>
              <FileJson className="w-6 h-6 text-amber-600 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">نسخة الفريق الاحتياطية (JSON)</div>
              <p className="text-[11px] text-slate-500 mt-1">تبادل سريع دون اتصال بين أعضاء الفريق.</p>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => exportStateJSON(state)}
                className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                حفظ ملف
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json"
                onChange={handleJsonImport}
                className="hidden"
              />
              <button
                onClick={() => jsonInputRef.current?.click()}
                className="flex-1 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <Upload className="w-3 h-3" /> استعادة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2 Live Team Sync Modes: Private GitHub Repo vs On-Premise Self-Hosted Server */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Mode 1: Private GitHub Sync */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Github className="w-5 h-5" />
                مزامنة الفريق عبر مستودع GitHub خاص
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                يحفظ الفريق بياناته داخل ملف JSON في مستودعك الخاص مع سجل تاريخي كامل (Git History) بدون قاعدة بيانات خارجية.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block font-semibold mb-1">اسم المستخدم / المؤسسة (Owner)</label>
              <input
                value={syncConfig.owner}
                onChange={(e) => onUpdateSyncConfig({ owner: e.target.value })}
                placeholder="مثال: msafwat-afaqy"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">اسم المستودع (Repo)</label>
              <input
                value={syncConfig.repo}
                onChange={(e) => onUpdateSyncConfig({ repo: e.target.value })}
                placeholder="nusuk-1448h-opshub"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">الفرع (Branch)</label>
              <input
                value={syncConfig.branch}
                onChange={(e) => onUpdateSyncConfig({ branch: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">مسار ملف البيانات</label>
              <input
                value={syncConfig.filePath}
                onChange={(e) => onUpdateSyncConfig({ filePath: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold mb-1">
                رمز الوصول الشخصي (GitHub Fine-Grained PAT — يُحفظ محليًا في متصفحك فقط)
              </label>
              <input
                type="password"
                value={syncConfig.token}
                onChange={(e) => onUpdateSyncConfig({ token: e.target.value })}
                placeholder="github_pat_..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={handleGitHubPull}
              className="flex-1 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:opacity-90 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CloudDownload className="w-4 h-4" />
              سحب آخر تحديث (Pull)
            </button>
            <button
              disabled={busy}
              onClick={handleGitHubPush}
              className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4" />
              حفظ ورفع التعديلات (Push)
            </button>
          </div>
        </div>

        {/* Mode 2: Sovereign On-Premise Self-Hosted Server (NCA Compliant) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900 p-5 shadow-sm space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              خيار السيادة الكاملة داخل المملكة (NCA On-Premise)
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-600" />
              الربط بخادم أفاقي الداخلي (Self-Hosted Server)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              المشروع يحتوي على خادم Node.js مدمج (<code>server/index.mjs</code>) وملف <code>Dockerfile</code> لتشغيل المنظومة داخل سيرفرات أفاقي أو الوزارة بحيث تتشارك الفرق الـ 40 البيانات لحظيًا دون خروج بايت واحد خارج المملكة.
            </p>
          </div>

          <div className="text-xs">
            <label className="block font-semibold mb-1">رابط الخادم الداخلي (On-Premise API URL)</label>
            <input
              value={syncConfig.selfHostedApiUrl}
              onChange={(e) => onUpdateSyncConfig({ selfHostedApiUrl: e.target.value })}
              placeholder="http://localhost:4480"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              dir="ltr"
            />
          </div>

          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={handleSelfHostedPull}
              className="flex-1 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              سحب من الخادم المحلي
            </button>
            <button
              disabled={busy}
              onClick={handleSelfHostedPush}
              className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <HardDrive className="w-4 h-4" />
              حفظ على الخادم المحلي
            </button>
          </div>

          <div className="text-[11px] bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl font-mono text-slate-600 dark:text-slate-300" dir="ltr">
            # Run Sovereign On-Premise Server:<br />
            npm run build &amp;&amp; npm run server<br />
            # Or via Docker:<br />
            docker compose up -d
          </div>
        </div>
      </div>

      {/* Reset Baseline */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <div className="font-bold text-slate-900 dark:text-white">
            التخزين المحلي التلقائي نشط · آخر تحديث:{' '}
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              {new Date(state.lastUpdated).toLocaleString('ar-SA')}
            </span>
          </div>
          <p className="text-slate-500 mt-0.5">
            جميع التعديلات تُحفظ فورًا في متصفحك حتى دون إنترنت. يمكنك إعادة ضبط البيانات إلى خط الأساس الرسمي لحج 1448هـ في أي وقت.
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
