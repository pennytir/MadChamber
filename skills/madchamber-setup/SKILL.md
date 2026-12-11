---
name: madchamber-setup
description: Install BMAD Method into a project and run bmad setup (the bmad Chief of Staff). Use when MadChamber shows no _bmad-output or the user asks to set BMAD up.
---

# MadChamber Setup (bmad Chief of Staff)

1. Check with `madchamber_status`: `_bmad/` present? `_bmad-output/` present?
2. If BMAD is not installed, call `madchamber_install_bmad` (official packages,
   headless, prereq-checked; `dryRun` previews). Fallback manual command (Node 22+ and uv required):

```sh
npx bmad-method install -y
```

   Headless alternative: `npx bmad-method install -m method -t claude-code -y`
   (pick the target tool matching this environment).
3. Ask the `bmad` agent to run `bmad setup`; report installed modules/versions.
4. Re-run `madchamber_status`. Board should now find `_bmad-output/`.
   Never overwrite an existing `_bmad-output/` — if upgrading from BMad v6,
   back it up (or commit it) first and let `bmad setup` propose migration.

## Update an existing install

Prefer the `madchamber_update_bmad` tool (official `npx bmad-method update`,
headless, dry-run preview). Manual equivalent:

```sh
npx bmad-method update -m method -t opencode -y
```

Then run `bmad setup` again to refresh `_bmad/`, and `madchamber_status` to
confirm the board still parses. Back up `_bmad-output/` before major jumps.
