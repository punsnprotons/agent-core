# Agent Core Architecture

Last updated: 2026-05-18

Agent Core is a provider-neutral orchestration backend for agentic work across LifeOS, Future Forward Club, Personal Branding, The Why Institute, and future ventures. The normal user-facing product name is Agent Core; model/provider details belong in diagnostics only.

## System Graph

```mermaid
flowchart TD
  User["User / Idris"]
  ProductApps["External products and channels\nLifeOS app, Telegram, Slack, email, future bots"]
  WebUI["Agent Core Web UI\nProjects, Chat, Work, Knowledge, Setup"]
  CLI["Agent Core CLI"]

  User --> WebUI
  User --> ProductApps
  User --> CLI
  ProductApps --> Clients["Named integration clients\nlifeos-bot, ffc-bot, personal-brand-bot, why-institute-bot"]

  Clients --> HTTP["HTTP API\n/api/v1/executions\n/api/v1/clients/:id/test\n/api/v1/projects\n/api/v1/actions\n/api/v1/sources/plan\n/api/v1/audit"]
  WebUI --> HTTP
  CLI --> Runner["Local runner"]
  HTTP --> Runner

  Runner --> Workbench["Workbench routing\nworkspace + workstream + orchestrator agent"]
  Runner --> CapabilityPlanner["Capability planner\ngoal -> capabilities -> source need -> approval boundary"]
  Runner --> LiveProvider{"Live model provider configured?"}

  LiveProvider -- yes --> Provider["Model provider\nOpenAI Responses API today\nprovider-neutral boundary"]
  Provider --> PromptLayer["Live execution prompt\nAgent Core identity, tool-use rules,\nsource honesty, approval boundaries"]
  PromptLayer --> ToolCall["Tool: run_agent_core_task\nmax 3 local tool rounds"]
  ToolCall --> Runtime["Core runtime\nSkillRegistry + SourceRegistry + quality evaluators"]

  LiveProvider -- no --> Runtime
  CapabilityPlanner --> Runtime
  Workbench --> Runtime

  Runtime --> Skills["Registered skills"]
  Runtime --> Sources["Source adapters\nweb-json, web-search,\nlocal-json, local-text,\nbrowser-session handoff"]
  Runtime --> ExpertBriefs["Expert prompt/brief context\nLifeOS, FFC, Growth/Market,\nPersonal Brand"]
  Runtime --> Quality["Quality and self-checks\ndeliverable match, source honesty,\napproval safety, expert readiness"]

  Skills --> Artifacts["Artifacts\n.agent-core/runs"]
  Skills --> Tasks["Task inbox\n.agent-core/tasks"]
  Skills --> Schedules["Schedules\n.agent-core/schedules"]
  Skills --> Memory["Workspace memory\n.agent-core/workspaces/*/memory.json"]
  Skills --> SkillLearning["Skill proposals + approved project skills\n.agent-core/skill-proposals\n.agent-core/skills"]

  Sources --> Runtime
  ExpertBriefs --> Skills
  Quality --> Runner
  Artifacts --> Runner
  Tasks --> Worker["Worker / queued execution"]
  Schedules --> Scheduler["Scheduler daemon / run due"]
  Scheduler --> Tasks
  Worker --> Runner

  Runner --> Response["Execution response\nreply, provenance, trace,\nquality, permission summary,\nskill proposals, artifacts"]
  Response --> HTTP
  Response --> CLI
  HTTP --> WebUI
  HTTP --> ProductApps
```

## Orchestrators

These are the built-in project agents in `apps/cli/src/project.ts`. They are identities and routing boundaries, not model providers.

