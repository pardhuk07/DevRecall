# DevRecall

**Debug once. Remember forever. Ship with confidence.**

DevRecall is an AI-powered debugging and incident memory workbench built with Next.js, Groq, and **Hindsight** (`@vectorize-io/hindsight-client`). Instead of treating every stack trace as a stateless prompt, DevRecall recalls prior debugging incidents, confirmed solutions, and failed troubleshooting paths from persistent Hindsight memory before generating root-cause analysis.

---

## Problem Statement

Engineering teams repeatedly lose hours re-debugging familiar errors—misconfigured environment variables, database connection drops, hydration mismatches, TLS mismatches, or framework upgrade regressions—because prior debugging context stays buried in chat threads or personal memory.

## Our Solution

DevRecall creates a closed-loop debugging workflow:
1. **Redact & Validate**: Incoming logs, code snippets, and context are validated with Zod and scrubbed for secrets/API tokens before leaving the server.
2. **Recall Memory**: Hindsight searches historical debugging experiences matching the current error, language, and framework.
3. **Reason with Context**: Groq analyzes the current error alongside recalled historical evidence while separating facts from hypotheses.
4. **Verify & Retain**: Developer feedback (`Resolved` or `Not Resolved`) controls what gets retained in Hindsight—storing confirmed solutions as proven fixes and unsuccessful attempts as negative evidence.

---

## Main Features

- **Engineering Overview (`/`)**: Real-time KPI summary, Recharts debugging activity & language distribution charts, recent incident log, and memory intelligence panel.
- **New Debugging Workbench (`/debug`)**: Monospaced error/stack trace console, language/framework/environment selectors, structured 9-section diagnosis output, dedicated **Hindsight Memory** evidence panel, and **Resolved / Not Resolved** feedback retention.
- **Memory vs Baseline Comparison**: On-demand side-by-side comparison showing a memory-free baseline diagnosis next to a Hindsight memory-aware diagnosis.
- **Incident History (`/incidents`)**: Searchable, filterable incident table backed by browser `localStorage` with an accessible Radix UI slide-over detail inspector.
- **Memory Vault (`/memory`)**: Live Hindsight bank connection status, natural-language `recall()` search, `reflect()` cross-incident pattern synthesis, and memory cards distinguishing resolved fixes from failed attempts.
- **Insights Dashboard (`/insights`)**: Real analytics calculated from recorded sessions and confirmed outcomes (no fabricated metrics).
- **Controlled Demo Mode**: One-click `LOAD DEMO MEMORY` seeding with deterministic document IDs (`devrecall-demo-*`) and explicit `Synthetic Demo` labels.

---

## Architecture Diagram

```
+-------------------------------------------------------------------+
|                     Next.js App Router UI                         |
|  Overview (/)  |  Debug (/debug)  |  Incidents  |  Memory Vault   |
+------------------------------+------------------------------------+
                               |
         +---------------------+---------------------+
         |                     |                     |
         v                     v                     v
  POST /api/debug      POST /api/feedback     GET /api/memory
  - Zod validation     - Deduplication        - listMemories()
  - Secret redaction   - Narrative builder    - recall(query)
         |                     |              - reflect(prompt)
         +----------+----------+                     |
                    |                                |
                    v                                v
        +-----------------------+        +-----------------------+
        |  Groq OpenAI-Compat   |        |   Hindsight Client    |
        |  openai/gpt-oss-120b  |        |  @vectorize-io/       |
        |  (Structured JSON)    |        |   hindsight-client    |
        +-----------------------+        +-----------------------+
                                                     |
                                                     v
                                         +-----------------------+
                                         |  Hindsight Memory     |
                                         |  Bank (Persistent)    |
                                         +-----------------------+
```

---

## Technology Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI (`@radix-ui/react-dialog`), Lucide React, Framer Motion, Recharts
- **Backend**: Next.js Route Handlers, Zod
- **AI Inference**: Groq (`https://api.groq.com/openai/v1` via `openai` SDK)
- **Persistent Memory**: `@vectorize-io/hindsight-client`
- **Session Incident Log**: Browser `localStorage` (MVP client-side structured incident table)

---

## Where Hindsight Is Used

Every core Hindsight SDK operation is integrated inside `src/lib/hindsight.ts`:
- `createOrUpdateBank` / `/config` / `listBanks`: Lazily ensures the configured memory bank exists without recreating it on every request, and powers live connection status on `/api/health`.
- `recall(bankId, query, { budget: "mid", maxTokens: 1600 })`: Runs before every `/api/debug` diagnosis to retrieve relevant historical debugging experiences, and powers natural-language search in `/memory`.
- `retainMemories` (`retain` endpoint with `document_id`, `context`, `timestamp`, `metadata`): Persists developer-confirmed `resolved` experiences and `unresolved` attempts via `/api/feedback` as well as idempotent demo seeding via `/api/demo/seed`.
- `listMemories(bankId, { limit, offset })`: Populates the Memory Vault and Overview memory counts.
- `reflect(bankId, prompt)`: Powers optional cross-incident synthesis inside the Memory Vault.

---

## Installation & Environment Variables

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BANK_ID=devrecall-demo
```

> Never commit `.env.local` to Git. All API keys remain strictly server-side inside Next.js Route Handlers.

---

## Local Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Verify production compilation and types:

```bash
npm run typecheck
npm run build
```
