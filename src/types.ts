export type RoleMode = 'executive' | 'pm' | 'field' | 'mobile_tech' | 'qa_tech';

export type NavTab =
  | 'dashboard'
  | 'schedule'
  | 'field'
  | 'mobile'
  | 'map'
  | 'procurement'
  | 'assets'
  | 'operations'
  | 'governance'
  | 'sync';

export type StatusLevel = 'done' | 'in_progress' | 'at_risk' | 'pending' | 'blocked';

export interface ProjectPhase {
  id: string;
  stageNum: number;
  name: string;
  enName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  calendarDays: number;
  workingDays: number | null;
  holidayLossDays: number;
  owner: string;
  isCritical: boolean;
  isControlGate: boolean;
  progress: number; // 0-100
  status: StatusLevel;
  notes: string;
}

export interface ExecutionWindow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  rule: string;
  color: 'emerald' | 'amber' | 'orange' | 'rose';
}

export interface Milestone {
  id: number;
  title: string;
  date: string;
  authority: string;
  isDecisionGate: boolean;
  status: StatusLevel;
  notes: string;
}

export interface ExecutiveDecision {
  id: number;
  title: string;
  description: string;
  deadline: string;
  owner: string;
  status: 'approved' | 'pending' | 'critical';
}

export interface SiteZone {
  id: string;
  name: string;
  enName: string;
  category: 'camps' | 'corridors' | 'permanent' | 'cameras';
  totalPoints: number;
  surveyedPoints: number;
  siteReadyPoints: number;
  kitReleasedPoints: number;
  installedPoints: number;
  acceptedPoints: number;
  dismantledPoints: number;
  teams: number;
  techsPerTeam: number;
  totalTechs: number;
  dailyRatePerTeam: number;
  plannedWorkDays: number;
  dismantleAfterSeason: boolean;
  reuse1447Eligible: boolean;
  constraint: string;
  technicalFeature: string;
  kitType: 'camp_4port' | 'corridor_8port_solar' | 'permanent_special' | 'camera_only';
  mapX: number; // 0-100 SVG coordinate
  mapY: number; // 0-100 SVG coordinate
  lat: number;
  lng: number;
}

export type PointStage =
  | 'surveyed'
  | 'warehouse_ready'
  | 'site_ready'
  | 'batch_released'
  | 'installed'
  | 'accepted'
  | 'operational'
  | 'dismantled';

export interface FieldPointChecklist {
  permitApproved: boolean;
  frameHandoverSigned: boolean;
  powerOrSolarReady: boolean;
  readerMounted: boolean;
  cameraCalibrated: boolean;
  networkConnected: boolean;
  nusukPlatformVerified: boolean;
  serviceCompanyHandover: boolean;
}

