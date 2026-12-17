export const PROGRAMMING_LANGUAGES = [
  "Python",
  "JavaScript",
  "TypeScript",
  "Java",
  "C",
  "C++",
  "Go",
  "Rust",
  "PHP",
  "Other",
] as const;

export type ProgrammingLanguage = (typeof PROGRAMMING_LANGUAGES)[number];

export const FRAMEWORKS = [
  "None / Vanilla",
  "Next.js",
  "React",
  "Node.js / Express",
  "NestJS",
  "FastAPI",
  "Django",
  "Flask",
  "Prisma",
  "Spring Boot",
  "Laravel",
  "Gin",
  "Actix / Axum",
  "Docker / Kubernetes",
  "PostgreSQL / SQL",
  "Other",
] as const;

export type FrameworkOption = (typeof FRAMEWORKS)[number];

export const ENVIRONMENTS = [
  "Local",
  "Development",
  "Staging",
  "Production",
] as const;

export type EnvironmentOption = (typeof ENVIRONMENTS)[number];

export type SeverityLevel = "low" | "medium" | "high" | "critical";

export type IncidentStatus = "open" | "resolved" | "unresolved";

export type MemoryRelevanceLevel = "highly_relevant" | "related" | "weakly_related";

export type EvidenceOrigin =
  | "observed_fact"
  | "historical_observation"
  | "ai_hypothesis";

export interface PotentialCause {
  cause: string;
  likelihood: "high" | "medium" | "low";
  origin: EvidenceOrigin;
  supportingEvidence: string[];
  historicalMatches: string[];
  verificationSteps: string[];
}

export interface DiagnosisSolution {
  title: string;
  steps: string[];
  code?: string;
  explanation: string;
}

export interface DiagnosisResult {
  title: string;
  summary: string;
  rootCause: string;
  potentialCauses: PotentialCause[];
  severity: SeverityLevel;
  confidence: number;
  evidence: string[];
  solutions: DiagnosisSolution[];
  prevention: string[];
  memoryInfluence: string;
  previousFailedApproachesWarning?: string;
  requiresMoreInformation: boolean;
  additionalInformationNeeded: string[];
}

export interface RecalledMemory {
  id: string;
  text: string;
  type: string | null;
  mentionedAt: string | null;
  documentId?: string | null;
  context?: string | null;
  metadata?: Record<string, unknown>;
  relevance?: MemoryRelevanceLevel;
  relevanceReasons?: string[];
  outcomeStatus?: "resolved" | "unresolved" | "unknown";
  filteredOut?: boolean;
}

export type MemoryRetrievalStatus =
  | "connected_with_matches"
  | "connected_no_matches"
  | "unavailable"
  | "error"
  | "skipped";

export interface RememberedSummary {
  matchCount: number;
  previousRootCauses: string[];
  successfulApproaches: string[];
  unsuccessfulApproaches: string[];
}

export interface MemoryEvidencePayload {
  status: MemoryRetrievalStatus;
  query: string;
  count: number;
  filteredOutCount?: number;
  memories: RecalledMemory[];
  filteredMemories?: RecalledMemory[];
  rememberedSummary?: RememberedSummary;
  errorMessage?: string;
}

export interface RedactionReport {
  redactionCount: number;
  categories: string[];
}

export interface DebuggingTimelineEvent {
  id: string;
  event: string;
  timestamp: string;
  status: "completed" | "failed" | "info";
  details?: string;
}

export interface DebugAnalysisResponse {
  incidentId: string;
  diagnosis: DiagnosisResult;
  memoryEvidence: MemoryEvidencePayload;
  redaction: RedactionReport;
  timeline: DebuggingTimelineEvent[];
  model: string;
  analyzedAt: string;
  baselineComparison?: {
    diagnosis: DiagnosisResult;
    analyzedAt: string;
  };
}

export interface IncidentFeedback {
  outcome: "resolved" | "unresolved";
  chosenSolution?: string;
  developerNotes?: string;
  additionalError?: string;
  retainedToHindsight: boolean;
  retentionError?: string;
  submittedAt: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  errorMessage: string;
  codeSnippet?: string;
  context?: string;
  language: ProgrammingLanguage | string;
  framework: string;
  environment: EnvironmentOption | string;
  severity: SeverityLevel;
  status: IncidentStatus;
  diagnosis: DiagnosisResult;
  memoryEvidence: MemoryEvidencePayload;
  baselineComparison?: DebugAnalysisResponse["baselineComparison"];
  timeline?: DebuggingTimelineEvent[];
  feedback?: IncidentFeedback;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type IntegrationDiagnosticStatus =
  | "connected"
  | "configuration_missing"
  | "authentication_failed"
  | "service_unavailable";

export interface HindsightHealthStatus {
  status: "connected" | "disconnected" | "error";
  diagnosticStatus?: IntegrationDiagnosticStatus;
  configured: boolean;
  bankId: string;
  baseUrlHost: string;
  bankName?: string;
  lastCheckedAt?: string;
  errorMessage?: string;
}

export interface HealthCheckResponse {
  status: "ok" | "degraded";
  timestamp: string;
  groq: {
    configured: boolean;
    diagnosticStatus: IntegrationDiagnosticStatus;
    model: string;
    errorMessage?: string;
  };
  hindsight: HindsightHealthStatus;
}

export interface MemoryVaultItem {
  id: string;
  text: string;
  type: string | null;
  context?: string | null;
  mentionedAt?: string | null;
  documentId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface MemoryVaultResponse {
  status: "connected" | "disconnected" | "error";
  bankId: string;
  query: string | null;
  memories: MemoryVaultItem[];
  totalAvailable: number;
  reflection?: {
    text: string;
    prompt: string;
  } | null;
  errorMessage?: string;
}
