---
name: madchamber-fast-lane
description: Build a small change in one step with the BMAD Fast Lane (bmad-build). Use for small, well-understood changes that do not need a brief, PRD, or architecture.
---

# MadChamber Fast Lane

Use the BMAD `bmad-build` skill for this change. Keep scope minimal: smallest diff
that fully works, reuse existing helpers, no new abstractions nobody asked for.

1. Confirm current BMAD board state with `madchamber_status` (skip planning artifacts;
   Fast Lane intentionally has none).
2. Implement, then verify with the project's own checks (tests/typecheck/build).
3. Report files changed and check output. If the change turns out large, stop and
   switch to `madchamber-autonomous` Full Depth instead of growing the diff.
