import { connectHost, type HostClient } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { Marked } from "marked";
import DOMPurify from "dompurify";
import {
  AGENTS,
  EXAMPLE_FILES,
  SCAN_ROOTS,
  STAGES,
  WORKFLOWS,
  buildBoard,
  isBmadPath,
  type BmadFile,
  type Card,
} from "./model.js";

const VERSION = "0.9.3";
const REPO_URL = "https://github.com/pennytir/MadChamber";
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
  <button id="refresh" type="button">Refresh</button>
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
  <button id="repo" type="button" class="linklike">github.com/pennytir/MadChamber</button>
</footer>`;
const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
const boardEl = $<HTMLElement>("#board");
const detailEl = $<HTMLElement>("#detail");
const setupEl = $<HTMLElement>("#setup");
const goalEl = $<HTMLInputElement>("#goal");

let cards: Card[] = [];
let contents = new Map<string, string>();
let query = "";
let exampleActive = false;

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

async function draft(prompt: string, agentSkill?: string): Promise<void> {
  if (agentSkill) {
    lastAgentSkill = agentSkill;
    renderAgents();
  }
  const goal = goalEl.value.trim();
  try {
    await host.compose({ text: prompt + goal, mode: "append" });
    await host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." });
  } catch {
    await host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." });
  }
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
    chip.innerHTML = `<span class="avatar">${lineIcon(AGENT_FACES[a.skill] ?? AGENT_FACES.bmad!)}</span>`;
    chip.append(el("span", "agent-name", a.name));
    const wfId = Object.entries(WORKFLOW_AGENT).find(([, s]) => s === a.skill)?.[0];
    const wf = WORKFLOWS.find((w) => w.id === wfId);
    chip.addEventListener("click", () => void draft(wf?.prompt ?? "", a.skill));
    row.append(chip);
  }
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

function renderBoard(): void {
  boardEl.replaceChildren();
  detailEl.hidden = true;
  boardEl.hidden = false;
  for (const stage of STAGES) {
    const list = cards.filter(
      (c) => c.stage === stage.id && c.title.toLowerCase().includes(query),
    );
    const sec = el("section", "stage");
    const h = el("h2", "", `${stage.label} `);
    h.append(el("span", "muted small", `· ${stage.hint} (${list.length})`));
    sec.append(h);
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
      btn.append(el("span", "muted small path", card.path));
      btn.addEventListener("click", () => void openCard(card));
      sec.append(btn);
    }
    boardEl.append(sec);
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
    b.addEventListener("click", () => void draft(`${w.prompt}${card.path}`, WORKFLOW_AGENT[w.id]));
    actions.append(b);
  }
  detailEl.append(actions);
  const doc = el("div", "doc");
  detailEl.append(doc);
  const show = (text: string) => {
    doc.innerHTML = /\.md$/i.test(card.path) ? renderMarkdown(text) : "";
    if (!/\.md$/i.test(card.path)) doc.textContent = text;
  };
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
$("#fast").addEventListener("click", () => void draft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id]));
for (const w of WORKFLOWS.filter((w) => w.id !== "fast-lane")) {
  const b = el("button", "", w.label) as HTMLButtonElement;
  b.type = "button";
  b.title = w.skill;
  b.addEventListener("click", () => void draft(w.prompt, WORKFLOW_AGENT[w.id]));
  $("#workflows").append(b);
}
$("#repo").addEventListener("click", () => void host.openUrl(REPO_URL).catch(() => {}));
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
