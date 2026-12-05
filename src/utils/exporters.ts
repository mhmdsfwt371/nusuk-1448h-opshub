import * as XLSX from 'xlsx';
import { FieldPoint, ProjectState } from '../types';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a clean multi-sheet Excel (.xlsx) workbook.
 * Strictly preserves standard Left-to-Right (A, B, C, D...) worksheet views (no rightToLeft=true).
 */
export function exportProjectToExcel(state: ProjectState) {
  const wb = XLSX.utils.book_new();

  // 1. Schedule & WBS
  const scheduleRows = state.phases.map((p) => ({
    Stage: `Stage ${p.stageNum}`,
    Phase_AR: p.name,
    Phase_EN: p.enName,
    Start_Date: p.startDate,
    End_Date: p.endDate,
    Calendar_Days: p.calendarDays,
    Working_Days: p.workingDays ?? '-',
    Holiday_Loss_Days: p.holidayLossDays,
    Owner: p.owner,
    Critical_Path: p.isCritical ? 'YES' : 'NO',
    Control_Gate: p.isControlGate ? 'GATE' : '',
    Progress_Pct: p.progress,
    Status: p.status,
    Notes: p.notes,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(scheduleRows), 'Master_Schedule_WBS');

  // 2. Milestones
  const milestoneRows = state.milestones.map((m) => ({
    ID: m.id,
    Milestone: m.title,
    Target_Date: m.date,
    Authority: m.authority,
    Decision_Gate: m.isDecisionGate ? 'CRITICAL GATE' : 'Operational',
    Status: m.status,
    Notes: m.notes,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(milestoneRows), 'Milestones_15');

  // 3. 11 Sites Rollout Summary
  const zoneRows = state.zones.map((z) => ({
    Site_ID: z.id,
    Site_AR: z.name,
    Site_EN: z.enName,
    Total_Points: z.totalPoints,
    Surveyed: z.surveyedPoints,
    Site_Ready: z.siteReadyPoints,
    Kits_Released: z.kitReleasedPoints,
    Installed: z.installedPoints,
    Accepted: z.acceptedPoints,
    Dismantled: z.dismantledPoints,
    Teams: z.teams,
    Techs_Per_Team: z.techsPerTeam,
    Total_Techs: z.totalTechs,
    Daily_Rate_Per_Team: z.dailyRatePerTeam,
    Planned_Work_Days: z.plannedWorkDays,
    Dismantle_After_Hajj: z.dismantleAfterSeason ? 'YES' : 'NO (Permanent)',
    Reuse_1447H_Eligible: z.reuse1447Eligible ? 'YES' : 'NO',
    Constraint: z.constraint,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(zoneRows), 'Sites_11_Rollout');

  // 4. Individual Coded Points
  const pointRows = state.points.map((pt) => ({
    Code: pt.code,
    Zone_ID: pt.zoneId,
    Name: pt.name,
    Is_Demo: pt.isDemo ? 'DEMO' : 'ROLLOUT',
    Stage: pt.stage,
    Team: pt.assignedTeam,
    Supervisor: pt.supervisor,
    Service_Company: pt.serviceCompany,
    GPS_Lat: pt.gpsLat,
    GPS_Lng: pt.gpsLng,
    Reader_Serial: pt.readerSerial,
    Camera_Serial: pt.cameraSerial,
    Router_Serial: pt.routerSerial,
    Switch_Serial: pt.switchSerial,
    SIM_Number: pt.simNumber,
    Solar_Serial: pt.solarKitSerial,
    LED_Serial: pt.ledSerial,
    RFID_Accuracy_Pct: pt.rfidAccuracy ?? '',
    AI_Count_Accuracy_Pct: pt.aiCountAccuracy ?? '',
    Updated_At: pt.updatedAt,
    Updated_By: pt.updatedBy,
    Notes: pt.notes,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pointRows), 'Field_Points_Coded');

  // 5. Procurement Batches (Seiko + Milesight)
  const seikoRows = state.seikoBatches.map((b) => ({
    Supplier: 'Seiko RFID',
    Batch: b.batchNo,
    Dispatch_Date: b.dispatchDate,
    Arrival_Window: b.arrivalWindow,
    Readers_4Port: b.readers4Port,
    Readers_8Port: b.readers8Port,
    Antennas_A9: b.antennasA9,
    Antennas_A12: b.antennasA12,
    Share_Pct: b.sharePct,
    Status: b.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(seikoRows), 'Seiko_RFID_Batches');

  const iotRows = state.milesightLots.map((l) => ({
    Supplier: 'Milesight IoT',
    Lot: l.lotName,
    Dispatch_Date: l.dispatchDate,
    Arrival_Date: l.arrivalDate,
    Gateways: l.gateways,
    Sensors: l.sensors,
    Status: l.status,
    Blocker: l.blockerNote ?? '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(iotRows), 'Milesight_IoT_Lots');

  // 6. CMDB Assets
  const assetRows = state.assets.map((a) => ({
    Serial_Number: a.serialNumber,
    Category: a.category,
    Model: a.model,
    Batch_Ref: a.batchRef,
    Status: a.status,
    Reused_1447H: a.reusedFrom1447H ? 'YES' : 'NO',
    Assigned_Point: a.assignedPointCode,
    SIM_or_MAC: a.simOrMac,
    Last_Checked: a.lastCheckedAt,
    Notes: a.notes,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(assetRows), 'CMDB_Assets');

  // 7. SLA Tickets
  const ticketRows = state.tickets.map((t) => ({
    Ticket_ID: t.id,
    Title: t.title,
    Point_Code: t.pointCode,
    Asset_Serial: t.assetSerial,
    Pipeline: t.pipeline,
    Severity: t.severity,
    SLA_Minutes: t.slaMinutes,
    Elapsed_Minutes: t.elapsedMinutes,
    Assigned_To: t.assignedTo,
    Status: t.status,
    Created_At: t.createdAt,
    Resolution_Notes: t.resolutionNotes,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ticketRows), 'SLA_Tickets');

  // 8. Risks & Assumptions
  const riskRows = state.risks.map((r) => ({
    Risk_ID: r.id,
    Risk: r.title,
    Impact: r.impact,
    Mitigation: r.mitigation,
    Enabler_Authority: r.enabler,
    Likelihood_1_5: r.likelihood,
    Severity_1_5: r.severity,
    Score: r.likelihood * r.severity,
    Status: r.status,
    Linked_Note: r.linkedNote ?? '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(riskRows), 'Critical_Risks');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `AFAQY_Nusuk_1448H_Master_Report_${dateTag}.xlsx`);
}

/**
 * Generates a Primavera P6 compatible .XER file (Version 19.12) with WBS, Tasks, Milestones, and FS dependencies.
 */
export function exportToPrimaveraXER(state: ProjectState) {
  const now = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `ERMHDR\t19.12\t${now}\tProject\tAFAQY-PMO\tMohamed Safwat\tdbxDatabaseNoName\tProject Management\tSAR`,
    '%T\tCURRTYPE',
    '%F\tcurr_id\tdecimal_digit_cnt\tcurr_symbol\tdecimal_symbol\tdigit_group_symbol\tpos_curr_fmt_type\tneg_curr_fmt_type\tcurr_type\tcurr_short_name\tgroup_digit_cnt\tbase_exch_rate',
    '%R\t1\t2\tSAR\t.\t,\t#1.1\t(#1.1)\tSaudi Riyal\tSAR\t3\t1',
    '%T\tPROJECT',
    '%F\tproj_id\tfy_start_month_num\trsrc_self_add_flag\tallow_complete_flag\trsrc_multi_assign_flag\tcheckout_flag\tproject_flag\tstep_complete_flag\tcost_qty_recalc_flag\tbatch_sum_flag\tname_sep_char\tdef_complete_pct_type\tproj_short_name\tacct_id\torig_proj_id\tsource_proj_id\tbase_type_id\tclndr_id\tsum_base_proj_id\ttask_code_base\ttask_code_step\tpriority_num\twbs_max_sum_level\tstrgy_priority_num\tlast_checksum\tcritical_drtn_hr_cnt\tdef_cost_per_qty\tlast_recalc_date\tplan_start_date\tplan_end_date\tscd_end_date\tadd_date',
    `%R\t1001\t1\tY\tY\tY\tN\tY\tN\tY\tY\t.\tCP_Drtn\tNUSUK-1448H\t\t\t\t\t1\t\t1000\t10\t10\t0\t500\t\t0\t100\t${now} 08:00\t2026-08-01 08:00\t2027-07-01 17:00\t2027-07-01 17:00\t${now} 08:00`,
    '%T\tPROJWBS',
    '%F\twbs_id\tproj_id\tobs_id\tseq_num\test_wt\tproj_node_flag\tsum_data_flag\tstatus_code\twbs_short_name\twbs_name\tparent_wbs_id',
    '%R\t2000\t1001\t1\t1\t1\tY\tY\tWS_Open\tNUSUK-1448H\tAFAQY Nusuk Card Readers 1448H\t',
    '%R\t2001\t1001\t1\t2\t1\tN\tY\tWS_Open\tPHASES\tMaster 9-Phase Roadmap\t2000',
    '%R\t2002\t1001\t1\t3\t1\tN\tY\tWS_Open\tSITES\t11 Field Deployment Sites (1933 Points)\t2000',
    '%R\t2003\t1001\t1\t4\t1\tN\tY\tWS_Open\tMILES\t15 Key Milestones & Decision Gates\t2000',
    '%T\tTASK',
    '%F\ttask_id\tproj_id\twbs_id\tclndr_id\tphys_complete_pct\trev_fdbk_flag\test_wt\tlock_plan_flag\tauto_compute_act_flag\tcomplete_pct_type\ttask_type\tduration_type\tstatus_code\ttask_code\ttask_name\ttarget_drtn_hr_cnt\tremain_drtn_hr_cnt\ttarget_start_date\ttarget_end_date',
  ];

  let taskId = 3000;
  const phaseTaskIds: number[] = [];

  state.phases.forEach((p) => {
    taskId += 1;
    phaseTaskIds.push(taskId);
    const hrs = Math.max(8, p.calendarDays * 8);
    const remHrs = Math.round(hrs * (1 - p.progress / 100));
    const status = p.progress >= 100 ? 'TK_Complete' : p.progress > 0 ? 'TK_Active' : 'TK_NotStart';
    lines.push(
      `%R\t${taskId}\t1001\t2001\t1\t${p.progress}\tN\t1\tN\tY\tCP_Drtn\tTT_Task\tDT_FixedDrtn\t${status}\tPH-0${p.stageNum}\t${p.enName} - ${p.name}\t${hrs}\t${remHrs}\t${p.startDate} 08:00\t${p.endDate} 17:00`
    );
  });

  state.zones.forEach((z, idx) => {
    taskId += 1;
    const pct = z.totalPoints > 0 ? Math.round((z.installedPoints / z.totalPoints) * 100) : 0;
    const hrs = z.plannedWorkDays * 8;
    const remHrs = Math.round(hrs * (1 - pct / 100));
    const status = pct >= 100 ? 'TK_Complete' : pct > 0 ? 'TK_Active' : 'TK_NotStart';
    lines.push(
      `%R\t${taskId}\t1001\t2002\t1\t${pct}\tN\t1\tN\tY\tCP_Drtn\tTT_Task\tDT_FixedDrtn\t${status}\tSITE-${String(idx + 1).padStart(2, '0')}\t${z.enName} (${z.totalPoints} pts / ${z.teams} teams)\t${hrs}\t${remHrs}\t2026-12-15 08:00\t2027-03-31 17:00`
    );
  });

  state.milestones.forEach((m) => {
    taskId += 1;
    const status = m.status === 'done' ? 'TK_Complete' : 'TK_NotStart';
    const pct = m.status === 'done' ? 100 : 0;
    lines.push(
      `%R\t${taskId}\t1001\t2003\t1\t${pct}\tN\t1\tN\tY\tCP_Drtn\tTT_FinMile\tDT_FixedDrtn\t${status}\tMS-${String(m.id).padStart(2, '0')}\t${m.title} [${m.authority}]\t0\t0\t${m.date} 17:00\t${m.date} 17:00`
    );
  });

  lines.push('%T\tTASKPRED');
  lines.push('%F\ttask_pred_id\ttask_id\tpred_task_id\tproj_id\tpred_proj_id\tpred_type\tlag_hr_cnt');
  for (let i = 1; i < phaseTaskIds.length; i++) {
    lines.push(`%R\t${5000 + i}\t${phaseTaskIds[i]}\t${phaseTaskIds[i - 1]}\t1001\t1001\tPR_FS\t0`);
  }
  lines.push('%E');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `AFAQY_Nusuk_1448H_PrimaveraP6_${now}.xer`);
}

/**
 * Generates an MS Project compatible MSPDI XML file.
 */
export function exportToMSProjectXML(state: ProjectState) {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  let uid = 1;
  const tasksXml: string[] = [];

  state.phases.forEach((p) => {
    const id = uid++;
    tasksXml.push(`    <Task>
      <UID>${id}</UID>
      <ID>${id}</ID>
      <Name>${esc(`Stage ${p.stageNum}: ${p.name} (${p.enName})`)}</Name>
      <Start>${p.startDate}T08:00:00</Start>
      <Finish>${p.endDate}T17:00:00</Finish>
      <PercentComplete>${p.progress}</PercentComplete>
      <Critical>${p.isCritical ? 1 : 0}</Critical>
      <Notes>${esc(p.notes)}</Notes>
    </Task>`);
  });

  state.milestones.forEach((m) => {
    const id = uid++;
    tasksXml.push(`    <Task>
      <UID>${id}</UID>
      <ID>${id}</ID>
      <Name>${esc(`Milestone #${m.id}: ${m.title} (${m.authority})`)}</Name>
      <Milestone>1</Milestone>
      <Start>${m.date}T17:00:00</Start>
      <Finish>${m.date}T17:00:00</Finish>
      <PercentComplete>${m.status === 'done' ? 100 : 0}</PercentComplete>
      <Notes>${esc(m.notes)}</Notes>
    </Task>`);
  });

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Project xmlns="http://schemas.microsoft.com/project">
  <Name>${esc(state.projectTitle)}</Name>
  <Title>${esc(state.projectTitle)}</Title>
  <Manager>Mohamed Safwat - AFAQY</Manager>
  <StartDate>2026-08-01T08:00:00</StartDate>
  <FinishDate>2027-07-01T17:00:00</FinishDate>
  <Tasks>
${tasksXml.join('\n')}
  </Tasks>
</Project>`;

  const now = new Date().toISOString().slice(0, 10);
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
  triggerDownload(blob, `AFAQY_Nusuk_1448H_MSProject_${now}.xml`);
}

export function exportStateJSON(state: ProjectState) {
  const now = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `nusuk-1448h-snapshot-${now}.json`);
}

/**
 * Parses an uploaded Excel (.xlsx) or CSV file of coded survey points into FieldPoint[] objects.
 */
export async function parsePointsSpreadsheet(file: File): Promise<FieldPoint[]> {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const now = new Date().toISOString();

  return rows.map((row, idx) => {
    const code = String(row.Code ?? row.code ?? row['الرمز'] ?? row['الكود'] ?? `IMP-${idx + 1}`);
    const name = String(row.Name ?? row.name ?? row['الاسم'] ?? row['الموقع'] ?? `نقطة مستوردة ${idx + 1}`);
    const zoneId = String(row.Zone_ID ?? row.zoneId ?? row['المنطقة'] ?? 'mina-camps');
    const lat = Number(row.GPS_Lat ?? row.lat ?? row['خط العرض'] ?? 21.4133) || 21.4133;
    const lng = Number(row.GPS_Lng ?? row.lng ?? row['خط الطول'] ?? 39.8933) || 39.8933;

    return {
      id: `pt-imp-${Date.now()}-${idx}`,
      code,
      zoneId,
      name,
      isDemo: String(row.Is_Demo ?? '').toUpperCase() === 'DEMO',
      stage: 'surveyed',
      assignedTeam: String(row.Team ?? row['الفريق'] ?? 'غير معين'),
      supervisor: String(row.Supervisor ?? row['المشرف'] ?? 'مصطفى مجدي'),
      serviceCompany: String(row.Service_Company ?? row['شركة الخدمة'] ?? 'بانتظار التخصيص'),
      gpsLat: lat,
      gpsLng: lng,
      readerSerial: String(row.Reader_Serial ?? ''),
      cameraSerial: String(row.Camera_Serial ?? ''),
      routerSerial: String(row.Router_Serial ?? ''),
      switchSerial: String(row.Switch_Serial ?? ''),
      simNumber: String(row.SIM_Number ?? ''),
      solarKitSerial: String(row.Solar_Serial ?? ''),
      ledSerial: String(row.LED_Serial ?? ''),
      rfidAccuracy: null,
      aiCountAccuracy: null,
      checklist: {
        permitApproved: false,
        frameHandoverSigned: false,
        powerOrSolarReady: false,
        readerMounted: false,
        cameraCalibrated: false,
        networkConnected: false,
        nusukPlatformVerified: false,
        serviceCompanyHandover: false,
      },
      notes: String(row.Notes ?? row['ملاحظات'] ?? 'مستورد من ملف المسح الميداني'),
      updatedAt: now,
      updatedBy: 'استيراد Excel',
    };
  });
}
