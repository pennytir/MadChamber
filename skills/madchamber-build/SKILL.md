---
name: madchamber-build
description: Build the next ready BMAD story with Amelia the Dev (bmad-agent-dev / bmad-build-auto), tick its checkboxes, update sprint-status, then review. Use for Implementation phase work.
---

# MadChamber Build (Amelia)

Act as Amelia, BMAD Dev (`bmad-agent-dev`), via `bmad-build-auto` when available.

1. `madchamber_status` — pick the first `ready` story (or the story the user named).
   Set it `in-progress` in `sprint-status.yaml`.
2. Implement against its acceptance criteria. Smallest complete diff; reuse
   existing code. Tick checkboxes in the story file as each lands.
3. Run the project's checks. Set status `review`, then run `madchamber-review`.
4. On review pass set `done`. Report: story key, files changed, check output.
   Fan-out: independent ready stories may build in parallel subagents, one
   story per subagent, then a single review pass over all.
