---
name: start
description: Research-first, local-first delivery system for starting projects. Use when the user wants to plan and build a project end to end (Intent -> Goal -> Spec -> Plan -> Implement -> Product), when a task needs a token-efficient phased plan, or when building an AI agent workspace (multiple chats, projects, agents) or a SvelteKit + Tailwind v4 + Bun app.
---

# Start Skill

A research-first, local-first, deterministic workflow for taking a request from
intent to a delivered product without burning tokens in loops.

## When to use

- Starting a new project, feature, or app from a rough request.
- Turning an unclear idea into Goal -> Spec -> Plan -> Product.
- Building an **AI agent workspace** that must support multiple chats, projects,
  and agents.
- Scaffolding a **SvelteKit + Svelte 5 + Tailwind v4 + Bun** app.
- Capturing project learnings as a teachable Markdown note.

## Operating principles

1. **Local-first** — run, store, and verify locally. Persist data in local files
   (for example `bun:sqlite`), prefer zero external services, and keep results
   reproducible.
2. **Deterministic** — same input, same output. Pin versions, avoid hidden
   network calls during build/test, and use explicit ordered phases.
3. **Research-first** — verify APIs, package names, versions, and icon names
   before writing code. Read the relevant reference under `assets/` first
   instead of guessing.
4. **Skills, instincts, memory, security**
   - Skills: reuse existing workspace skills and repo conventions.
   - Instincts: follow the patterns already proven in `assets/`.
   - Memory: write decisions and learnings to Markdown so the next session can
     pick up without re-research.
   - Security: validate all input, never commit secrets, keep user data local,
     and treat generated code as untrusted until checked.
5. **Finish at the Goal** — every plan must end in a concrete deliverable that
   matches the stated Goal. Avoid open-ended exploration loops.

## Workflow: Intent -> Goal -> Spec -> Plan -> Implement -> Product

Run these phases in order and show a short gate check at each one.

| Phase | Produce | Gate |
| --- | --- | --- |
| Intent | One paragraph restating what the user actually wants | No ambiguity left unstated |
| Goal | Measurable success criteria | Can be checked at the end |
| Spec | Inputs, outputs, data model, file layout, constraints | Matches Goal |
| Plan | 3-6 numbered phases with file names and checks | Smallest plan that reaches Goal |
| Implement | Code and assets, phase by phase | Run the check after each phase |
| Product | Working artifact + run instructions | Acceptance criteria pass |
| Learn | Teachable `.md` note (what, why, gotchas, steps) | Another person can reproduce it |

## Token-efficiency rules (avoid loops)

- Research once, plan once, then implement. Do not re-research mid-build unless
  a check fails.
- Batch independent reads/commands together instead of one call per file.
- Keep one explicit file list in the Plan; do not wander into unrelated files.
- Cap each phase at 3 fix attempts, then report the blocker with evidence.
- Read only the section of an asset you need. Never paste whole assets into
  context or output.
- Stop as soon as the Goal's acceptance criteria pass.

## AI agent workspace blueprint

An **AI agent workspace** must support:

- multiple **chats** (list, open by id, send message)
- multiple **projects** (list, open by id, group chats/agents)
- multiple **agents** (list, open by id, configure per project)

Suggested stack: SvelteKit + Svelte 5 runes + Tailwind v4 + Bun, with
`bun:sqlite` for persistence, `@ai-sdk/svelte` + `ai` + `ai-sdk-ollama` for
streaming chat backed by local Ollama, and `zod` for schema validation.

Suggested file layout:

```text
src/lib/server/database.ts
src/lib/types.ts
src/lib/remote/project.remote.ts
src/lib/remote/agent.remote.ts
src/lib/remote/chat.remote.ts
src/routes/api/chat/+server.ts
src/routes/chat/+page.svelte
src/routes/chat/[id]/+page.svelte
src/routes/project/+page.svelte
src/routes/project/[id]/+page.svelte
src/routes/agent/+page.svelte
src/routes/agent/[id]/+page.svelte
src/lib/components/SidebarLeft.svelte
src/lib/components/SidebarRight.svelte
src/lib/components/Composer.svelte
src/lib/components/Theme.svelte
```

Keep the data model local and simple: `projects -> chats -> messages`, plus
`agents` referenced by chats.

