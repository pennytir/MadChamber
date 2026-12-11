---
name: conjure
description: Conjure a new MadChamber agent by interviewing the user with the native question tool (10 questions), then insert the persona into _bmad-output/madchamber-agents.json, assign a pooled DiceBear avatar, and install the OpenCode agent file. Use when the user says conjure, summon, create/add a new agent or persona.
---

# Conjure a MadChamber Agent

Create a new agent persona through conversation, then materialize it. Use the
native **question tool** (the OpenChamber/OpenCode question UI) for every
question below — one question at a time, with concrete options where the
question lists them. Never invent answers the user did not give.

## The ten questions (ask in order)

1. **Name** — "What is this agent's name?" (free text; becomes its id, kebab-cased)
2. **Role / phase** — "Which BMAD job does it do?" Options: Analyst, PM,
   UX Designer, Architect, PO, Dev, QA, Tech Writer, Custom advisor.
3. **Workflow skill** — "Which packaged skill should it front?" Options:
   madchamber-analyze, madchamber-plan, madchamber-design,
   madchamber-stories, madchamber-build, madchamber-review, madchamber-retro,
   madchamber-setup, annoyed, madchamber-fast-lane.
4. **Pronouns** — "Which pronouns?" Options: he/him, she/her, they/them,
   ze/zir, it/its, we/us.
5. **Age group** — "Age group for its avatar pool?" Options: child, teen,
   young-adult, adult, middle-aged, senior.
6. **Emotion / default mood** — "Default emotion?" Options: calm, cheerful,
   stern, playful, focused, warm, blunt, curious.
7. **Personality traits** — "Pick up to three traits." Options: dry wit,
   meticulous, impatient, nurturing, contrarian, methodical, bold, gentle.
8. **Voice / tone** — "How does it talk?" Options: terse caveman, warm coach,
   boardroom formal, dry sarcasm, plain-spoken, poetic.
9. **Bio** — "One or two sentences of demographic bio: background, quirks,
   what it refuses to do." (free text)
10. **Avatar** — "Avatar: random from its pool group, or pick a seed word?"
    Options: Random from pool, surprise me with a seed based on the name.

## Insert

1. Read `_bmad-output/madchamber-agents.json` if it exists (shape:
   `{ "agents": [ {id,name,role,skill,pronouns,ageGroup,emotion,traits,voice,bio,color,avatar,enabled} ] }`).
2. Append the new agent. Assign `avatar` from the packaged pool:
   `assets/avatars/pool/<pronouns-dir>/<ageGroup>-<NNN>.svg` — pick by hash of
   the agent name within that group (deterministic per name) unless the user
   gave a seed word, then use group+seed. Assign a distinct `color` hex not
   used by existing agents. `enabled: true`.
3. Write the JSON back (create `_bmad-output/` if needed).
4. Call `madchamber_install_agent` — it materializes every persona from that
   file into OpenCode's agents directory (plus the built-in BMAD personas).
5. Verify with `madchamber_status` notes + confirm the agent file exists at
   `~/.config/opencode/agents/<id>.md`. Report: name, pronouns, avatar path,
   file path, and how to toggle it off (panel Agents page or `enabled:false`).

## Rules

- The question tool is the interface — do not dump all ten questions as a
  numbered list in chat unless the tool is unavailable.
- Disabled agents must never break work: `madchamber_run` skips their steps
  and continues with other agents.
- Never overwrite an existing agent id — if the name collides, ask question 1 again.
