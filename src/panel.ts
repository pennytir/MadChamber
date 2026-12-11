import { connectHost, type HostClient } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { Marked } from "marked";
import DOMPurify from "dompurify";
import { AVATARS } from "./avatars.js";
import {
  AGENTS,
  EXAMPLE_FILES,
  SCAN_ROOTS,
  STAGES,
  WORKFLOWS,
  buildBoard,
  deriveTags,
  isBmadPath,
  type BmadFile,
  type Card,
} from "./model.js";

const VERSION = "1.0.2";
const REPO_URL = "https://github.com/pennytir/MadChamber";
const BMC_URL = "https://buymeacoffee.com/pennydoescode";
const HEART = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.2 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.3 5 18.3 5c3.5 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(0.92) translate(1 0.5)"/></svg>`;
const CUP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 5.5c0-1 .8-1 .8-2M12 5.5c0-1 .8-1 .8-2"/></svg>`;
const MONKEY = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="15" r="3"/><circle cx="26.5" cy="15" r="3"/><circle cx="16" cy="16" r="10.5"/><path d="M8.5 10.5 L13.5 13"/><path d="M23.5 10.5 L18.5 13"/><circle cx="12" cy="15.5" r="0.6" fill="currentColor"/><circle cx="20" cy="15.5" r="0.6" fill="currentColor"/><path d="M12.5 20 L14.5 23 L16 20.8 L17.5 23 L19.5 20"/><path d="M11 25.5 Q16 28 21 25.5"/></svg>`;
const lineIcon = (inner: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const AGENT_FACES: Record<string, string> = {
  // Faces with personality: head + expression + one accessory each.
  bmad: `<circle cx="4.6" cy="13" r="2.2"/><circle cx="19.4" cy="13" r="2.2"/><circle cx="12" cy="13" r="8"/><rect x="6.3" y="9.2" width="4.6" height="3.1" rx="1.2"/><rect x="13.1" y="9.2" width="4.6" height="3.1" rx="1.2"/><path d="M9 17.8q3.2 2 6 0"/>`,
  "bmad-agent-analyst": `<circle cx="12" cy="13" r="8"/><path d="M7 8.6q2-1.6 4 0"/><circle cx="9" cy="13" r="0.7" fill="currentColor"/><circle cx="15" cy="13" r="3.1"/><path d="M17.2 15.4q1.6 2.8.4 4.8"/><circle cx="12" cy="17.8" r="1.1"/>`,
  "bmad-agent-pm": `<circle cx="12" cy="13" r="8"/><path d="M7 9.2l4 1.6M17 9.2l-4 1.6"/><circle cx="9" cy="13.4" r="0.7" fill="currentColor"/><circle cx="15" cy="13.4" r="0.7" fill="currentColor"/><path d="M9.5 18h5"/><path d="M11.2 18.6h1.6l-.4 2.6h-.8z"/>`,
  "bmad-agent-ux-designer": `<circle cx="12" cy="13" r="8"/><path d="M12 5.2q.8-2.2 3.4-1.8"/><path d="M7.4 12.6q1.3-1.3 2.6 0M14 12.6q1.3-1.3 2.6 0"/><path d="M8.4 16.4q3.6 3.2 7.2 0"/>`,
  "bmad-agent-architect": `<circle cx="12" cy="13" r="8"/><circle cx="9" cy="12.4" r="2.4"/><circle cx="15" cy="12.4" r="2.4"/><path d="M11.4 12.4h1.2"/><path d="M6.6 15.4q5.4 5.8 10.8 0"/>`,
  "bmad-agent-po": `<circle cx="12" cy="4.4" r="1.9"/><circle cx="12" cy="13.4" r="7.6"/><path d="M7.6 9.8h3.4M13 9.8h3.4"/><circle cx="9.3" cy="13.2" r="0.7" fill="currentColor"/><circle cx="14.7" cy="13.2" r="0.7" fill="currentColor"/><path d="M9.6 17q2.4 1.5 4.8 0"/>`,
  "bmad-agent-dev": `<circle cx="12" cy="13" r="8"/><path d="M7 9.2l4 2M17 9.2l-4 2"/><circle cx="9" cy="13.6" r="0.7" fill="currentColor"/><circle cx="15" cy="13.6" r="0.7" fill="currentColor"/><rect x="8.4" y="16.2" width="7.2" height="2.8" rx="1.2"/><path d="M11 16.2v2.8M13.4 16.2v2.8"/>`,
};
const WORKFLOW_AGENT: Record<string, string> = {
  annoyed: "bmad-agent-dev",
  "fast-lane": "bmad-agent-dev",
  "build-auto": "bmad-agent-dev",
  analyze: "bmad-agent-analyst",
  plan: "bmad-agent-pm",
  design: "bmad-agent-architect",
  stories: "bmad-agent-po",
  review: "bmad-agent-dev",
  retro: "bmad-agent-dev",
  setup: "bmad",
};

const root = document.querySelector<HTMLElement>("#root");
if (!root) throw new Error("Panel root is missing");
root.innerHTML = `
<header class="head">
  <span class="brand-monkey">${MONKEY}</span>
  <div class="head-title"><h1>BMAD Method</h1><p id="setup" class="muted">Loading…</p></div>
  <button id="stars" type="button" class="stars-btn" title="GitHub stars — open repo">${HEART}<span id="stars-count">—</span></button>
  <button id="refresh" type="button">Refresh</button>
  <button id="popout" type="button" title="Open as full page">Pop out</button>
  <button id="minimize" type="button" title="Minimize to ape circle">Minimize</button>
