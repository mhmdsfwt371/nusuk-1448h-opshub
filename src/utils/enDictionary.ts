import { useEffect } from 'react';

// Exact full-string Arabic -> English map (ZERO substring corruption like "Allام" or "Editات"!)
const EXACT_EN_MAP = new Map<string, string>([
  // Shokry / Team Quick Update
  ['أولًا: التحديث المباشر من داخل البرنامج (فوري)', '1. Direct In-App Updates (Instant)'],
  ['ثانيًا: التحديث عبر شيت OneDrive وبوابة المسح (تلقائي)', '2. External Sync via OneDrive Sheet & Survey Portal'],
  ['أضف مهمة جديدة، حدّث أرقام موقع ميداني، أو غيّر حالة أي مهمة بالأسفل بضغطة واحدة.', 'Add a new task, update site counts, or change any task status below in 1 click.'],
  ['يقدر شكري أو أي بديل يعدّل في شيت SharePoint أو بوابة المسح كالمعتاد، ثم تسحب أحدث نسخة هنا بضغطة واحدة:', 'Shokry or any backup can edit SharePoint or the Survey Portal as usual, then pull the latest here in 1 click:'],
  ['إضافة مهمة جديدة', 'Add New Task'],
  ['تحديث أرقام موقع سريع', 'Quick Site Count Update'],
  ['سحب شيت OneDrive الآن', 'Pull OneDrive Sheet Now'],
  ['رفع شيت المهام (.xlsx)', 'Upload Tasks Sheet (.xlsx)'],
  ['فتح شيت SharePoint', 'Open SharePoint Sheet'],
  ['سحب API بوابة survey', 'Pull Survey Portal API'],
  ['رفع ملف آخر', 'Upload Another File'],
  ['مهام الميدان والفريق', 'Field & Team Tasks'],
  ['المفتوحة فقط', 'Open Only'],
  ['المُحدّث الحالي:', 'Active Updater:'],
  ['اسم عضو / بديل آخر', 'Other Member / Backup'],
  ['اكتب تحديثًا جديدًا واضغط حفظ...', 'Write a quick update and click Save...'],
  ['ابحث برقم المهمة، اسمها، أو المسؤول...', 'Search by task #, title, or owner...'],
  ['ابحث بالاسم العربي/الإنجليزي أو Aux...', 'Search by AR/EN name or Aux...'],
  ['ويب + EXE', 'Web + EXE'],
  ['حفظ المهمة', 'Save Task'],
  ['حفظ التعديل', 'Save Changes'],
  ['إضافة للكشف', 'Add to Roster'],
  ['تعديل بيانات عضو الفريق', 'Edit Team Member'],
  ['إضافة شخص جديد لكشف الفرق', 'Add New Person to Roster'],
  ['رقم الموظف (Aux)', 'Employee ID (Aux)'],
  ['الاسم بالعربية', 'Name (AR)'],
  ['الاسم بالعربية *', 'Name (AR) *'],
  ['الاسم بالإنجليزية (Name EN)', 'Name (EN)'],
  ['الفرع', 'Branch'],
  ['الدور / الفريق', 'Role / Team'],
  ['الدور الوظيفي', 'Job Role'],
  ['الفريق المُعيّن له', 'Assigned Team'],
  ['الحالة', 'Status'],
  ['إجراءات', 'Actions'],
  ['ملاحظات (اختياري)', 'Notes (Optional)'],
  ['نشط (موظف حالي)', 'Active (Current Staff)'],
  ['مرشح جديد (NEW Candidate)', 'New Candidate'],
  ['إجازة / مؤجل', 'On Leave / Deferred'],
  ['قيادة وإشراف المشروع', 'Project Leadership'],
  ['قيد التوزيع', 'Pending Assignment'],
  ['فني ميداني', 'Field Technician'],
  ['إشراف فريق مكة', 'Makkah Team Lead'],
  ['فريق مكة / إشراف', 'Makkah Team / Supervisor'],
  ['مدير التنفيذ الميداني', 'Field Operations Manager'],
  ['اختبارات السوفتوير QA', 'Software QA Lead'],
  ['مدير المشروع PM', 'Project Manager (PM)'],
  ['فريق الرياض', 'Riyadh Team'],
  ['فريق جدة', 'Jeddah Team'],
  ['فريق دمام', 'Dammam Team'],
  ['القيادة ومكة', 'Makkah & Leads'],
  ['مرشح جديد', 'Candidate'],

  // Meetings AI View
  ['مساعد اجتماعات الأحد والأربعاء الذكي (AI Meeting Auto-Updater)', 'Sunday & Wednesday AI Meeting Copilot (Auto-Updater)'],
  ['شغّله معك أثناء الاجتماع ليسمع ويفرّغ الكلام (أو ارفع تفريغ Microsoft Teams)، فيترجم ويستخرج التحديثات والمهام الجديدة ويحدّث البرنامج بضغطة زر!', 'Run it live during meetings to listen & transcribe (or upload Microsoft Teams transcripts) — translates, extracts updates & new tasks, and applies them in 1 click!'],
  ['تجربة فورية بنموذج اجتماع الأحد', 'Try Instant Sunday Meeting Demo'],
  ['غرفة الاستماع والتحليل الفوري للاجتماع (بدون إدخال بوت خارجي لإحراج قاعة الوزارة)', 'Live Meeting Listening & Analysis Room (Zero External Bot in Ministry Rooms)'],
  ['يعمل من جهازك مباشرة عبر الميكروفون أو عبر ملفات تفريغ Microsoft Teams (.vtt / .txt)', 'Runs directly from your laptop mic or via Microsoft Teams transcript files (.vtt / .txt)'],
  ['جاهز للاجتماع', 'Ready for Meeting'],
  ['🎙️ يستمع الآن...', '🎙️ Listening Live...'],
  ['دورية الاجتماع', 'Meeting Cadence'],
  ['اجتماع الأحد الدوري', 'Weekly Sunday Meeting'],
  ['اجتماع الأربعاء الدوري', 'Weekly Wednesday Meeting'],
  ['اجتماع طارئ / فني', 'Emergency / Technical Meeting'],
  ['تاريخ الاجتماع', 'Meeting Date'],
  ['لغة الالتقاط الصوتي', 'Voice Capture Language'],
  ['العربية (السعودية / مصر)', 'Arabic (Saudi / Egypt)'],
  ['English (الموردون الأجانب)', 'English (International Vendors)'],
  ['مفتاح Gemini AI (اختياري للتحليل العميق)', 'Gemini AI Key (Optional Deep Analysis)'],
  ['يعمل بدونه أيضاً بمحرك ذكي مدمج', 'Also works offline with built-in smart engine'],
  ['الحضور / الجهات المشاركة', 'Attendees / Participating Entities'],
  ['بدء الاستماع الحي للاجتماع 🎙️', 'Start Live Meeting Listening 🎙️'],
  ['إيقاف الاستماع الحي (يفرّغ الآن...)', 'Stop Live Listening (Transcribing...)'],
  ['استيراد ملف تفريغ Microsoft Teams (.vtt / .txt)', 'Import Microsoft Teams Transcript (.vtt / .txt)'],
  ['تحليل الكلام واستخراج التحديثات والمهام أوتوماتيك', 'Analyze Transcript & Auto-Extract Task Updates'],
  ['سيظهر هنا الكلام المسموع لحظياً أثناء اجتماع الأحد أو الأربعاء... أو الصق هنا ملخص/تفريغ الاجتماع بالعربي أو الإنجليزي ليقوم المساعد باستخراج التحديثات والمهام الجديدة وتحديث شيت المهام تلقائياً.', 'Live spoken transcript will appear here during your Sunday or Wednesday meeting... or paste Arabic/English meeting notes to automatically extract task updates and new action items.'],
  ['أرشيف محاضر اجتماعات الأحد والأربعاء', 'Sunday & Wednesday Meeting Minutes Archive'],

  // Sync & Exports View
  ['مركز Excel الشامل، مزامنة GitHub، والتشغيل كـ (.exe + Web)', 'Master Excel Hub, GitHub Sync & Dual Mode (.exe + Web)'],
  ['عدّل بياناتك من داخل الواجهة أو عبر ملف Excel واحد شامل (17 شيت)، وزامنها بضغطة زر بين برنامج الـ Desktop (.exe) وصفحة الويب على GitHub', 'Edit directly in the UI or via the 17-sheet Master Excel workbook, and sync in 1 click between Desktop (.exe) and GitHub Web'],
  ['منظومة Excel الشاملة ذهابًا وإيابًا (17 شيت متكامل — Import & Export)', 'Round-Trip Master Excel Engine (17 Sheets — Import & Export)'],
  ['صدّر ملف Excel الشامل، عدّل أي أرقام أو تواريخ أو أضف مئات الصفوف في أي شيت، ثم ارفعه ليحدّث البرنامج بالكامل', 'Export all 17 sheets, edit any numbers or rows in Excel, then re-import to update the entire app'],
  ['تصدير واستيراد Excel الشامل', 'Master Excel Export & Import'],
  ['يشمل: كشف الفرق والأشخاص (79)، مهام الإدارة (81)، التوظيف الشهري، القرارات، المراحل، المعالم، المواقع، النقاط، المشتريات، سايكو، مايلسايت، المحلي، CMDB، البلاغات، المخاطر، والافتراضات.', 'Includes: Team Roster (79), PM Tasks (81), Monthly Staffing, Decisions, Schedule, Milestones, Zones, Points, Procurement, Seiko, Milesight, Local Quotes, CMDB, SLA, Risks & Assumptions.'],
  ['ملف Primavera P6 (.xer)', 'Primavera P6 Schedule (.xer)'],
  ['جدول WBS متكامل مع الأنشطة والمعالم والعلاقات لتسليمات الـ PMO في الوزارة.', 'Full WBS schedule with activities, milestones & links for Ministry PMO submissions.'],
  ['تحميل .XER ←', 'Download .XER →'],
  ['ملف MS Project (.xml)', 'MS Project Schedule (.xml)'],
  ['صيغة MSPDI XML تفتح مباشرة على Microsoft Project و Project Server.', 'Standard MSPDI XML compatible with Microsoft Project & Project Server.'],
  ['تحميل .XML ←', 'Download .XML →'],
  ['نسخة كاملة احتياطية (JSON)', 'Full System Backup (JSON)'],
  ['شاملة الصور الميدانية وكافة الإعدادات.', 'Includes field photos and all settings.'],
  ['مزامنة البيانات بين برنامج الـ Desktop (.exe) وصفحة الويب عبر GitHub', 'Cloud Data Sync between Desktop (.exe) & GitHub Web'],
  ['نظام مزامنة آمن مزود بحماية ذكية من الكتابة العشوائية (Conflict Guard) وسجل تعديلات بأسماء الفريق', 'Secure sync with smart Conflict Guard and named team commit history'],
  ['اسم المحدّث الحالي (يظهر في سجل GitHub)', 'Current Author Name (shown in GitHub log)'],
  ['اسم حساب GitHub (Owner)', 'GitHub Account (Owner)'],
  ['اسم المستودع (Repo)', 'Repository Name (Repo)'],
  ['الفرع ومسار الملف', 'Branch & Data File Path'],
  ['رمز الوصول الشخصي (مطلوب فقط لمتصفح الويب الخارجي — يُحفظ محليًا فقط)', 'Personal Access Token (only needed for external web browsers — stored locally)'],
  ['ملاحظة التحديث (اختياري قبل الرفع)', 'Commit Note (Optional before pushing)'],
  ['مثال: تحديث وصول الدفعة الأولى لسايكو واعتماد ديمو عرفات', 'e.g. Updated Seiko Batch 1 arrival and Arafat demo approval'],
  ['1. سحب أحدث نسخة (Pull)', '1. Pull Latest from GitHub'],
  ['2. حفظ ورفع التحديث (Push)', '2. Save & Push to GitHub'],
  ['تشغيل البرنامج كـ (.exe على الديسكتوب) + (PWA ويب)', 'Dual Mode: Windows Desktop (.exe) + Web PWA'],
  ['1. نسخة سطح المكتب للويندوز (NusukOpsHub-1448H.exe)', '1. Windows Desktop App (NusukOpsHub-1448H.exe)'],
  ['2. التثبيت من المتصفح بضغطة زر (PWA)', '2. 1-Click Browser Install (PWA)'],
  ['خيار خادم أفاقي الداخلي (NCA On-Premise)', 'AFAQY On-Premise Sovereign Server (Optional)'],
  ['متاح متى رغبت بتشغيل سيرفر محلي مشترك', 'Ready whenever you want a shared local server'],
  ['سحب محلي', 'Pull Local'],
  ['حفظ محلي', 'Push Local'],
  ['استعادة خط الأساس الرسمي 1448هـ', 'Reset to Official 1448H Baseline'],
  ['يمكنك في أي وقت إعادة ضبط البيانات إلى خط الأساس الرسمي لحج 1448هـ المستخرج من وثائق المشروع.', 'You can reset all data back to the official Hajj 1448H baseline at any time.'],

  // Portal & Tasks + Execution Headers
  ['موصل الـ API المباشر مع بوابة المسح (POST /api/auth/login + /api/db/query)', 'Live Survey Portal API Connector (POST /api/auth/login + /api/db/query)'],
  ['سحب الأرقام الحية الآن عبر API البوابة', 'Pull Live Numbers via Portal API'],
  ['فتح بوابة survey.nusukcard.net', 'Open survey.nusukcard.net'],
  ['الجدول الزمني والمسار الحرج', 'Master Schedule & Critical Path'],
  ['خطة المواقع الـ 11 والفرق الميدانية', '11-Zone Rollout & Field Crews'],
  ['خريطة المشاعر التفاعلية', 'Interactive Mashaer Map'],
  ['تطبيق الفني الميداني', 'Field Technician App'],
  ['المشتريات وتوريد الأجهزة', 'Procurement & Hardware Supply'],
  ['سجل الأصول التقنية CMDB', 'Technical Asset Registry (CMDB)'],
  ['غرفة العمليات وبلاغات SLA', 'Operations NOC & SLA Tickets'],
  ['الحوكمة، الفريق، المخاطر الحرجة، ونقاط دعم الوزارة', 'Governance, Team, Critical Risks & Ministry Support'],
  ['قيادات المشروع ونقاط الاتصال الرئيسية', 'Project Leadership & Key Contacts'],
  ['إدارة كاملة (إضافة / تعديل / حذف / طي وتكبير) لفريق القيادة، التوظيف، المخاطر، الافتراضات، وقرارات الوزارة', 'Full CRUD management for leadership, staffing, risks, assumptions & Ministry decisions'],

  // Exact Short Labels & Badges (Safe because EXACT-MATCH ONLY!)
  ['قيد التنفيذ', 'In Progress'],
  ['قيد الانتظار', 'Pending'],
  ['متأخر عن الاستحقاق', 'Overdue'],
  ['مكتمل', 'Completed'],
  ['متأخر', 'Overdue'],
  ['معتمد', 'Approved'],
  ['متصل', 'Connected'],
  ['جاهز للربط', 'Ready'],
  ['تصدير', 'Export'],
  ['استيراد', 'Import'],
  ['استعادة', 'Restore'],
  ['حفظ ملف', 'Save File'],
  ['إغلاق', 'Close'],
  ['إلغاء', 'Cancel'],
  ['اعتماد', 'Confirm'],
  ['حفظ', 'Save'],
  ['نشط', 'Active'],
  ['الرياض', 'Riyadh'],
  ['جدة', 'Jeddah'],
  ['دمام', 'Dammam'],
  ['محمد شكري', 'Mohamed Shokry'],
  ['مصطفى مجدي', 'Mostafa Magdy'],
  ['سيد لاشين', 'Sayed Lashin'],
  ['محمد صفوت', 'Mohamed Safwat'],
  ['محمد شعراوي', 'Mohamed Shaarawy'],
]);

