export type Stage = "analysis" | "planning" | "solutioning" | "implementation" | "done";
export type Kind = "brief" | "prd" | "ux" | "architecture" | "epics" | "sprint" | "story" | "qa" | "retro" | "other";
export type StoryStatus = "backlog" | "ready" | "in-progress" | "review" | "done" | "unknown";

export type BmadFile = { path: string; content: string };
export type Card = {
  path: string;
  title: string;
  kind: Kind;
  stage: Stage;
  status: StoryStatus;
  tasksDone: number;
  tasksTotal: number;
  storyKey: string | null;
};
export type Board = {
  cards: Card[];
  setup: { hasBmad: boolean; hasOutput: boolean; hasSprintStatus: boolean };
};

/** Roots scanned for BMAD artifacts, BMad v7 output first, v6 `docs/` second. */
export const SCAN_ROOTS = [
  "_bmad-output/planning-artifacts",
  "_bmad-output/implementation-artifacts",
  "_bmad-output",
  "docs",
] as const;

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "analysis", label: "Analysis", hint: "Briefs and research" },
  { id: "planning", label: "Planning", hint: "PRD" },
  { id: "solutioning", label: "Solutioning", hint: "UX, architecture, epics" },
  { id: "implementation", label: "Implementation", hint: "Stories in flight" },
  { id: "done", label: "Done", hint: "Completed stories and retrospectives" },
];


export type PersonaDef = {
  id: string;
  name: string;
  role: string;
  skill: string;
  pronouns: string;
  ageGroup: string;
  emotion: string;
  color: string;
  bio: string;
  enabled: boolean;
  avatar?: string;
  custom?: boolean;
};

/** Built-in BMAD personas shown as panel chips and installed as OpenCode agents. */
export const PERSONA_DEFS: PersonaDef[] = [
  { id: "madchamber", name: "Penny", role: "Chief of Staff", skill: "bmad", pronouns: "it/its", ageGroup: "adult", emotion: "focused", color: "#8B5CF6", bio: "Chief of Staff. Routes work to the right specialist.", enabled: true },
  { id: "mary", name: "Mary", role: "Analyst", skill: "bmad-agent-analyst", pronouns: "she/her", ageGroup: "adult", emotion: "curious", color: "#2563EB", bio: "Analyst. Briefs, research, discovery.", enabled: true },
  { id: "john", name: "John", role: "PM", skill: "bmad-agent-pm", pronouns: "he/him", ageGroup: "adult", emotion: "stern", color: "#0F766E", bio: "Product manager. PRD and acceptance criteria.", enabled: true },
  { id: "sally", name: "Sally", role: "UX Designer", skill: "bmad-agent-ux-designer", pronouns: "she/her", ageGroup: "young-adult", emotion: "cheerful", color: "#DB2777", bio: "UX designer. Flows, screens, interaction.", enabled: true },
  { id: "winston", name: "Winston", role: "Architect", skill: "bmad-agent-architect", pronouns: "he/him", ageGroup: "senior", emotion: "calm", color: "#475569", bio: "Architect. Modules, seams, data, failure modes.", enabled: true },
  { id: "sofia", name: "Sofia", role: "PO", skill: "bmad-agent-po", pronouns: "she/her", ageGroup: "adult", emotion: "focused", color: "#D97706", bio: "Product owner. Epics, story slicing, sprint status.", enabled: true },
  { id: "amelia", name: "Amelia", role: "Dev", skill: "bmad-agent-dev", pronouns: "they/them", ageGroup: "young-adult", emotion: "determined", color: "#16A34A", bio: "Developer. Builds stories and verifies them.", enabled: true },
];

export const PRONOUN_GROUPS = ["he/him", "she/her", "they/them", "ze/zir", "it/its", "we/us"] as const;
export const AGE_GROUPS = ["child", "teen", "young-adult", "adult", "middle-aged", "senior"] as const;
export const EMOTIONS = ["calm", "cheerful", "stern", "playful", "focused", "warm", "blunt", "curious", "determined"] as const;

