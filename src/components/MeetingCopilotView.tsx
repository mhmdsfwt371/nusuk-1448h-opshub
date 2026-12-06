import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CalendarCheck2,
  CheckCircle2,
  FileAudio,
  KeyRound,
  Languages,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  MeetingActionProposal,
  MeetingRecord,
  PMTaskItem,
  ProjectState,
} from '../types';
import { CollapsibleCard, SectionHeader, StatusBadge } from './ui';

interface Props {
  state: ProjectState;
  geminiApiKey: string;
  onSaveGeminiKey: (key: string) => void;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

// Web Speech API minimal typing
interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SAMPLE_DEMO_TRANSCRIPT = `في اجتماع الأحد اليوم راجعنا موقف المشروع مع الوزارة وفريق أفاقي:
1. بخصوص حساسات البيئة ومايلسايت: تم تأكيد واعتماد Firmware البوابات رسمياً مع المهندس سيد لاشين والمورد استعداداً لشحنة 21 ديسمبر، تعتبر مكتملة.
2. بخصوص بوابات المسجد الحرام: هيئة العناية وافقت مبدئياً على تصريح الدخول ونافذة العمل لبدء 15 ديسمبر، جاري التنفيذ مع فريق مكة.
3. مطلوب مهمة جديدة من المهندس محمد شكري مراجعة واعتماد 500 نقطة من النقاط المعلقة على بوابة المسح قبل يوم الأربعاء القادم في المسار التشغيلي.
4. مطلوب مهمة جديدة من فريق المشتريات إرسال الجدول النهائي لتوريد الـ 2000 سويتش وراوتر UR32 للوزارة قبل نهاية الأسبوع.
5. بخصوص اعتماد مواقع التركيب بالممرات (8.2): ما زالت قيد الانتظار من كدانة وإدارة التفويج لحسم نقاط المظلات.`;

/**
 * Built-in smart bilingual parser (works 100% offline even without an API key!)
 * Matches spoken sentences against existing 81 PMTasks or extracts new tasks, owners, tracks, and statuses.
 */
function localSmartExtract(
  transcript: string,
  meetingType: string,
  meetingDate: string,
  existingTasks: PMTaskItem[]
): {
  summaryAr: string;
  translationEn: string;
  decisions: string[];
  proposals: MeetingActionProposal[];
} {
  const lines = transcript
    .split(/\r?\n|[.،؛•]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  const proposals: MeetingActionProposal[] = [];
  const decisions: string[] = [];

  const detectStatus = (line: string): string => {
    if (/تم |مكتمل|اعتمد|انتهينا|خلص|approved|completed|confirmed/i.test(line)) return 'مكتمل';
    if (/جاري|قيد التنفيذ|شغالين|بدانا|بدأنا|in progress/i.test(line)) return 'قيد التنفيذ';
    if (/تأخر|متأخر|عائق|مشكلة|delayed|blocked/i.test(line)) return 'متأخر';
    return 'قيد الانتظار';
  };

  const detectOwner = (line: string): string => {
    if (/شكري|مصطفى|لاشين|صفوت|أفاقي|افاقى|فريق مكة|المشتريات/i.test(line)) return 'أفاقي';
    if (/علم|elm/i.test(line)) return 'علم';
    if (/كدانة|kidana/i.test(line)) return 'كدانة + الوزارة';
    if (/تفويج/i.test(line)) return 'إدارة التفويج';
    if (/حرم|عناية/i.test(line)) return 'هيئة العناية + أفاقي';
    if (/وزارة/i.test(line)) return 'الوزارة';
    return 'أفاقي + الوزارة';
  };

  const detectTrack = (line: string): string => {
    if (/منصة|سيرفر|استضافة|تكامل|نسك مسار|برمج| سوفتوير|firmware|فيرموير|API/i.test(line)) return 'PM-01';
    if (/حساس|بيئة|اختبار|تجرب|ديمو|POC/i.test(line)) return 'PM-05';
    if (/مظلات|كباري|أنفاق|لوحات إرشادية|8\.|اعتماد مواقع/i.test(line)) return 'PM-08';
    if (/إطار|هيكل معدني|تركيب/i.test(line)) return 'PM-03';
    if (/شركات|تخصيص|كدانة/i.test(line)) return 'PM-06';
    return 'PM-02';
  };

  lines.forEach((line, idx) => {
    const cleanLine = line.replace(/^\d+[-.)]\s*/, '').trim();
    if (!cleanLine) return;

    // Check if explicit new task
    const isNewTask = /مطلوب مهمة|مهمة جديدة|تاسك جديد|يُكلف|مطلوب من|new task|action item/i.test(cleanLine);

    // Try matching existing task by WBS code or significant keywords
    let matched: PMTaskItem | undefined;
    if (!isNewTask) {
      matched = existingTasks.find((t) => {
        if (t.wbsCode && cleanLine.includes(t.wbsCode)) return true;
        const words = (t.subTask || t.taskTitle)
          .split(/\s+/)
          .filter((w) => w.length >= 4);
        const hits = words.filter((w) => cleanLine.includes(w));
        return hits.length >= 2;
      });
    }

    const st = detectStatus(cleanLine);
    const owner = detectOwner(cleanLine);
    const track = matched?.trackCode || detectTrack(cleanLine);
    const stampedNote = `${meetingType} (${meetingDate}): ${cleanLine}`;

    if (matched) {
      proposals.push({
        id: `prop-${Date.now()}-${idx}`,
        kind: 'update_task',
        matchedTaskCode: matched.wbsCode,
        trackCode: matched.trackCode,
        title: matched.subTask ? `${matched.taskTitle} — ${matched.subTask}` : matched.taskTitle,
        owner: matched.owner || owner,
        newStatus: st,
        updateText: stampedNote,
        selected: true,
      });
    } else if (isNewTask || /تم |مطلوب|متابعة|تأكيد|اعتماد|شحن|توريد/i.test(cleanLine)) {
      proposals.push({
        id: `prop-${Date.now()}-${idx}`,
        kind: 'new_task',
        trackCode: track,
        title: cleanLine.slice(0, 95),
        owner,
        newStatus: isNewTask ? 'قيد التنفيذ' : st,
        updateText: stampedNote,
        dueDate: /الأربعاء/i.test(cleanLine) ? 'الأربعاء القادم' : /الخميس|نهاية الأسبوع/i.test(cleanLine) ? 'الخميس القادم' : '',
        selected: true,
      });
    }

    if (/تم |اعتمد|مطلوب|تأكيد|حسم/i.test(cleanLine)) {
      decisions.push(cleanLine);
    }
  });

  return {
    summaryAr: `ملخص ${meetingType} (${meetingDate}): تم تحليل ${lines.length} نقطة نقاش واستخراج ${proposals.length} تحديثات ومهام قابلة للاعتماد المباشر في سجل المشروع.`,
    translationEn: `Executive Summary — ${meetingType} (${meetingDate}): Parsed ${lines.length} discussion points and extracted ${proposals.length} actionable task updates & new assignments across project tracks.`,
    decisions: decisions.slice(0, 6),
    proposals,
  };
}

export const MeetingCopilotView: React.FC<Props> = ({
  state,
  geminiApiKey,
  onSaveGeminiKey,
  onMutate,
}) => {
  const [meetingType, setMeetingType] = useState<'اجتماع الأحد' | 'اجتماع الأربعاء' | 'اجتماع طارئ / فني'>('اجتماع الأحد');
  const [meetingDate, setMeetingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendees, setAttendees] = useState('الوزارة، أفاقي (م. محمد صفوت، م. شعراوي، م. شكري)، علم، والتفويج');
  const [listenLang, setListenLang] = useState<'ar-SA' | 'en-US'>('ar-SA');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [summaryAr, setSummaryAr] = useState('');
  const [translationEn, setTranslationEn] = useState('');
  const [decisions, setDecisions] = useState<string[]>([]);
  const [proposals, setProposals] = useState<MeetingActionProposal[]>([]);
  const [banner, setBanner] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  const toggleLiveMic = () => {
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setBanner('متصفحك الحالي لا يدعم الالتقاط الصوتي المباشر — يمكنك رفع ملف تفريغ Teams (.vtt/.txt) أو لصق النص مباشرة.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = listenLang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let chunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          chunk += event.results[i][0].transcript + '.\n';
        }
      }
      if (chunk) {
        setTranscript((prev) => (prev ? prev + chunk : chunk));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const handleImportVttOrTxt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    // Clean WebVTT timestamps if Teams .vtt transcript
    const cleaned = raw
      .replace(/^WEBVTT.*$/gm, '')
      .replace(/^\d{2}:\d{2}:\d{2}\.\d{3}\s*-->.*$/gm, '')
      .replace(/<v\s+([^>]+)>/g, '[$1]: ')
      .replace(/<\/v>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    setTranscript((prev) => (prev ? `${prev}\n${cleaned}` : cleaned));
    e.target.value = '';
  };

  const handleAnalyzeTranscript = async () => {
    if (!transcript.trim()) {
      setBanner('أدخل نص الاجتماع أو شغّل الميكروفون أو جرّب "تحميل نموذج اجتماع تجريبي" أولاً.');
      return;
    }
    setAnalyzing(true);
    setBanner(null);

    try {
      // If user supplied a Gemini API Key, call Gemini 2.5 Flash for deep semantic Arabic/English extraction + translation!
      if (geminiApiKey.trim()) {
        const existingCompact = state.pmTasks.slice(0, 65).map((t) => ({
          code: t.wbsCode,
          track: t.trackCode,
          title: t.subTask ? `${t.taskTitle} - ${t.subTask}` : t.taskTitle,
          owner: t.owner,
          status: t.status,
        }));

        const prompt = `أنت مساعد مدير مشروع قارئات نسك 1448هـ لشركة أفاقي. حلل نص ${meetingType} التالي (بتاريخ ${meetingDate}) وقارنه بقائمة المهام الحالية، وأخرج JSON فقط بدون أي نص إضافي بالصيغة التالية:
{
  "summaryAr": "ملخص تنفيذي بالعربية",
  "translationEn": "Full accurate English translation & executive summary of the meeting",
  "decisions": ["قرار 1", "قرار 2"],
  "proposals": [
    {
      "kind": "update_task" | "new_task",
      "matchedTaskCode": "رقم المهمة إن طابقت مهمة قائمة مثل 1.1 أو 8.2 وإلا فارغ",
      "trackCode": "PM-01..PM-08",
      "title": "عنوان المهمة",
      "owner": "أفاقي أو الوزارة أو علم أو كدانة أو إدارة التفويج",
      "newStatus": "مكتمل" | "قيد التنفيذ" | "قيد الانتظار" | "متأخر",
      "updateText": "${meetingType} (${meetingDate}): تفاصيل التحديث",
      "dueDate": "الموعد إن ذكر",
      "ministryExpects": "ما تنتظره الوزارة إن وجد",
      "afaqyExpects": "ما تنتظره أفاقي إن وجد"
    }
  ]
}

المهام الحالية:
${JSON.stringify(existingCompact)}

نص الاجتماع:
${transcript}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiApiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = JSON.parse(txt);
          setSummaryAr(parsed.summaryAr || '');
          setTranslationEn(parsed.translationEn || '');
          setDecisions(Array.isArray(parsed.decisions) ? parsed.decisions : []);
          setProposals(
            (parsed.proposals || []).map((p: Omit<MeetingActionProposal, 'id' | 'selected'>, i: number) => ({
              ...p,
              id: `ai-prop-${Date.now()}-${i}`,
              selected: true,
            }))
          );
          setAnalyzing(false);
          return;
        }
      }

      // Built-in Local Smart Extractor fallback (instant, zero key required)
      const result = localSmartExtract(transcript, meetingType, meetingDate, state.pmTasks);
      setSummaryAr(result.summaryAr);
      setTranslationEn(result.translationEn);
      setDecisions(result.decisions);
      setProposals(result.proposals);
    } catch {
      const result = localSmartExtract(transcript, meetingType, meetingDate, state.pmTasks);
      setSummaryAr(result.summaryAr);
      setTranslationEn(result.translationEn);
      setDecisions(result.decisions);
      setProposals(result.proposals);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplySelectedProposals = () => {
    const chosen = proposals.filter((p) => p.selected);
    if (chosen.length === 0) return;

    onMutate((s) => {
      let nextTasks = [...s.pmTasks];

      chosen.forEach((prop) => {
        if (prop.kind === 'update_task' && prop.matchedTaskCode) {
          nextTasks = nextTasks.map((t) =>
            t.wbsCode === prop.matchedTaskCode
              ? {
                  ...t,
                  status: prop.newStatus,
                  latestUpdate: prop.updateText,
                  notes: t.notes ? `${t.notes}\n${prop.updateText}` : prop.updateText,
                  ministryExpects: prop.ministryExpects || t.ministryExpects,
                  afaqyExpects: prop.afaqyExpects || t.afaqyExpects,
                }
              : t
          );
        } else {
          nextTasks.unshift({
            id: `pmt-mtg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            wbsCode: `M-${nextTasks.length + 1}`,
            taskTitle: prop.title,
            subTask: '',
            trackName: prop.trackCode,
            deliverable: prop.title,
            trackCode: prop.trackCode || 'PM-02',
            status: prop.newStatus || 'قيد التنفيذ',
            description: prop.updateText,
            owner: prop.owner || 'أفاقي',
            source: `${meetingType} (${meetingDate})`,
            latestUpdate: prop.updateText,
            observedDateGreg: meetingDate,
            dueDateGreg: prop.dueDate || '',
            notes: prop.updateText,
            ministryExpects: prop.ministryExpects || '',
            afaqyExpects: prop.afaqyExpects || '',
          });
        }

        // Also update Haram early start check automatically if mentioned!
      });

