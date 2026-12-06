import * as XLSX from 'xlsx';
import {
  AssetItem,
  AssetStatus,
  AssumptionItem,
  ExecutiveDecision,
  FieldPoint,
  IncidentTicket,
  LocalQuoteItem,
  MilesightLot,
  Milestone,
  MonthlyStaffingRow,
  PMTaskItem,
  PointStage,
  ProcurementPackage,
  ProjectPhase,
  ProjectState,
  RiskItem,
  SeikoBatch,
  SiteZone,
  StaffingItem,
  StatusLevel,
  TeamMember,
  TicketSeverity,
  TicketStatus,
} from '../types';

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
 * Generates a comprehensive 14-sheet Master Excel (.xlsx) workbook.
 * Strictly preserves standard Left-to-Right (A, B, C, D...) worksheet views (never sets rightToLeft=true).
 * Every sheet exported here can be edited in Excel and re-imported via importMasterExcelWorkbook().
 */
export function exportProjectToExcel(state: ProjectState) {
  const wb = XLSX.utils.book_new();

  // 1. Executive Decisions
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.executiveDecisions.map((d) => ({
        ID: d.id,
        Title: d.title,
        Owner: d.owner,
        Deadline: d.deadline,
        Status: d.status,
        Description: d.description,
      }))
    ),
    'Executive_Decisions'
  );

  // 2. Master Schedule & WBS
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.phases.map((p) => ({
        ID: p.id,
        Stage_Num: p.stageNum,
        Phase_AR: p.name,
        Phase_EN: p.enName,
        Start_Date: p.startDate,
        End_Date: p.endDate,
        Calendar_Days: p.calendarDays,
        Working_Days: p.workingDays ?? '',
        Holiday_Loss_Days: p.holidayLossDays,
        Owner: p.owner,
        Critical_Path: p.isCritical ? 'YES' : 'NO',
        Control_Gate: p.isControlGate ? 'YES' : 'NO',
        Progress_Pct: p.progress,
        Status: p.status,
        Notes: p.notes,
      }))
    ),
    'Master_Schedule_WBS'
  );

  // 3. Milestones
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.milestones.map((m) => ({
        ID: m.id,
        Milestone: m.title,
        Target_Date: m.date,
        Authority: m.authority,
        Decision_Gate: m.isDecisionGate ? 'YES' : 'NO',
        Status: m.status,
        Notes: m.notes,
      }))
    ),
    'Milestones_15'
  );

  // 4. Sites Rollout
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.zones.map((z) => ({
        Site_ID: z.id,
        Site_AR: z.name,
        Site_EN: z.enName,
        Category: z.category,
        Kit_Type: z.kitType,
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
        Dismantle_After_Hajj: z.dismantleAfterSeason ? 'YES' : 'NO',
        Reuse_1447H_Eligible: z.reuse1447Eligible ? 'YES' : 'NO',
        Lat: z.lat,
        Lng: z.lng,
        MapX: z.mapX,
        MapY: z.mapY,
        Constraint: z.constraint,
        Technical_Feature: z.technicalFeature,
      }))
    ),
    'Sites_11_Rollout'
  );

  // 5. Field Points Coded
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.points.map((pt) => ({
        ID: pt.id,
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
        Updated_By: pt.updatedBy,
        Notes: pt.notes,
      }))
    ),
    'Field_Points_Coded'
  );

  // 6. Procurement Packages
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.procurementPackages.map((p) => ({
        ID: p.id,
        Name: p.name,
        Vendor: p.vendor,
        Scope_Summary: p.scopeSummary,
        Current_Decision: p.currentDecision,
        Open_Action: p.openAction,
        Advance_Paid_Pct: p.advancePaidPct,
        Status: p.status,
        Critical_Path: p.onCriticalPath ? 'YES' : 'NO',
      }))
    ),
    'Procurement_Packages'
  );

  // 7. Seiko Batches
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.seikoBatches.map((b) => ({
        ID: b.id,
        Batch: b.batchNo,
        Dispatch_Date: b.dispatchDate,
        Arrival_Window: b.arrivalWindow,
        Readers_4Port: b.readers4Port,
        Readers_8Port: b.readers8Port,
        Antennas_A9: b.antennasA9,
        Antennas_A12: b.antennasA12,
        Share_Pct: b.sharePct,
        Received_4Port: b.receivedQty4Port,
        Received_8Port: b.receivedQty8Port,
        Status: b.status,
      }))
    ),
    'Seiko_RFID_Batches'
  );

  // 8. Milesight IoT Lots
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.milesightLots.map((l) => ({
        ID: l.id,
        Lot: l.lotName,
        Dispatch_Date: l.dispatchDate,
        Arrival_Date: l.arrivalDate,
        Gateways: l.gateways,
        Sensors: l.sensors,
        Status: l.status,
        Blocker: l.blockerNote ?? '',
      }))
    ),
    'Milesight_IoT_Lots'
  );

  // 9. Local Quotes
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.localQuotes.map((q) => ({
        ID: q.id,
        Item: q.item,
        Qty: q.qty,
        Unit: q.unit,
        Spec: q.spec,
        Order_Status: q.orderStatus,
      }))
    ),
    'Local_Quotes'
  );

  // 10. CMDB Assets
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.assets.map((a) => ({
        ID: a.id,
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
      }))
    ),
    'CMDB_Assets'
  );

  // 11. SLA Tickets
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.tickets.map((t) => ({
        Ticket_ID: t.id,
        Title: t.title,
        Point_Code: t.pointCode,
        Zone_ID: t.zoneId,
        Asset_Serial: t.assetSerial,
        Pipeline: t.pipeline,
        Severity: t.severity,
        SLA_Minutes: t.slaMinutes,
        Elapsed_Minutes: t.elapsedMinutes,
        Assigned_To: t.assignedTo,
        Status: t.status,
        Resolution_Notes: t.resolutionNotes,
      }))
    ),
    'SLA_Tickets'
  );

  // 12. Critical Risks
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.risks.map((r) => ({
        Risk_ID: r.id,
        Risk: r.title,
        Impact: r.impact,
        Mitigation: r.mitigation,
        Enabler_Authority: r.enabler,
        Likelihood_1_5: r.likelihood,
        Severity_1_5: r.severity,
        Status: r.status,
        Linked_Note: r.linkedNote ?? '',
      }))
    ),
    'Critical_Risks'
  );

  // 13. Assumptions
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.assumptions.map((a) => ({
        ID: a.id,
        Statement: a.statement,
        Basis: a.basis,
        Authority: a.authority,
        Confirm_By: a.confirmBy,
        Status: a.status,
      }))
    ),
    'Assumptions'
  );

  // 14. Staffing
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.staffing.map((s) => ({
        Group: s.group,
        Role: s.role,
        Count: s.count,
        Note: s.note ?? '',
      }))
    ),
    'Team_Staffing'
  );

  // 15. Unified 8-Track PM Tasks (81+ tasks)
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.pmTasks.map((t) => ({
        ID: t.id,
        WBS_Code: t.wbsCode,
        Track_Code: t.trackCode,
        Track_Name: t.trackName,
        Task_Title: t.taskTitle,
        Sub_Task: t.subTask,
        Deliverable: t.deliverable,
        Owner: t.owner,
        Status: t.status,
        Latest_Update: t.latestUpdate,
        Observed_Date: t.observedDateGreg,
        Due_Date: t.dueDateGreg,
        Ministry_Expects: t.ministryExpects,
        AFAQY_Expects: t.afaqyExpects,
        Notes: t.notes,
      }))
    ),
    'PM_Tasks_8_Tracks'
  );

  // 16. Monthly Staffing Ramp-Up Plan
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.monthlyStaffing.map((m) => ({
        ID: m.id,
        Month_AR: m.month,
        Month_EN: m.enMonth,
        Teams: m.teams,
        Technicians: m.technicians,
        Engineers: m.engineers,
        Condition: m.workAndSupplyCondition,
      }))
    ),
    'Monthly_Staffing_Plan'
  );

  // 17. Full Team Roster (79+ staff & candidates — strictly standard LTR ABCD columns)
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      (state.teamRoster || []).map((m) => ({
        ID: m.id,
        Aux: m.aux,
        'Name AR': m.nameAr,
        'Name EN': m.nameEn,
        'Branch EN': m.branchEn,
        Branch: m.branch,
        Role: m.role,
        'Assigned Team': m.assignedTeam,
        Status: m.status,
        Notes: m.notes,
      }))
    ),
    'Team_Roster'
  );

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `AFAQY_Nusuk_1448H_Master_Workbook_${dateTag}.xlsx`);
}