## Scaffold and run

```bash
bun x sv@1.12.1 create --template minimal --types ts --add prettier tailwindcss="plugins:none" sveltekit-adapter="adapter:bun" ai-tools="ide:opencode+optInSkills:none" experimental="features:async,remoteFunctions" --install bun svelte-kit

cd svelte-kit

bun add @lucide/svelte ai @ai-sdk/svelte zod ai-sdk-ollama
```

Useful commands:

```bash
bun --bun run dev       # dev server on Bun runtime
bun --bun run build     # production build
bun ./build             # run built server (adapter-bun)
bunx sv check           # type + Svelte checks
tree /f src             # inspect src layout
```

## Verified stack notes

Check versions with the package manager before pinning; assets are snapshots.

- **Svelte 5**: use runes (`$state`, `$state.raw`, `$derived`, `$derived.by`,
  `$props`, `$bindable`, `$effect` only for side effects), snippets
  (`{#snippet}` / `{@render}`), and standard event attributes (`onclick`).
  Use `.svelte.ts` classes for shared reactive state; never export a
  reassignable primitive `$state`.
- **SvelteKit**: import `page`/`navigating` from `$app/state` (not
  `$app/stores`); layouts use `let { data, children } = $props()` and
  `{@render children()}`; `+server.ts` uses standard `Request`/`Response` and
  `json()`; use `use:enhance` for progressive form actions.
- **Tailwind CSS v4**: use `@tailwindcss/vite`, `@import "tailwindcss";`, and
  `@theme` in `src/app.css`. In component `<style>` blocks add
  `@reference "tailwindcss";` or `@reference "../app.css";`.
- **Bun**: run scripts with `bun --bun run ...`, use built-in `bun:sqlite`
  (WAL mode), `Bun.file`, and the text lockfile `bun.lock`. Native lifecycle
  scripts need `trustedDependencies` in `package.json`.
- **Icons**: use `@lucide/svelte` (the legacy `lucide-svelte` package is
  deprecated). Prefer current names: `TriangleAlert`, `CircleAlert`,
  `CircleCheck`, `CircleX`, `LoaderCircle`, `Code`/`CodeXml`; import via
  `@lucide/svelte/icons/<kebab-name>`. Panel toggles use `PanelLeft` (left
  sidebar) and `PanelRight` (right inspector) in fixed header slots — clicking
  toggles the panel only; the icon/button must stay in the same position
  (never moves, resizes, or swaps side). See the `wireframe` skill for the
  panel toggle rule.
- **Performance**: measure before optimizing; change one bottleneck at a time
  and re-measure. Keep inputs and tests deterministic.

## References (`assets/`)

Read the relevant file or section on demand — do not load everything.

- `assets/svelte.md` — complete working sample of a SvelteKit + Tailwind v4 +
  Bun landing page: `package.json`, `tsconfig.json`, `vite.config.ts`,
  `app.html`, `app.css`, `bun:sqlite` database module, health/waitlist API
  routes, form actions, and all Svelte components.
- `assets/SvelteKit landing page with Bun.json` — research summary and
  generated code for SvelteKit, Svelte 5 runes, Tailwind v4, Bun, Rust crates,
  and verified `@lucide/svelte` icon names.
- `assets/Rattle project build.json` — research on Svelte 5, SvelteKit,
  Tailwind v4, Bun, Rust/WASM crates (`logos`, `chumsky`, `rowan`, `ariadne`,
  `miette`, `wasm-bindgen`), verified icons, plus a full Rattle playground
  sample (WASM engine, snippets API, `.svelte.ts` session state).

## Delivery checklist

- [ ] Goal and acceptance criteria restated and met
- [ ] Plan phases completed and checks run (`bunx sv check` / build)
- [ ] Artifact path and run instructions reported
- [ ] Learnings written to Markdown (what, why, gotchas, steps)
- [ ] Caveats and assumptions listed (versions, unverified items)

## Accuracy notes

- Package versions in `assets/` conflict across snapshots (for example
  SvelteKit 2.x vs 3.x and different Vite/Svelte versions); verify against the
  installed versions before copying manifests.
- `sv create` interactive prompts and flags may change between versions.
- Outputs are project scaffolding and planning aids; review security and
  licensing before shipping.
