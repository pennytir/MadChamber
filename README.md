# MadChamber — BMAD Method for OpenChamber

[![Verify](https://github.com/pennytir/MadChamber/actions/workflows/verify.yml/badge.svg)](https://github.com/pennytir/MadChamber/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/pennytir/MadChamber?style=social)](https://github.com/pennytir/MadChamber/stargazers)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy_Me_A_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/pennydoescode)
![OpenChamber extension](https://img.shields.io/badge/OpenChamber-extension-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![BMAD Method](https://img.shields.io/badge/BMAD-Method-8B5CF6)

A visual board for the [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) inside
[OpenChamber](https://docs.openchamber.dev/sdk/): see Analysis → Planning → Solutioning →
Implementation artifacts and stories, then draft the right BMAD workflow prompt in your
current chat. MadChamber also ships packaged **skills** and an **autonomous agent plugin**
that install inside OpenChamber with the extension (see below).

`openchamber` `bmad` `bmad-method` `ai-agents` `agile` `spec-driven-development` `opencode`
`typescript` `developer-tools` `ai-driven-development`

![BMAD board in OpenChamber: Analysis, Planning and Solutioning cards from a fixture BMAD project](docs/images/board.png)
![Artifact detail with rendered markdown and Fast Lane, code review and retrospective actions](docs/images/detail.png)

## What it shows

- **Board stages** — Analysis (briefs/research), Planning (PRD), Solutioning (UX,
  architecture, epics), Implementation (stories, sprint status), Done (completed stories,
  retrospectives).
- **Both layouts** — BMad v7 `_bmad-output/planning-artifacts/` +
  `_bmad-output/implementation-artifacts/` (incl. `sprint-status.yaml`), and legacy v6
  `docs/prd.md`, `docs/architecture.md`, `docs/epics.md`, `docs/stories/`.
- **Card detail** — click any artifact to read it (rendered markdown), with Fast Lane
  build, code-review, and retrospective actions that draft prompts referencing that file.
- **Workflow bar** — Fast Lane (`bmad-build`), build-auto, Analyze (Mary), Plan (John),
  Design + Solutioning (Sally/Winston), Epics + Stories (Sofia), code review, retrospective,
  and BMAD setup (the `bmad` Chief of Staff). Buttons only *draft* in the current chat; you
  send.
- **Badge** — count of in-progress / in-review stories on the rail icon.
- **Task tools in detail view** — toggle story checkboxes, Ask AI per task,
  Edit raw file, Revert last change (writes via `files` capability).
- **Tags** — auto tags (stage/kind/status/epic/title words) on every card plus
  manual tags persisted to `_bmad-output/madchamber-tags.json`; AI-suggest
  button; click a chip to filter the board.
- **Prompt injection prefs** — choose per-draft: include goal, board status,
  file path, and a custom always-add line (persisted in host storage).
- **Conversational Fast Lane** — goal thread bubbles in-panel with quick
  chips (Just build it / Plan first / Review after).
- **Project memory + local search (RAG-lite)** — panel search matches artifact
  bodies with snippets; `madchamber_search` plugin tool does the same for
  agents; autonomous runs append to `_bmad-output/madchamber-memory.md`,
  surfaced in the panel. No vector store — BMAD files on disk are the memory.
- **DiceBear avatars + JetBrains Mono** — agent chips wear CC0 Lorelei
  DiceBear faces (chief wears the mad-monkey mark); the extension icon is a
  DiceBear-generated ape avatar (`assets/ape.svg`); code uses packaged
  JetBrains Mono unless your OpenChamber theme overrides `--oc-mono`.
- **Pop out / minimize** — header expand icon opens a draggable mini-window
  docked bottom-right (goal box, quick actions, minimize/close in its header);
  minimize collapses it to a glowing ape circle that pulses while agents are
  active — click to restore.
- **Customizable agents + Conjure** — gear icon opens **Prompt settings** as a
  breadcrumb page; **Customize…** opens the Agents page: rename personas, set
  pronouns (he/him, she/her, they/them, ze/zir, it/its, we/us), age group,
  emotion, bio, color, on/off toggle, reroll avatar, or add your own. The
  **conjure** skill interviews you with the native question tool (10
  questions), assigns an avatar from the packaged DiceBear pool
  (`assets/avatars/pool/`, 250 CC0 avatars grouped by pronouns × age,
  see `pool/index.json`), and installs the agent. Disabled agents are skipped
  by `madchamber_run` and hidden from the picker — work continues with others.
- **Packaged example** — projects with no BMAD artifacts yet show a dummy
  example board (banner-labeled) with a **Try example prompt** button and
  **Clear Example**; clearing is remembered per host storage.
- **Agents roster** — who does which phase.

Panel permissions are minimal: `files` (read project artifacts) and `prompt` (draft into
chat). No service, no network from the panel. The packaged skills/plugin (below) add the
`skills` and `opencodePlugin` approvals — OpenChamber shows them as their own rows at
install. BMAD itself is installed per project:

```sh
npx bmad-method install -y   # Node 22+, uv required; see BMAD-METHOD docs
```

Then ask the `bmad` agent for `bmad setup` in chat (or use MadChamber's **BMAD setup**
button, or the packaged `madchamber-setup` skill).

## Packaged skills (install with the extension)

Enabling MadChamber delivers these skills to every agent in OpenChamber
(`contributes.skills`), one per board action:

| Skill | Action |
| --- | --- |
| `madchamber-autonomous` | Full autonomous run with swarm fan-out |
| `annoyed` | Skip ALL planning — just build it |
| `madchamber-fast-lane` | `bmad-build` for small changes |
| `madchamber-analyze` | Mary — brief/research (Analysis) |
| `madchamber-plan` | John — PRD (Planning) |
| `madchamber-design` | Sally + Winston in parallel (Solutioning) |
| `madchamber-stories` | Sofia — epics, stories, sprint-status |
| `madchamber-build` | Amelia builds next ready story, then review |
| `madchamber-review` | `bmad-code-review` vs acceptance criteria |
| `madchamber-retro` | `bmad-retrospective` for completed work |
| `madchamber-setup` | Install BMAD + `bmad setup` |
| `madchamber-file-issue` | File a MadChamber GitHub issue via `gh` |

## Autonomous agent (OpenCode plugin)

`contributes.opencodePlugin` ships a dependency-free plugin (`plugin/index.js`) that
installs inside OpenChamber's OpenCode. On setup it also installs a global
**`madchamber` agent** (`mode: all`) into OpenCode's agents directory
(`~/.config/opencode/agents/madchamber.md` by default; `MADCHAMBER_AGENTS_DIR`
overrides), so it appears in the agent picker for new sessions and can be
dispatched as a subagent. The agent's prompt routes every request to the right
MadChamber skill/tool (lane choice, swarm groups, verify-by-artifact rules).
It registers four tools:

- **`madchamber_status`** — scan the project and return the board (stages, story
  statuses from `sprint-status.yaml`).
- **`madchamber_run`** — execute a goal end to end with a **packaged agent swarm**:
  phase groups run in parallel inside a group, sequentially across groups
  (Full Depth: [Analyze + Recon] → [PRD] → [UX + Architecture] → [Stories] →
  [Build] → [Review]; Fast Lane: [Build] → [Review]). Default `mode=spawn` runs
  each step with `opencode run --auto` subagents; `mode=prompts` writes the
  swarm prompt files under `_bmad-output/madchamber-runs/<id>/` for the calling
  agent to fan out itself. Every run leaves a `summary.txt` audit trail —
  success is checked against real artifact files, never self-report.
- **`madchamber_file_issue`** — file a bug/feature/docs issue on this repo with
  `gh`, using the templates below (`dryRun` previews without submitting).
- **`madchamber_install_bmad`** — install official BMAD packages headless
  (`npx bmad-method install -m method -t opencode -y`) when a machine has no
  BMAD yet; prereq-checked (Node/npx + uv), `dryRun` previews the command.
- **`madchamber_install_agent`** — (re)install the global picker agent above and
  report its path (setup does this automatically).

## Install

In OpenChamber **Settings → Extensions**, add:

```
https://github.com/pennytir/MadChamber
```

(Or add the local folder path while developing.) Approve the requested rows
(`files`, `prompt`, `skills`, OpenCode plugin), then open **BMAD** in the rail.
Skills and the plugin activate while the extension is enabled; disabling the
extension withdraws them.

## BMAD upstream updates

Dependabot cannot track BMAD itself (no such ecosystem — BMAD skills are a
git repo, not an npm/pip package), so MadChamber covers it two ways:
this repo's weekly `bmad-upstream-check` workflow opens a PR bumping
`BMAD_PIN` when `bmad-code-org/BMAD-METHOD` moves (npm/Actions deps stay on
Dependabot), and end-user projects update with the
`madchamber_update_bmad` plugin tool (official installer, headless).

## Report an issue

Use [Issues → New issue](https://github.com/pennytir/MadChamber/issues/new/choose):
**Bug report** and **Feature request** templates live in
`.github/ISSUE_TEMPLATE/`. Or enable MadChamber and ask your agent to use the
`madchamber-file-issue` skill. BMAD-core bugs belong in
[bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD/issues);
OpenChamber host bugs in [openchamber/openchamber](https://github.com/openchamber/openchamber/issues).

## Develop

Requires Node 22.20+ and pnpm. See [CONTRIBUTING.md](CONTRIBUTING.md) for the
full contribution policy (sandbox branch, commit-by-commit, bundle rules).

```sh
pnpm install
pnpm run check   # typecheck → model/manifest/plugin tests → build panel/main.js
./node_modules/.bin/openchamber-guest-check .
```

`panel/main.js` is a tracked, built IIFE bundle — rebuild after source changes
(`pnpm run build`) and commit it. There is no service bundle.

| Surface | Where |
| --- | --- |
| Artifact → stage/status derivation | `src/model.ts` (pure, unit-tested) |
| Panel UI, host file walking, prompt drafting | `src/panel.ts` |
| Packaged skills for every action | `skills/madchamber-*/SKILL.md` |
| Autonomous swarm agent tools | `plugin/index.js` |
| Domain words | `GLOSSARY.md` |

## Community

![Star History Chart](https://starchart.cc/pennytir/MadChamber.svg)

### Contributors

<a href="https://github.com/pennytir/MadChamber/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=pennytir/MadChamber" alt="MadChamber contributors gallery" />
</a>

## Not affiliated

MadChamber is an independent community extension by pennytir. BMAD-METHOD and the BMad
name belong to BMad Code, LLC (see their `TRADEMARK.md`). This project is not endorsed by
or affiliated with BMAD-METHOD or OpenChamber. BMAD-METHOD is MIT-licensed.

## License

MIT — see [LICENSE](LICENSE).