</header>
<section id="keypoints" class="keypoints" hidden>
  <h2>Key points <span id="keypoints-kind" class="muted small"></span></h2>
  <ul id="keypoints-list"></ul>
</section>
<section class="fastlane">
  <label for="goal">What do you want to change?</label>
  <div class="row"><input id="goal" placeholder="e.g. Add password reset flow" />
  <button id="fast" type="button" class="primary">Fast Lane build</button></div>
  <div id="workflows" class="row wrap"></div>
  <div class="row wrap lane-chips">
    <button type="button" data-lane="annoyed">Just build it</button>
    <button type="button" data-lane="plan">Plan first</button>
    <button type="button" data-lane="review">Review after</button>
  </div>
  <ul id="lane-thread" class="lane-thread"></ul>
  <details class="prefs">
    <summary>Prompt settings</summary>
    <label><input type="checkbox" id="pref-goal" checked /> Include goal text</label>
    <label><input type="checkbox" id="pref-status" /> Include board status</label>
    <label><input type="checkbox" id="pref-path" /> Include file path (detail actions)</label>
    <input id="pref-custom" type="text" placeholder="Always add to prompts… e.g. Conventional Commits, pnpm only" />
  </details>
</section>
<section id="memory" class="memory" hidden>
  <h2>Project memory</h2>
  <ul id="memory-list"></ul>
</section>
<section class="agents-block" aria-label="BMAD agents">
  <h2>BMAD agents</h2>
  <div id="agent-row" class="agent-row"></div>
</section>
<label class="search">Search artifacts <input id="q" type="search" placeholder="brief, prd, story…" /></label>
<section id="example-banner" class="example-banner" hidden>
  <p><strong>Example project</strong> — packaged dummy BMAD data so you can see the board. Not your files.</p>
  <div class="row wrap">
    <button id="example-try" type="button" class="primary">Try example prompt</button>
    <button id="example-clear" type="button">Clear Example</button>
  </div>
</section>
<main id="board"></main>
<section id="detail" hidden></section>
<footer class="foot">
  <span class="foot-monkey">${MONKEY}</span>
  <span>MadChamber v${VERSION}</span>
  <button id="bmc" type="button" class="bmc-btn">${CUP}<span>Buy me a coffee</span></button>
  <button id="repo" type="button" class="linklike">github.com/pennytir/MadChamber</button>
</footer>
<div id="mini" class="mini" hidden>
  <button id="mini-btn" type="button" class="mini-btn" title="Restore MadChamber panel">${MONKEY}<span>MadChamber</span></button>
