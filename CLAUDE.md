# CLAUDE.md — MAS Game Harness

A desktop agent harness for making **Unity 2D** games with a multi-agent system (MAS). This file covers only the technical and business-logic side, for coding. Team, progress and source-document links live in `CLAUDE.local.md` (gitignored, kept by each team member).

## Working conventions

- When sources conflict, this file takes priority over FR v2, the SRS and the Proposal.
- Keep "decided" separate from _(proposal, not decided)_; never record a proposal as a decision. For open design questions, you may tentatively settle on your own proposal to keep moving, but mark it clearly as "tentative".
- While the project owner is still discussing something, don't write docs or scaffold the repo unless asked.
- The repo is public: never commit secrets, API keys, personal information, assets bought from the Unity Asset Store, or Unity's `Library/` folder.

---

## 1. Product

- A **local desktop app**, independent of the Unity Editor. Not a Unity plugin, not a web app.
- At its core it is a **Claude Code–style agent harness specialized for 2D games in Unity**, built on **DeepSeek Harness (dsh)**.
- The user describes a game idea → agents write the GDD, plan the work, and create and edit the game in Unity → the user reviews, playtests and gives feedback.
- Main users: **Game Developers** and **Non-tech Users** (non-tech users only chat and never touch Unity). There is also an Admin role.

### Decisions made

| Topic            | Decision                                                                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harness ↔ MAS    | The harness is the runtime; the MAS is a workflow running on top of it. Each agent is an agent loop with its own system prompt and tool set; the Orchestrator calls the agents as subagents. |
| Sessions         | The Orchestrator opens multiple agent sessions in parallel, and the user can chat inside each of them. Users can also create new sessions that run in parallel on the same project.          |
| Unity            | Opening the app launches Unity in the background; the app handles every Unity operation. Unity MCP / Unity tools are built in.                                                               |
| Applying changes | Claude Code style: agents edit files directly, with checkpoints; the user reviews the diff and keeps or reverts.                                                                             |
| Models           | **BYOK**: any model compatible with the Anthropic or OpenAI API style; users enter their own API key.                                                                                        |
| Infrastructure   | **Fully local**: no server, no app accounts, no LLM proxy.                                                                                                                                   |
| Game scope       | Any 2D game, **no genre restriction**; the app ships every template and skill needed.                                                                                                        |
| Projects         | Create a new 2D Unity project or open an existing one.                                                                                                                                       |

---

## 2. MAS architecture

- **Planner ≠ Orchestrator.** The Planner creates and revises the plan; the Orchestrator assigns tasks, coordinates dependencies and executes.
- A **Task DAG** represents tasks and their dependencies and allows parallel execution.
- **Shared Context:** Requirement, GDD, Project State, Task Result, Artifact, Validation Result.
- **Specialized agents:** core = Coder, UI, Level, Asset; extended = Audio, Data, Wiring/Integration, QA.
- **User approval points:** Requirement/GDD → Development Plan → changes (as diffs, Claude Code style) → gameplay result.
- **When validation fails:** Repair → Revalidate → Replan → Rollback.
- Overall flow: Project Awareness → Requirement/GDD → Planning → Parallel Agents + Shared Context → Review/Apply → Validation/Repair → Demo/Feedback.

## 3. How the app works

1. Open the app → create a new 2D project or open an existing one.
2. The app starts Unity in the background and connects the Unity tools.
3. Configure a model with an API key.
4. The user chats an idea or request.
5. The Planner creates/updates the GDD and Plan; the Orchestrator opens agent sessions that run in parallel.
6. The user can watch and chat in any session.
7. Agents edit files and call Unity (compile, Scene, Prefab, Play Mode, tests). Before each prompt that makes an agent run, the harness creates a checkpoint automatically; the user reviews the diff and keeps or reverts. Claude Code–style permission modes _(exact levels not decided)_.
8. Testing, feedback and builds happen inside the app.

