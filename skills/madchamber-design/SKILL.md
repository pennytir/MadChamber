---
name: madchamber-design
description: BMAD Solutioning phase — Sally UX (bmad-agent-ux-designer) and Winston Architect (bmad-agent-architect) in parallel. Use after the PRD, before stories.
---

# MadChamber Design (Sally + Winston)

Solutioning runs as a fan-out: UX and Architecture are independent, spawn both
in parallel (subagents), then reconcile.

1. Sally (`bmad-agent-ux-designer`): UX spec/flows if the change has a user
   interface. Write `ux-<slug>.md` under `_bmad-output/planning-artifacts/`.
2. Winston (`bmad-agent-architect`): architecture — modules, seams, data,
   failure modes. Write `architecture.md` (or `architecture-<slug>.md`) there.
3. Reconcile conflicts between the two before finishing. Board groups both
   under Solutioning. Hand off to `madchamber-stories`.