| Orchestrator | Workspace | Workstream | Main role | Preferred skills |
| --- | --- | --- | --- | --- |
| `lifeos-execution` / LifeOS Execution Gateway | `lifeos` | `lifeos` | Receives delegated LifeOS work and prepares scoped execution outputs while LifeOS owns intelligence, memory, routing, and prioritization. | `personal-assistant-delegator`, `linkedin-content-generation`, `newsletter-content-creator`, `seo-content-audit`, `competitor-market-intelligence`, `lead-research`, `personalized-outreach` |
| `ffc-community` / FFC Community Agent | `future-forward-club` | `ffc-community` | Handles Future Forward Club community, speaker, roundtable, and audience growth work. | `future-forward-club-speaker-sourcing`, `lead-research`, `personalized-outreach`, `newsletter-content-creator`, `linkedin-content-generation` |
| `personal-brand-assistant` / Personal Brand Assistant | `personal-branding` | `personal-branding` | Supports founder-led positioning, LinkedIn content, profile clarity, and thought leadership. | `personal-branding`, `linkedin-content-generation`, `seo-content-audit`, `competitor-market-intelligence` |
| `why-institute-growth` / The Why Institute Growth Agent | `the-why-institute` | `the-why-institute` | Supports growth, market research, offers, lead research, and content for The Why Institute. | `competitor-market-intelligence`, `lead-research`, `personalized-outreach`, `newsletter-content-creator`, `seo-content-audit` |

## Integration Clients

Named integration clients are product/channel front doors. They keep each external product's UX outside Agent Core while routing work into the right workspace, agent, and workstream.

| Client | Product/front door | Workspace | Agent | Workstream | Allowed channels |
| --- | --- | --- | --- | --- | --- |
| `lifeos-bot` | LifeOS Bot | `lifeos` | `lifeos-execution` | `lifeos` | `lifeos-app`, `telegram`, `lifeos-bot` |
| `ffc-bot` | FFC Bot | `future-forward-club` | `ffc-community` | `ffc-community` | `telegram`, `ffc-app`, `ffc-bot` |
| `personal-brand-bot` | Personal Brand Bot | `personal-branding` | `personal-brand-assistant` | `personal-branding` | `telegram`, `personal-brand-app`, `personal-brand-bot` |
| `why-institute-bot` | The Why Institute Bot | `the-why-institute` | `why-institute-growth` | `the-why-institute` | `telegram`, `why-institute-app`, `why-institute-bot` |

## Registered Skills

Registered skills live in `apps/cli/src/skills/*` and are wired through `createDefaultSkillRegistry()`.

| Skill | Purpose |
| --- | --- |
| `core-concierge` | Answers basic identity and capability questions about the active Agent Core agent. |
| `scheduler-coordinator` | Creates local recurring task definitions and explains how scheduled work enters the task inbox. |
| `personal-assistant-delegator` | Routes broad requests into prioritized subtasks mapped to registered or planned skills. |
| `competitor-market-intelligence` | Creates competitor and market research briefs with evidence gaps and strategic implications. |
| `lead-research` | Creates lead qualification briefs with fit criteria, triggers, reachability, personalization angles, and evidence gaps. |
| `personal-branding` | Creates personal brand positioning briefs with audience, point of view, proof, and content territories. |
| `personalized-outreach` | Creates safe personalized outreach draft structures from lead context. |
| `newsletter-content-creator` | Creates newsletter issue plans with reader promise, angle, evidence, and CTA. |
| `linkedin-content-generation` | Creates LinkedIn content formats, post ideas, drafts, evidence gaps, and next actions. |
| `ux-review` | Creates UX review checklists covering user goal, friction, trust, clarity, and next action. |
| `future-forward-club-speaker-sourcing` | Creates Future Forward Club speaker sourcing briefs, topic ideas, roundtable agendas, and outreach-ready rationale. |
| `seo-content-audit` | Creates SEO and content audit checklists with search intent, message clarity, on-page basics, conversion path, and evidence gaps. |
| `project-inspector` | Summarizes local project structure and likely next commands. |

## Prompt And Context Layers

Agent Core uses several prompt/context layers instead of one giant static prompt.

