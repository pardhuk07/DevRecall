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
  severity: SeverityLevel;
  confidence: number;
  evidence: string[];
  solutions: DiagnosisSolution[];
  prevention: string[];
  memoryInfluence: string;
  requiresMoreInformation: boolean;
  additionalInformationNeeded: string[];
}

export interface RecalledMemory {
  id: string;
  text: string;
  type: string | null;
  mentionedAt: string | null;
  documentId?: string | null;
  metadata?: Record<string, unknown>;
}

export type MemoryRetrievalStatus =
  | "connected_with_matches"
  | "connected_no_matches"
  | "unavailable"
  | "error"
  | "skipped";

export interface MemoryEvidencePayload {
  status: MemoryRetrievalStatus;
  query: string;
  count: number;
  memories: RecalledMemory[];
  errorMessage?: string;
}

export interface RedactionReport {
  redactionCount: number;
  categories: string[];
}

export interface DebugAnalysisResponse {
  incidentId: string;
  diagnosis: DiagnosisResult;
  memoryEvidence: MemoryEvidencePayload;
  redaction: RedactionReport;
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
  feedback?: IncidentFeedback;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HindsightHealthStatus {
  status: "connected" | "disconnected" | "error";
  configured: boolean;
  bankId: string;
  baseUrlHost: string;
  bankName?: string;
  errorMessage?: string;
}

export interface HealthCheckResponse {
  status: "ok" | "degraded";
  timestamp: string;
  groq: {
    configured: boolean;
    model: string;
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