/** Deterministic pool avatar path for a persona (hash of id within its group). */
export function poolAvatarFor(id: string, pronouns: string, ageGroup: string, groupSizes: Record<string, number>): string {
  const dir = pronouns.replace("/", "-");
  const n = Math.max(1, groupSizes[`${dir}/${ageGroup}`] ?? 6);
  let h = 0;
  for (const ch of id) h = ((h * 33) + ch.charCodeAt(0)) >>> 0;
  return `assets/avatars/pool/${dir}/${ageGroup}-${String((h % n) + 1).padStart(3, "0")}.svg`;
}

export const AGENTS = [
  { name: "Penny", role: "Chief of Staff — setup, help, what next", skill: "bmad" },
  { name: "Mary", role: "Analyst — briefs, research", skill: "bmad-agent-analyst" },
  { name: "John", role: "PM — PRD", skill: "bmad-agent-pm" },
  { name: "Sally", role: "UX Designer", skill: "bmad-agent-ux-designer" },
  { name: "Winston", role: "Architect", skill: "bmad-agent-architect" },
  { name: "Sofia", role: "PO — epics and stories", skill: "bmad-agent-po" },
  { name: "Amelia", role: "Dev — build and verify", skill: "bmad-agent-dev" },
] as const;

export type Workflow = { id: string; label: string; skill: string; prompt: string };
export const WORKFLOWS: Workflow[] = [
  {
    id: "annoyed",
    label: "Annoyed: just build it",
    skill: "annoyed",
    prompt:
      "Use the annoyed skill. Skip ALL planning — no brief, PRD, architecture, epics, no option menus. Scope in one sentence, build it now:\n\n",
  },
  {
    id: "fast-lane",
    label: "Fast Lane build",
    skill: "bmad-build",
    prompt:
      "Use the BMAD Fast Lane (bmad-build) for this small change. Keep scope minimal, build it, and verify it:\n\n",
  },
  {
    id: "build-auto",
    label: "Build auto",
    skill: "bmad-build-auto",
    prompt:
      "Use bmad-build-auto to build the next ready BMAD story end to end, then run bmad-code-review on it:\n\n",
  },
  {
    id: "analyze",
    label: "Analyze",
    skill: "bmad-agent-analyst",
    prompt:
      "Use the BMAD Analyst (Mary, bmad-agent-analyst) in Analysis phase. Produce or refresh the product brief / research artifact under _bmad-output/planning-artifacts/:\n\n",
  },
  {
    id: "plan",
    label: "Plan (PRD)",
    skill: "bmad-agent-pm",
    prompt:
      "Use the BMAD PM (John, bmad-agent-pm) in Planning phase. Produce or refresh the PRD under _bmad-output/planning-artifacts/:\n\n",
  },
  {
    id: "design",
    label: "Design + Solutioning",
    skill: "bmad-agent-architect",
    prompt:
      "Use BMAD Solutioning: Sally (bmad-agent-ux-designer) for UX if needed, then Winston (bmad-agent-architect) for architecture, under _bmad-output/planning-artifacts/:\n\n",
  },
  {
    id: "stories",
    label: "Epics + Stories",
    skill: "bmad-agent-po",
    prompt:
      "Use the BMAD PO (Sofia, bmad-agent-po) to break the plan into epics and stories, update sprint-status, under _bmad-output/:\n\n",
  },
  {
    id: "review",
    label: "Code review",
    skill: "bmad-code-review",
    prompt: "Use bmad-code-review to review this BMAD story/change against its story file and acceptance criteria:\n\n",
  },
  {
    id: "retro",
    label: "Retrospective",
    skill: "bmad-retrospective",
    prompt:
      "Use bmad-retrospective for this completed BMAD epic/story. Record lessons in _bmad-output/implementation-artifacts/:\n\n",
  },
  {
    id: "setup",
    label: "Set up BMAD…",
    skill: "bmad",
    prompt:
      "Set up BMAD in this project. Steps: 1) madchamber_status to check for _bmad/. 2) If missing, call madchamber_install_bmad. 3) Run bmad setup once via the bmad agent. 4) Report modules/versions from madchamber_status.\n\n",
  },
];

