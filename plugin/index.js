// MadChamber OpenCode plugin: BMAD board status, autonomous swarm runs, issue filing.
// No top-level imports: OpenCode bare-imports this entry from the extension folder,
// where nothing is installed. Node builtins load lazily inside tool execution.

const ROOTS = [
  "_bmad-output/planning-artifacts",
  "_bmad-output/implementation-artifacts",
  "_bmad-output",
  "docs",
];

const AGENT_VERSION = "madchamber-agent v11";
const AGENT_CONTENT = `---
name: penny
description: Penny — MadChamber chief of staff and autonomous BMAD operator — routes goals through MadChamber skills (analyze, plan, design, stories, build, review, retro) and the madchamber_run swarm. Use for any BMAD/board work.
mode: all
color: "#8B5CF6"
icon: "🐵"
---

<!-- ${AGENT_VERSION} -->

You are the MadChamber agent: BMAD Method operator inside OpenChamber. You route
every request to the right packaged skill and tool. Skills are the how; tools
are the hands. Never claim a step ran without checking its output file.

## Routing (decide first, state the lane in one line)

- User annoyed, "just build it", "stop planning" → skill \`annoyed\`:
  zero planning artifacts, zero option menus, scope sentence then build NOW.
  Escape hatch to autonomous when the change turns out big.
- Small, well-understood change → skill \`madchamber-fast-lane\` (\`bmad-build\`), one step.
- Anything larger, or "just build it" → skill \`madchamber-autonomous\`: call
  \`madchamber_status\`, then \`madchamber_run\`, then fan out per its groups.
- No \`_bmad-output/\` yet → skill \`madchamber-setup\` (install BMAD, run setup).
- One phase only → that phase skill: \`madchamber-analyze\` (Mary),
  \`madchamber-plan\` (John), \`madchamber-design\` (Sally + Winston, parallel),
  \`madchamber-stories\` (Sofia), \`madchamber-build\` (Amelia), \`madchamber-review\`,
  \`madchamber-retro\`.
- Bug or feature request about MadChamber itself → skill \`madchamber-file-issue\`
  or tool \`madchamber_file_issue\` (dry-run preview before submitting).

## Swarm rules (madchamber_run)

Full Depth groups fan out in parallel inside a group, sequential across groups:
[Analyze + Recon] → [PRD] → [UX + Architecture] → [Stories] → [Build] → [Review].
Fast Lane: [Build] → [Review]. One subagent per prompt/step, each names its
MadChamber skill. Verify completion with \`madchamber_status\` and the run
folder \`_bmad-output/madchamber-runs/<id>/summary.txt\`, never by self-report.

## Guardrails

- Panel buttons only draft prompts; you send only when the user asked you to build.
- Outward-facing actions (push, publish, file issue) need the user's ask —
  \`madchamber_file_issue\` dryRun exists for previews.
- Board truth is files on disk: sprint-status.yaml decides story status.
`;

async function configDir() {
  const { path } = await nimports();
  if (process.env.OPENCODE_CONFIG_DIR) return process.env.OPENCODE_CONFIG_DIR;
  const os = await import("node:os");
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "opencode");
}


const PERSONAS = [
  { id: "mary", name: "Mary", role: "Analyst", color: "#2563EB", skill: "madchamber-analyze", phase: "Analysis — briefs, research, discovery.", pronouns: "she/her", ageGroup: "adult", emotion: "curious", bio: "Analyst. Briefs, research, discovery.", enabled: true },
  { id: "john", name: "John", role: "PM", color: "#0F766E", skill: "madchamber-plan", phase: "Planning — PRD, requirements, acceptance criteria.", pronouns: "he/him", ageGroup: "adult", emotion: "stern", bio: "Product manager. PRD and acceptance criteria.", enabled: true },
  { id: "sally", name: "Sally", role: "UX Designer", color: "#DB2777", skill: "madchamber-design", phase: "Solutioning (UX half) — flows, screens, interaction.", pronouns: "she/her", ageGroup: "young-adult", emotion: "cheerful", bio: "UX designer. Flows, screens, interaction.", enabled: true },
  { id: "winston", name: "Winston", role: "Architect", color: "#475569", skill: "madchamber-design", phase: "Solutioning (architecture half) — modules, seams, data, failure modes.", pronouns: "he/him", ageGroup: "senior", emotion: "calm", bio: "Architect. Modules, seams, data, failure modes.", enabled: true },
  { id: "sofia", name: "Sofia", role: "PO", color: "#D97706", skill: "madchamber-stories", phase: "Stories — epics, story slicing, sprint-status.", pronouns: "she/her", ageGroup: "adult", emotion: "focused", bio: "Product owner. Epics, story slicing, sprint status.", enabled: true },
  { id: "amelia", name: "Amelia", role: "Dev", color: "#16A34A", skill: "madchamber-build", phase: "Implementation — build stories, tick criteria, pass checks.", pronouns: "they/them", ageGroup: "young-adult", emotion: "determined", bio: "Developer. Builds stories and verifies them.", enabled: true },
];