function yesBool(val: unknown): boolean {
  const s = String(val ?? '').trim().toUpperCase();
  return s === 'YES' || s === 'TRUE' || s === '1' || s === 'نعم';
}

/**
 * Master Multi-Sheet Excel Importer!
 * Reads any modified sheets from the 14-sheet Master Workbook (or single-sheet survey points file)
 * and merges them cleanly into ProjectState.
 */
export async function importMasterExcelWorkbook(
  file: File,
  currentState: ProjectState
): Promise<{ nextState: ProjectState; summary: string }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const next: ProjectState = { ...currentState };
  const touched: string[] = [];

  const rowsOf = (name: string) =>
    wb.SheetNames.includes(name)
      ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[name])
      : null;

  const decRows = rowsOf('Executive_Decisions');
  if (decRows && decRows.length > 0) {
    next.executiveDecisions = decRows.map((r, i) => ({
      id: Number(r.ID) || i + 1,
      title: String(r.Title ?? ''),
      owner: String(r.Owner ?? 'الوزارة'),
      deadline: String(r.Deadline ?? '2026-11-15'),
      status: (r.Status as ExecutiveDecision['status']) || 'pending',
      description: String(r.Description ?? ''),
    }));
    touched.push(`القرارات (${decRows.length})`);
  }

  const schRows = rowsOf('Master_Schedule_WBS');
  if (schRows && schRows.length > 0) {
    next.phases = schRows.map((r, i) => ({
      id: String(r.ID || `ph-imp-${i}`),
      stageNum: Number(r.Stage_Num ?? i),
      name: String(r.Phase_AR ?? ''),
      enName: String(r.Phase_EN ?? ''),
      startDate: String(r.Start_Date ?? '2026-12-15'),
      endDate: String(r.End_Date ?? '2027-03-31'),
      calendarDays: Number(r.Calendar_Days ?? 30),
      workingDays: r.Working_Days === '' || r.Working_Days === '-' ? null : Number(r.Working_Days),
      holidayLossDays: Number(r.Holiday_Loss_Days ?? 0),
      owner: String(r.Owner ?? 'أفاقي'),
      isCritical: yesBool(r.Critical_Path),
      isControlGate: yesBool(r.Control_Gate),
      progress: Number(r.Progress_Pct ?? 0),
      status: (r.Status as StatusLevel) || 'pending',
      notes: String(r.Notes ?? ''),
    }));
    touched.push(`المراحل (${schRows.length})`);
  }

  const msRows = rowsOf('Milestones_15');
  if (msRows && msRows.length > 0) {
    next.milestones = msRows.map((r, i) => ({
      id: Number(r.ID) || i + 1,
      title: String(r.Milestone ?? ''),
      date: String(r.Target_Date ?? '2026-12-15'),
      authority: String(r.Authority ?? 'الوزارة'),
      isDecisionGate: yesBool(r.Decision_Gate) || String(r.Decision_Gate).includes('GATE'),
      status: (r.Status as StatusLevel) || 'pending',
      notes: String(r.Notes ?? ''),
    }));
    touched.push(`المعالم (${msRows.length})`);
  }

  const siteRows = rowsOf('Sites_11_Rollout');
  if (siteRows && siteRows.length > 0) {
    next.zones = siteRows.map((r, i) => ({
      id: String(r.Site_ID || `site-${i}`),
      name: String(r.Site_AR ?? ''),
      enName: String(r.Site_EN ?? ''),
      category: (r.Category as SiteZone['category']) || 'camps',
      kitType: (r.Kit_Type as SiteZone['kitType']) || 'camp_4port',
      totalPoints: Number(r.Total_Points ?? 0),
      surveyedPoints: Number(r.Surveyed ?? 0),
      siteReadyPoints: Number(r.Site_Ready ?? 0),
      kitReleasedPoints: Number(r.Kits_Released ?? 0),
      installedPoints: Number(r.Installed ?? 0),
      acceptedPoints: Number(r.Accepted ?? 0),
      dismantledPoints: Number(r.Dismantled ?? 0),
      teams: Number(r.Teams ?? 1),
      techsPerTeam: Number(r.Techs_Per_Team ?? 3),
      totalTechs: Number(r.Total_Techs ?? 3),
      dailyRatePerTeam: Number(r.Daily_Rate_Per_Team ?? 2),
      plannedWorkDays: Number(r.Planned_Work_Days ?? 30),
      dismantleAfterSeason: yesBool(r.Dismantle_After_Hajj),
      reuse1447Eligible: yesBool(r.Reuse_1447H_Eligible),
      lat: Number(r.Lat ?? 21.4133),
      lng: Number(r.Lng ?? 39.8933),
      mapX: Number(r.MapX ?? 45),
      mapY: Number(r.MapY ?? 45),
      constraint: String(r.Constraint ?? ''),
      technicalFeature: String(r.Technical_Feature ?? ''),
    }));
    touched.push(`المواقع (${siteRows.length})`);
  }

  const ptRows = rowsOf('Field_Points_Coded');
  if (ptRows && ptRows.length > 0) {
    next.points = mapRowsToFieldPoints(ptRows, currentState.points);
    touched.push(`النقاط (${ptRows.length})`);
  }

  const pkgRows = rowsOf('Procurement_Packages');
  if (pkgRows && pkgRows.length > 0) {
    next.procurementPackages = pkgRows.map((r, i) => ({
      id: String(r.ID || `pkg-${i}`),
      name: String(r.Name ?? ''),
      vendor: String(r.Vendor ?? ''),
      scopeSummary: String(r.Scope_Summary ?? ''),
      currentDecision: String(r.Current_Decision ?? ''),
      openAction: String(r.Open_Action ?? ''),
      advancePaidPct: Number(r.Advance_Paid_Pct ?? 0),
      status: (r.Status as ProcurementPackage['status']) || 'pending_dates',
      onCriticalPath: yesBool(r.Critical_Path),
    }));
    touched.push(`حزم المشتريات (${pkgRows.length})`);
  }

  const skRows = rowsOf('Seiko_RFID_Batches');
  if (skRows && skRows.length > 0) {
    next.seikoBatches = skRows.map((r, i) => ({
      id: String(r.ID || `sk-${i}`),
      batchNo: String(r.Batch ?? ''),
      dispatchDate: String(r.Dispatch_Date ?? ''),
      arrivalWindow: String(r.Arrival_Window ?? ''),
      arrivalStart: String(r.Dispatch_Date ?? ''),
      arrivalEnd: String(r.Dispatch_Date ?? ''),
      readers4Port: Number(r.Readers_4Port ?? 0),
      readers8Port: Number(r.Readers_8Port ?? 0),
      antennasA9: Number(r.Antennas_A9 ?? 0),
      antennasA12: Number(r.Antennas_A12 ?? 0),
      sharePct: Number(r.Share_Pct ?? 0),
      receivedQty4Port: Number(r.Received_4Port ?? 0),
      receivedQty8Port: Number(r.Received_8Port ?? 0),
      status: (r.Status as SeikoBatch['status']) || 'pending_po',
    }));
    touched.push(`دفعات سايكو (${skRows.length})`);
  }

  const iotRows = rowsOf('Milesight_IoT_Lots');
  if (iotRows && iotRows.length > 0) {
    next.milesightLots = iotRows.map((r, i) => ({
      id: String(r.ID || `ms-${i}`),
      lotName: String(r.Lot ?? ''),
      dispatchDate: String(r.Dispatch_Date ?? ''),
      arrivalDate: String(r.Arrival_Date ?? ''),
      gateways: Number(r.Gateways ?? 0),
      sensors: Number(r.Sensors ?? 0),
      status: (r.Status as MilesightLot['status']) || 'in_production',
      blockerNote: r.Blocker ? String(r.Blocker) : undefined,
    }));
    touched.push(`دفعات IoT (${iotRows.length})`);
  }

  const lqRows = rowsOf('Local_Quotes');
  if (lqRows && lqRows.length > 0) {
    next.localQuotes = lqRows.map((r, i) => ({
      id: String(r.ID || `lq-${i}`),
      item: String(r.Item ?? ''),
      qty: Number(r.Qty ?? 0),
      unit: String(r.Unit ?? 'قطعة'),
      spec: String(r.Spec ?? ''),
      orderStatus: (r.Order_Status as LocalQuoteItem['orderStatus']) || 'quoted_not_ordered',
    }));
    touched.push(`المشتريات المحلية (${lqRows.length})`);
  }

  const astRows = rowsOf('CMDB_Assets');
  if (astRows && astRows.length > 0) {
    next.assets = astRows.map((r, i) => ({
      id: String(r.ID || `ast-${i}`),
      serialNumber: String(r.Serial_Number ?? `SN-${i}`).toUpperCase(),
      category: (r.Category as AssetItem['category']) || 'RFID Reader 4-Port',
      model: String(r.Model ?? ''),
      batchRef: String(r.Batch_Ref ?? ''),
      status: (r.Status as AssetStatus) || 'warehouse_new',
      reusedFrom1447H: yesBool(r.Reused_1447H),
      assignedPointCode: String(r.Assigned_Point ?? ''),
      simOrMac: String(r.SIM_or_MAC ?? ''),
      lastCheckedAt: String(r.Last_Checked ?? new Date().toISOString().slice(0, 10)),
      notes: String(r.Notes ?? ''),
    }));
    touched.push(`أصول CMDB (${astRows.length})`);
  }

  const tktRows = rowsOf('SLA_Tickets');
  if (tktRows && tktRows.length > 0) {
    next.tickets = tktRows.map((r, i) => ({
      id: String(r.Ticket_ID || `INC-${i + 1}`),
      title: String(r.Title ?? ''),
      pointCode: String(r.Point_Code ?? ''),
      zoneId: String(r.Zone_ID ?? 'mina-camps'),
      assetSerial: String(r.Asset_Serial ?? ''),
      pipeline: (r.Pipeline as IncidentTicket['pipeline']) || 'RFID & Counting',
      severity: (r.Severity as TicketSeverity) || 'P2',
      slaMinutes: Number(r.SLA_Minutes ?? 120),
      elapsedMinutes: Number(r.Elapsed_Minutes ?? 0),
      assignedTo: String(r.Assigned_To ?? ''),
      status: (r.Status as TicketStatus) || 'open',
      createdAt: new Date().toISOString(),
      resolutionNotes: String(r.Resolution_Notes ?? ''),
    }));
    touched.push(`البلاغات (${tktRows.length})`);
  }

  const rskRows = rowsOf('Critical_Risks');
  if (rskRows && rskRows.length > 0) {
    next.risks = rskRows.map((r, i) => ({
      id: Number(r.Risk_ID) || i + 1,
      title: String(r.Risk ?? ''),
      impact: String(r.Impact ?? ''),
      mitigation: String(r.Mitigation ?? ''),
      enabler: String(r.Enabler_Authority ?? ''),
      likelihood: Math.max(1, Math.min(5, Number(r.Likelihood_1_5 ?? 3))) as 1 | 2 | 3 | 4 | 5,
      severity: Math.max(1, Math.min(5, Number(r.Severity_1_5 ?? 4))) as 1 | 2 | 3 | 4 | 5,
      status: (r.Status as RiskItem['status']) || 'open',
      linkedNote: r.Linked_Note ? String(r.Linked_Note) : undefined,
    }));
    touched.push(`المخاطر (${rskRows.length})`);
  }

  const asmRows = rowsOf('Assumptions');
  if (asmRows && asmRows.length > 0) {
    next.assumptions = asmRows.map((r, i) => ({
      id: Number(r.ID) || i + 1,
      statement: String(r.Statement ?? ''),
      basis: String(r.Basis ?? ''),
      authority: String(r.Authority ?? ''),
      confirmBy: String(r.Confirm_By ?? ''),
      status: (r.Status as AssumptionItem['status']) || 'pending',
    }));
    touched.push(`الافتراضات (${asmRows.length})`);
  }

  const stfRows = rowsOf('Team_Staffing');
  if (stfRows && stfRows.length > 0) {
    next.staffing = stfRows.map((r) => ({
      group: String(r.Group ?? 'إدارة المشروع'),
      role: String(r.Role ?? ''),
      count: Number(r.Count ?? 1),
      note: r.Note ? String(r.Note) : undefined,
    })) as StaffingItem[];
    touched.push(`التوظيف (${stfRows.length})`);
  }

  const pmtRows = rowsOf('PM_Tasks_8_Tracks');
  if (pmtRows && pmtRows.length > 0) {
    next.pmTasks = pmtRows.map((r, i) => ({
      id: String(r.ID || `pmt-imp-${i}`),
      wbsCode: String(r.WBS_Code ?? `${i + 1}`),
      trackCode: String(r.Track_Code ?? 'PM-02'),
      trackName: String(r.Track_Name ?? ''),
      taskTitle: String(r.Task_Title ?? ''),
      subTask: String(r.Sub_Task ?? ''),
      deliverable: String(r.Deliverable ?? ''),
      owner: String(r.Owner ?? 'أفاقي'),
      status: String(r.Status ?? 'قيد الانتظار'),
      description: '',
      source: 'Excel Import',
      latestUpdate: String(r.Latest_Update ?? ''),
      observedDateGreg: String(r.Observed_Date ?? ''),
      dueDateGreg: String(r.Due_Date ?? ''),
      ministryExpects: String(r.Ministry_Expects ?? ''),
      afaqyExpects: String(r.AFAQY_Expects ?? ''),
      notes: String(r.Notes ?? ''),
    })) as PMTaskItem[];
    touched.push(`شيت المهام (${pmtRows.length})`);
  }

  const mspRows = rowsOf('Monthly_Staffing_Plan');
  if (mspRows && mspRows.length > 0) {
    next.monthlyStaffing = mspRows.map((r, i) => ({
      id: String(r.ID || `ms-${i}`),
      month: String(r.Month_AR ?? ''),
      enMonth: String(r.Month_EN ?? ''),
      teams: Number(r.Teams ?? 0),
      technicians: Number(r.Technicians ?? 0),
      engineers: Number(r.Engineers ?? 0),
      workAndSupplyCondition: String(r.Condition ?? ''),
    })) as MonthlyStaffingRow[];
    touched.push(`التدرج الشهري (${mspRows.length})`);
  }

  const trRows = rowsOf('Team_Roster');
  if (trRows && trRows.length > 0) {
    next.teamRoster = trRows
      .filter((r) => String(r['Name AR'] || r['Name EN'] || '').trim() !== '')
      .map((r, i) => {
        const nameAr = String(r['Name AR'] ?? '').trim();
        const nameEn = String(r['Name EN'] ?? '').trim();
        const branch = String(r.Branch ?? 'القيادة ومكة').trim() || 'القيادة ومكة';
        const branchEn = String(r['Branch EN'] ?? 'Makkah / Leadership').trim() || 'Makkah / Leadership';
        const isCand = nameEn.toLowerCase().includes('candidate') || nameAr.includes('موظف جديد');
        return {
          id: String(r.ID || `tm-imp-${i}`),
          aux: String(r.Aux ?? '').trim(),
          nameAr: nameAr || nameEn,
          nameEn: nameEn || nameAr,
          branch,
          branchEn,
          role: String(r.Role || (isCand ? 'مرشح جديد' : 'فني ميداني')).trim(),
          assignedTeam: String(r['Assigned Team'] || (isCand ? 'قيد التوزيع' : `فريق ${branch}`)).trim(),
          status: (String(r.Status || (isCand ? 'candidate' : 'active')) as TeamMember['status']) || 'active',
          notes: String(r.Notes ?? '').trim(),
        };
      });
    touched.push(`كشف الفرق والأشخاص (${next.teamRoster.length})`);
  }

  // Fallback: if user uploaded a single-sheet survey points file with arbitrary sheet name
  if (touched.length === 0 && wb.SheetNames.length > 0) {
    const firstSheetRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
    if (firstSheetRows.length > 0) {
      const imported = mapRowsToFieldPoints(firstSheetRows, []);
      next.points = [...imported, ...currentState.points];
      touched.push(`نقاط المسح المستوردة (${imported.length})`);
    }
  }

  if (touched.length === 0) {
    throw new Error('لم يتم العثور على صفوف صالحة داخل ملف Excel.');
  }

  return {
    nextState: { ...next, lastUpdated: new Date().toISOString() },
    summary: touched.join(' · '),
  };
}