const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();

function translateExact(src: string): string {
  const trimmed = src.trim();
  if (!trimmed || !/[\u0600-\u06FF]/.test(trimmed)) return src;
  const hit = EXACT_EN_MAP.get(trimmed);
  if (hit) {
    return src.replace(trimmed, hit);
  }
  return src;
}

function applyTranslationToSubtree(root: Node, toEnglish: boolean) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    const parentTag = node.parentElement?.tagName;
    if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'TEXTAREA') continue;
    if (toEnglish) {
      const current = node.nodeValue || '';
      if (!/[\u0600-\u06FF]/.test(current)) continue;
      const next = translateExact(current);
      if (next !== current) {
        if (!originalTextMap.has(node)) originalTextMap.set(node, current);
        node.nodeValue = next;
      }
    } else {
      const orig = originalTextMap.get(node);
      if (orig !== undefined) {
        if (node.nodeValue !== orig) node.nodeValue = orig;
        originalTextMap.delete(node);
      }
    }
  }

  if (root instanceof Element || root instanceof Document) {
    const inputs = root.querySelectorAll('input[placeholder], textarea[placeholder]');
    inputs.forEach((el) => {
      const ph = el.getAttribute('placeholder') || '';
      if (toEnglish) {
        const next = translateExact(ph);
        if (next !== ph) {
          if (!originalPlaceholderMap.has(el)) originalPlaceholderMap.set(el, ph);
          el.setAttribute('placeholder', next);
        }
      } else {
        const orig = originalPlaceholderMap.get(el);
        if (orig !== undefined) {
          el.setAttribute('placeholder', orig);
          originalPlaceholderMap.delete(el);
        }
      }
    });
  }
}

export function useBilingualDomSync(lang: 'ar' | 'en') {
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    if (lang === 'ar') {
      applyTranslationToSubtree(root, false);
      return;
    }

    let rafId = 0;
    const run = () => applyTranslationToSubtree(root, true);
    run();

    const observer = new MutationObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(run);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [lang]);
}