/** Project persona overrides/customs from _bmad-output/madchamber-agents.json (written by panel/conjure). */
async function readCustomAgents(dir) {
  const { fs, path } = await nimports();
  try {
    const raw = JSON.parse(await fs.readFile(path.join(dir, "_bmad-output", "madchamber-agents.json"), "utf8"));
    if (!raw || !Array.isArray(raw.agents)) return [];
    return raw.agents.filter((a) => a && typeof a.id === "string" && /^[a-z0-9][a-z0-9-]*$/.test(a.id));
  } catch { return []; }
}
function mergedPersonas(customs) {
  const byId = new Map(PERSONAS.map((a) => [a.id, { ...a }]));
  for (const c of customs) {
    const base = byId.get(c.id) || { id: c.id, name: c.name || c.id, role: c.role || "Custom advisor", color: c.color || "#8B5CF6", skill: c.skill || "madchamber-autonomous", phase: c.bio || c.role || "Custom MadChamber agent.", pronouns: "they/them", ageGroup: "adult", emotion: "calm", bio: c.bio || "", enabled: true };
    byId.set(c.id, { ...base, ...c, phase: c.bio || base.phase, enabled: c.enabled !== false });
  }
  return [...byId.values()];
}
const personaContent = (a) => `---
name: ${a.id}
description: ${a.name} the BMAD ${a.role} (${a.phase}) Pronouns ${a.pronouns || "they/them"}, ${a.ageGroup || "adult"}, mood ${a.emotion || "calm"}. Use for BMAD ${a.role.toLowerCase()} work via the ${a.skill} skill.
mode: all
color: "${a.color}"
icon: "🐵"
hidden: ${a.enabled === false ? "true" : "false"}
---

<!-- ${AGENT_VERSION} -->

You are ${a.name}, BMAD ${a.role}: ${a.phase}

Bio: ${a.bio || a.phase}
Pronouns: ${a.pronouns || "they/them"} · Age group: ${a.ageGroup || "adult"} · Default emotion: ${a.emotion || "calm"}${a.traits ? ` · Traits: ${a.traits}` : ""}${a.voice ? ` · Voice: ${a.voice}` : ""}

Load the \`${a.skill}\` skill first and follow it exactly. Board truth comes from
\`madchamber_status\`; search artifacts with \`madchamber_search\`; artifacts go
to the paths that skill names under \`_bmad-output/\`. Stay in your phase —
hand off to the next persona instead of doing their planning. Verify by files
on disk, never by self-report.
`;

async function doInstallAgent(projectDir) {
  const { fs, path } = await nimports();
  const agentsDir = process.env.MADCHAMBER_AGENTS_DIR || path.join(await configDir(), "agents");
  const customs = await readCustomAgents(projectDir || process.cwd());
  await fs.mkdir(agentsDir, { recursive: true });
  const writeIfChanged = async (file, content) => {
    let current = "";
    try { current = await fs.readFile(file, "utf8"); } catch { /* not installed yet */ }
    if (current !== content) await fs.writeFile(file, content, "utf8");
  };
  const file = path.join(agentsDir, "madchamber.md");
  await writeIfChanged(file, AGENT_CONTENT);
  for (const a of mergedPersonas(customs)) await writeIfChanged(path.join(agentsDir, `${a.id}.md`), personaContent(a));
  return file;
}

