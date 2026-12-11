import { connectHost, type HostClient } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { Marked } from "marked";
import DOMPurify from "dompurify";
import { AVATARS } from "./avatars.js";
import {
  AGE_GROUPS,
  AGENTS,
  EXAMPLE_FILES,
  poolAvatarFor,
  PRONOUN_GROUPS,
  PERSONA_DEFS,
  EMOTIONS,
  SCAN_ROOTS,
  STAGES,
  WORKFLOWS,
  buildBoard,
  deriveTags,
  isBmadPath,
  type BmadFile,
  type Card,
  type PersonaDef,
} from "./model.js";

const VERSION = "1.2.3";
const REPO_URL = "https://github.com/pennytir/MadChamber";
const BMC_URL = "https://buymeacoffee.com/pennydoescode";
const STAR = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>`;
const GLYPH = {
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 3v4h-4"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
  minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34 1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09c.62.29 1.04.9 1.11 1.55a1.7 1.7 0 0 0 1.87.34 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87 1.7 1.7 0 0 0 1.55 1.11H21a2 2 0 1 1 0 4h-.09c-.65.07-1.26.49-1.51 1z"/></svg>`,
};
const CUP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 5.5c0-1 .8-1 .8-2M12 5.5c0-1 .8-1 .8-2"/></svg>`;
const MONKEY = AVATARS.bmad!; // single avatar source: src/avatars.ts (== assets/madchamber.svg)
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
const rootEl: HTMLElement = root;
root.innerHTML = `
<header class="head">
  <span class="brand-monkey">${MONKEY}</span>
  <div class="head-title"><h1>Penny's Mad Chamber</h1><p id="setup" class="muted">Loading…</p></div>
  <div class="head-actions">
    <button id="stars" type="button" class="stars-btn" title="GitHub stars — open repo">${STAR}<span id="stars-count">—</span></button>
    <button id="refresh" type="button" class="icon-btn" title="Refresh">${GLYPH.refresh}</button>
    <button id="popout" type="button" class="icon-btn" title="Pop out mini window">${GLYPH.expand}</button>
    <button id="minimize" type="button" class="icon-btn" title="Minimize to ape circle">${GLYPH.minus}</button>
    <button id="open-settings" type="button" class="icon-btn" title="Prompt settings">${GLYPH.gear}</button>
  </div>
</header>
<section id="keypoints" class="keypoints main-view" hidden>
  <h2>Key points <span id="keypoints-kind" class="muted small"></span></h2>
  <ul id="keypoints-list"></ul>
</section>
<section class="fastlane main-view">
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
</section>
<section id="settings-page" class="page-view" hidden>
  <nav class="crumb"><button type="button" class="linklike crumb-back" data-back>‹ Penny's Mad Chamber</button><span class="muted">/</span><span>Prompt settings</span></nav>
  <div class="prefs">
    <label><input type="checkbox" id="pref-goal" checked /> Include goal text</label>
    <label><input type="checkbox" id="pref-status" /> Include board status</label>
    <label><input type="checkbox" id="pref-path" /> Include file path (detail actions)</label>
    <input id="pref-custom" type="text" placeholder="Always add to prompts… e.g. Conventional Commits, pnpm only" />
  </div>
</section>
<section id="agents-page" class="page-view" hidden>
  <nav class="crumb"><button type="button" class="linklike crumb-back" data-back>‹ Penny's Mad Chamber</button><span class="muted">/</span><span>Agents</span></nav>
  <div class="row wrap">
    <button id="conjure-btn" type="button" class="primary">Conjure agent…</button>
    <span class="muted small">10-question interview in chat, then avatar + agent installed for you.</span>
  </div>
  <div id="persona-list" class="persona-list"></div>
  <form id="persona-add" class="persona-add">
    <h3>Add agent manually</h3>
    <div class="row wrap">
      <input id="add-name" placeholder="Name e.g. Nova" required />
      <select id="add-pronouns"></select>
      <select id="add-age"></select>
      <select id="add-emotion"></select>
      <select id="add-skill"></select>
      <button type="submit" class="primary">Add agent</button>
    </div>
  </form>
</section>
<section id="memory" class="memory main-view" hidden>
  <h2>Project memory</h2>
  <ul id="memory-list"></ul>
</section>
<section class="agents-block main-view" aria-label="BMAD agents">
  <h2>BMAD agents <button type="button" class="linklike" id="open-agents">Customize…</button></h2>
  <div id="agent-row" class="agent-row"></div>
</section>
<label class="search main-view">Search artifacts <input id="q" type="search" placeholder="brief, prd, story…" /></label>
<section id="example-banner" class="example-banner main-view" hidden>
  <p><strong>Example project</strong> — packaged dummy BMAD data so you can see the board. Not your files.</p>
  <div class="row wrap">
    <button id="example-try" type="button" class="primary">Try example prompt</button>
    <button id="example-clear" type="button">Clear Example</button>
  </div>
</section>
<main id="board" class="main-view"></main>
<section id="detail" class="main-view" hidden></section>
<footer class="foot main-view">
  <span class="foot-monkey">${MONKEY}</span>
  <span>MadChamber v${VERSION}</span>
  <button id="bmc" type="button" class="bmc-btn">${CUP}<span>Buy me a coffee</span></button>
  <button id="repo" type="button" class="linklike">github.com/pennytir/MadChamber</button>
</footer>
<button id="mini-btn" type="button" class="mini-circle" title="Restore MadChamber mini window" hidden>
  <span class="mini-bulb" aria-hidden="true">💡</span>
  <span class="mini-zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
  ${MONKEY}
</button>
<div id="miniwin" class="miniwin glass" hidden>
  <div class="miniwin-head" id="miniwin-head">
    <span class="miniwin-ape">${MONKEY}</span><strong>Penny's Mad Chamber</strong><span id="miniwin-status" class="muted small"></span>
    <span class="miniwin-spacer"></span>
    <button type="button" class="expand-pill" id="miniwin-expand" title="Expand back to full panel">‹›</button>
    <button type="button" class="icon-btn miniwin-min" title="Minimize to ape circle">${GLYPH.minus}</button>
    <button type="button" class="icon-btn miniwin-close" title="Close">${GLYPH.x}</button>
  </div>
  <div class="miniwin-body">
    <p id="miniwin-line" class="muted small">Board summary loads in panel.</p>
    <div id="mini-agents" class="mini-agents"></div>
    <div class="row"><input id="mini-goal" placeholder="What do you want to change?" /><button type="button" id="mini-send" class="primary">Send</button></div>
    <div class="row wrap">
      <button type="button" data-mini="annoyed">Just build it</button>
      <button type="button" data-mini="plan">Plan first</button>
      <button type="button" data-mini="review">Review</button>
    </div>
  </div>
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
let personas: PersonaDef[] = PERSONA_DEFS.map((x) => ({ ...x }));
const POOL_SIZES: Record<string, number> = {};
for (let gi = 0; gi < PRONOUN_GROUPS.length; gi++) for (let ai = 0; ai < AGE_GROUPS.length; ai++) POOL_SIZES[`${PRONOUN_GROUPS[gi]!.replace("/", "-")}/${AGE_GROUPS[ai]}`] = gi * 6 + ai < 30 ? 21 : 20;

async function saveAgents(): Promise<void> {
  if (exampleActive) { void host.toast({ kind: "info", message: "Example only — agent changes are not saved." }); return; }
  try {
    await host.writeFile("_bmad-output/madchamber-agents.json", JSON.stringify({ agents: personas }, null, 2));
  } catch { void host.toast({ kind: "error", message: "Could not save agents file." }); }
}

function avatarHtml(persona: PersonaDef): string {
  if (persona.avatar) {
    const initial = (persona.name[0] ?? "?").toUpperCase();
    return `<span class="avatar"><span class="avatar-initial">${initial}</span><img class="avatar-img" src="../${persona.avatar}" alt="" onerror="this.remove()" /></span>`;
  }
  return `<span class="avatar">${AVATARS[persona.skill] ?? MONKEY}</span>`;
}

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

function draftForPersona(persona: PersonaDef): void {
  if (!persona.enabled) {
    void host.toast({ kind: "info", message: `${persona.name} is off — drafting with Penny (chief) instead.` });
    const wf = WORKFLOWS.find((w) => w.id === "fast-lane")!;
    void draft(wf.prompt, "bmad");
    return;
  }
  const wfId = Object.entries(WORKFLOW_AGENT).find(([, sk]) => sk === persona.skill)?.[0];
  const wf = WORKFLOWS.find((w) => w.id === wfId);
  void draft(wf?.prompt ?? `Use the ${persona.skill} skill as ${persona.name} (${persona.role}).\n\n`, persona.skill);
}

let lastActiveAt = Date.now();

function renderAgents(): void {
  const row = $("#agent-row");
  row.replaceChildren();
  const active = activeAgents();
  for (const persona of personas) {
    const chip = document.createElement("button");
    chip.type = "button";
    const isActive = persona.enabled && active.has(persona.skill);
    chip.className = `agent-chip${isActive ? " active" : ""}${persona.enabled ? "" : " disabled"}`;
    chip.title = persona.enabled
      ? `${persona.name} — ${persona.role} (${persona.skill}) · ${persona.pronouns} · click to draft its workflow`
      : `${persona.name} is off — click to draft with the bmad chief instead`;
    chip.innerHTML = avatarHtml(persona);
    chip.append(el("span", "agent-name", persona.name));
    chip.addEventListener("click", () => draftForPersona(persona));
    row.append(chip);
  }
  const anyActive = [...active].some((sk) => personas.some((x) => x.skill === sk && x.enabled));
  const circle = $("#mini-btn");
  circle.classList.toggle("glow", anyActive);
  circle.classList.toggle("thinking", anyActive);
  if (anyActive) { lastActiveAt = Date.now(); circle.classList.remove("sleeping"); }
  const miniRow = $("#mini-agents");
  miniRow.replaceChildren();
  for (const persona of personas) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `mini-agent${persona.enabled && active.has(persona.skill) ? " active" : ""}${persona.enabled ? "" : " disabled"}`;
    b.title = `${persona.name} — ${persona.role}`;
    b.innerHTML = avatarHtml(persona);
    b.addEventListener("click", () => draftForPersona(persona));
    miniRow.append(b);
  }
}

function fingerprint(list: Card[]): string {
  let h = 0;
  const s = list.map((c) => `${c.path}:${c.status}:${c.tasksDone}/${c.tasksTotal}`).join("|");
  for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

function fallbackPoints(): string {
  if (!cards.length) {
    return [
      "No BMAD output in this project yet — the board is empty.",
      "Install the official BMAD packages, run bmad setup, and artifacts land here automatically.",
      "Fastest path: the Set up BMAD… button above drafts the whole chain into chat.",
    ].join("\n");
  }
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
  const key = `keypoints:v2:${fingerprint(cards)}`;
  let text = "";
  let ai = false;
  try {
    const stored = await host.storage.get(key);
    if (typeof stored === "string" && stored.trim()) text = stored;
  } catch { /* storage unavailable */ }
  if (!text && (exampleActive || cards.length === 0)) text = fallbackPoints();
  if (!text) {
    const summary = cards.map((c) => {
      const first = (contents.get(c.path) ?? "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
      return `${c.stage}/${c.kind} ${c.title} (${c.status}, tasks ${c.tasksDone}/${c.tasksTotal}) — ${first.slice(0, 120)}`;
    }).join("\n").slice(0, 3000);
    try {
      const r = await host.generate({
        prompt: `BMAD board state:\n${summary}\n\nWrite exactly 3 short key-point lines about where this project stands and what happens next. Plain text lines only, no headings.`,
        system: "You summarize BMAD Method project board state in 3 short factual lines.",
        maxOutputTokens: 180,
      });
      text = r.text.trim();
      ai = true;
      if (/was provided|cannot be determined|no board state/i.test(text)) { text = fallbackPoints(); ai = false; }
    } catch {
      text = fallbackPoints();
    }
    void host.storage.set(key, text).catch(() => {});
  }
  const points = text.split("\n").map((l) => l.replace(/^[-•\s]+/, "").trim()).filter(Boolean).slice(0, 5);
  listEl.replaceChildren(
    ...points.map((l, i) => el("li", i === 0 ? "kp-headline" : "", l)),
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
      if (card.tasksTotal > 0) {
        btn.append(el("span", "muted small", `${card.tasksDone}/${card.tasksTotal} tasks`));
        const bar = el("span", "progress");
        const fill = el("span", "progress-fill");
        fill.style.width = `${Math.round((card.tasksDone / card.tasksTotal) * 100)}%`;
        bar.append(fill);
        btn.append(bar);
      }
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

let popoverMode = false;
let popoversSupported = false;
let activePopoverId: string | null = null;

function renderPopover(data: { line?: string }): void {
  rootEl.innerHTML = `
  <div class="pop-card">
    <div class="miniwin-head">
      <span class="miniwin-ape">${MONKEY}</span><strong>Penny's Mad Chamber</strong>
      <span class="miniwin-spacer"></span>
      <button type="button" class="icon-btn" id="pop-close" title="Close">${GLYPH.x}</button>
    </div>
    <div class="miniwin-body">
      <p class="muted small">${data.line ?? "Board summary unavailable."}</p>
      <div class="mini-agents"></div>
      <div class="row"><input id="pop-goal" placeholder="What do you want to change?" /><button type="button" id="pop-send" class="primary">Send</button></div>
      <div class="row wrap">
        <button type="button" data-pop="annoyed">Just build it</button>
        <button type="button" data-pop="plan">Plan first</button>
        <button type="button" data-pop="review">Review</button>
      </div>
    </div>
  </div>`;
  const row = rootEl.querySelector<HTMLElement>(".mini-agents")!;
  for (const persona of personas) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `mini-agent${persona.enabled ? "" : " disabled"}`;
    b.title = `${persona.name} — ${persona.role}`;
    b.innerHTML = avatarHtml(persona);
    b.addEventListener("click", () => draftForPersona(persona));
    row.append(b);
  }
  const send = (workflowId: string) => {
    const goal = rootEl.querySelector<HTMLInputElement>("#pop-goal")?.value.trim() ?? "";
    let prompt = WORKFLOWS.find((w) => w.id === workflowId)?.prompt ?? "";
    let skill = WORKFLOW_AGENT[workflowId] ?? "bmad-agent-dev";
    if (workflowId === "plan") { prompt = "Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n"; skill = "bmad-agent-pm"; }
    if (workflowId === "review") prompt = "Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n";
    const prevGoal = goalEl.value;
    goalEl.value = goal;
    void draft(prompt + goal, skill).then(() => { goalEl.value = prevGoal; });
  };
  rootEl.querySelector("#pop-send")!.addEventListener("click", () => send("fast-lane"));
  rootEl.querySelector<HTMLInputElement>("#pop-goal")!.addEventListener("keydown", (e) => { if (e.key === "Enter") send("fast-lane"); });
  for (const b of [...rootEl.querySelectorAll<HTMLButtonElement>("[data-pop]")]) b.addEventListener("click", () => send(b.dataset.pop!));
  rootEl.querySelector("#pop-close")!.addEventListener("click", () => void host.close().catch(() => {}));
}

async function load(): Promise<void> {
  if (popoverMode) return;
  setupEl.textContent = "Scanning BMAD artifacts…";
  const files = await walk(host);
  let hasBmad = false;
  try {
    await host.listDir("_bmad");
    hasBmad = true;
  } catch {
    /* not installed */
  }
  personas = PERSONA_DEFS.map((x) => ({ ...x }));
  try {
    const rawAgents = JSON.parse((await host.readFile("_bmad-output/madchamber-agents.json")).content) as { agents?: PersonaDef[] };
    if (Array.isArray(rawAgents.agents)) {
      for (const entry of rawAgents.agents) {
        if (!entry || typeof entry.id !== "string") continue;
        const idx = personas.findIndex((x) => x.id === entry.id);
        if (idx >= 0) personas[idx] = { ...personas[idx]!, ...entry };
        else personas.push({ ...entry, enabled: entry.enabled !== false, custom: true });
      }
    }
  } catch { /* built-in personas only */ }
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
      renderAgents();
      renderBoard();
      void loadKeyPoints();
      return;
    }
  }
  exampleActive = false;
  $("#example-banner").hidden = true;
  renderAgents();
  if (!board.setup.hasOutput && cards.length === 0) {
    const emptyBox = el("div", "empty-box");
    emptyBox.append(el("p", "empty", "No _bmad-output/ or BMAD docs in this project. Use “Set up BMAD…” above to draft the setup prompt in chat."));
    const showExample = el("button", "", "Show example") as HTMLButtonElement;
    showExample.type = "button";
    showExample.addEventListener("click", async () => {
      try { await host.storage.set("example:dismissed", false); } catch { /* ignore */ }
      void load();
    });
    emptyBox.append(showExample);
    boardEl.replaceChildren(emptyBox);
    void loadKeyPoints();
    return;
  }
  renderBoard();
  void loadKeyPoints();
}

const host = connectHost();
const offReady = host.onReady((ready) => {
  applyHostReady(ready, document.documentElement);
  document.documentElement.dataset.formfactor = ready.device?.formFactor ?? "desktop";
  popoversSupported = ready.features?.popovers === true;
  if (ready.surface === "popover" && !popoverMode) {
    popoverMode = true;
    document.documentElement.classList.add("oc-themed");
    renderPopover({ line: ready.popover?.data && typeof ready.popover.data === "object" && "line" in ready.popover.data ? String((ready.popover.data as { line?: unknown }).line ?? "") : undefined });
    rootEl.style.visibility = "visible";
    return;
  }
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
// Breadcrumb pages (settings / agents) via root dataset.page
function showPage(page: string): void {
  rootEl.dataset.page = page;
  $("#settings-page").hidden = page !== "settings";
  $("#agents-page").hidden = page !== "agents";
  if (!page) renderBoard();
  else { detailEl.hidden = true; boardEl.hidden = true; }
}
$("#open-settings").addEventListener("click", () => showPage("settings"));
$("#open-agents").addEventListener("click", () => { renderPersonas(); showPage("agents"); });
for (const b of [...root.querySelectorAll<HTMLButtonElement>("[data-back]")]) b.addEventListener("click", () => showPage(""));
$("#conjure-btn").addEventListener("click", () => void draft("Use the conjure skill: interview me with the native question tool (10 questions), then insert my agent into _bmad-output/madchamber-agents.json, assign a pooled avatar, and call madchamber_install_agent.\n\n", "bmad"));

// Mini window: bottom-right docked card, draggable, minimize to glowing ape circle, close to exit
const miniwin = $<HTMLElement>("#miniwin");
const miniCircle = $<HTMLButtonElement>("#mini-btn");
function syncMiniLine(): void {
  const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
  $("#miniwin-line").textContent = exampleActive ? "Example board — clear it in the main panel for your real board." : `${cards.length} artifacts · ${live} in flight`;
  $("#miniwin-status").textContent = exampleActive ? "example" : "";
}
function openMini(): void { miniwin.hidden = false; miniCircle.hidden = true; rootEl.classList.add("panel-collapsed"); syncMiniLine(); }
function toCircle(): void { miniwin.hidden = true; miniCircle.hidden = false; syncMiniLine(); }
function closeMini(): void { miniwin.hidden = true; miniCircle.hidden = true; rootEl.classList.remove("panel-collapsed"); }
$("#miniwin-expand").addEventListener("click", closeMini);
setInterval(() => {
  if (!miniCircle.classList.contains("thinking") && Date.now() - lastActiveAt > 60000) {
    miniCircle.classList.add("sleeping");
    setTimeout(() => miniCircle.classList.remove("sleeping"), 6500);
  }
}, 5000);
$("#popout").addEventListener("click", async () => {
  if (rootEl.classList.contains("panel-collapsed") && activePopoverId) {
    await host.closePopover(activePopoverId).catch(() => {});
    activePopoverId = null;
    rootEl.classList.remove("panel-collapsed");
    return;
  }
  if (popoversSupported) {
    const btn = $<HTMLElement>("#popout");
    const r = btn.getBoundingClientRect();
    const id = `madchamber-pop-${Date.now()}`;
    const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
    try {
      await host.openPopover({
        id,
        anchor: { x: r.x, y: r.y, width: r.width, height: r.height },
        width: 360, height: 330, side: "left", focus: true,
        data: { line: exampleActive ? "Example board — clear it in the main panel for your real board." : `${cards.length} artifacts · ${live} in flight` },
      });
      activePopoverId = id;
      rootEl.classList.add("panel-collapsed");
      return;
    } catch { activePopoverId = null; }
  }
  openMini();
});
void host.onPopoverClosed(() => {
  activePopoverId = null;
  if (rootEl.classList.contains("panel-collapsed")) rootEl.classList.remove("panel-collapsed");
});
$("#minimize").addEventListener("click", toCircle);
miniCircle.addEventListener("click", openMini);
$(".miniwin-min").addEventListener("click", toCircle);
$(".miniwin-close").addEventListener("click", closeMini);
const miniHead = $<HTMLElement>("#miniwin-head");
miniHead.addEventListener("pointerdown", (e) => {
  if ((e.target as HTMLElement).closest("button")) return;
  const rect = miniwin.getBoundingClientRect();
  const dx = e.clientX - rect.left, dy = e.clientY - rect.top;
  miniHead.setPointerCapture(e.pointerId);
  const move = (ev: PointerEvent) => {
    const x = Math.min(Math.max(8, ev.clientX - dx), window.innerWidth - 90);
    const y = Math.min(Math.max(8, ev.clientY - dy), window.innerHeight - 70);
    miniwin.style.left = `${x}px`; miniwin.style.top = `${y}px`; miniwin.style.right = "auto"; miniwin.style.bottom = "auto";
  };
  const up = () => { miniHead.removeEventListener("pointermove", move); miniHead.removeEventListener("pointerup", up); };
  miniHead.addEventListener("pointermove", move);
  miniHead.addEventListener("pointerup", up);
});
function miniSendWorkflow(id: string): void {
  const miniGoal = $<HTMLInputElement>("#mini-goal").value.trim();
  goalEl.value = miniGoal;
  if (id === "annoyed") { const wf = WORKFLOWS.find((w) => w.id === "annoyed")!; void laneDraft(wf.prompt, WORKFLOW_AGENT[wf.id]!, "Just build it"); }
  else if (id === "plan") void laneDraft("Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n", "bmad-agent-pm", "Plan first");
  else if (id === "review") void laneDraft("Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n", "bmad-agent-dev", "Review");
  else void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id]!, "Fast Lane build");
}
$("#mini-send").addEventListener("click", () => miniSendWorkflow("fast"));
$<HTMLInputElement>("#mini-goal").addEventListener("keydown", (e) => { if (e.key === "Enter") miniSendWorkflow("fast"); });
for (const b of [...root.querySelectorAll<HTMLButtonElement>("[data-mini]")]) b.addEventListener("click", () => miniSendWorkflow(b.dataset.mini!));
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
  const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",").replace(/,0$/, "")}k` : String(n));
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
function selectOptions(values: readonly string[], current: string): string {
  return values.map((v) => `<option ${v === current ? "selected" : ""}>${v}</option>`).join("");
}
function renderPersonas(): void {
  const list = $("#persona-list");
  list.replaceChildren();
  for (const persona of personas) {
    const card = el("div", `persona-card${persona.enabled ? "" : " disabled"}`);
    const top = el("div", "row wrap");
    top.innerHTML = avatarHtml(persona);
    top.append(el("strong", "", persona.name));
    const on = document.createElement("label");
    on.className = "persona-on";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = persona.enabled;
    on.append(cb, el("span", "", persona.enabled ? "On" : "Off"));
    cb.addEventListener("change", async () => {
      persona.enabled = cb.checked;
      await saveAgents(); renderAgents(); renderPersonas();
      void host.toast({ kind: "info", message: `${persona.name} ${persona.enabled ? "enabled" : "disabled — swarm steps for this agent will be skipped"}.` });
    });
    top.append(on);
    const reroll = el("button", "", "Reroll avatar") as HTMLButtonElement;
    reroll.type = "button";
    reroll.addEventListener("click", async () => {
      const dir = persona.pronouns.replace("/", "-");
      const n = POOL_SIZES[`${dir}/${persona.ageGroup}`] ?? 7;
      persona.avatar = `assets/avatars/pool/${dir}/${persona.ageGroup}-${String(Math.floor(Math.random() * n) + 1).padStart(3, "0")}.svg`;
      await saveAgents(); renderAgents(); renderPersonas();
    });
    top.append(reroll);
    if (persona.custom) {
      const del = el("button", "", "Remove") as HTMLButtonElement;
      del.type = "button";
      del.addEventListener("click", async () => {
        personas = personas.filter((x) => x.id !== persona.id);
        await saveAgents(); renderAgents(); renderPersonas();
      });
      top.append(del);
    }
    const fields = el("div", "row wrap persona-fields");
    const nameIn = document.createElement("input"); nameIn.value = persona.name; nameIn.placeholder = "Name";
    const bioIn = document.createElement("input"); bioIn.value = persona.bio; bioIn.placeholder = "Bio";
    const pronSel = document.createElement("select"); pronSel.innerHTML = selectOptions(PRONOUN_GROUPS, persona.pronouns);
    const ageSel = document.createElement("select"); ageSel.innerHTML = selectOptions(AGE_GROUPS, persona.ageGroup);
    const emoSel = document.createElement("select"); emoSel.innerHTML = selectOptions(EMOTIONS, persona.emotion);
    const colorIn = document.createElement("input"); colorIn.type = "color"; colorIn.value = persona.color; colorIn.title = "Avatar color";
    const apply = async () => {
      persona.name = nameIn.value.trim() || persona.name;
      persona.bio = bioIn.value;
      persona.pronouns = pronSel.value; persona.ageGroup = ageSel.value; persona.emotion = emoSel.value; persona.color = colorIn.value;
      persona.avatar = poolAvatarFor(persona.id, persona.pronouns, persona.ageGroup, POOL_SIZES);
      await saveAgents(); renderAgents();
    };
    for (const n of [nameIn, bioIn]) n.addEventListener("change", () => void apply());
    for (const n of [pronSel, ageSel, emoSel]) n.addEventListener("change", () => void apply());
    colorIn.addEventListener("change", () => void apply());
    fields.append(nameIn, pronSel, ageSel, emoSel, colorIn, bioIn);
    card.append(top, fields);
    list.append(card);
  }
}
{
  const pron = $<HTMLSelectElement>("#add-pronouns");
  const age = $<HTMLSelectElement>("#add-age");
  const emo = $<HTMLSelectElement>("#add-emotion");
  const skills = [...new Set(WORKFLOWS.map((w) => w.skill))].sort();
  const skillSel = $<HTMLSelectElement>("#add-skill");
  skillSel.innerHTML = skills.map((x) => `<option>${x}</option>`).join("");
  pron.innerHTML = selectOptions(PRONOUN_GROUPS, "they/them");
  age.innerHTML = selectOptions(AGE_GROUPS, "adult");
  emo.innerHTML = selectOptions(EMOTIONS, "calm");
  $<HTMLFormElement>("#persona-add").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $<HTMLInputElement>("#add-name").value.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!id || personas.some((x) => x.id === id)) { void host.toast({ kind: "error", message: "Name taken or invalid — pick another." }); return; }
    const persona: PersonaDef = {
      id, name, role: "Custom advisor", skill: skillSel.value, pronouns: pron.value, ageGroup: age.value,
      emotion: emo.value, bio: "", color: "#8B5CF6", enabled: true,
      avatar: poolAvatarFor(id, pron.value, age.value, POOL_SIZES), custom: true,
    };
    personas.push(persona);
    await saveAgents(); renderAgents(); renderPersonas();
    ($<HTMLInputElement>("#add-name")).value = "";
    void host.toast({ kind: "success", message: `${name} conjured into the roster (avatar assigned from pool).` });
  });
}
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