</div>`;
const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
const boardEl = $<HTMLElement>("#board");
const detailEl = $<HTMLElement>("#detail");
const setupEl = $<HTMLElement>("#setup");
const goalEl = $<HTMLInputElement>("#goal");

let cards: Card[] = [];
let contents = new Map<string, string>();
let query = "";
let exampleActive = false;
let tagFilter = "";
let manualTags = new Map<string, string[]>();
const undoStack: { path: string; prev: string }[] = [];
type Prefs = { goal: boolean; status: boolean; path: boolean; custom: string };
let prefs: Prefs = { goal: true, status: false, path: true, custom: "" };

const escapeHtml = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const md = new Marked({
  gfm: true,
  renderer: {
    html: ({ text }) => escapeHtml(text),
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens);
      return /^https?:\/\//i.test(href) ? `<a href="${escapeHtml(href)}">${label}</a>` : label;
    },
  },
});
function renderMarkdown(source: string): string {
  return DOMPurify.sanitize(md.parse(source, { async: false }) as string);
}

function el(tag: string, cls: string, text?: string): HTMLElement {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

let lastAgentSkill: string | null = null;
let lastHasOutput = false;

async function draft(prompt: string, agentSkill?: string, filePath?: string): Promise<boolean> {
  if (agentSkill) {
    lastAgentSkill = agentSkill;
    renderAgents();
  }
  const goal = goalEl.value.trim();
  let text = prompt;
  if (prefs.goal && goal) text += goal;
  if (filePath && prefs.path) text += `\nFile: ${filePath}`;
  if (prefs.status && cards.length) {
    const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
    text += `\nBoard: ${cards.length} artifacts, ${live} in flight.`;
  }
  if (prefs.custom.trim()) text += `\n${prefs.custom.trim()}`;
  try {
    await host.compose({ text, mode: "append" });
    await host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." });
    return true;
  } catch {
    await host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." });
    return false;
  }
}

function laneBubble(who: "user" | "assistant", text: string): void {
  const li = el("li", `bubble ${who}`, text);
  $("#lane-thread").append(li);
  li.scrollIntoView({ block: "nearest" });
}

async function laneDraft(prompt: string, agentSkill: string, label: string): Promise<void> {
  const goal = goalEl.value.trim();
  laneBubble("user", goal || label);
  const ok = await draft(prompt, agentSkill);
  laneBubble("assistant", ok ? `Drafted to your chat — send it there. Tweaks? Buttons above re-draft instantly.` : `Could not draft — open a chat session first, then retry.`);
}

function activeAgents(): Set<string> {
  const active = new Set<string>();
  active.add("bmad"); // chief of staff: always on
  for (const c of cards) {
    if (c.kind === "brief") active.add("bmad-agent-analyst");
    if (c.kind === "prd") active.add("bmad-agent-pm");
    if (c.kind === "ux") active.add("bmad-agent-ux-designer");
    if (c.kind === "architecture") active.add("bmad-agent-architect");
    if (c.kind === "epics" || c.kind === "sprint") active.add("bmad-agent-po");
    if (c.status === "in-progress" || c.status === "review") active.add("bmad-agent-dev");
  }
  if (lastAgentSkill) active.add(lastAgentSkill);
  return active;
}

function renderAgents(): void {
  const row = $("#agent-row");
  row.replaceChildren();
  const active = activeAgents();
  for (const a of AGENTS) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `agent-chip${active.has(a.skill) ? " active" : ""}`;
    chip.title = `${a.role} (${a.skill}) — click to draft its workflow`;
    chip.innerHTML = `<span class="avatar">${AVATARS[a.skill] ?? MONKEY}</span>`;
    chip.append(el("span", "agent-name", a.name));
    const wfId = Object.entries(WORKFLOW_AGENT).find(([, s]) => s === a.skill)?.[0];
    const wf = WORKFLOWS.find((w) => w.id === wfId);
    chip.addEventListener("click", () => void draft(wf?.prompt ?? "", a.skill));
    row.append(chip);
  }
  $("#mini-btn").classList.toggle("glow", active.size > 0);
}

function fingerprint(list: Card[]): string {
  let h = 0;
  const s = list.map((c) => `${c.path}:${c.status}:${c.tasksDone}/${c.tasksTotal}`).join("|");
  for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

function fallbackPoints(): string {
  const live = cards.filter((c) => c.status === "in-progress" || c.status === "review");
  const done = cards.filter((c) => c.stage === "done").length;
  const lines = [
    `${cards.length} BMAD artifacts on the board, ${done} done.`,
    live.length ? `${live.length} in flight: ${live.map((c) => c.title).slice(0, 3).join(", ")}.` : "Nothing in flight — next ready story or Fast Lane build is the move.",
    lastHasOutput ? "BMAD setup detected in this project." : "No BMAD output yet — run BMAD setup to start.",
  ];
  return lines.join("\n");
}

async function loadKeyPoints(): Promise<void> {
  const section = $<HTMLElement>("#keypoints");
  const listEl = $<HTMLElement>("#keypoints-list");
  const kindEl = $<HTMLElement>("#keypoints-kind");
  const key = `keypoints:${fingerprint(cards)}`;
  let text = "";
  let ai = false;
  try {
    const stored = await host.storage.get(key);
    if (typeof stored === "string" && stored.trim()) text = stored;
  } catch { /* storage unavailable */ }
  if (!text) {
    const summary = cards.map((c) => `${c.stage}/${c.kind} ${c.title} (${c.status}, tasks ${c.tasksDone}/${c.tasksTotal})`).join("\n").slice(0, 3000);
    try {
      const r = await host.generate({
        prompt: `BMAD board state:\n${summary}\n\nWrite exactly 3 short key-point lines about where this project stands and what happens next. Plain text lines only, no headings.`,
        system: "You summarize BMAD Method project board state in 3 short factual lines.",
        maxOutputTokens: 180,
      });
      text = r.text.trim();
      ai = true;
    } catch {
      text = fallbackPoints();
    }
    void host.storage.set(key, text).catch(() => {});
  }
  listEl.replaceChildren(
    ...text.split("\n").map((l) => l.replace(/^[-•\s]+/, "").trim()).filter(Boolean).slice(0, 5).map((l) => el("li", "", l)),
  );
  kindEl.textContent = ai ? "· AI" : "";
  section.hidden = false;
}

async function walk(host: HostClient): Promise<BmadFile[]> {
  const files: BmadFile[] = [];
  const queue: { path: string; depth: number }[] = SCAN_ROOTS.map((p) => ({ path: p, depth: 0 }));
  const seen = new Set<string>(SCAN_ROOTS);
  while (queue.length && files.length < 250) {
    const { path, depth } = queue.shift()!;
    let entries;
    try {
      entries = (await host.listDir(path)).entries;
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = `${path}/${e.name}`;
      if (e.kind === "directory") {
        if (depth < 3 && !seen.has(p)) {
          seen.add(p);
          queue.push({ path: p, depth: depth + 1 });
        }
      } else if (e.kind === "file" && /\.(md|ya?ml)$/i.test(e.name) && isBmadPath(p)) {
        try {
          const { content } = await host.readFile(p);
          files.push({ path: p, content });
        } catch {
          /* unreadable file: skip card, board stays */
        }
      }
    }
  }
  return files;
}

function allTags(card: Card): string[] {
  return [...new Set([...deriveTags(card), ...(manualTags.get(card.path) ?? [])])];
}

function snippetFor(card: Card): string {
  if (!query) return "";
  const content = contents.get(card.path) ?? "";
  const line = content.split("\n").find((l) => l.toLowerCase().includes(query));
  return line ? line.trim().slice(0, 140) : "";
}

function renderBoard(): void {
  boardEl.replaceChildren();
  detailEl.hidden = true;
  boardEl.hidden = false;
  for (const stage of STAGES) {
    const list = cards.filter((c) => {
      if (c.stage !== stage.id) return false;
      if (tagFilter && !allTags(c).includes(tagFilter)) return false;
      if (!query) return true;
      return c.title.toLowerCase().includes(query) || (contents.get(c.path) ?? "").toLowerCase().includes(query);
    });
    const sec = el("section", "stage");
    const h = el("h2", "", `${stage.label} `);
    h.append(el("span", "muted small", `· ${stage.hint} (${list.length})`));
    sec.append(h);
    if (tagFilter && stage.id === STAGES[0]!.id) {
      const clear = el("button", "tag-chip active", `filter: ${tagFilter} ×`) as HTMLButtonElement;
      clear.type = "button";
      clear.addEventListener("click", () => { tagFilter = ""; renderBoard(); });
      sec.append(clear);
    }
    if (!list.length) {
      sec.append(el("p", "empty", "Nothing here yet."));
    }
    for (const card of list) {
      const btn = el("button", "card") as HTMLButtonElement;
      btn.type = "button";
      btn.append(el("span", "t", card.title));
      const meta = [`${card.kind}`, card.status !== "unknown" ? card.status : ""].filter(Boolean).join(" · ");
      btn.append(el("span", "muted small", meta));
      if (card.tasksTotal > 0)
        btn.append(el("span", "muted small", `${card.tasksDone}/${card.tasksTotal} tasks`));
      const snip = snippetFor(card);
      if (snip) btn.append(el("span", "muted small snippet", snip));
      const tagRow = el("span", "tag-row");
      for (const t of allTags(card).slice(0, 5)) {
        const chip = el("span", `tag-chip${manualTags.get(card.path)?.includes(t) ? " manual" : ""}`, t);
        chip.title = "Click card actions in detail to manage tags; click chip to filter";
        chip.addEventListener("click", (ev) => { ev.stopPropagation(); tagFilter = t; renderBoard(); });
        tagRow.append(chip);
      }
      if (tagRow.children.length) btn.append(tagRow);
      btn.append(el("span", "muted small path", card.path));
      btn.addEventListener("click", () => void openCard(card));
      sec.append(btn);
    }
    boardEl.append(sec);
  }
}

async function persistContent(card: Card, next: string, prev: string): Promise<boolean> {
  undoStack.push({ path: card.path, prev });
  contents.set(card.path, next);
  const lines = next.split("\n");
  let done = 0, total = 0;
  for (const l of lines) { const m = /^\s*-\s+\[( |x|X)\]\s+/.exec(l); if (m) { total++; if (m[1]!.toLowerCase() === "x") done++; } }
  card.tasksDone = done; card.tasksTotal = total;
  if (exampleActive) {
    void host.toast({ kind: "info", message: "Example only — change kept in panel memory, not written to disk." });
    return true;
  }
  try {
    await host.writeFile(card.path, next);
    return true;
  } catch {
    undoStack.pop();
    void host.toast({ kind: "error", message: "Write failed — file unchanged." });
    return false;
  }
}

async function openCard(card: Card): Promise<void> {
  boardEl.hidden = true;
  detailEl.hidden = false;
  detailEl.replaceChildren();
  const back = el("button", "", "← Board") as HTMLButtonElement;
  back.type = "button";
  back.addEventListener("click", renderBoard);
  detailEl.append(back, el("h2", "", card.title));
  detailEl.append(
    el("p", "muted small", `${card.stage} · ${card.kind} · ${card.status} · ${card.path}`),
  );
  const actions = el("div", "row wrap");
  for (const w of WORKFLOWS.filter((w) => ["fast-lane", "review", "retro"].includes(w.id))) {
    const b = el("button", w.id === "fast-lane" ? "primary" : "", w.label) as HTMLButtonElement;
    b.type = "button";
    b.addEventListener("click", () => void draft(`${w.prompt}${card.path}`, WORKFLOW_AGENT[w.id], card.path));
    actions.append(b);
  }
  const editBtn = el("button", "", "Edit") as HTMLButtonElement;
  editBtn.type = "button";
  const revertBtn = el("button", "", "Revert") as HTMLButtonElement;
  revertBtn.type = "button";
  revertBtn.disabled = !undoStack.some((u) => u.path === card.path);
  revertBtn.title = "Undo last task/edit change in this panel session";
  revertBtn.addEventListener("click", async () => {
    const entry = [...undoStack].reverse().find((u) => u.path === card.path);
    if (!entry) return;
    undoStack.splice(undoStack.indexOf(entry), 1);
    contents.set(card.path, entry.prev);
    if (!exampleActive) { try { await host.writeFile(card.path, entry.prev); } catch { /* reverted in memory */ } }
    void host.toast({ kind: "success", message: "Reverted last change." });
    void openCard(card);
  });
  actions.append(editBtn, revertBtn);
  detailEl.append(actions);

  const doc = el("div", "doc");
  const taskBox = el("div", "task-box");
  const editor = document.createElement("textarea");
  editor.className = "editor";
  editor.hidden = true;
  const saveRow = el("div", "row wrap");
  const saveBtn = el("button", "primary", "Save") as HTMLButtonElement;
  saveBtn.type = "button";
  const cancelBtn = el("button", "", "Cancel") as HTMLButtonElement;
  cancelBtn.type = "button";
  saveRow.append(saveBtn, cancelBtn);
  saveRow.hidden = true;
  detailEl.append(taskBox, editor, saveRow, doc);

  const show = (text: string) => {
    doc.innerHTML = /\.md$/i.test(card.path) ? renderMarkdown(text) : "";
    if (!/\.md$/i.test(card.path)) doc.textContent = text;
    renderTasks(text);
  };
  const renderTasks = (text: string) => {
    taskBox.replaceChildren();
    const lines = text.split("\n");
    const tasks = lines.map((l, i) => ({ l, i })).filter(({ l }) => /^\s*-\s+\[( |x|X)\]\s+/.test(l));
    if (!tasks.length) { taskBox.hidden = true; return; }
    taskBox.hidden = false;
    taskBox.append(el("h3", "", "Tasks"));
    for (const { l, i } of tasks) {
      const m = /^\s*-\s+\[( |x|X)\]\s+(.*)$/.exec(l)!;
      const done = m[1]!.toLowerCase() === "x";
      const row = el("div", "task-row");
      const toggle = el("button", done ? "task-check done" : "task-check", done ? "✓" : "○") as HTMLButtonElement;
      toggle.type = "button";
      toggle.title = done ? "Reopen task" : "Complete task";
      toggle.addEventListener("click", async () => {
        const cur = contents.get(card.path) ?? text;
        const curLines = cur.split("\n");
        curLines[i] = curLines[i]!.replace(/\[( |x|X)\]/, done ? "[ ]" : "[x]");
        const next = curLines.join("\n");
        if (await persistContent(card, next, cur)) void openCard(card);
      });
      const ask = el("button", "", "Ask AI") as HTMLButtonElement;
      ask.type = "button";
      ask.title = "Draft a prompt for the agent to do this task";
      ask.addEventListener("click", () => void draft(`Use bmad-build for this task in ${card.path}:\n- [${done ? "x" : " "}] ${m[2]}\n`, "bmad-agent-dev", card.path));
      row.append(toggle, el("span", done ? "task-text done" : "task-text", m[2]!), ask);
      taskBox.append(row);
    }
  };
  editBtn.addEventListener("click", () => {
    editor.value = contents.get(card.path) ?? "";
    editor.hidden = false; saveRow.hidden = false; doc.hidden = true; taskBox.hidden = true;
    editor.focus();
  });
  cancelBtn.addEventListener("click", () => {
    editor.hidden = true; saveRow.hidden = true; doc.hidden = false; taskBox.hidden = false;
  });
  saveBtn.addEventListener("click", async () => {
    const cur = contents.get(card.path) ?? "";
    if (editor.value !== cur && (await persistContent(card, editor.value, cur))) void openCard(card);
  });

  // Tags editor (manual tags persist in _bmad-output/madchamber-tags.json)
  const tagBox = el("div", "tag-editor");
  const renderTags = () => {
    tagBox.replaceChildren(el("h3", "", "Tags"));
    const row = el("div", "row wrap");
    for (const t of allTags(card)) {
      const chip = el("span", "tag-chip manual", `${t} ×`);
      chip.title = "Remove manual tag (auto tags are derived)";
      chip.addEventListener("click", async () => {
        const cur = manualTags.get(card.path) ?? [];
        manualTags.set(card.path, cur.filter((x) => x !== t));
        await saveTags(); renderTags();
      });
      row.append(chip);
    }
    const input = document.createElement("input");
    input.placeholder = "add tag…";
    input.className = "tag-input";
    const add = el("button", "", "Add tag") as HTMLButtonElement;
    add.type = "button";
    const suggest = el("button", "", "AI suggest tags") as HTMLButtonElement;
    suggest.type = "button";
    const doAdd = async (raw: string) => {
      const t = raw.trim().toLowerCase().replace(/\s+/g, "-");
      if (!t) return;
      const cur = manualTags.get(card.path) ?? [];
      if (!cur.includes(t)) manualTags.set(card.path, [...cur, t]);
      await saveTags(); renderTags();
    };
    add.addEventListener("click", () => void doAdd(input.value));
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") void doAdd(input.value); });
    suggest.addEventListener("click", async () => {
      const content = (contents.get(card.path) ?? "").slice(0, 2500);
      let suggested: string[] = deriveTags(card);
      try {
        const r = await host.generate({ prompt: `BMAD artifact titled "${card.title}":\n${content}\nSuggest up to 4 short lowercase tags (kebab-case), comma-separated, nothing else.`, system: "You suggest short kebab-case tags.", maxOutputTokens: 60 });
        suggested = [...new Set([...suggested, ...r.text.split(",").map((t) => t.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean)])];
      } catch { /* fallback: derived tags */ }
      const cur = manualTags.get(card.path) ?? [];
      manualTags.set(card.path, [...new Set([...cur, ...suggested])]);
      await saveTags(); renderTags();
      void host.toast({ kind: "success", message: `Tags: ${suggested.join(", ")}` });
    });
    row.append(input, add, suggest);
    tagBox.append(row);
    return row;
  };
  detailEl.append(tagBox);
  renderTags();

  if (contents.has(card.path)) show(contents.get(card.path)!);
  else {
    doc.textContent = "Loading…";
    try {
      const { content } = await host.readFile(card.path);
      contents.set(card.path, content);
      show(content);
    } catch {
      doc.textContent = "Could not read this file.";
    }
  }
}

async function saveTags(): Promise<void> {
  if (exampleActive) return;
  const obj: Record<string, string[]> = {};
  for (const [k, v] of manualTags) if (v.length) obj[k] = v;
  try { await host.writeFile("_bmad-output/madchamber-tags.json", JSON.stringify(obj, null, 2)); }
  catch { void host.toast({ kind: "error", message: "Could not save tags file." }); }
}

async function load(): Promise<void> {
  setupEl.textContent = "Scanning BMAD artifacts…";
  const files = await walk(host);
  let hasBmad = false;
  try {
    await host.listDir("_bmad");
    hasBmad = true;
  } catch {
    /* not installed */
  }
  manualTags = new Map();
  try {
    const raw = JSON.parse((await host.readFile("_bmad-output/madchamber-tags.json")).content) as Record<string, string[]>;
    for (const [k, v] of Object.entries(raw)) if (Array.isArray(v)) manualTags.set(k, v.filter((x) => typeof x === "string"));
  } catch { /* no tags file yet */ }
  try {
    const mem = (await host.readFile("_bmad-output/madchamber-memory.md")).content;
    const lines = mem.split("\n").map((l) => l.trim()).filter(Boolean).slice(-8);
    const list = $("#memory-list");
    list.replaceChildren(...lines.map((l) => el("li", "", l.replace(/^[-#*\s]+/, ""))));
    $("#memory").hidden = lines.length === 0;
  } catch { $("#memory").hidden = true; }
  const board = buildBoard(files);
  board.setup.hasBmad ||= hasBmad;
  cards = board.cards;
  contents = new Map(files.map((f) => [f.path, f.content]));
  const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
  void host.setBadge(live > 0 ? live : null).catch(() => {});
  setupEl.textContent = board.setup.hasOutput
    ? `${cards.length} artifacts · ${hasBmad ? "_bmad/ present" : "no _bmad/ found — run BMAD setup below"}`
    : "No BMAD output yet. Install: npx bmad-method install — then use “BMAD setup”.";
  lastHasOutput = board.setup.hasOutput;
  if (!board.setup.hasOutput && cards.length === 0) {
    let dismissed = false;
    try { dismissed = (await host.storage.get("example:dismissed")) === true; } catch { /* storage unavailable */ }
    if (!dismissed) {
      exampleActive = true;
      cards = buildBoard(EXAMPLE_FILES).cards;
      contents = new Map(EXAMPLE_FILES.map((f) => [f.path, f.content]));
      lastHasOutput = true;
      setupEl.textContent = "Example project — packaged dummy data. Clear it below for your real (empty) board.";
      $("#example-banner").hidden = false;
      $("#keypoints").hidden = true;
      renderAgents();
      renderBoard();
      return;
    }
  }
  exampleActive = false;
  $("#example-banner").hidden = true;
  renderAgents();
  if (!board.setup.hasOutput && cards.length === 0) {
    boardEl.replaceChildren(
      el("p", "empty", "No _bmad-output/ or BMAD docs in this project. Use “BMAD setup” above to draft the setup prompt in chat."),
    );
    $("#keypoints").hidden = true;
    return;
  }
  renderBoard();
  void loadKeyPoints();
}

const host = connectHost();
const offReady = host.onReady((ready) => {
  applyHostReady(ready, document.documentElement);
  document.documentElement.dataset.formfactor = ready.device?.formFactor ?? "desktop";
  document.documentElement.classList.add("oc-themed");
  root.style.visibility = "visible";
});
void host.onDirectory(() => void load());
$("#refresh").addEventListener("click", () => void load());
$("#q").addEventListener("input", (e) => {
  query = (e.target as HTMLInputElement).value.toLowerCase();
  renderBoard();
});
const fastLane = WORKFLOWS.find((w) => w.id === "fast-lane")!;
$("#fast").addEventListener("click", () => void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id]!, "Fast Lane build"));
goalEl.addEventListener("keydown", (e) => { if (e.key === "Enter") void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id]!, "Fast Lane build"); });
for (const chip of [...root.querySelectorAll<HTMLButtonElement>("[data-lane]")]) {
  chip.addEventListener("click", () => {
    const lane = chip.dataset.lane!;
    if (lane === "annoyed") { const wf = WORKFLOWS.find((w) => w.id === "annoyed")!; void laneDraft(wf.prompt, WORKFLOW_AGENT[wf.id]!, "Just build it"); }
    else if (lane === "plan") void laneDraft("Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n", "bmad-agent-pm", "Plan first");
    else void laneDraft("Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n", "bmad-agent-dev", "Review after");
  });
}
// Prompt-injection prefs (persisted in host storage)
void (async () => {
  try {
    const stored = await host.storage.get("prefs");
    if (stored && typeof stored === "object" && !Array.isArray(stored)) prefs = { ...prefs, ...(stored as Prefs) };
  } catch { /* defaults */ }
  const g = $<HTMLInputElement>("#pref-goal"), st = $<HTMLInputElement>("#pref-status"), pa = $<HTMLInputElement>("#pref-path"), cu = $<HTMLInputElement>("#pref-custom");
  g.checked = prefs.goal; st.checked = prefs.status; pa.checked = prefs.path; cu.value = prefs.custom;
  const save = () => { prefs = { goal: g.checked, status: st.checked, path: pa.checked, custom: cu.value }; void host.storage.set("prefs", prefs as unknown as never).catch(() => {}); };
  for (const n of [g, st, pa]) n.addEventListener("change", save);
  cu.addEventListener("input", save);
})();
// Pop-out (full page surface) + minimize to glowing ape circle
$("#popout").addEventListener("click", () => void host.openSurface("plugin:madchamber").catch(() => void host.toast({ kind: "error", message: "Pop-out unavailable here — open BMAD from Pages for full-screen." })));
$("#minimize").addEventListener("click", () => { $("#mini").hidden = false; });
$("#mini-btn").addEventListener("click", () => { $("#mini").hidden = true; });
for (const w of WORKFLOWS.filter((w) => w.id !== "fast-lane")) {
  const b = el("button", "", w.label) as HTMLButtonElement;
  b.type = "button";
  b.title = w.skill;
  b.addEventListener("click", () => void draft(w.prompt, WORKFLOW_AGENT[w.id]));
  $("#workflows").append(b);
}
$("#repo").addEventListener("click", () => void host.openUrl(REPO_URL).catch(() => {}));
$("#stars").addEventListener("click", () => void host.openUrl(REPO_URL).catch(() => {}));
void (async () => {
  const countEl = $<HTMLElement>("#stars-count");
  const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));
  let cached: { count?: number; at?: number } | null = null;
  try {
    const raw = await host.storage.get("stars");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) cached = raw as { count?: number; at?: number };
  } catch { /* no cache */ }
  if (cached?.count !== undefined && cached.at !== undefined && Date.now() - cached.at < 3600_000) {
    countEl.textContent = fmt(cached.count);
    return;
  }
  try {
    const res = await fetch("https://api.github.com/repos/pennytir/MadChamber", { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { stargazers_count?: number };
    if (typeof data.stargazers_count === "number") {
      countEl.textContent = fmt(data.stargazers_count);
      void host.storage.set("stars", { count: data.stargazers_count, at: Date.now() } as unknown as never).catch(() => {});
    }
  } catch { /* offline/rate-limited: pill keeps last known or — */ }
})();
$("#bmc").addEventListener("click", () => void host.openUrl(BMC_URL).catch(() => {}));
$("#example-try").addEventListener("click", () => {
  goalEl.value = "Add an example search page";
  const wf = WORKFLOWS.find((w) => w.id === "annoyed")!;
  void draft(wf.prompt, WORKFLOW_AGENT[wf.id]).then(() => { goalEl.value = ""; });
});
$("#example-clear").addEventListener("click", async () => {
  exampleActive = false;
  try { await host.storage.set("example:dismissed", true); } catch { /* storage unavailable */ }
  $("#example-banner").hidden = true;
  $("#keypoints").hidden = true;
  void load();
});
renderAgents();
void load();
window.addEventListener(
  "pagehide",
  () => {
    offReady();
    host.dispose();
  },
  { once: true },
);