| Layer | Source | What it controls |
| --- | --- | --- |
| Agent profiles | `apps/cli/src/profiles.ts` | Default identity, role, operating style, and boundaries for local runs. |
| Workbench orchestrator definitions | `apps/cli/src/project.ts` | Workspace-specific agent identity, goals, preferred skills, and approval boundaries. |
| Capability planner | `packages/core/src/capabilities.ts` and `apps/cli/src/agentic-loop.ts` | Maps a goal to capabilities, subgoals, source needs, missing capabilities, and next action. |
| Live execution instructions | `apps/chat/src/live-model.ts` | Tells the live provider to act as Agent Core, use local tools when needed, avoid invented source details, return deliverables first, and respect approval boundaries. |
| Tool schema prompt | `apps/chat/src/openai.ts` | Exposes `run_agent_core_task` as the local skill execution tool for live model mode. |
| Expert briefs | `apps/cli/src/expert-briefs.ts` | Adds venture-specific standards, playbooks, tone, avoid-lists, decision rules, and quality bars. |
| Skill prompts/checklists | `apps/cli/src/skills/*.ts` | Skill-specific criteria such as SEO search intent, LinkedIn hook/angle/CTA, FFC fit rules, or outreach safety. |
| Quality/self-review checks | `apps/cli/src/agentic-loop.ts`, `apps/cli/src/expert-briefs.ts`, `apps/chat/src/openai.ts` | Checks deliverable quality, plan-only risk, source honesty, expert fit, and approval-safety before returning. |

## Expert Briefs

Expert briefs are reusable context packets that make agents less generic.

| Expert brief | Applies to | Core standard |
| --- | --- | --- |
| `lifeos-execution` | LifeOS workspace, `lifeos-execution`, `lifeos` workstream | LifeOS decides. Agent Core prepares. Idris approves. |
| `ffc-growth` | Future Forward Club workspace, `ffc-community` agent/workstream | Practical, operator-led community work; no pitch-only speakers or generic panels. |
| `growth-market-intelligence` | LifeOS, FFC, Personal Branding, The Why Institute | Separate findings, assumptions, evidence gaps, and recommendations; tie analysis to the venture and decision. |
| `personal-brand-content` | Personal Branding, LifeOS, FFC | Clear point of view, founder/operator voice, practical implications, approval-gated publishing. |

## Tools And Runtime Capabilities

| Tool/capability | Current implementation | Notes |
| --- | --- | --- |
| Live model provider | `apps/chat/src/openai.ts` through the Responses API | Provider-neutral interface in `apps/chat/src/live-model.ts`; OpenAI is the current implementation. |
| Local skill tool | `run_agent_core_task` | Live provider can call local skills for specialist execution, with server routing guardrails. |
| Skill runtime | `packages/core/src/runtime.ts` and `packages/core/src/skill-registry.ts` | Runs matching skills, delegated subtasks, quality checks, and skill-gap proposals. |
| Source registry | `packages/core/src/source-registry.ts` | Plans and searches source adapters; returns ready, approval-required, blocked, or unavailable status. |
| Source adapters | `apps/cli/src/sources.ts` | Supports `web-json`, `web-search`, `local-json`, `local-text`, and `browser-session` handoff adapters. |
| Page fetch | `apps/chat/src/page-fetch.ts` | Fetches public URLs and passes evidence into local runs when possible. |
| Task inbox | `apps/cli/src/task-store.ts` | Tracks queued, approval-needed, running, completed, failed, archived, source-approval, rerun, and continuation flows. |
| Worker | `apps/cli/src/task-worker.ts` | Runs approved queued tasks and records lifecycle status. |
| Scheduler | `apps/cli/src/scheduler.ts` | Stores recurring work definitions and enqueues due work. |
| Artifact library | `apps/cli/src/artifact-library.ts` | Lists and reads persisted run outputs. |
| Workspace memory | `apps/cli/src/workspace-memory.ts` | Stores workspace-scoped business, audience, voice, and preference context. |
| Skill learning | `apps/cli/src/project-skills.ts` | Stores proposed and approved project skills; approval is required before use. |
| Audit log | `apps/chat/src/audit-log.ts` | Records integration and runtime events for debugging and provenance. |
| Service config/auth | `apps/chat/src/service-config.ts` and server auth helpers | Handles host/port, API token protection, CORS, local UI session, deployment preflight. |