/** Packaged dummy project shown when a real project has no BMAD artifacts yet. */
export const EXAMPLE_FILES: BmadFile[] = [
  {
    path: "_bmad-output/planning-artifacts/product-brief-example.md",
    content: "# Example: Launch Pad Brief\n\nGoal: show what a BMAD board looks like. This is packaged demo data, not your project.\n",
  },
  {
    path: "_bmad-output/planning-artifacts/prd-example.md",
    content: "# Example PRD\n\n## Requirements\n\n- Board shows every stage.\n- Stories carry sprint status.\n",
  },
  {
    path: "_bmad-output/planning-artifacts/ux-example.md",
    content: "# Example UX\n\nFlows for the demo board.\n",
  },
  {
    path: "_bmad-output/planning-artifacts/architecture.md",
    content: "# Example Architecture\n\nSingle panel, files capability only.\n",
  },
  {
    path: "_bmad-output/planning-artifacts/epics.md",
    content: "# Example Epics\n\nEpic 1: Boards.\n",
  },
  {
    path: "_bmad-output/implementation-artifacts/sprint-status.yaml",
    content: "development_status:\n  1-1-login: done\n  1-2-search: in-progress\n  2-1-billing: backlog\n",
  },
  {
    path: "_bmad-output/implementation-artifacts/1-1-login.md",
    content: "# Story 1.1 Login\n\n- [x] Form\n- [x] Session\n",
  },
  {
    path: "_bmad-output/implementation-artifacts/1-2-search.md",
    content: "# Story 1.2 Search\n\n- [x] Index\n- [ ] Results UI\n",
  },
  {
    path: "_bmad-output/implementation-artifacts/2-1-billing.md",
    content: "# Story 2.1 Billing\n\n- [ ] Checkout\n- [ ] Receipts\n- [ ] Webhooks\n",
  },
  {
    path: "_bmad-output/implementation-artifacts/qa-test-plan.md",
    content: "# Example QA Test Plan\n\nRelease gate checks for the demo board.\n",
  },
];

export function parseFrontmatter(content: string): Record<string, string> {
  if (!content.startsWith("---")) return {};
  const end = content.indexOf("\n---", 3);
  if (end < 0) return {};
  const out: Record<string, string> = {};
  for (const line of content.slice(3, end).split("\n")) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trim());
    if (m) out[m[1]!] = m[2]!.replace(/^["']|["']$/g, "").trim();
  }
  return out;
}

export function countTasks(content: string): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const m of content.matchAll(/^\s*-\s+\[( |x|X)\]\s+/gm)) {
    total++;
    if (m[1]!.toLowerCase() === "x") done++;
  }
  return { done, total };
}

/** Minimal `development_status:` map from BMAD sprint-status.yaml. */
export function parseSprintStatus(content: string): Record<string, string> {
  const start = content.search(/^development_status:\s*$/m);
  if (start < 0) return {};
  const block = content.slice(start).split("\n").slice(1);
  const out: Record<string, string> = {};
  for (const line of block) {
    const m = /^(\s{2,})([\w-]+):\s*(\S+)\s*$/.exec(line);
    if (!m) {
      if (line.trim() && !line.startsWith(" ")) break;
      continue;
    }
    out[m[2]!] = m[3]!;
  }
  return out;
}

export function normalizeStatus(raw: string | undefined): StoryStatus {
  const s = (raw ?? "").toLowerCase().replace(/_/g, "-");
  if (["done", "completed", "complete"].includes(s)) return "done";
  if (["review", "in-review", "code-review"].includes(s)) return "review";
  if (["in-progress", "inprogress", "doing", "active"].includes(s)) return "in-progress";
  if (["ready", "ready-for-dev", "todo", "to-do"].includes(s)) return "ready";
  if (["backlog", "draft", "created", "proposed"].includes(s)) return "backlog";
  return "unknown";
}

function base(path: string): string {
  return path.split("/").pop() ?? path;
}

export function kindOf(path: string): Kind {
  const f = base(path).toLowerCase();
  if (/sprint-status/.test(f)) return "sprint";
  if (/retro/.test(f)) return "retro";
  if (/^epics?(\.|-|_)/.test(f) || /epics?\.md$/.test(f)) return "epics";
  if (/prd|product-requirements/.test(f)) return "prd";
  if (/architecture/.test(f)) return "architecture";
  if (/ux|design/.test(f)) return "ux";
  if (/brief|research|discovery|brainstorm/.test(f)) return "brief";
  if (/qa|test-plan|e2e/.test(f)) return "qa";
  if (/^\d+-\d+-/.test(f) || /[/\\]stories[/\\]/.test(f) || /story/.test(f)) return "story";
  return "other";
}