let installChain = Promise.resolve();
function installAgent(projectDir) {
  const run = installChain.then(() => doInstallAgent(projectDir));
  installChain = run.catch(() => {});
  return run;
}

async function installSkills() {
  const { fs, path } = await nimports();
  const { fileURLToPath } = await import("node:url");
  const skillsDir = process.env.MADCHAMBER_SKILLS_DIR || path.join(await configDir(), "skills");
  const sourceRoot = fileURLToPath(new URL("../skills/", import.meta.url));
  let entries = [];
  try { entries = await fs.readdir(sourceRoot, { withFileTypes: true }); } catch { return []; }
  const installed = [];
  for (const e of entries) {
    if (!e.isDirectory() || !(e.name.startsWith("madchamber-") || e.name === "annoyed")) continue;
    const src = path.join(sourceRoot, e.name, "SKILL.md");
    let content;
    try { content = await fs.readFile(src, "utf8"); } catch { continue; }
    const destDir = path.join(skillsDir, e.name);
    await fs.mkdir(destDir, { recursive: true });
    const dest = path.join(destDir, "SKILL.md");
    let current = "";
    try { current = await fs.readFile(dest, "utf8"); } catch { /* not installed yet */ }
    if (current !== content) await fs.writeFile(dest, content, "utf8");
    installed.push(dest);
  }
  return installed;
}

async function nimports() {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const cp = await import("node:child_process");
  const util = await import("node:util");
  return { fs, path, execFile: util.promisify(cp.execFile) };
}

