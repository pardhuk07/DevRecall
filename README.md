# DevRecall

**Debug once. Remember forever. Ship with confidence.**

> An AI-powered debugging agent that uses Groq and Hindsight persistent memory to analyse errors, recall previous debugging experiences, and learn from successful and unsuccessful fixes.

---

## Problem Statement

Engineering teams repeatedly lose hours re-debugging familiar errors—misconfigured environment variables, database connection drops, hydration mismatches, TLS mismatches, or dependency issues—because prior debugging context stays scattered across chat logs or personal memory.

## Proposed Solution

DevRecall turns debugging into a continuous learning loop backed by **Hindsight** persistent memory and **Groq** fast structured inference:
1. **Redact & Validate**: Incoming stack traces, code snippets, and context are validated with Zod and scrubbed for secrets before leaving the server.
2. **Recall & Score Relevance**: Hindsight searches historical debugging incidents; `memory-relevance.ts` deduplicates results, classifies matches (`highly_relevant`, `related`, `weakly_related`), and filters out noise.
3. **Root-Cause Evidence Diagnosis**: Groq analyzes the current error alongside relevant historical context, separating observed error facts, historical observations, and AI hypotheses—and explicitly warning if a previous approach failed.
4. **Verify & Retain**: Developer feedback (`Resolved` or `Not Resolved`) controls what gets retained in Hindsight, building institutional debugging memory over time.

---

## Main Features

- **Engineering Overview (`/`)**: Real-time KPI summary, Recharts activity & technology distribution charts, **Recurring Pattern Detection**, recent incidents, and Memory Intelligence panel.
- **New Debugging Workbench (`/debug`)**: Monospaced stack trace console, language/framework/environment selectors, **Root Cause Evidence Engine**, **What DevRecall Remembered** relevance breakdown, failed-attempt warnings, **Investigation Timeline**, **Baseline vs DevRecall Comparison**, and **Resolved / Not Resolved** retention.
- **Incident History (`/incidents`)**: Searchable, filterable incident table backed by `IncidentRepository` (`LocalStorageIncidentRepository` MVP) with slide-over detail inspector and timeline.
- **Memory Vault (`/memory`)**: Live Hindsight bank connection status, memory stats, natural-language `recall()` search, `reflect()` cross-incident pattern synthesis, and interactive **Engineering Memory Graph** (zoom, pan, search, layer filters, node inspector).
- **Engineering Insights (`/insights`)**: Recharts analytics across activity over time, languages, frameworks, error categories, severity, resolution rate, recurring patterns, and successful vs unsuccessful approaches.
- **Settings & Diagnostics (`/settings`)**: Real integration status (`Connected`, `Configuration Missing`, `Authentication Failed`, `Service Unavailable`) for Groq & Hindsight, demo seeding controls, and security summary.

---

## Architecture

```
+-------------------------------------------------------------------------+
|                        Next.js App Router UI                            |
|  Overview (/) | New Debug (/debug) | Incidents | Memory Vault | Insights|
+------------------------------------+------------------------------------+
                                     |
          +--------------------------+--------------------------+
          |                          |                          |
          v                          v                          v
   POST /api/debug           POST /api/feedback          GET /api/memory
   - Rate limit & Zod        - Rate limit & Zod          - listMemories()
   - Secret redaction        - Deduplication             - recall(query)
   - Relevance scoring       - Outcome narrative         - reflect(prompt)
          |                          |                          |
          +------------+-------------+                          |
                       |                                        |
                       v                                        v
           +-----------------------+              +-----------------------+
           | Groq OpenAI-Compat    |              |   Hindsight Client    |
           | openai/gpt-oss-120b   |              |  @vectorize-io/       |
           | (Structured JSON)     |              |   hindsight-client    |
           +-----------------------+              +-----------+-----------+
                                                              |
                                                              v
                                                  +-----------------------+
                                                  |  Hindsight Memory     |
                                                  |  Bank (Persistent)    |
                                                  +-----------------------+
```

---

## Hindsight Integration & Memory Lifecycle

Inside `src/lib/hindsight.ts` and `src/lib/memory-relevance.ts`:
- **Bank Initialization**: Lazily checks `/v1/default/banks/{bank_id}/config` (with fallback to legacy `/profile` for older self-hosted servers) and creates the bank only if missing (`404`).
- **Recall & Relevance Filtering**: Queries Hindsight before diagnosis, deduplicates returned memories, evaluates overlap across error tokens, language, framework, and resolution outcome, and filters weakly related items before prompting Groq.
- **Retain Lifecycle**:
  - `Resolved` → stores verified root cause, developer-confirmed fix, and verification notes.
  - `Not Resolved` → stores the failed approach and follow-up error explicitly as unresolved negative evidence so DevRecall warns future sessions not to repeat it blindly.
- **Reflect**: Synthesizes recurring cross-incident patterns inside the Memory Vault.

---

## Technology Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI (`@radix-ui/react-dialog`), Lucide React, Framer Motion, Recharts
- **Backend**: Next.js Route Handlers, Zod, in-memory rate limiting, secret redaction
- **AI Inference**: Groq (`https://api.groq.com/openai/v1` via `openai` SDK)
- **Persistent Memory**: `@vectorize-io/hindsight-client`
- **Persistence Abstraction**: `IncidentRepository` interface (`LocalStorageIncidentRepository` MVP)

---

## Installation & Environment Variables

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and add your keys:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BANK_ID=devrecall-demo
```

> Never commit `.env.local`. All API keys remain strictly server-side.

---

## Running Locally & Verification

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Typecheck, lint, and build verification:

```bash
npm run typecheck
npm run lint
npm run build
```

### Core Testing Scenarios
1. **Fresh Incident**: Submit a unique error → verify diagnosis + `"No relevant historical debugging experience found."`
2. **Resolved Retention**: Mark solution `Resolved` → verify confirmation and memory saved in Hindsight.
3. **Historical Recall**: Submit a related error → verify `What DevRecall Remembered` displays relevance classification and memory influence.
4. **Failed Attempt Learning**: Mark an incident `Not Resolved` → verify future related diagnoses surface **Previous Unsuccessful Approach Detected**.
5. **Memory vs Baseline Comparison**: Toggle comparison to inspect stateless vs Hindsight-assisted diagnosis side by side.
6. **API Failure & Security**: Verify invalid credentials surface clear errors without false retention claims and zero secrets appear client-side.

---

## GitHub Repository Topics

`ai-agent` · `debugging` · `hindsight` · `groq` · `nextjs` · `typescript` · `persistent-memory` · `developer-tools` · `llm`
