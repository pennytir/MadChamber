---
name: madchamber-review
description: Review a BMAD story or change with bmad-code-review against its story file and acceptance criteria. Use after build, before marking done.
---

# MadChamber Review

Use the BMAD `bmad-code-review` skill on the named story/change.

1. Read the story file; every acceptance checkbox is a review item.
2. Report findings as: blocking / should-fix / nit, each with file:line.
3. Blocking findings go back to `madchamber-build`; do not mark the story
   `done` in `sprint-status.yaml` while blockers remain.
