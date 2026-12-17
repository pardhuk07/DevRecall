import crypto from "crypto";
import { generateDiagnosisWithGroq } from "@/lib/groq";
import { recallDebuggingMemories, type RetainExperienceInput } from "@/lib/hindsight";
import { redactDebugInputs } from "@/lib/redaction";
import type { DebugRequestPayload } from "@/lib/validation";
import type { DebugAnalysisResponse, IncidentRecord } from "@/types/devrecall";

export async function analyzeDebugIncident(
  payload: DebugRequestPayload
): Promise<DebugAnalysisResponse> {
  const incidentId = `INC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const redacted = redactDebugInputs({
    errorMessage: payload.errorMessage,
    codeSnippet: payload.codeSnippet,
    context: payload.context,
  });

  const memoryEvidence = await recallDebuggingMemories({
    errorMessage: redacted.errorMessage,
    language: payload.language,
    framework: payload.framework,
    limit: 5,
  });

  const memoryAware = await generateDiagnosisWithGroq({
    errorMessage: redacted.errorMessage,
    language: payload.language,
    framework: payload.framework,
    environment: payload.environment,
    codeSnippet: redacted.codeSnippet,
    context: redacted.context,
    memoryEvidence,
    baselineOnly: false,
  });

  let baselineComparison: DebugAnalysisResponse["baselineComparison"] | undefined;
  if (payload.compareWithBaseline) {
    const baseline = await generateDiagnosisWithGroq({
      errorMessage: redacted.errorMessage,
      language: payload.language,
      framework: payload.framework,
      environment: payload.environment,
      codeSnippet: redacted.codeSnippet,
      context: redacted.context,
      baselineOnly: true,
    });
    baselineComparison = {
      diagnosis: baseline.diagnosis,
      analyzedAt: new Date().toISOString(),
    };
  }

  return {
    incidentId,
    diagnosis: memoryAware.diagnosis,
    memoryEvidence,
    redaction: redacted.report,
    model: memoryAware.model,
    analyzedAt: new Date().toISOString(),
    ...(baselineComparison ? { baselineComparison } : {}),
  };
}

export interface DemoSeedDefinition {
  experience: RetainExperienceInput;
  incidentRecord: IncidentRecord;
}

export const DEMO_FOLLOWUP_PROMPT = {
  title: "Prisma P1001 Database Connection Error (Test After Seeding)",
  language: "TypeScript",
  framework: "Next.js",
  environment: "Development",
  errorMessage: `PrismaClientInitializationError: Can't reach database server at \`db.prod-internal.local:5432\`

Please make sure your database server is running at \`db.prod-internal.local:5432\`.
    at r (/app/node_modules/@prisma/client/runtime/library.js:112:2493)
    at async GET (/app/src/app/api/orders/route.ts:18:19)`,
  codeSnippet: `// src/lib/prisma.ts
import { PrismaClient } from "@prisma/client";
export const prisma = new PrismaClient();`,
  context:
    "Happens right after pulling latest changes and running next dev locally with a copied .env file.",
};