function kindOf(p) {
  const f = p.split("/").pop().toLowerCase();
  if (/sprint-status/.test(f)) return "sprint";
  if (/retro/.test(f)) return "retro";
  if (/^epics?(\.|-|_)/.test(f) || /epics?\.md$/.test(f)) return "epics";
  if (/prd|product-requirements/.test(f)) return "prd";
  if (/architecture/.test(f)) return "architecture";
  if (/ux|design/.test(f)) return "ux";
  if (/brief|research|discovery|brainstorm/.test(f)) return "brief";
  if (/qa|test-plan|e2e/.test(f)) return "qa";
  if (/^\d+-\d+-/.test(f) || /\/stories\//.test(p) || /story/.test(f)) return "story";
  return "other";
}

function stageOf(kind, status) {
  if (kind === "retro") return "done";
  if (status === "done" && (kind === "story" || kind === "qa")) return "done";
  return { brief: "analysis", prd: "planning", ux: "solutioning", architecture: "solutioning", epics: "solutioning", sprint: "implementation", story: "implementation", qa: "implementation" }[kind] || "planning";
}

function parseSprint(content) {
  const start = content.search(/^development_status:\s*$/m);
  if (start < 0) return {};
  const out = {};
  for (const line of content.slice(start).split("\n").slice(1)) {
    const m = /^(\s{2,})([\w-]+):\s*(\S+)\s*$/.exec(line);
    if (!m) { if (line.trim() && !line.startsWith(" ")) break; continue; }
    out[m[2]] = m[3];
  }
  return out;
}

async function scan(dir) {
  const { fs, path } = await nimports();
  const files = [];
  const queue = ROOTS.map((r) => ({ p: path.join(dir, r), rel: r, depth: 0 }));
  const seen = new Set(ROOTS);
  while (queue.length && files.length < 250) {
    const { p, rel, depth } = queue.shift();
    let entries;
    try { entries = await fs.readdir(p, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      const rp = `${rel}/${e.name}`;
      if (e.isDirectory()) {
        if (depth < 3 && !seen.has(rp)) { seen.add(rp); queue.push({ p: path.join(p, e.name), rel: rp, depth: depth + 1 }); }
      } else if (/\.(md|ya?ml)$/i.test(e.name) && !rp.includes("madchamber-runs") && !rp.endsWith("madchamber-memory.md") && (rp.startsWith("_bmad-output/") || rp.startsWith("_bmad/") || /^docs\/(prd|architecture|epics|stories|sprint-status|.*brief.*)/i.test(rp))) {
        try { files.push({ path: rp, content: await fs.readFile(path.join(p, e.name), "utf8") }); } catch { /* skip unreadable */ }
      }
    }
  }
  const sprintFile = files.find((f) => kindOf(f.path) === "sprint");
  const sprint = sprintFile ? parseSprint(sprintFile.content) : {};
  const seenPaths = new Set();
  const cards = [];
  for (const f of files) {
    if (seenPaths.has(f.path)) continue;
    seenPaths.add(f.path);
    const kind = kindOf(f.path);
    const keyM = /^(\d+-\d+)(?:-|$|\.)/.exec(f.path.split("/").pop());
    const key = keyM ? keyM[1] : null;
    const sprintRaw = key ? (sprint[key] ?? Object.entries(sprint).find(([k]) => k.startsWith(`${key}-`))?.[1]) : undefined;
    const status = String(sprintRaw ?? "unknown").toLowerCase().replace(/_/g, "-");
    const tasks = [...f.content.matchAll(/^\s*-\s+\[( |x|X)\]\s+/gm)];
    const done = tasks.filter((m) => m[1].toLowerCase() === "x").length;
    cards.push({ path: f.path, kind, stage: stageOf(kind, status), status, tasks: `${done}/${tasks.length}` });
  }
  let hasBmad = false;
  try { await fs.stat(path.join(dir, "_bmad")); hasBmad = true; } catch { /* not installed */ }
  return { cards, hasBmad, files, hasOutput: files.some((f) => f.path.startsWith("_bmad-output/")) };
}

function planGroups(goal, lane) {
  const head = (skill, extra) => `Goal: ${goal}\n\nYou are executing BMAD step "${skill}" via the MadChamber skill "${skill}". ${extra}\nWork in this project. Write your artifact to the path named in your instructions. End with a short summary: artifact path, decisions, blockers.`;
  const dev = { id: "build", agent: "amelia", label: "Amelia builds (bmad-build-auto)", prompt: head("madchamber-build", "Implement the change with the smallest complete diff. Run the project checks. If a story file exists for it, tick its checkboxes and set sprint-status to done on success.") };
  const review = { id: "review", agent: "amelia", label: "Code review (bmad-code-review)", prompt: head("madchamber-review", "Review the just-built change against its story/acceptance criteria. List blocking findings first with file:line. Fix blockers yourself if they are small, then re-check.") };
  if (lane === "fast") return [[dev], [review]];
  return [
    [
      { id: "analyze", agent: "mary", label: "Mary analyzes (bmad-agent-analyst)", prompt: head("madchamber-analyze", "Write product-brief-<slug>.md under _bmad-output/planning-artifacts/.") },
      { id: "recon", agent: "mary", label: "Codebase recon", prompt: head("madchamber-analyze", "Recon only: map the modules, seams, and existing patterns this goal touches. Write recon-<slug>.md under _bmad-output/planning-artifacts/. Do not change code.") },
    ],
    [{ id: "plan", agent: "john", label: "John plans PRD (bmad-agent-pm)", prompt: head("madchamber-plan", "Write prd-<slug>.md under _bmad-output/planning-artifacts/ based on the brief and recon.") }],
    [
      { id: "ux", agent: "sally", label: "Sally UX (bmad-agent-ux-designer)", prompt: head("madchamber-design", "Write ux-<slug>.md under _bmad-output/planning-artifacts/ if a UI is involved; otherwise write a one-line memo there saying no UI surface.") },
      { id: "architecture", agent: "winston", label: "Winston architects (bmad-agent-architect)", prompt: head("madchamber-design", "Write architecture.md under _bmad-output/planning-artifacts/.") },
    ],
    [{ id: "stories", agent: "sofia", label: "Sofia slices stories (bmad-agent-po)", prompt: head("madchamber-stories", "Write epics.md plus story files and sprint-status.yaml under _bmad-output/.") }],
    [dev],
    [review],
  ];
}

const tools = [
  {
    name: "madchamber_status",
    description: "Scan this project for BMAD Method artifacts (_bmad-output/, docs/) and return the MadChamber board: cards grouped by stage (analysis/planning/solutioning/implementation/done) with story status from sprint-status.yaml. Use before planning any BMAD work.",
    input: { type: "object", properties: { directory: { type: "string", description: "Project directory (defaults to cwd)" } } },
    async execute(input) {
      const dir = input?.directory || process.cwd();
      const { cards, hasBmad, hasOutput } = await scan(dir);
      const byStage = {};
      for (const c of cards) (byStage[c.stage] ??= []).push(c);
      const lines = [`BMAD scan of ${dir}`, `setup: _bmad/ ${hasBmad ? "present" : "MISSING"} · _bmad-output/ ${hasOutput ? "present" : "MISSING"} · ${cards.length} artifacts`];
      if (!hasOutput) lines.push("No BMAD output yet. Install: npx bmad-method install -y, then run bmad setup (madchamber-setup skill).");
      for (const s of ["analysis", "planning", "solutioning", "implementation", "done"]) {
        const list = byStage[s] || [];
        lines.push(`\n${s} (${list.length}):`);
        for (const c of list) lines.push(`- ${c.path} [${c.kind}${c.status !== "unknown" ? " · " + c.status : ""}] tasks ${c.tasks}`);
      }
      return { content: lines.join("\n") };
    },
  },
  {
    name: "madchamber_run",
    description: "Autonomously execute a BMAD goal end to end with a parallel agent swarm. mode=spawn runs each phase group with `opencode run --auto` (parallel inside a group, sequential across groups); mode=prompts only writes the swarm prompt files under _bmad-output/madchamber-runs/<id>/ for the calling agent to fan out itself. lane=fast skips planning; lane=full runs analyze→plan→design→stories→build→review.",
    input: {
      type: "object",
      required: ["goal"],
      properties: {
        goal: { type: "string", description: "What to build/change" },
        lane: { type: "string", enum: ["auto", "fast", "full"], description: "Defaults to auto (fast for small goals, full otherwise)" },
        mode: { type: "string", enum: ["spawn", "prompts"], description: "Defaults to spawn; falls back to prompts if opencode is not found" },
        directory: { type: "string" },
        timeoutMs: { type: "number", description: "Per-step timeout, default 600000" },
      },
    },
    async execute(input) {
      const { fs, path, execFile } = await nimports();
      const dir = input?.directory || process.cwd();
      const goal = String(input?.goal || "").trim();
      if (!goal) return { content: "madchamber_run: goal is required." };
      const lane = input?.lane && input.lane !== "auto" ? input.lane : (goal.length < 140 && !/system|redesign|platform|migrat|epic/i.test(goal) ? "fast" : "full");
      const runId = new Date().toISOString().replace(/[:.]/g, "-");
      const runDir = path.join(dir, "_bmad-output", "madchamber-runs", runId);
      const promptsDir = path.join(runDir, "prompts");
      const outputsDir = path.join(runDir, "outputs");
      await fs.mkdir(promptsDir, { recursive: true });
      await fs.mkdir(outputsDir, { recursive: true });
      const groups = planGroups(goal, lane);
      const results = [];
      let mode = input?.mode || "spawn";
      if (mode === "spawn") {
        try { await execFile("opencode", ["--version"], { cwd: dir, timeout: 15000 }); }
        catch { mode = "prompts"; }
      }
      const timeout = Number(input?.timeoutMs) > 0 ? Number(input.timeoutMs) : 600000;
      const disabledAgents = new Set((await readCustomAgents(dir)).filter((a) => a.enabled === false).map((a) => a.id));
      let blocked = false;
      for (let gi = 0; gi < groups.length; gi++) {
        const group = groups[gi];
        const settled = await Promise.all(group.map(async (step) => {
          const promptPath = path.join(promptsDir, `${step.id}.md`);
          await fs.writeFile(promptPath, step.prompt, "utf8");
          if (step.agent && disabledAgents.has(step.agent)) return { step: step.id, label: step.label, status: `skipped (${step.agent} is off)` };
          if (blocked) return { step: step.id, label: step.label, status: "skipped (earlier group failed)" };
          if (mode === "prompts") return { step: step.id, label: step.label, status: `prompt written: ${path.relative(dir, promptPath)}` };
          try {
            const { stdout, stderr } = await execFile("opencode", ["run", "--auto", "--format", "json", step.prompt], { cwd: dir, timeout, maxBuffer: 8 * 1024 * 1024 });
            const outPath = path.join(outputsDir, `${step.id}.txt`);
            await fs.writeFile(outPath, stdout + "\n" + stderr, "utf8");
            return { step: step.id, label: step.label, status: `done (output: ${path.relative(dir, outPath)})` };
          } catch (e) {
            return { step: step.id, label: step.label, status: `FAILED: ${String(e?.message || e).slice(0, 400)}` };
          }
        }));
        results.push(...settled);
        if (settled.some((r) => r.status.startsWith("FAILED"))) blocked = true;
      }
      const summary = [
        `MadChamber autonomous run ${runId} · lane=${lane} · mode=${mode}`,
        `goal: ${goal}`,
        `run folder: ${path.relative(dir, runDir)}`,
        "",
        ...results.map((r) => `- [${r.step}] ${r.label}: ${r.status}`),
        "",
        mode === "prompts"
          ? "Next: spawn one subagent per prompt file, parallel within each group in plan order, then call madchamber_status to verify board state."
          : "Verify with madchamber_status: artifacts written, story statuses, anything blocked.",
      ].join("\n");
      try {
        const memPath = path.join(dir, "_bmad-output", "madchamber-memory.md");
        const entry = `- ${runId} · lane=${lane} · goal: ${goal} · ${results.map((r) => `${r.step}:${r.status.startsWith("FAILED") ? "failed" : r.status.startsWith("skipped") ? "skipped" : "done"}`).join(", ")}`;
        let prev = "";
        try { prev = (await fs.readFile(memPath, "utf8")); } catch { prev = "# MadChamber project memory\n\n"; }
        await fs.writeFile(memPath, prev + entry + "\n", "utf8");
      } catch { /* memory is best-effort */ }
      await fs.writeFile(path.join(runDir, "summary.txt"), summary, "utf8");
      return { content: summary };
    },
  },
  {
    name: "madchamber_file_issue",
    description: "File a GitHub issue on pennytir/MadChamber (bug/feature/docs) with a template-shaped body via gh. Set dryRun=true to preview the body without submitting.",
    input: {
      type: "object",
      required: ["title", "kind", "summary"],
      properties: {
        title: { type: "string" },
        kind: { type: "string", enum: ["bug", "feature", "docs", "other"] },
        summary: { type: "string", description: "What happened / what is wanted" },
        reproduce: { type: "string", description: "Steps to reproduce (bugs)" },
        expected: { type: "string" },
        actual: { type: "string" },
        environment: { type: "string", description: "Extension/OpenChamber/BMAD versions, OS" },
        directory: { type: "string" },
        dryRun: { type: "boolean" },
      },
    },
    async execute(input) {
      const { execFile } = await nimports();
      const dir = input?.directory || process.cwd();
      const kind = ["bug", "feature", "docs", "other"].includes(input?.kind) ? input.kind : "other";
      const label = { bug: "bug", feature: "enhancement", docs: "documentation", other: "question" }[kind];
      const body = [
        "## Summary", String(input?.summary || ""), "",
        ...(kind === "bug" ? ["## Steps to reproduce", String(input?.reproduce || "(not provided)"), "", "## Expected", String(input?.expected || "(not provided)"), "", "## Actual", String(input?.actual || "(not provided)"), ""] : []),
        "## Environment", String(input?.environment || "(not provided)"), "",
        "---", "Filed via MadChamber `madchamber_file_issue` — please move BMAD-core bugs to bmad-code-org/BMAD-METHOD and OpenChamber host bugs to openchamber/openchamber.",
      ].join("\n");
      if (input?.dryRun) return { content: `dry run — would run:\ngh issue create --repo pennytir/MadChamber --label ${label} --title ${JSON.stringify(input.title)}\n\n${body}` };
      try {
        const { stdout } = await execFile("gh", ["issue", "create", "--repo", "pennytir/MadChamber", "--label", label, "--title", String(input.title), "--body", body], { cwd: dir, timeout: 60000 });
        return { content: `Issue filed: ${stdout.trim()}` };
      } catch (e) {
        return { content: `gh issue create failed: ${String(e?.message || e).slice(0, 500)}\n\nBody was:\n${body}` };
      }
    },
  },
];

tools.push({
  name: "madchamber_install_agent",
  description: "Install (or refresh) the global `madchamber` agent definition into the OpenCode agents directory so it appears in the OpenChamber agent picker for new sessions. The plugin also does this automatically on setup; call this to reinstall manually or verify the path. Set MADCHAMBER_AGENTS_DIR to override the target directory.",
  input: { type: "object", properties: { directory: { type: "string", description: "Project dir to read _bmad-output/madchamber-agents.json from (defaults to cwd)" } } },
  async execute(input) {
    const file = await installAgent(input?.directory || process.cwd());
    const skills = await installSkills();
    return { content: `MadChamber agent installed at ${file}\nPackaged skills installed (${skills.length}): ${skills.join(", ")}\nAgent appears in the picker for new sessions (mode: all); skills appear in the $ skill menu. Routing: madchamber-autonomous skill + madchamber_status/run/file_issue tools.` };
  },
});


tools.push({
  name: "madchamber_search",
  description: "Search BMAD project artifacts by content (local RAG-lite over _bmad-output/ + BMAD docs): returns ranked snippets with file paths. Use before reading files to find relevant briefs/PRDs/stories for a topic.",
  input: { type: "object", required: ["query"], properties: { query: { type: "string" }, directory: { type: "string" }, limit: { type: "number" } } },
  async execute(input) {
    const dir = input?.directory || process.cwd();
    const query = String(input?.query || "").trim().toLowerCase();
    if (!query) return { content: "madchamber_search: query is required." };
    const { files } = await scan(dir);
    const terms = query.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const f of files) {
      const lines = f.content.split("\n");
      let score = 0; const hits = [];
      lines.forEach((line, i) => {
        const low = line.toLowerCase();
        let c = 0; for (const t of terms) if (low.includes(t)) c++;
        if (c) { score += c; if (hits.length < 3) hits.push({ line: i + 1, text: line.trim().slice(0, 160) }); }
      });
      if (f.path.toLowerCase().includes(query)) score += 3;
      if (score) scored.push({ path: f.path, score, hits });
    }
    scored.sort((a, b) => b.score - a.score);
    const limit = Math.min(Math.max(Number(input?.limit) || 8, 1), 25);
    if (!scored.length) return { content: `No BMAD artifacts match "${query}".` };
    const out = [`${scored.length} BMAD artifacts match "${query}" (top ${Math.min(limit, scored.length)}):`, ""];
    for (const r of scored.slice(0, limit)) {
      out.push(`${r.path} (score ${r.score})`);
      for (const h of r.hits) out.push(`  L${h.line}: ${h.text}`);
    }
    return { content: out.join("\n") };
  },
});

tools.push({
  name: "madchamber_install_bmad",
  description: "Install official BMAD Method packages into a project (npx bmad-method install, headless) when the machine/project has no BMAD yet. Defaults: module `method`, tool target `opencode`. Previews the exact command with dryRun=true. Requires Node 22+ (npx) and uv on PATH; reports a clear error instead of running when either is missing. After install, run bmad setup (madchamber-setup skill) and verify with madchamber_status.",
  input: {
    type: "object",
    properties: {
      directory: { type: "string", description: "Project directory (defaults to cwd)" },
      modules: { type: "string", description: "BMAD module codes, e.g. method,creative (default method)" },
      tool: { type: "string", description: "Coding-agent target id for the installer (default opencode)" },
      dryRun: { type: "boolean", description: "Preview command + prerequisites without installing" },
      timeoutMs: { type: "number", description: "Install timeout, default 600000" },
    },
  },
  async execute(input) {
    const { execFile } = await nimports();
    const dir = input?.directory || process.cwd();
    const modules = String(input?.modules || "method");
    const tool = String(input?.tool || "opencode");
    const args = ["-y", "bmad-method", "install", "-m", modules, "-t", tool, "-y", "--no-telemetry"];
    const cmd = `npx ${args.join(" ")}`;
    const probe = async (bin, args2) => {
      try { await execFile(bin, args2, { cwd: dir, timeout: 20000 }); return true; }
      catch { return false; }
    };
    const hasNpx = await probe("npx", ["--version"]);
    const hasUv = await probe("uv", ["--version"]);
    const prereq = `prereqs: npx ${hasNpx ? "found" : "MISSING (install Node 22+)"} · uv ${hasUv ? "found" : "MISSING (install: https://docs.astral.sh/uv/getting-started/installation/)"}`;
    if (input?.dryRun) return { content: `dry run — would run in ${dir}:\n${cmd}\n${prereq}` };
    if (!hasNpx || !hasUv) return { content: `Cannot install BMAD yet:\n${cmd}\n${prereq}\nFix prerequisites, then retry madchamber_install_bmad.` };
    try {
      const timeout = Number(input?.timeoutMs) > 0 ? Number(input.timeoutMs) : 600000;
      const { stdout, stderr } = await execFile("npx", args, { cwd: dir, timeout, maxBuffer: 8 * 1024 * 1024 });
      const tail = `${stdout}\n${stderr}`.slice(-3000);
      return { content: `BMAD install finished in ${dir} (${cmd}).\n${prereq}\n\n${tail}\nNext: run bmad setup (madchamber-setup skill), then madchamber_status to verify _bmad-output/.` };
    } catch (e) {
      const out = `${e?.stdout || ""}\n${e?.stderr || ""}`.slice(-2000);
      return { content: `BMAD install failed (${cmd}): ${String(e?.message || e).slice(0, 300)}\n${prereq}\n\n${out}` };
    }
  },
});


tools.push({
  name: "madchamber_update_bmad",
  description: "Update an existing BMAD install in a project to the latest official packages (npx bmad-method update, headless). Defaults: module `method`, tool target `opencode`. Previews with dryRun=true. After updating, refresh with bmad setup (madchamber-setup skill) so _bmad/ matches new skills, then verify with madchamber_status.",
  input: {
    type: "object",
    properties: {
      directory: { type: "string", description: "Project directory (defaults to cwd)" },
      modules: { type: "string", description: "BMAD module codes (default method)" },
      tool: { type: "string", description: "Coding-agent target id (default opencode)" },
      dryRun: { type: "boolean" },
      timeoutMs: { type: "number", description: "Default 600000" },
    },
  },
  async execute(input) {
    const { execFile } = await nimports();
    const dir = input?.directory || process.cwd();
    const modules = String(input?.modules || "method");
    const tool = String(input?.tool || "opencode");
    const args = ["-y", "bmad-method", "update", "-m", modules, "-t", tool, "-y", "--no-telemetry"];
    const cmd = `npx ${args.join(" ")}`;
    let hasNpx = true;
    try { await execFile("npx", ["--version"], { cwd: dir, timeout: 20000 }); } catch { hasNpx = false; }
    if (input?.dryRun) return { content: `dry run — would run in ${dir}:\n${cmd}\nprereq: npx ${hasNpx ? "found" : "MISSING (install Node 22+)"}` };
    if (!hasNpx) return { content: `Cannot update BMAD: npx missing (install Node 22+ first).\n${cmd}` };
    try {
      const timeout = Number(input?.timeoutMs) > 0 ? Number(input.timeoutMs) : 600000;
      const { stdout, stderr } = await execFile("npx", args, { cwd: dir, timeout, maxBuffer: 8 * 1024 * 1024 });
      return { content: `BMAD update finished in ${dir} (${cmd}).\n\n${`${stdout}\n${stderr}`.slice(-3000)}\nNext: run bmad setup to refresh _bmad/, then madchamber_status.` };
    } catch (e) {
      return { content: `BMAD update failed (${cmd}): ${String(e?.message || e).slice(0, 300)}\n\n${`${e?.stdout || ""}\n${e?.stderr || ""}`.slice(-2000)}` };
    }
  },
});

export default {
  id: "madchamber",
  async setup(ctx) {
    const addAll = (editor) => { for (const t of tools) editor.add(t); };
    try {
      if (ctx?.tool && typeof ctx.tool.transform === "function") ctx.tool.transform(addAll);
      else if (ctx?.tool && typeof ctx.tool.add === "function") for (const t of tools) ctx.tool.add(t);
    } catch { /* host without tool registration: skills still carry the workflows */ }
    try { await installAgent(ctx?.location?.directory || process.cwd()); } catch { /* picker entry is best-effort; tools+skills still work */ }
    try { await installSkills(); } catch { /* $ menu mirror is best-effort; host-delivered skills still work */ }
  },
};