## Key HTTP Surfaces

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/executions` | Stable execution endpoint for LifeOS and other external products. |
| `POST /api/v1/clients/:clientId/test` | Dry-run a named client route without executing agent work. |
| `GET /api/v1/integrations/smoke` | Smoke-test all configured integration clients. |
| `GET /api/v1/integrations/onboarding` | Return setup checklist and client-specific integration examples. |
| `GET /api/v1/service/contract` | Return the stable integration contract manifest. |
| `GET /api/v1/projects` | Return project summaries, orchestrators, workstreams, artifacts, schedules, and sessions. |
| `GET /api/v1/projects/:projectId/work-log` | Return project work logs and quality/progress history. |
| `GET /api/v1/actions` | Return items needing attention, such as approvals, source access, or schedules. |
| `POST /api/v1/sources/plan` | Plan source access before evidence-backed work. |
| `POST /api/v1/sources/browser-handoff` | Save browser/session handoff content for private or authenticated pages. |
| `GET /api/v1/quality` | Return quality dashboard summary. |
| `GET /api/v1/audit` | Return filtered audit events. |
| `GET /api/v1/runtime/snapshot` | Return safe runtime support snapshot. |
| `GET /api/v1/runtime/storage` | Return local/durable storage readiness. |
| `GET /api/v1/worker/health` | Return worker readiness and queue health. |
| `GET /api/v1/deployment/preflight` | Return deployment readiness checks. |

## Execution Flow

```mermaid
sequenceDiagram
  participant C as Client or Web UI
  participant API as Agent Core API
  participant R as Runner
  participant P as Capability Planner
  participant M as Live Model Provider
  participant T as run_agent_core_task
  participant S as Skill Runtime
  participant Store as Runtime Stores

  C->>API: execution request
  API->>R: normalized task + route + policy
  R->>P: infer capabilities, skills, sources, approvals
  alt live provider configured
    R->>M: message + routing plan + source status
    M->>T: optional local tool call
    T->>S: run specialist skill(s)
    S->>Store: save artifacts/tasks/schedules/memory/proposals
    S-->>T: local skill result
    T-->>M: tool output
    M-->>R: synthesized deliverable + trace
  else local mode
    R->>S: run matching skills directly
    S->>Store: save artifacts/tasks/schedules/memory/proposals
    S-->>R: local run result
  end
  R->>R: quality and approval checks
  R-->>API: reply + provenance + execution trace + quality
  API-->>C: structured response
```

## Runtime State

`.agent-core/` is local runtime state and should not be committed.

| Path | Purpose |
| --- | --- |
| `.agent-core/runs` | Run manifests and artifact metadata. |
| `.agent-core/tasks` | Task inbox records. |
| `.agent-core/schedules` | Local recurring schedule records. |
| `.agent-core/workspaces/*/memory.json` | Workspace-scoped memory. |
| `.agent-core/skill-proposals` | Proposed missing skills waiting for approval. |
| `.agent-core/skills` | Approved project skills. |
| `.agent-core/sources` | Browser/session handoff sources and local source material. |

## Safety Boundaries

- Agent identity, provider, skills, source adapters, channels, and workspace context are separate.
- External sends, posts, outreach, publishing, deletes, edits, and calendar actions remain approval-gated.
- Skill learning requires explicit user approval before installing/running a new capability.
- Source-heavy work should use configured source adapters or clearly mark evidence gaps.
- LifeOS owns intelligence, routing, prioritization, and memory. Agent Core prepares delegated execution work.

