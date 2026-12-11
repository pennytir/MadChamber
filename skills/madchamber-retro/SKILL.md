---
name: madchamber-retro
description: Run a BMAD retrospective (bmad-retrospective) for a completed epic or story and record lessons under _bmad-output/implementation-artifacts. Use after stories reach done.
---

# MadChamber Retro

Use the BMAD `bmad-retrospective` skill for the completed epic/story.

1. Confirm statuses with `madchamber_status` (story must be `done`).
2. Write `<epic>-retro.md` under `_bmad-output/implementation-artifacts/`
   (board groups `*retro*` under Done): what worked, what bit us, one
   mechanical fix (check/script/doc) with an owner.
3. If a lesson changes the workflow, apply it to the relevant MadChamber
   skill or BMAD custom overrides in `_bmad/custom/` — not just the retro file.
