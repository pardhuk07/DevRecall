import { z } from "zod";
import {
  ENVIRONMENTS,
  PROGRAMMING_LANGUAGES,
} from "@/types/devrecall";

export const MAX_ERROR_LENGTH = 20000;
export const MAX_CODE_LENGTH = 12000;
export const MAX_CONTEXT_LENGTH = 4000;

export const debugRequestSchema = z.object({
  errorMessage: z
    .string()
    .trim()
    .min(5, "Please provide a meaningful error message or stack trace (at least 5 characters).")
    .max(MAX_ERROR_LENGTH, `Error message exceeds the ${MAX_ERROR_LENGTH.toLocaleString()} character limit.`),
  language: z
    .enum(PROGRAMMING_LANGUAGES)
    .optional()
    .or(z.string().trim().max(40).optional()),
  framework: z.string().trim().max(80).optional(),
  environment: z
    .enum(ENVIRONMENTS)
    .optional()
    .or(z.string().trim().max(40).optional()),
  codeSnippet: z
    .string()
    .max(MAX_CODE_LENGTH, `Code snippet exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`)
    .optional(),
  context: z
    .string()
    .max(MAX_CONTEXT_LENGTH, `Additional context exceeds the ${MAX_CONTEXT_LENGTH.toLocaleString()} character limit.`)
    .optional(),
  compareWithBaseline: z.boolean().optional().default(false),
});

export type DebugRequestPayload = z.infer<typeof debugRequestSchema>;

export const potentialCauseSchema = z.object({
  cause: z.string().min(1),
  likelihood: z.enum(["high", "medium", "low"]).default("medium"),
  origin: z
    .enum(["observed_fact", "historical_observation", "ai_hypothesis"])
    .default("ai_hypothesis"),
  supportingEvidence: z.array(z.string()).default([]),
  historicalMatches: z.array(z.string()).default([]),
  verificationSteps: z.array(z.string()).default([]),
});

export const diagnosisSolutionSchema = z.object({
  title: z.string().min(1),
  steps: z.array(z.string().min(1)).min(1),
  code: z.string().optional().default(""),
  explanation: z.string().min(1),
});

export const diagnosisSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  rootCause: z.string().min(1),
  potentialCauses: z.array(potentialCauseSchema).optional().default([]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  confidence: z.number().min(0).max(1),
  evidence: z.array(z.string()),
  solutions: z.array(diagnosisSolutionSchema).min(1),
  prevention: z.array(z.string()),
  memoryInfluence: z.string(),
  previousFailedApproachesWarning: z.string().optional().default(""),
  requiresMoreInformation: z.boolean(),
  additionalInformationNeeded: z.array(z.string()),
});

export const feedbackRequestSchema = z.object({
  incidentId: z.string().trim().min(1, "Incident ID is required.").max(120),
  outcome: z.enum(["resolved", "unresolved"]),
  title: z.string().trim().min(1).max(300),
  errorMessage: z.string().trim().min(1).max(MAX_ERROR_LENGTH),
  language: z.string().trim().max(60).optional().default("Other"),
  framework: z.string().trim().max(80).optional().default("None / Vanilla"),
  environment: z.string().trim().max(40).optional().default("Local"),
  severity: z.enum(["low", "medium", "high", "critical"]).optional().default("medium"),
  rootCause: z.string().trim().min(1).max(4000),
  suggestedSolution: z.string().trim().max(4000).optional(),
  chosenSolution: z.string().trim().max(2000).optional(),
  developerNotes: z.string().trim().max(4000).optional(),
  additionalError: z.string().trim().max(MAX_ERROR_LENGTH).optional(),
  isDemo: z.boolean().optional().default(false),
});

export type FeedbackRequestPayload = z.infer<typeof feedbackRequestSchema>;

export const memoryQuerySchema = z.object({
  q: z.string().trim().max(500).optional(),
  reflect: z.string().trim().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(30),
});