## 4. Features (User Functions)

| ID    | Function                                                        |
| ----- | --------------------------------------------------------------- |
| UF-01 | Manage Unity Projects — create, open, manage projects           |
| UF-02 | Explore Project Resources — browse and search assets            |
| UF-03 | Manage Game Requirements — describe, edit, confirm requirements |
| UF-04 | Review Development Plan — view, edit, approve the plan          |
| UF-05 | Develop Game with AI — AI creates/edits game components         |
| UF-06 | Manage Development Tasks — track and control progress           |
| UF-07 | Review & Apply Changes — review diffs, keep or revert           |
| UF-08 | Test & Validate Game                                            |
| UF-09 | Provide Feedback & Request Fixes                                |
| UF-10 | Restore Project Version — checkpoint/restore                    |
| UF-11 | Build & Export Game                                             |

Additional business requirements: use the correct names for Unity components; view several sessions side by side; persist state while agents are running, with pause/continue; feedback/build buttons in the chat; a playtest step.

---

## 5. Unity constraints

- **A Unity Editor can open only one project at a time.** Agents can edit files in parallel, but operations that need the Editor must be queued. _(Proposal: one Editor per project; the harness treats the Editor as a locked/queued resource.)_
- Scenes/Prefabs are YAML and very hard to merge → lock per file, or assign each file to a single agent.
- Don't use a git worktree per session by default (each worktree needs its own Editor and a re-import of `Library`).
- Every script change triggers a compile and domain reload → the tool connection usually drops briefly; the harness must wait and reconnect on its own.
- The app does not bundle the Unity Editor; users install Unity Hub and the right version themselves, and the app detects the Editor.

## 6. Data model — ERD v1.0 _(tentative, pending review)_

**How dsh stores sessions:** an append-only event log (`SessionEvent`: `type, seq, time, data…`), zstd-compressed JSONL per session; state is a projection of the log; a subagent is a child session (`parentSession`, `delegationDepth`); the Task DAG is `team/task` in the Lead's log (`id, revision, status, ownerId, blockedBy[], writeScopes[]`). Newer dsh versions **dropped SQLite session storage**. dsh has no project-level entities (GDD, Plan, Artifact, Build) and keeps file snapshots in RAM only.

**Tentative decisions:**

1. Sessions + event log use dsh's persistence (JSONL); game/MAS data lives in a separate SQLite database.
2. GDD, Plan and Checkpoints live in `<project>/.mas/`; session logs live in the app's data directory.
3. GDD/Plan/Task are separate tables; every edit also writes an event to the session that caused it, for auditing.
4. One TASK can run across multiple SESSIONs; sessions the user creates have `task_id = null`.
5. A checkpoint snapshots the whole tree (a git tree in a shadow repo); restore by default reverts only that session's FILE_CHANGEs.
6. Hard locks for `.unity` / `.prefab`; advisory locks for scripts.
7. Provider/Model/Preset/Skill/Template are config files, as in dsh; API keys go in the OS keychain; each preset has a default model.
8. ARTIFACT stays lightweight (path, guid, task). Feedback is merged into REQUIREMENT (`kind = feedback`).

**28 tables:**

- Configuration: MODEL_PROVIDER, MODEL, AGENT_PRESET, SKILL, AGENT_SKILL, GAME_TEMPLATE.
- Project & Unity: PROJECT, UNITY_EDITOR (1:1), EDITOR_OP, FILE_LOCK (`mode` hard/advisory).
- Session: SESSION, SESSION_EVENT, TURN, MESSAGE, TOOL_CALL, APPROVAL, ATTACHMENT.
- Game & MAS: GDD_VERSION, PLAN, TASK, TASK_DEP, ARTIFACT, REQUIREMENT.
- Checkpoint/test/build: CHECKPOINT (→ TURN), FILE_CHANGE, RESTORE, VALIDATION_RUN, BUILD.
- The Session group is a logical model; since sessions already live in JSONL, decide which of these tables actually go into SQLite.