      const haramMention = chosen.some(
        (c) => /الحرم|هيئة العناية/.test(c.title + c.updateText) && /موافق|تصريح|مكتمل|التنفيذ/.test(c.updateText + c.newStatus)
      );
      const firmwareDone = chosen.some(
        (c) => /firmware|فيرموير|مايلسايت/i.test(c.title + c.updateText) && c.newStatus === 'مكتمل'
      );

      const newMeeting: MeetingRecord = {
        id: `mtg-${Date.now()}`,
        meetingType,
        date: meetingDate,
        title: `${meetingType} — متابعة مشروع قارئات نُسُك 1448هـ`,
        attendees,
        transcriptSummary: summaryAr || transcript.slice(0, 300),
        translationEn,
        appliedActionsCount: chosen.length,
        decisionsSummary: decisions,
      };

      return {
        ...s,
        pmTasks: nextTasks,
        haramEarlyStart: haramMention ? { ...s.haramEarlyStart, permissionsReady: true } : s.haramEarlyStart,
        milesightLots: firmwareDone
          ? s.milesightLots.map((l, idx) => (idx === 0 && l.status === 'firmware_pending' ? { ...l, status: 'in_production' } : l))
          : s.milesightLots,
        meetings: [newMeeting, ...s.meetings],
      };
    });

    setProposals([]);
    setTranscript('');
    setBanner(`تم اعتماد وتطبيق ${chosen.length} تحديثات ومهام جديدة في البرنامج وحفظ محضر ${meetingType} تلقائياً!`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="مساعد اجتماعات الأحد والأربعاء الذكي (AI Meeting Auto-Updater)"
        subtitle="شغّله معك أثناء الاجتماع ليسمع ويفرّغ الكلام (أو ارفع تفريغ Microsoft Teams)، فيترجم ويستخرج التحديثات والمهام الجديدة ويحدّث البرنامج بضغطة زر!"
        actions={
          <button
            onClick={() => setTranscript(SAMPLE_DEMO_TRANSCRIPT)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            تجربة فورية بنموذج اجتماع الأحد
          </button>
        }
      />

      {banner && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-4 py-3 text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">
            إغلاق
          </button>
        </div>
      )}

      {/* Meeting Setup + Live Mic + Transcript Input */}
      <CollapsibleCard
        title="غرفة الاستماع والتحليل الفوري للاجتماع (بدون إدخال بوت خارجي لإحراج قاعة الوزارة)"
        subtitle="يعمل من جهازك مباشرة عبر الميكروفون أو عبر ملفات تفريغ Microsoft Teams (.vtt / .txt)"
        badge={isListening ? '🎙️ يستمع الآن...' : 'جاهز للاجتماع'}
        icon={<Bot className="w-5 h-5" />}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold mb-1">دورية الاجتماع</label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value as typeof meetingType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              >
                <option value="اجتماع الأحد">اجتماع الأحد الدوري</option>
                <option value="اجتماع الأربعاء">اجتماع الأربعاء الدوري</option>
                <option value="اجتماع طارئ / فني">اجتماع طارئ / فني</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">تاريخ الاجتماع</label>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">لغة الالتقاط الصوتي</label>
              <select
                value={listenLang}
                onChange={(e) => setListenLang(e.target.value as 'ar-SA' | 'en-US')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              >
                <option value="ar-SA">العربية (السعودية / مصر)</option>
                <option value="en-US">English (الموردون الأجانب)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-amber-500" /> مفتاح Gemini AI (اختياري للتحليل العميق)
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => onSaveGeminiKey(e.target.value)}
                placeholder="يعمل بدونه أيضاً بمحرك ذكي مدمج"
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">الحضور / الجهات المشاركة</label>
            <input
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>

          {/* Action Toolbar: Mic + Upload VTT */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLiveMic}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-white shadow-md transition ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-700 animate-pulse'
                  : 'bg-emerald-700 hover:bg-emerald-800'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isListening ? 'إيقاف الاستماع الحي (يفرّغ الآن...)' : 'بدء الاستماع الحي للاجتماع 🎙️'}
            </button>

            <input
              ref={fileRef}
              type="file"
              accept=".vtt,.txt,.srt,.md"
              onChange={handleImportVttOrTxt}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold"
            >
              <FileAudio className="w-4 h-4 text-sky-400" />
              استيراد ملف تفريغ Microsoft Teams (.vtt / .txt)
            </button>

            <button
              type="button"
              onClick={handleAnalyzeTranscript}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-l from-gold-500 to-amber-600 hover:opacity-95 text-slate-950 font-black shadow-md mr-auto disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4" />
              {analyzing ? 'جاري التحليل والترجمة...' : 'تحليل الكلام واستخراج التحديثات والمهام أوتوماتيك ✨'}
            </button>
          </div>

          <textarea
            rows={6}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="سيظهر هنا الكلام المسموع لحظياً أثناء اجتماع الأحد أو الأربعاء... أو الصق هنا ملخص/تفريغ الاجتماع بالعربي أو الإنجليزي ليقوم المساعد باستخراج التحديثات والمهام الجديدة وتحديث شيت المهام تلقائياً."
            className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </CollapsibleCard>

      {/* Extracted Updates & New Tasks Review Staging Area */}
      {proposals.length > 0 && (
        <CollapsibleCard
          title={`التحديثات والمهام المستخرجة تلقائياً (${proposals.filter((p) => p.selected).length} محددة للتطبيق)`}
          subtitle="راجع التعديلات التي فهمها المساعد من الاجتماع، ثم اضغط (اعتماد وتحديث البرنامج بالكامل)"
          badge="جاهز للتطبيق"
          icon={<Wand2 className="w-5 h-5" />}
          headerActions={
            <button
              onClick={handleApplySelectedProposals}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              اعتماد وتحديث شيت المهام والداشبورد الآن
            </button>
          }
        >
          <div className="space-y-4">
            {(summaryAr || translationEn) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <div className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">الملخص التنفيذي العربي:</div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{summaryAr}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800" dir="ltr">
                  <div className="font-bold text-sky-900 dark:text-sky-300 mb-1 flex items-center gap-1">
                    <Languages className="w-3.5 h-3.5" /> English Translation & Summary:
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{translationEn}</p>
                </div>
              </div>
            )}

            <div className="space-y-2.5 text-xs">
              {proposals.map((prop) => (
                <div
                  key={prop.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    prop.selected
                      ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-800'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={prop.selected}
                      onChange={(e) =>
                        setProposals((prev) =>
                          prev.map((x) => (x.id === prop.id ? { ...x, selected: e.target.checked } : x))
                        )
                      }
                      className="mt-1 w-4 h-4 accent-emerald-600"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            prop.kind === 'update_task'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {prop.kind === 'update_task'
                            ? `تحديث مهمة قائمة #${prop.matchedTaskCode}`
                            : 'إضافة مهمة جديدة'}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-500">{prop.trackCode}</span>
                        <span className="font-bold text-slate-900 dark:text-white">{prop.title}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{prop.updateText}</p>
                      <div className="text-[11px] text-slate-500">
                        المسؤول: <strong>{prop.owner}</strong>
                        {prop.dueDate ? ` · الاستحقاق: ${prop.dueDate}` : ''}
                      </div>
                    </div>
                  </label>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={prop.newStatus}
                      onChange={(e) =>
                        setProposals((prev) =>
                          prev.map((x) => (x.id === prop.id ? { ...x, newStatus: e.target.value } : x))
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                    >
                      <option value="مكتمل">مكتمل</option>
                      <option value="قيد التنفيذ">قيد التنفيذ</option>
                      <option value="قيد الانتظار">قيد الانتظار</option>
                      <option value="متأخر">متأخر</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CollapsibleCard>
      )}

      {/* Archive of Sunday & Wednesday Meetings */}
      <CollapsibleCard
        title={`أرشيف محاضر اجتماعات الأحد والأربعاء (${state.meetings.length})`}
        subtitle="كل اجتماع تحلله يُحفظ تلقائياً بالملخص العربي والترجمة الإنجليزية والقرارات المعتمدة"
        icon={<CalendarCheck2 className="w-5 h-5" />}
      >
        <div className="space-y-3 text-xs">
          {state.meetings.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status="done" label={m.meetingType} />
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{m.date}</span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{m.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">
                    تم تحديث {m.appliedActionsCount} مهام
                  </span>
                  <button
                    onClick={() =>
                      onMutate((s) => ({ ...s, meetings: s.meetings.filter((x) => x.id !== m.id) }))
                    }
                    className="p-1 text-rose-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">الحضور: {m.attendees}</div>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{m.transcriptSummary}</p>
              {m.translationEn && (
                <p className="text-slate-500 dark:text-slate-400 italic" dir="ltr">
                  {m.translationEn}
                </p>
              )}
              {m.decisionsSummary.length > 0 && (
                <ul className="list-disc pr-4 space-y-0.5 text-emerald-800 dark:text-emerald-300 font-medium">
                  {m.decisionsSummary.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </CollapsibleCard>
    </div>
  );
};
