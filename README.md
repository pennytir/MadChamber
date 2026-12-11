# MadChamber — BMAD Method for OpenChamber

A visual board for the [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) inside
[OpenChamber](https://docs.openchamber.dev/sdk/): see Analysis → Planning → Solutioning →
Implementation artifacts and stories, then draft the right BMAD workflow prompt in your
current chat.

![BMAD board in OpenChamber: Analysis, Planning and Solutioning cards from a fixture BMAD project](docs/images/board.png)
![Artifact detail with rendered markdown and Fast Lane, code review and retrospective actions](docs/images/detail.png)

## What it shows

- **Board stages** — Analysis (briefs/research), Planning (PRD), Solutioning (UX,
  architecture, epics), Implementation (stories, sprint status), Done (completed stories,
  retrospectives).
- **Both layouts** — BMad v7 `_bmad-output/planning-artifacts/` +
  `_bmad-output/implementation-artifacts/` (incl. `sprint-status.yaml`), and legacy v6
  `docs/prd.md`, `docs/architecture.md`, `docs/epics.md`, `docs/stories/`.
- **Card detail** — click any artifact to read it, with Fast Lane build, code-review, and
  retrospective actions that draft prompts referencing that file.
- **Workflow bar** — Fast Lane (`bmad-build`), build-auto, Analyze (Mary), Plan (John),
  Design + Solutioning (Sally/Winston), Epics + Stories (Sofia), code review, retrospective,
  and BMAD setup (the `bmad` Chief of Staff). Buttons only *draft* in the current chat; you
  send.
- **Badge** — count of in-progress / in-review stories on the rail icon.
- **Agents roster** — who does which phase.

Permissions are minimal: `files` (read project artifacts) and `prompt` (draft into chat).
No service, no network, no CLI execution. BMAD itself is installed per project:

```sh
npx bmad-method install -y   # Node 22+, uv required; see BMAD-METHOD docs
```

Then ask the `bmad` agent for `bmad setup` in chat (or use MadChamber's **BMAD setup**
button).

## Install

In OpenChamber **Settings → Extensions**, add:

```
https://github.com/pennytir/MadChamber
```

(Or add the local folder path while developing.) Approve `files` + `prompt`, then open
**BMAD** in the rail.

## Develop

Requires Node 22.20+ and pnpm.

```sh
pnpm install
pnpm run check   # typecheck → model/manifest tests → build panel/main.js
```

`panel/main.js` is a tracked, built IIFE bundle — rebuild after source changes
(`pnpm run build`) and commit it. There is no service bundle.

| Skill surface | Where |
| --- | --- |
| Artifact → stage/status derivation | `src/model.ts` (pure, unit-tested) |
| Panel UI, host file walking, prompt drafting | `src/panel.ts` |
| Domain words | `GLOSSARY.md` |

## Not affiliated

MadChamber is an independent community extension by pennytir. BMAD-METHOD and the BMad
name belong to BMad Code, LLC (see their `TRADEMARK.md`). This project is not endorsed by
or affiliated with BMAD-METHOD or OpenChamber. BMAD-METHOD is MIT-licensed.

## License

MIT — see [LICENSE](LICENSE).