## 7. Agent memory/context _(proposal, not decided)_

- **5 layers:** global → shared per project (`PROJECT.md`, like `CLAUDE.md`) → per agent role → per task → session working memory. Each layer has its own loading mode (always / catalog only / on demand / summary).
- A **Context Assembler** builds the context in a fixed order when an agent opens a session; each agent loads a different slice; on-demand parts are fetched through tools.
- **Memory Curator:** agents only propose writes; the Curator deduplicates, checks for conflicts, records provenance, writes to the right layer, and notifies running sessions through an `INBOX`. There is a read/write permission matrix.
- **Undecided:** who acts as curator (background agent / Orchestrator / fixed rules); markdown files or a DB with semantic search; when the GDD changes mid-run, notify via `INBOX` or stop the task; token budget per layer.

---

## 8. Tech stack

**Decided:**

| Layer         | Decision                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| App / harness | Electron **pinned to `44.11.5`** (dsh's native addon only runs on listed Electron builds, see dsh notes); dsh; builds for Windows + macOS |
| Language      | TypeScript throughout, **including the MAS** (runs inside dsh as plugins); C# only for the package that runs inside Unity                 |
| Desktop build | electron-vite + electron-builder                                                                                                          |
| UI            | React + Tailwind + shadcn/ui                                                                                                              |
| Monorepo      | pnpm workspaces + **Nx**                                                                                                                  |
| Lint / format | ESLint + Prettier                                                                                                                         |
| Tests         | Vitest (unit) + Playwright smoke test that launches the packaged Electron app on CI                                                       |
| Storage       | Sessions: dsh's JSONL; MAS: SQLite via better-sqlite3 + Drizzle                                                                           |
| Unity         | Unity 6.3 LTS (`6000.3.x`; exact patch pinned when Unity CI is added)                                                                     |

**Proposed _(not decided)_:**

| Layer           | Proposal                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop runtime | Main: windows, `safeStorage`, Unity management, auto-update. _(Tentative, implemented in v0.0.0)_ dsh runs as a child process started by `@deepseek-ai/dsh-sdk-client` (`HarnessClient`, `sdk` profile, JSON-RPC over stdio): the client spawns `process.execPath` (the Electron binary) with `ELECTRON_RUN_AS_NODE=1`. Not a `utilityProcess`, because the SDK client owns the spawn. Hardening to revisit: the RunAsNode Electron fuse must stay enabled. |
| Harness         | dsh **pinned to an exact version**, used as a dependency + a custom profile; patch the core with `pnpm patch`, don't fork                                                                                                                                                                                                                                                                                                                                   |
| Unity bridge    | Unity CLI (`unity mcp`) + the Pipeline package (REST API inside the Editor, survives domain reloads; beta/experimental). Fallback: CoplayDev MCP for Unity (needs Python 3.10+)                                                                                                                                                                                                                                                                             |
| UI libraries    | Zustand, TanStack Query, Monaco diff, React Flow (DAG), dockview (multiple sessions), xterm.js                                                                                                                                                                                                                                                                                                                                                              |
| Contract        | zod schemas in a shared package                                                                                                                                                                                                                                                                                                                                                                                                                             |

Why TypeScript: the dsh core is TypeScript/Node, and every component is a plugin on Cordis. Writing the MAS in Python would put its logic outside the harness, add a process + IPC layer, and require bundling a Python runtime for each OS.

**Repo layout** (scaffolded; `[placeholder]` = package exists but is empty):

```
apps/desktop/          # Electron main + preload + renderer; electron-builder config; Playwright e2e/
packages/
  contract/            # zod schemas + IPC contracts (DesktopApi)
  dsh-runtime/         # pins dsh + SDK client; helpers to locate/load a runtime folder
  plugin-mas/          # Planner/Orchestrator + Task DAG (reuses dsh's team/task)   [placeholder]
  plugin-context/      # layered context assembly per agent                       [placeholder]
  plugin-unity/        # tools for calling Unity                                  [placeholder]
  plugin-checkpoint/   # shadow git via dugite, excluding Library/ Temp/ Logs/    [placeholder]
  store/               # SQLite for the MAS tables                                [placeholder]
profiles/mas-game/     # dsh profile: dsh-base + this project's plugins           [placeholder]
unity/com.mas.tools/   # C# package, [CliCommand] commands for 2D operations      [placeholder]
```

**Commands:** `pnpm dev` (app with HMR) · `pnpm check` (lint + typecheck + test + build, all projects via Nx) · `pnpm e2e` (package with `electron-builder --dir`, then Playwright launches the packaged app) · `pnpm format`. Single project: `pnpm exec nx run @unity-wright/<name>:<target>`.

**Repo conventions:**

- Workspace packages are `@unity-wright/*`, ESM, and export their **TypeScript source** (`exports: ./src/index.ts`); there is no per-package build. electron-vite bundles them into the app.
- In `apps/desktop`, every dependency is a **devDependency** because electron-vite bundles everything, so electron-builder packages no `node_modules`. dsh is the exception, shipped as a separate runtime folder (next point).
- **dsh packaging:** dsh's tree has ~670 packages and **109 required peer dependencies**, which electron-builder's pnpm collector does not ship. So `packages/dsh-runtime` pins dsh; `deploy-dsh` (`apps/desktop/scripts/deploy-dsh-runtime.mjs`) runs `pnpm deploy --legacy --prod --node-linker=hoisted` into `apps/desktop/.dsh-runtime` (gitignored); electron-builder copies its `node_modules` to `resources/dsh-runtime/node_modules` via `extraResources` (outside `app.asar`; `from` must point at the `node_modules` folder itself, because electron-builder always drops a root `node_modules`). In dev the app uses `packages/dsh-runtime` directly. The Nx `package` target depends on `build` + `deploy-dsh`.
- The app sets `DSH_TELEMETRY_MODE=DISABLED` for dsh (fully local; dsh otherwise has OTLP product telemetry) and `DSH_HOME=<userData>/dsh`.
- Installer size with dsh: ~282 MB for Windows (~1 GB unpacked, 34k files; NSIS build ~10 min). Biggest item: LibreOffice kit (~340 MB, for dsh's Office skills) → trim later by disabling the Office skill/tools in our profile and excluding the kit.
- TypeScript is pinned to `~6.0` (typescript-eslint and Nx support `<6.1`; `typescript@latest` is the Go-native 7.x). TS 6 defaults `types` to `[]`, so each tsconfig lists the ambient types it needs.
- pnpm 12 blocks dependency build scripts by default; allow them in `pnpm-workspace.yaml` → `allowBuilds`. Allowed: `nx`, `node-pty` (prebuild check + copies `conpty.dll` on Windows), `@deepseek-ai/dsh-subprocess-local` (`chmod +x` node-pty's `spawn-helper`). Denied: `koffi` (prebuilds come from `@koromix/koffi-<os>` packages), `protobufjs` (warning only), `electron-winstaller` (Squirrel, unused).
- Electron downloads its binary lazily on first use (no postinstall).
- Known peer warning: `@opentelemetry/api` 1.10 vs OpenTelemetry SDK peers `<1.10` inside dsh's tree (upstream); harmless.
- shadcn/ui: `apps/desktop/components.json`; add components with `pnpm dlx shadcn@latest add <name>` from `apps/desktop`, then check that imports use `@renderer/lib/utils` (the CLI can't detect electron-vite and may pick a wrong `cn` import).
- macOS builds are ad-hoc signed (`identity: '-'`, `hardenedRuntime: false`) so they run on Apple Silicon without a certificate.

**dsh notes:** github.com/deepseek-ai/deepseek-harness (MIT), developer preview → always pin the version. Try it with `npx @deepseek-ai/dsh web` (UI at `127.0.0.1:3080`). Built in: `anthropic-messages` / `openai-completions` / `openai-responses` providers, MCP client, skills, subagents, approval + sandbox. Plugins use `ctx.tools`, `ctx.llm`, `ctx.sessions`. dsh loads the chain of `AGENTS.md` files from the project root.
**Packaging facts (checked 2026-12-06, `@deepseek-ai/dsh@0.2.2-rc.5`):** needs Node `>=24.9.0`; ~340 `@deepseek-ai/*` packages (~670 total); `dsh-sdk-app` = stdio JSON-RPC serving over `dsh-base`. The SDK `initialize` handshake needs no API key (it validates the provider/model route only) and returns `serverInfo { name: 'deepseek-harness-sdk-runtime', version: '0.0.1' }`; a cold start takes ~8–40 s. Native addons are Node-API prebuilds per OS/arch (`node-addon-require-builtin`, `koffi`, `node-pty`) → install and package on each target OS/arch runner, no rebuild. **`node-addon-require-builtin` fingerprints the runtime and only accepts listed Electron builds** (0.1.10: 43.0.0, 44.0.0, 44.7.0, 44.11.5, 45.0.0-alpha.6); any other Electron fails dsh host preparation. So Electron is pinned and upgraded only together with dsh (Dependabot ignores `electron`). Plain Node 24 also works (the CLI).

## 9. Models & BYOK

- Agents never call vendor APIs directly; every call goes through dsh's LLM layer (`settings.yaml`).
- **Config pitfalls:** for `anthropic-messages` the baseURL must **not** include `/v1`; for the OpenAI protocols the baseURL **must** include `/v1` with nothing after it; `contextWindow` / `maxTokens` must match the provider's docs.
- _(Proposal)_ Store keys with Electron `safeStorage`, not dsh's `.credentials.yaml`; main decrypts them and passes them to the runtime as env vars; set `DSH_HOME` to the app's data directory. Keys never reach the renderer.
- **Risk:** an agent's shell tool could read the env vars holding keys → check whether the dsh sandbox filters env vars; if not, strip the `MAS_KEY_*` variables before running shell commands. Longer term: a custom adapter on `ctx.llm` that fetches keys over IPC.
- API keys only (dsh has no OAuth yet). Claude subscriptions can't be used in third-party apps. "Sign in with ChatGPT" / "Sign in with OpenRouter" could be added later _(proposal)_.
- Models per agent: strong models for Planner/Orchestrator/Coder; mid-tier for Level/UI/Asset; cheap models for summarization and context compaction. Cap concurrent requests per provider and retry on `retry-after` to avoid 429s.

## 10. Repo, CI/CD, release

**Decided:**

- **Public** repo on a **free** GitHub account (the lower the cost, the better): `github.com/MinhQuang02/unity-wright-mas`, default branch `main`, license **MIT**. GitHub Actions on free runners; builds for Windows + macOS; testing with a personal API key. No cloud deployment: CD is only building and releasing installers.
- **Branch rules on `main`:** no direct pushes; every change goes through a PR; required CI checks must pass; **no required approvals** — anyone can merge once CI is green, including the Release PR (anyone may ship a release). **Exception:** PRs touching paths in `.github/CODEOWNERS` (`.github/`, `pnpm-workspace.yaml`, `release-please-config.json`) need a code owner's approval ("Require review from Code Owners"); the repo admin may bypass via PR only, since a single code owner cannot approve their own PR. Collaborators are invited on the personal account (all get Write). Squash merge, Conventional Commits. The team-facing rules (branch names, PR titles, releases, don'ts) live in `CONTRIBUTING.md`; keep it in sync when these rules change.
- **Release: release-please**, one version for the whole repo. Merging to `main` updates a Release PR (CHANGELOG + version); merging that PR creates the `vX.Y.Z` tag + GitHub Release, then installers are built and attached. The bot authenticates with a **GitHub App** token, because PRs/tags created with `GITHUB_TOKEN` don't trigger other workflows (the Release PR would never get its required checks). The App's private key is a secret of the **`release` environment** (deployment branches: `main` only), never a repository secret: repository secrets are readable by workflows pushed on any branch by anyone with Write access. Only the `release-please` job uses the environment, and it checks out no repository code.
- First release is `v0.0.0`: a minimal app with no features, only to prove CI/CD and the installers work. `release-please-config.json` sets `initial-version: 0.0.0` (only applies while no release exists), `draft` + `force-tag-creation` (assets are uploaded before the release is published).
- **Workflows (implemented):**
  - `ci.yml`: `check` (ubuntu: format check + `pnpm check`), `e2e` (Windows + macOS: package + Playwright), `ci-ok` (aggregate; the required check — add new jobs to its `needs`).
  - `pr-title.yml`: `pr-title` validates the PR title (Conventional Commits, lowercase subject); also a required check.
  - `release.yml`: release-please (GitHub App token from `vars.RELEASE_APP_CLIENT_ID` + `secrets.RELEASE_APP_PRIVATE_KEY`) → on release: build win-x64 / mac-arm64 / mac-x64 installers, upload to the draft release, publish.
  - Actions are pinned by commit SHA; Dependabot updates them weekly.

**Proposed _(not decided)_:**

- Later workflows: `unity.yml` (PRs touching `unity/**`: GameCI EditMode/PlayMode, needs a Unity license secret), `nightly.yml` (merge to `main` → overwrite a `nightly` pre-release).
- Auto-update: unsigned Windows NSIS builds can still auto-update. Unsigned macOS builds **cannot** auto-update → the app checks GitHub Releases and announces new versions. Build macOS for both arm64 and x64. No code signing.
- Secrets: never use `pull_request_target`; enable secret scanning + push protection; jobs that call a real LLM run only via `workflow_dispatch`, with secrets in a GitHub Environment. No self-hosted runners on a public repo. Unity licensing on CI uses a dedicated Unity account.
- Process: trunk-based, branch names with the Jira key (`feat/<KEY>-123-...`), `CODEOWNERS` by area.
- Dev environment: `.env.example` once env vars exist (`.nvmrc`, pnpm via corepack, husky + lint-staged are in place).
- Still to be set: product display name, Jira key, exact Unity 6.3 patch version.

**Watch out for:**

- Templates/skills may only use self-made or CC0 assets, never Asset Store assets.
- Free Git LFS has quotas (10 GiB storage + 10 GiB bandwidth, CI downloads count too) → keep binaries to a minimum; CI doesn't pull LFS.
- `macos-15-intel` is the last x64 macOS runner, supported until around 08/2027.
- Native modules (SQLite…) must be built on the matching OS/architecture and for Electron's Node version.
- CI can only test the Unity package (GameCI on Linux); full end-to-end testing is a manual checklist before each release.

---

## 11. Open questions

- User-created sessions: go through the Orchestrator, or chat directly with a single agent?
- Parallelism with only one Editor: locks/queues or something else?
- Unity in the background: batchmode or a hidden-UI Editor? Unity CLI + Pipeline, an existing MCP, or a custom one?
- Allow choosing a different model per agent in the UI?
- Permission modes: which operations must ask the user?
- The undecided points in sections 6 and 7.

## 12. Differences from older documents

- FR v2 was written for a Unity plugin → now a desktop app that runs Unity in the background (rewrite UF-01).
- "No file is changed before the user approves" (UF-05, UF-07) → now direct edits + checkpoints + diff/revert.
- LLM provider and model configuration: optional → mandatory (BYOK).
- Docker/Kubernetes for a backend (Proposal) → no longer applies; the app runs locally.
- API keys: the SRS says Vault → now the OS keychain.
