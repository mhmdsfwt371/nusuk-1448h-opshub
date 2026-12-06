import { ProjectState } from '../types';

export function buildDailyExecutiveBrief(state: ProjectState, lang: 'ar' | 'en' = 'ar'): string {
  const now = new Date();
  const arafatDays = Math.max(0, Math.floor((new Date('2027-05-15T06:00:00+03:00').getTime() - now.getTime()) / 86400000));
  const cutoffDays = Math.max(0, Math.floor((new Date('2027-04-14T23:59:59+03:00').getTime() - now.getTime()) / 86400000));

  const totalTasks = state.pmTasks.length;
  const doneTasks = state.pmTasks.filter((t) => t.status === 'مكتمل').length;
  const taskPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const lateTasks = state.pmTasks.filter((t) => t.status.includes('متأخر')).length;

  const activeRoster = (state.teamRoster || []).filter((m) => m.status === 'active').length;
  const candRoster = (state.teamRoster || []).filter((m) => m.status === 'candidate').length;

  const haramChecks = [
    state.haramEarlyStart.permissionsReady,
    state.haramEarlyStart.stockReady,
    state.haramEarlyStart.crewReady,
  ].filter(Boolean).length;

  const openDecisions = state.executiveDecisions.filter((d) => d.status !== 'approved');
  const openP1 = state.tickets.filter((t) => t.severity === 'P1' && t.status !== 'resolved').length;
  const pt = state.portalTelemetry;

  if (lang === 'en') {
    const enLines = [
      `📊 *Daily Executive Brief — Nusuk Card Readers 1448H (AFAQY)*`,
      `📅 Date: ${now.toLocaleDateString('en-US')} | Arafat Day (15 May 2027): *${arafatDays} days* | Install Cutoff (14 Apr): *${cutoffDays} days*`,
      ``,
      `✅ *1. Field Survey (survey.nusukcard.net):*`,
      `• Surveyed since Aug: *${pt.surveyedFromAugust.toLocaleString('en-US')}* pts (Portal Scope: ${pt.totalPortalScope.toLocaleString('en-US')})`,
      `• 1447H Reactivation: ${pt.reactivation1447.toLocaleString('en-US')} | Obstacles: ${pt.withObstaclesCount.toLocaleString('en-US')} | Service Companies: ${pt.serviceCompaniesTotal}`,
      ``,
      `📋 *2. Unified Tasks Sheet (8 Tracks):*`,
      `• Completion: *${doneTasks}/${totalTasks} (${taskPct}%)*${lateTasks > 0 ? ` | Overdue: *${lateTasks}*` : ''}`,
      ``,
      `🎥 *3. Demos & Holy Haram Early Start (15 Dec 2026):*`,
      `• Mina Camera Demo: ${state.minaCameraDemo.ministryCameras} Ministry cams + ${state.minaCameraDemo.lprCameras} LPR + ${state.minaCameraDemo.nvrRunningInMina ? 'NVR Running in Mina' : 'NVR Pending'}`,
      `• Haram 15 Dec Readiness Gate: *${haramChecks}/3 checks ready*`,
      ``,
      `👥 *4. Field Roster & Procurement:*`,
      `• Roster: *${activeRoster} active staff* + *${candRoster} open candidate slots* (Plan: 19 teams / 73 techs / 9 engineers)`,
      `• Supply: Seiko (4 batches / 1,850 readers) · Milesight (3 lots / 850 gateways + 10,000 sensors)`,
      openP1 > 0 ? `• 🚨 Open P1 Critical Tickets: *${openP1}*` : `• 🟢 Operations NOC stable (0 P1 critical tickets)`,
    ];
    if (openDecisions.length > 0) {
      enLines.push(``, `⚠️ *Open Leadership Decisions (${openDecisions.length}):*`);
      openDecisions.slice(0, 3).forEach((d, i) => {
        enLines.push(`${i + 1}. ${d.title} (Owner: ${d.owner} — Due: ${d.deadline})`);
      });
    }
    enLines.push(``, `🔗 Live Dashboard: https://mhmdsfwt371.github.io/nusuk-1448h-opshub/`);
    return enLines.join('\n');
  }

  const lines = [
    `📊 *التقرير التنفيذي اليومي — مشروع قارئات نُسُك 1448هـ (أفاقي)*`,
    `📅 التاريخ: ${now.toLocaleDateString('ar-SA')} | المتبقي ليوم عرفة: *${arafatDays} يوم* (حد التركيب 14 أبريل: *${cutoffDays} يوم*)`,
    ``,
    `✅ *1. المسح الميداني (survey.nusukcard.net):*`,
    `• إجمالي النقاط الممسوحة منذ أغسطس: *${pt.surveyedFromAugust.toLocaleString('en-US')}* نقطة (نطاق البوابة: ${pt.totalPortalScope.toLocaleString('en-US')})`,
    `• إعادة تفعيل 1447هـ: ${pt.reactivation1447.toLocaleString('en-US')} | العوائق المرصودة: ${pt.withObstaclesCount.toLocaleString('en-US')} | شركات الخدمة: ${pt.serviceCompaniesTotal}`,
    ``,
    `📋 *2. موقف شيت المهام (8 مسارات):*`,
    `• الإنجاز: *${doneTasks} من ${totalTasks} مهمة (${taskPct}%)*${lateTasks > 0 ? ` | مهام متأخرة: *${lateTasks}*` : ''}`,
    ``,
    `🎥 *3. الديموهات وبوابة البدء المبكر للحرم (15 ديسمبر):*`,
    `• ديمو كاميرات منى: ${state.minaCameraDemo.ministryCameras} كاميرات وزارة + ${state.minaCameraDemo.lprCameras} LPR + ${state.minaCameraDemo.nvrRunningInMina ? 'NVR يعمل بمبنى الوزارة' : 'NVR قيد التجهيز'}`,
    `• جاهزية بوابة الحرم المكي: *${haramChecks} من 3 شروط*`,
    ``,
    `👥 *4. القوى الميدانية والتوريد:*`,
    `• كشف الأفراد الحالي: *${activeRoster} موظفًا نشطًا* + *${candRoster} شاغر مرشح* (الخطة: 19 فريقًا / 73 فنيًا / 9 مهندسين)`,
    `• التوريد: Seiko (4 دفعات / 1,850 قارئ) · Milesight (3 دفعات / 850 بوابة + 10,000 حساس — متابعة شرط Firmware)`,
    openP1 > 0 ? `• 🚨 بلاغات P1 حرجة مفتوحة: *${openP1}*` : `• 🟢 غرفة العمليات مستقرة بدون بلاغات P1 حرجة`,
  ];

  if (openDecisions.length > 0) {
    lines.push(``, `⚠️ *قرارات مفتوحة تحتاج متابعة (${openDecisions.length}):*`);
    openDecisions.slice(0, 3).forEach((d, idx) => {
      lines.push(`${idx + 1}. ${d.title} (المسؤول: ${d.owner} — الموعد: ${d.deadline})`);
    });
  }

  lines.push(``, `🔗 لوحة القيادة الحية: https://mhmdsfwt371.github.io/nusuk-1448h-opshub/`);
  return lines.join('\n');
}