export interface FieldPoint {
  id: string;
  code: string;
  zoneId: string;
  name: string;
  isDemo: boolean;
  demoType?: string;
  stage: PointStage;
  assignedTeam: string;
  supervisor: string;
  serviceCompany: string;
  gpsLat: number;
  gpsLng: number;
  readerSerial: string;
  cameraSerial: string;
  routerSerial: string;
  switchSerial: string;
  simNumber: string;
  solarKitSerial: string;
  ledSerial: string;
  rfidAccuracy: number | null;
  aiCountAccuracy: number | null;
  checklist: FieldPointChecklist;
  notes: string;
  photoDataUrl?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SeikoBatch {
  id: string;
  batchNo: string;
  dispatchDate: string;
  arrivalWindow: string;
  arrivalStart: string;
  arrivalEnd: string;
  readers4Port: number;
  readers8Port: number;
  antennasA9: number;
  antennasA12: number;
  sharePct: number;
  status: 'ordered' | 'in_production' | 'in_transit' | 'received' | 'pending_po';
  receivedQty4Port: number;
  receivedQty8Port: number;
}

export interface MilesightLot {
  id: string;
  lotName: string;
  dispatchDate: string;
  arrivalDate: string;
  gateways: number;
  sensors: number;
  status: 'firmware_pending' | 'in_production' | 'in_transit' | 'received';
  blockerNote?: string;
}

export interface ProcurementPackage {
  id: string;
  name: string;
  vendor: string;
  scopeSummary: string;
  currentDecision: string;
  openAction: string;
  advancePaidPct: number;
  status: 'validated' | 'partial_paid' | 'pending_dates' | 'trial_only' | 'quote_only';
  onCriticalPath: boolean;
}

export interface LocalQuoteItem {
  id: string;
  item: string;
  qty: number;
  unit: string;
  spec: string;
  orderStatus: 'quoted_not_ordered' | 'po_issued' | 'delivered';
}

export interface CameraModelRef {
  model: string;
  earlierQty: number;
  role: string;
  notes: string;
}

export type AssetStatus =
  | 'warehouse_new'
  | 'reused_1447h'
  | 'pre_configured'
  | 'dispatched_field'
  | 'installed_active'
  | 'faulty_rma'
  | 'returned_post_hajj';

export interface AssetItem {
  id: string;
  serialNumber: string;
  category:
    | 'RFID Reader 4-Port'
    | 'RFID Reader 8-Port'
    | 'AI Counting Camera'
    | 'Industrial Router UR32'
    | 'PoE Switch'
    | 'LoRaWAN Gateway'
    | 'Temp/Humidity Sensor'
    | 'Solar Kit 400W'
    | 'LED Detection Screen';
  model: string;
  batchRef: string;
  status: AssetStatus;
  reusedFrom1447H: boolean;
  assignedPointCode: string;
  simOrMac: string;
  lastCheckedAt: string;
  notes: string;
}

export type TicketSeverity = 'P1' | 'P2' | 'P3' | 'P4';
export type TicketStatus = 'open' | 'dispatched' | 'in_progress' | 'resolved';

export interface IncidentTicket {
  id: string;
  title: string;
  pointCode: string;
  zoneId: string;
  assetSerial: string;
  pipeline: 'RFID & Counting' | 'Environmental IoT' | 'Ministry Video' | 'Power & Solar' | 'Network & SIM';
  severity: TicketSeverity;
  slaMinutes: number;
  elapsedMinutes: number;
  assignedTo: string;
  status: TicketStatus;
  createdAt: string;
  resolutionNotes: string;
}

export interface DataPipeline {
  id: string;
  name: string;
  enName: string;
  steps: string[];
  owner: string;
  status: 'operational' | 'testing' | 'pending_signoff';
  uptimePct: number;
  openBlocker: string;
}

export interface TeamLead {
  id: string;
  name: string;
  role: string;
  scope: string;
  contactTag: string;
}

export interface StaffingItem {
  group: string;
  role: string;
  count: number;
  note?: string;
}

export interface RiskItem {
  id: number;
  title: string;
  impact: string;
  mitigation: string;
  enabler: string;
  likelihood: 1 | 2 | 3 | 4 | 5;
  severity: 1 | 2 | 3 | 4 | 5;
  status: 'open' | 'mitigating' | 'escalated' | 'closed';
  linkedNote?: string;
}

export interface AssumptionItem {
  id: number;
  statement: string;
  basis: string;
  authority: string;
  confirmBy: string;
  status: 'confirmed' | 'pending' | 'at_risk';
}

export interface MinistrySupportItem {
  id: string;
  tier: 'immediate' | 'near' | 'critical';
  tierLabel: string;
  title: string;
  authority: string;
  done: boolean;
}

export interface ActionItem {
  id: string;
  dayLabel: string;
  task: string;
  owner: string;
  done: boolean;
}

export interface TechnicalTrial {
  id: number;
  title: string;
  date: string;
  location: string;
  participants: number;
  rfidReadRate: string;
  cameraAccuracy: string;
  keyFinding: string;
  recommendations: string[];
}

export interface HostingChecklistItem {
  id: string;
  label: string;
  afaaqyReady: boolean;
  elmReady: boolean;
  notes: string;
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
  authorName?: string;
  lastSyncedSha?: string | null;
  lastSyncedAt: string | null;
  selfHostedApiUrl: string;
}

export interface ProjectState {
  version: string;
  lastUpdated: string;
  projectTitle: string;
  season: string;
  ministryFilesPrepared: number;
  hostingSelection: 'undecided' | 'afaaqy' | 'elm';
  phases: ProjectPhase[];
  windows: ExecutionWindow[];
  milestones: Milestone[];
  executiveDecisions: ExecutiveDecision[];
  zones: SiteZone[];
  points: FieldPoint[];
  seikoBatches: SeikoBatch[];
  milesightLots: MilesightLot[];
  procurementPackages: ProcurementPackage[];
  localQuotes: LocalQuoteItem[];
  cameraModelRefs: CameraModelRef[];
  assets: AssetItem[];
  tickets: IncidentTicket[];
  pipelines: DataPipeline[];
  teamLeads: TeamLead[];
  staffing: StaffingItem[];
  risks: RiskItem[];
  assumptions: AssumptionItem[];
  ministrySupport: MinistrySupportItem[];
  actionItems: ActionItem[];
  trials: TechnicalTrial[];
  hostingChecklist: HostingChecklistItem[];
}
