import { useEffect } from 'react';

// Longest-first phrase dictionary so multi-word Arabic UI labels translate cleanly before single words
const PHRASE_PAIRS: [string, string][] = [
  // Top-level & Shared UI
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
  ['كل المهام', 'All Tasks'],
  ['المُحدّث الحالي:', 'Active Updater:'],
  ['اسم عضو / بديل آخر', 'Other Member / Backup'],
  ['اكتب تحديثًا جديدًا واضغط حفظ...', 'Write a quick update and click Save...'],
  ['ابحث برقم المهمة، اسمها، أو المسؤول...', 'Search by task #, title, or owner...'],
  ['ابحث بالاسم العربي/الإنجليزي أو Aux...', 'Search by AR/EN name or Aux...'],
  ['الاسم بالعربية', 'Name (AR)'],
  ['الدور / الفريق', 'Role / Team'],
  ['إجراءات', 'Actions'],
  ['الحالة', 'Status'],
  ['الفرع', 'Branch'],
  ['الاستحقاق:', 'Due:'],
  ['آخر تحديث:', 'Latest Update:'],
  ['المسؤول:', 'Owner:'],
  ['حفظ المهمة', 'Save Task'],
  ['حفظ التعديل', 'Save Changes'],
  ['إضافة للكشف', 'Add to Roster'],
  ['تعديل بيانات عضو الفريق', 'Edit Team Member'],
  ['إضافة شخص جديد لكشف الفرق', 'Add New Person to Roster'],
  ['رقم الموظف (Aux)', 'Employee ID (Aux)'],
  ['الدور الوظيفي', 'Job Role'],
  ['الفريق المُعيّن له', 'Assigned Team'],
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
  ['موظف جديد', 'New Candidate'],
  ['مرشح جديد', 'Candidate'],

  // Sync & Export View
  ['مركز Excel الشامل، مزامنة GitHub، والتشغيل كـ (.exe + Web)', 'Master Excel Hub, GitHub Sync & Dual Mode (.exe + Web)'],
  ['عدّل بياناتك من داخل الواجهة أو عبر ملف Excel واحد شامل (17 شيت)، وزامنها بضغطة زر بين برنامج الـ Desktop (.exe) وصفحة الويب على GitHub', 'Edit directly in the UI or via the 17-sheet Master Excel workbook, and sync seamlessly between Desktop (.exe) and GitHub Web'],
  ['منظومة Excel الشاملة ذهابًا وإيابًا (17 شيت متكامل — Import & Export)', 'Round-Trip Master Excel Engine (17 Sheets — Import & Export)'],
  ['صدّر ملف Excel الشامل، عدّل أي أرقام أو تواريخ أو أضف مئات الصفوف في أي شيت، ثم ارفعه ليحدّث البرنامج بالكامل', 'Export all 17 sheets, edit in Excel, and re-import to update the entire system'],
  ['تصدير واستيراد Excel الشامل', 'Master Excel Export & Import'],
  ['ملف Primavera P6 (.xer)', 'Primavera P6 Schedule (.xer)'],
  ['ملف MS Project (.xml)', 'MS Project Schedule (.xml)'],
  ['نسخة كاملة احتياطية (JSON)', 'Full System Snapshot (JSON)'],
  ['مزامنة البيانات بين برنامج الـ Desktop (.exe) وصفحة الويب عبر GitHub', 'Cloud Data Sync between Desktop (.exe) & GitHub Web'],
  ['1. سحب أحدث نسخة (Pull)', '1. Pull Latest from GitHub'],
  ['2. حفظ ورفع التحديث (Push)', '2. Save & Push to GitHub'],
  ['تشغيل البرنامج كـ (.exe على الديسكتوب) + (PWA ويب)', 'Dual Mode: Windows Desktop (.exe) + Web PWA'],
  ['خيار خادم أفاقي الداخلي (NCA On-Premise)', 'AFAQY On-Premise Sovereign Server (Optional)'],
  ['استعادة خط الأساس الرسمي 1448هـ', 'Reset to Official 1448H Baseline'],

  // Portal & Tasks View
  ['بوابة المسح الميداني وشيت المهام الموحد', 'Field Survey Portal & Unified Tasks Sheet'],
  ['موصل الـ API المباشر مع بوابة المسح', 'Live Survey Portal API Connector'],
  ['سحب الأرقام الحية الآن عبر API البوابة', 'Pull Live Metrics via Portal API'],
  ['فتح بوابة survey.nusukcard.net', 'Open survey.nusukcard.net'],
  ['نقاط ممسوحة منذ أغسطس', 'Surveyed Since Aug'],
  ['إجمالي نطاق البوابة', 'Total Portal Scope'],
  ['إعادة تفعيل 1447هـ', '1447H Reactivation'],
  ['العوائق الميدانية', 'Field Obstacles'],
  ['شركات الخدمة', 'Service Companies'],

  // Meetings AI View
  ['مساعد اجتماعات الأحد والأربعاء الذكي', 'Sunday & Wednesday AI Meeting Copilot'],
  ['بدء الاستماع الحي', 'Start Live Listening'],
  ['إيقاف الاستماع', 'Stop Listening'],
  ['تحليل واستخراج التحديثات والمهام', 'Analyze & Extract Task Updates'],
  ['اعتماد وتطبيق الكل', 'Approve & Apply All'],
  ['رفع ملف نص الاجتماع', 'Upload Teams Transcript'],

  // Schedule, Rollout, Procurement, CMDB, Operations, Governance
  ['الجدول الزمني والمسار الحرج', 'Master Schedule & Critical Path'],
  ['خطة المواقع الـ 11 والفرق الميدانية', '11-Zone Rollout & Field Crews'],
  ['خريطة المشاعر التفاعلية', 'Interactive Mashaer Map'],
  ['تطبيق الفني الميداني', 'Field Technician App'],
  ['المشتريات وتوريد الأجهزة', 'Procurement & Hardware Supply'],
  ['سجل الأصول التقنية CMDB', 'Technical Asset Registry (CMDB)'],
  ['غرفة العمليات وبلاغات SLA', 'Operations NOC & SLA Tickets'],
  ['الحوكمة، الفريق، المخاطر الحرجة، ونقاط دعم الوزارة', 'Governance, Team, Critical Risks & Ministry Support'],
  ['قيادات المشروع ونقاط الاتصال الرئيسية', 'Project Leadership & Key Contacts'],
  ['خطة الفرق الميدانية حسب المنطقة', 'Field Crews by Work Area'],
  ['خطة التدرج الشهري للفرق', 'Monthly Crew Ramp-Up Plan'],
  ['القرارات القيادية المفتوحة', 'Open Executive Decisions'],
  ['سجل المخاطر الحرجة', 'Critical Risk Register'],
  ['المراحل التنفيذية والمسار الحرج', 'Execution Phases & Critical Path'],
  ['المعالم الرئيسية وبوابات القرار', 'Key Milestones & Decision Gates'],
  ['نوافذ التنفيذ والتجميد الزمني', 'Execution & Freeze Windows'],
  ['إضافة مرحلة جديدة', 'Add Phase'],
  ['إضافة معلم جديد', 'Add Milestone'],
  ['إضافة موقع جديد', 'Add Zone'],
  ['إضافة نقطة جديدة', 'Add Field Point'],
  ['إضافة حزمة مشتريات', 'Add Procurement Package'],
  ['إضافة دفعة سايكو', 'Add Seiko Batch'],
  ['إضافة دفعة مايلسايت', 'Add Milesight Lot'],
  ['إضافة عرض محلي', 'Add Local Quote'],
  ['إضافة أصل جديد', 'Add Asset'],
  ['إضافة بلاغ جديد', 'Add Ticket'],
  ['إضافة خطر جديد', 'Add Risk'],
  ['إضافة افتراض', 'Add Assumption'],
  ['إضافة مسؤول', 'Add Lead'],
  ['دفعات قارئات سايكو', 'Seiko RFID Batches'],
  ['دفعات مايلسايت لإنترنت الأشياء', 'Milesight IoT Lots'],
  ['العروض المحلية والمستلزمات', 'Local Quotes & Accessories'],
  ['موديلات الكاميرات', 'Camera Models'],
  ['حزم المشتريات والاعتمادات', 'Procurement Packages & Approvals'],
  ['نقاط المسح والتركيب المرمّزة', 'Coded Survey & Rollout Points'],
  ['فحص الجاهزية والاعتماد', 'Readiness & Acceptance Checklist'],
  ['قائمة التحقق الميدانية', 'Field Checklist'],
  ['المخاطر والافتراضات', 'Risks & Assumptions'],
  ['نقاط دعم الوزارة', 'Ministry Support Items'],
  ['مسار الاستضافة (أفاقي أم علم)', 'Hosting Path (AFAQY vs Elm)'],
  ['الفريق والمسؤوليات', 'Team & Responsibilities'],
  ['بلاغات الأعطال و SLA', 'Incident Tickets & SLA'],
  ['لوحة تحكم المخيمات', 'Camp Control Panel'],
  ['التجارب الفنية والديموهات', 'Technical Trials & Demos'],
  ['تصدير Excel الشامل', 'Export Master Excel'],
  ['استيراد Excel الشامل', 'Import Master Excel'],
  ['سحب من OneDrive المحلي', 'Pull Local OneDrive'],
  ['إضافة مهمة جديدة', 'Add New Task'],
  ['تعديل سريع', 'Quick Edit'],
  ['نسبة الإنجاز', 'Completion'],
  ['تاريخ البداية', 'Start Date'],
  ['تاريخ النهاية', 'End Date'],
  ['المتبقي', 'Remaining'],
  ['الإجمالي', 'Total'],
  ['المرصود', 'Surveyed'],
  ['المركّب', 'Installed'],
  ['المعتمد', 'Accepted'],
  ['جاهز للتركيب', 'Site Ready'],
  ['الموقع', 'Site'],
  ['المنطقة', 'Zone'],
  ['المورد', 'Vendor'],
  ['الكمية', 'Quantity'],
  ['الوصف', 'Description'],
  ['الأولوية', 'Priority'],
  ['الخطورة', 'Severity'],
  ['تعديل', 'Edit'],
  ['حذف', 'Delete'],
  ['إضافة', 'Add'],
  ['طباعة', 'Print'],
  ['تفاصيل', 'Details'],
  ['الكل', 'All'],

  // Common Statuses & Short Labels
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
  ['مخيمات منى وعرفات', 'Mina & Arafat Camps'],
  ['ممرات منى وعرفات', 'Mina & Arafat Corridors'],
  ['مخيمات منى', 'Mina Camps'],
  ['مخيمات عرفات', 'Arafat Camps'],
  ['ممرات منى', 'Mina Corridors'],
  ['ممرات عرفات', 'Arafat Corridors'],
  ['المسجد الحرام', 'Holy Haram'],
  ['الجمرات والقطار', 'Jamarat & Rail'],
  ['كاميرات الوزارة', 'Ministry Cameras'],
  ['ويب + EXE', 'Web + EXE'],
  ['محمد شكري', 'Mohamed Shokry'],
  ['مصطفى مجدي', 'Mostafa Magdy'],
  ['سيد لاشين', 'Sayed Lashin'],
  ['محمد صفوت', 'Mohamed Safwat'],
  ['محمد شعراوي', 'Mohamed Shaarawy'],
  ['الوزارة', 'Ministry'],
  ['أفاقي', 'AFAQY'],
  ['بديل', 'Backup'],
  ['مشترك', 'Shared'],
];

const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();

function translateText(src: string): string {
  if (!/[\u0600-\u06FF]/.test(src)) return src;
  let out = src;
  for (const [ar, en] of PHRASE_PAIRS) {
    if (out.includes(ar)) {
      out = out.split(ar).join(en);
    }
  }
  return out;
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
      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, current);
      }
      const next = translateText(current);
      if (next !== current) {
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
        if (/[\u0600-\u06FF]/.test(ph)) {
          if (!originalPlaceholderMap.has(el)) originalPlaceholderMap.set(el, ph);
          const next = translateText(ph);
          if (next !== ph) el.setAttribute('placeholder', next);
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
    const run = () => {
      applyTranslationToSubtree(root, true);
    };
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
