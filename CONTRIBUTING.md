# Contributing to MadChamber

Thanks for helping. This document is the contribution policy: setup, workflow,
review rules, and how to report problems.

## Before you start

- Read `GLOSSARY.md` for domain words (Artifact, Card, Story, Sprint Status…).
- Open an issue first for anything larger than a small fix — use the templates
  in `.github/ISSUE_TEMPLATE/` (bug / feature). For bugs in BMAD itself go to
  [bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD/issues);
  for OpenChamber host bugs go to [openchamber/openchamber](https://github.com/openchamber/openchamber/issues).
- The `madchamber-file-issue` skill / `madchamber_file_issue` plugin tool can
  file a template-shaped issue for you with `gh`.

## Setup

Requires Node.js 22+, pnpm, git.

```sh
git clone https://github.com/pennytir/MadChamber
cd MadChamber
git checkout sandbox
pnpm install
pnpm run check       # typecheck → tests (model/manifest/plugin) → build panel bundle
./node_modules/.bin/openchamber-guest-check .
```

`pnpm run check` must pass. `panel/main.js` is a tracked, built bundle:
rebuild with `pnpm run build` after any `src/` change and commit the bundle —
CI fails if the committed bundle is stale.

## Workflow rules

- Work on the **`sandbox`** branch. `main` is the release branch; maintainers
  promote `sandbox` → `main`. Never commit directly to `main`.
- **Commit by commit**, pushed as you go — small, single-purpose commits,
  Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `ci:`).
- One concern per PR. Link the issue it closes (`Closes #123`).
- Keep the surface minimal:
  - Manifest permissions stay `files` + `prompt` for the panel. New
    capabilities (network, service, sessions…) need an issue discussion first —
    they change the install approval dialog for every user.
  - No new runtime dependency unless it replaces more code than it adds.
    Current deps: `@openchamber/sdk` only (panel bundle). The plugin in
    `plugin/` must stay dependency-free (bare `import()` from its folder).
  - Panel code stays in `src/panel.ts` + `src/model.ts`; board derivation
    logic belongs in the pure `src/model.ts` so it is unit-tested.
- Skills in `skills/<name>/SKILL.md`: frontmatter `name` must equal the folder
  name, `description` one line saying when to use it. Manifest tests enforce
  the skill list — update `test/manifest.test.mjs` when adding/removing one.
- Plugin tools must answer `{ content: string }`, take plain JSON Schema input,
  and support a no-side-effect preview where an action is outward-facing
  (see `madchamber_file_issue` `dryRun`).

## Testing

- `pnpm run check` — typecheck, model tests, manifest tests, plugin tests
  (fake OpenCode ctx; swarm run tested in `prompts` mode — spawn mode needs a
  real `opencode` binary and is covered by manual/live checks, not CI).
- `./node_modules/.bin/openchamber-guest-check .` — SDK manifest/package check.
- For live UI changes: install the folder in OpenChamber
  (Settings → Extensions → Add folder path), approve, open a BMAD project,
  and verify board + detail + one workflow draft. Say in the PR what you saw.

## Review expectations

- Maintainers review for correctness, permission surface, and bundle freshness.
- Screenshots required for visible UI changes (before/after in the PR).
- Breaking manifest changes (new capabilities, panel id change) need a version
  bump and a note in the PR — they trigger re-approval for installed users.

## Reporting bugs (users)

Use **Issues → New issue** and pick *Bug report* or *Feature request*, or ask
your agent (with MadChamber enabled) to use the `madchamber-file-issue` skill.
Include: MadChamber version, OpenChamber version, BMAD layout (`_bmad-output/`
v7 or `docs/` v6), repro steps, expected vs actual, exact toast/error text.
Never include tokens, secrets, or private file contents.

## License

Contributions are MIT-licensed (see `LICENSE`). MadChamber is not affiliated
with BMad Code, LLC or OpenChamber; BMAD-METHOD is MIT-licensed upstream.