export function stageOf(kind: Kind, status: StoryStatus): Stage {
  if (kind === "retro") return "done";
  if (status === "done" && (kind === "story" || kind === "qa")) return "done";
  switch (kind) {
    case "brief":
      return "analysis";
    case "prd":
      return "planning";
    case "ux":
    case "architecture":
    case "epics":
      return "solutioning";
    case "sprint":
    case "story":
    case "qa":
      return "implementation";
    default:
      return "planning";
  }
}

function titleOf(path: string, content: string, fm: Record<string, string>): string {
  if (fm.title) return fm.title;
  const h = /^#\s+(.+)$/m.exec(content);
  if (h) return h[1]!.trim();
  return base(path)
    .replace(/\.(md|ya?ml)$/i, "")
    .replace(/^\d+-\d+-/, "")
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
}

function storyKeyOf(path: string, fm: Record<string, string>): string | null {
  const fromFm = fm.story_id ?? fm.storyId ?? fm.id;
  if (fromFm) return fromFm;
  const m = /^(\d+-\d+)(?:-|$|\.)/.exec(base(path));
  return m ? m[1]! : null;
}

export function buildBoard(files: BmadFile[]): Board {
  const sprintFile = files.find((f) => kindOf(f.path) === "sprint");
  const sprint = sprintFile ? parseSprintStatus(sprintFile.content) : {};
  const cards: Card[] = [];
  const seenPaths = new Set<string>();
  for (const f of files) {
    if (seenPaths.has(f.path)) continue;
    seenPaths.add(f.path);
    if (!/\.(md|ya?ml)$/i.test(f.path)) continue;
    const kind = kindOf(f.path);
    const fm = parseFrontmatter(f.content);
    const key = storyKeyOf(f.path, fm);
    const sprintRaw = key
      ? (sprint[key] ??
        Object.entries(sprint).find(([k]) => k === key || k.startsWith(`${key}-`))?.[1])
      : undefined;
    const status =
      normalizeStatus(sprintRaw ?? fm.status ?? fm.state) === "unknown" && kind !== "story"
        ? "unknown"
        : normalizeStatus(sprintRaw ?? fm.status ?? fm.state);
    const tasks = countTasks(f.content);
    cards.push({
      path: f.path,
      title: titleOf(f.path, f.content, fm),
      kind,
      stage: stageOf(kind, status),
      status,
      tasksDone: tasks.done,
      tasksTotal: tasks.total,
      storyKey: key,
    });
  }
  const order: Record<Stage, number> = { analysis: 0, planning: 1, solutioning: 2, implementation: 3, done: 4 };
  cards.sort(
    (a, b) =>
      order[a.stage] - order[b.stage] ||
      (a.storyKey ?? "").localeCompare(b.storyKey ?? "") ||
      a.title.localeCompare(b.title),
  );
  return {
    cards,
    setup: {
      hasBmad: files.some((f) => f.path.startsWith("_bmad/")),
      hasOutput: files.some((f) => f.path.startsWith("_bmad-output/")),
      hasSprintStatus: !!sprintFile,
    },
  };
}

const TAG_STOPWORDS = new Set(["example", "with", "from", "this", "that", "story", "epic", "demo"]);

/** Automatic tags for a card: stage/kind/status/epic + salient title words. */
export function deriveTags(card: Card): string[] {
  const tags = new Set<string>([card.stage, card.kind]);
  if (card.status !== "unknown") tags.add(card.status);
  const epic = /^(\d+)-\d+$/.exec(card.storyKey ?? "");
  if (epic) tags.add(`epic-${epic[1]}`);
  for (const w of card.title.toLowerCase().split(/[^a-z0-9]+/)) {
    if (w.length > 4 && !TAG_STOPWORDS.has(w) && tags.size < 6) tags.add(w);
  }
  return [...tags];
}

export function isBmadPath(path: string): boolean {
  if (path.includes("madchamber-runs") || path.endsWith("madchamber-memory.md")) return false;
  return (
    path.startsWith("_bmad-output/") ||
    path.startsWith("_bmad/") ||
    /^docs\/(prd|architecture|epics|stories|sprint-status|.*brief.*|.*product-brief.*)/i.test(path)
  );
}