export function getDemoSeedDefinitions(): DemoSeedDefinition[] {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 72 * 60 * 60 * 1000);

  return [
    {
      experience: {
        incidentId: "DEMO-PRISMA-001",
        documentId: "devrecall-demo-prisma-p1001-001",
        outcome: "resolved",
        title: "Prisma P1001: Can't reach database server in Next.js",
        errorMessage:
          "PrismaClientInitializationError: Can't reach database server at `localhost:5432` (P1001). Make sure your database server is running.",
        language: "TypeScript",
        framework: "Next.js",
        environment: "Development",
        severity: "high",
        rootCause:
          "DATABASE_URL in .env.local pointed to a stale Docker internal hostname/port (`db.prod-internal.local:5432` / wrong port) and lacked `?sslmode=require` for the managed PostgreSQL target.",
        suggestedSolution:
          "Verify DATABASE_URL hostname, port, and SSL query parameters, then run `npx prisma db pull` to test connectivity.",
        chosenSolution:
          "Updated DATABASE_URL in .env.local to the active PostgreSQL host (`127.0.0.1:5433` for local Docker or Neon pooled URL with `?sslmode=require`) and restarted `next dev` so Prisma reloaded env vars.",
        developerNotes:
          "Restarting the Next.js dev server was required because Next.js caches .env.local values at boot.",
        isDemo: true,
        timestamp: threeDaysAgo,
      },
      incidentRecord: {
        id: "DEMO-PRISMA-001",
        title: "Prisma P1001: Can't reach database server in Next.js",
        errorMessage:
          "PrismaClientInitializationError: Can't reach database server at `localhost:5432` (P1001). Make sure your database server is running.",
        language: "TypeScript",
        framework: "Next.js",
        environment: "Development",
        severity: "high",
        status: "resolved",
        isDemo: true,
        createdAt: threeDaysAgo.toISOString(),
        updatedAt: threeDaysAgo.toISOString(),
        memoryEvidence: {
          status: "connected_no_matches",
          query: "PrismaClientInitializationError P1001 Next.js",
          count: 0,
          memories: [],
        },
        diagnosis: {
          title: "Prisma P1001: Can't reach database server in Next.js",
          summary:
            "PrismaClient failed to establish a TCP connection to the configured PostgreSQL server during initialization.",
          rootCause:
            "Incorrect DATABASE_URL host/port configuration in .env.local and cached Next.js environment variables.",
          severity: "high",
          confidence: 0.88,
          evidence: [
            "PrismaClientInitializationError P1001 indicates unreachable DB socket",
            "Triggered in Next.js API route handler",
          ],
          solutions: [
            {
              title: "Verify DATABASE_URL and restart Next.js dev server",
              steps: [
                "Confirm PostgreSQL container or managed instance host/port.",
                "Update DATABASE_URL in .env.local with correct host, port, and sslmode if remote.",
                "Restart `npm run dev` so Next.js reloads environment variables.",
              ],
              code: 'DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/app?schema=public"',
              explanation:
                "Prisma reads DATABASE_URL at client initialization and Next.js caches .env files on startup.",
            },
          ],
          prevention: [
            "Add a startup DB healthcheck script or `.env.example` validation check.",
          ],
          memoryInfluence: "Synthetic demo baseline incident seeded for demonstration.",
          requiresMoreInformation: false,
          additionalInformationNeeded: [],
        },
        feedback: {
          outcome: "resolved",
          chosenSolution: "Verify DATABASE_URL and restart Next.js dev server",
          developerNotes:
            "Updating .env.local host/port and restarting next dev fixed P1001 immediately.",
          retainedToHindsight: true,
          submittedAt: threeDaysAgo.toISOString(),
        },
      },
    },
    {
      experience: {
        incidentId: "DEMO-HYDRATION-002",
        documentId: "devrecall-demo-react-hydration-002",
        outcome: "resolved",
        title: "React Hydration Mismatch on Date/localStorage Render",
        errorMessage:
          "Hydration failed because the server rendered HTML didn't match the client. Text content does not match server-rendered HTML.",
        language: "TypeScript",
        framework: "Next.js",
        environment: "Staging",
        severity: "medium",
        rootCause:
          "Client component read `window.localStorage` and formatted `new Date().toLocaleTimeString()` directly during initial render, producing different output on SSR vs browser hydration.",
        suggestedSolution:
          "Defer browser-only state reads to `useEffect` after mount.",
        chosenSolution:
          "Added a `mounted` state guard (`useEffect(() => setMounted(true), [])`) before reading localStorage or rendering locale-dependent timestamps.",
        developerNotes: "Eliminated hydration warning across staging builds.",
        isDemo: true,
        timestamp: twoDaysAgo,
      },
      incidentRecord: {
        id: "DEMO-HYDRATION-002",
        title: "React Hydration Mismatch on Date/localStorage Render",
        errorMessage:
          "Hydration failed because the server rendered HTML didn't match the client.",
        language: "TypeScript",
        framework: "Next.js",
        environment: "Staging",
        severity: "medium",
        status: "resolved",
        isDemo: true,
        createdAt: twoDaysAgo.toISOString(),
        updatedAt: twoDaysAgo.toISOString(),
        memoryEvidence: {
          status: "connected_no_matches",
          query: "React hydration failed Next.js",
          count: 0,
          memories: [],
        },
        diagnosis: {
          title: "React Hydration Mismatch on Date/localStorage Render",
          summary:
            "Initial client render diverged from server-rendered HTML during React hydration.",
          rootCause:
            "Non-deterministic browser-only reads (localStorage / locale time) executed during initial render.",
          severity: "medium",
          confidence: 0.91,
          evidence: ["Hydration mismatch on text content during client mount"],
          solutions: [
            {
              title: "Defer browser-only reads to useEffect",
              steps: [
                "Initialize state with deterministic SSR-safe defaults.",
                "Load localStorage or locale-formatted dates inside useEffect.",
              ],
              code: "const [mounted, setMounted] = useState(false);\nuseEffect(() => setMounted(true), []);",
              explanation:
                "Ensures first client render matches server HTML before applying client-only state.",
            },
          ],
          prevention: ["Enable React StrictMode and test SSR output in staging."],
          memoryInfluence: "Synthetic demo incident seeded for demonstration.",
          requiresMoreInformation: false,
          additionalInformationNeeded: [],
        },
        feedback: {
          outcome: "resolved",
          chosenSolution: "Defer browser-only reads to useEffect",
          developerNotes: "Verified clean hydration in staging.",
          retainedToHindsight: true,
          submittedAt: twoDaysAgo.toISOString(),
        },
      },
    },
    {
      experience: {
        incidentId: "DEMO-REDIS-003",
        documentId: "devrecall-demo-redis-tls-003",
        outcome: "unresolved",
        title: "Redis ETIMEDOUT / TLS Handshake Failure in Worker",
        errorMessage:
          "Error: Connection is closed / ReplyError or ETIMEDOUT connecting to Upstash Redis on port 6379",
        language: "JavaScript",
        framework: "Node.js / Express",
        environment: "Production",
        severity: "critical",
        rootCause:
          "Suspected connection pool exhaustion, though increasing maxRetriesPerRequest did not resolve the timeout.",
        suggestedSolution: "Increase socket connectTimeout and retry limit.",
        developerNotes:
          "Tried raising connectTimeout to 15000ms and maxRetriesPerRequest to 5, but connections still hung.",
        additionalError:
          "Socket closed unexpectedly before TLS handshake completed (suspected missing rediss:// protocol).",
        isDemo: true,
        timestamp: oneDayAgo,
      },
      incidentRecord: {
        id: "DEMO-REDIS-003",
        title: "Redis ETIMEDOUT / TLS Handshake Failure in Worker",
        errorMessage:
          "Error: Connection is closed / ETIMEDOUT connecting to Redis on port 6379",
        language: "JavaScript",
        framework: "Node.js / Express",
        environment: "Production",
        severity: "critical",
        status: "unresolved",
        isDemo: true,
        createdAt: oneDayAgo.toISOString(),
        updatedAt: oneDayAgo.toISOString(),
        memoryEvidence: {
          status: "connected_no_matches",
          query: "Redis ETIMEDOUT Node.js",
          count: 0,
          memories: [],
        },
        diagnosis: {
          title: "Redis ETIMEDOUT / TLS Handshake Failure in Worker",
          summary:
            "Node.js Redis client timed out before completing connection setup.",
          rootCause:
            "Suspected timeout / TLS mismatch; increasing retry timeout alone did not resolve it.",
          severity: "critical",
          confidence: 0.64,
          evidence: ["ETIMEDOUT on port 6379 during worker startup"],
          solutions: [
            {
              title: "Increase socket connectTimeout and retry limit",
              steps: ["Set connectTimeout: 15000 in Redis client options."],
              code: "",
              explanation: "Allows slower cold-start network handshakes to complete.",
            },
          ],
          prevention: ["Verify TLS protocol (`rediss://` vs `redis://`) in CI env checks."],
          memoryInfluence: "Synthetic demo incident seeded for demonstration.",
          requiresMoreInformation: true,
          additionalInformationNeeded: ["Check whether Redis endpoint requires TLS (`rediss://`)."],
        },
        feedback: {
          outcome: "unresolved",
          developerNotes:
            "Increasing connectTimeout did NOT fix the issue; still observing hangs.",
          additionalError: "Socket closed unexpectedly before TLS handshake completed.",
          retainedToHindsight: true,
          submittedAt: oneDayAgo.toISOString(),
        },
      },
    },
  ];
}