function mapRowsToFieldPoints(
  rows: Record<string, unknown>[],
  existingPoints: FieldPoint[]
): FieldPoint[] {
  const now = new Date().toISOString();
  return rows.map((row, idx) => {
    const code = String(row.Code ?? row.code ?? row['الرمز'] ?? row['الكود'] ?? `IMP-${idx + 1}`);
    const prev = existingPoints.find((p) => p.code === code);
    const stage = (row.Stage as PointStage) ?? prev?.stage ?? 'surveyed';
    const doneStage = stage === 'accepted' || stage === 'operational' || stage === 'installed';

    return {
      id: String(row.ID ?? prev?.id ?? `pt-imp-${Date.now()}-${idx}`),
      code,
      zoneId: String(row.Zone_ID ?? row.zoneId ?? row['المنطقة'] ?? prev?.zoneId ?? 'mina-camps'),
      name: String(row.Name ?? row.name ?? row['الاسم'] ?? row['الموقع'] ?? prev?.name ?? `نقطة ${idx + 1}`),
      isDemo: String(row.Is_Demo ?? '').toUpperCase() === 'DEMO' || Boolean(prev?.isDemo),
      stage,
      assignedTeam: String(row.Team ?? row['الفريق'] ?? prev?.assignedTeam ?? 'غير معين'),
      supervisor: String(row.Supervisor ?? row['المشرف'] ?? prev?.supervisor ?? 'مصطفى مجدي'),
      serviceCompany: String(row.Service_Company ?? row['شركة الخدمة'] ?? prev?.serviceCompany ?? 'بانتظار التخصيص'),
      gpsLat: Number(row.GPS_Lat ?? row.lat ?? row['خط العرض'] ?? prev?.gpsLat ?? 21.4133) || 21.4133,
      gpsLng: Number(row.GPS_Lng ?? row.lng ?? row['خط الطول'] ?? prev?.gpsLng ?? 39.8933) || 39.8933,
      readerSerial: String(row.Reader_Serial ?? prev?.readerSerial ?? ''),
      cameraSerial: String(row.Camera_Serial ?? prev?.cameraSerial ?? ''),
      routerSerial: String(row.Router_Serial ?? prev?.routerSerial ?? ''),
      switchSerial: String(row.Switch_Serial ?? prev?.switchSerial ?? ''),
      simNumber: String(row.SIM_Number ?? prev?.simNumber ?? ''),
      solarKitSerial: String(row.Solar_Serial ?? prev?.solarKitSerial ?? ''),
      ledSerial: String(row.LED_Serial ?? prev?.ledSerial ?? ''),
      rfidAccuracy: row.RFID_Accuracy_Pct !== '' && row.RFID_Accuracy_Pct !== undefined ? Number(row.RFID_Accuracy_Pct) : prev?.rfidAccuracy ?? null,
      aiCountAccuracy: row.AI_Count_Accuracy_Pct !== '' && row.AI_Count_Accuracy_Pct !== undefined ? Number(row.AI_Count_Accuracy_Pct) : prev?.aiCountAccuracy ?? null,
      checklist: prev?.checklist ?? {
        permitApproved: doneStage,
        frameHandoverSigned: doneStage,
        powerOrSolarReady: doneStage,
        readerMounted: doneStage,
        cameraCalibrated: doneStage,
        networkConnected: doneStage,
        nusukPlatformVerified: stage === 'accepted' || stage === 'operational',
        serviceCompanyHandover: stage === 'accepted' || stage === 'operational',
      },
      notes: String(row.Notes ?? row['ملاحظات'] ?? prev?.notes ?? ''),
      updatedAt: now,
      updatedBy: String(row.Updated_By ?? 'استيراد Excel'),
    };
  });
}

export async function parsePointsSpreadsheet(file: File): Promise<FieldPoint[]> {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  return mapRowsToFieldPoints(rows, []);
}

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
    '%R\t2001\t1001\t1\t2\t1\tN\tY\tWS_Open\tPHASES\tMaster Roadmap\t2000',
    '%R\t2002\t1001\t1\t3\t1\tN\tY\tWS_Open\tSITES\tField Deployment Sites\t2000',
    '%R\t2003\t1001\t1\t4\t1\tN\tY\tWS_Open\tMILES\tKey Milestones & Decision Gates\t2000',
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
