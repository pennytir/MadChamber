---
name: madchamber-autonomous
description: Run a BMAD change fully autonomously with MadChamber — status scan, lane choice, parallel agent swarm fan-out per phase, then verify. Use when the user asks MadChamber to just build it end to end.
---

# MadChamber Autonomous Run

Execute the whole BMAD flow without asking step-by-step questions. Ask only when a
destructive or outward-facing action (push, publish, delete) is required.

1. Call `madchamber_status` to scan `_bmad-output/` and `docs/` artifacts.
   If no BMAD setup exists, run the `madchamber-setup` skill first.
2. Call `madchamber_run` with the goal. Lane `auto` picks Fast Lane for small changes,
   Full Depth for larger ones.
3. Fan-out (the plugin already spawned these when `opencode run` is available;
   in prompts mode, spawn one subagent per prompt file in each group, in parallel):
   - Group 1 (parallel): Analyst brief (`bmad-agent-analyst`) + codebase recon.
   - Group 2: PM PRD (`bmad-agent-pm`).
   - Group 3 (parallel): UX (`bmad-agent-ux-designer`) + Architect (`bmad-agent-architect`).
   - Group 4: PO epics/stories/sprint-status (`bmad-agent-po`).
   - Group 5: Dev build (`bmad-agent-dev` / `bmad-build-auto`).
   - Group 6: Code review (`bmad-code-review`); fix blocking findings once, re-review.
   Fast Lane skips straight to Group 5.
4. Call `madchamber_status` again. Report: artifacts written (paths), stories moved,
   review verdict, and anything left blocked. Never claim a step ran if its output
   file is missing — check the run folder `_bmad-output/madchamber-runs/<id>/`.
