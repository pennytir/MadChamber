import { connectHost, type HostClient } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { Marked } from "marked";
import DOMPurify from "dompurify";
import {
  AGENTS,
  SCAN_ROOTS,
  STAGES,
  WORKFLOWS,
  buildBoard,
  isBmadPath,
  type BmadFile,
  type Card,
} from "./model.js";

const root = document.querySelector<HTMLElement>("#root");
if (!root) throw new Error("Panel root is missing");
root.innerHTML = `
<header class="head">
  <div><h1>BMAD Method</h1><p id="setup" class="muted">Loading…</p></div>
  <button id="refresh" type="button">Refresh</button>
</header>
<section class="fastlane">
  <label for="goal">What do you want to change?</label>
  <div class="row"><input id="goal" placeholder="e.g. Add password reset flow" />
  <button id="fast" type="button" class="primary">Fast Lane build</button></div>
  <div id="workflows" class="row wrap"></div>
</section>
<details class="agents"><summary>BMAD agents</summary><ul id="agent-list"></ul></details>
<label class="search">Search artifacts <input id="q" type="search" placeholder="brief, prd, story…" /></label>
<main id="board"></main>
<section id="detail" hidden></section>`;
const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
const boardEl = $<HTMLElement>("#board");
const detailEl = $<HTMLElement>("#detail");
const setupEl = $<HTMLElement>("#setup");
const goalEl = $<HTMLInputElement>("#goal");

let cards: Card[] = [];
let contents = new Map<string, string>();
let query = "";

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

async function draft(prompt: string): Promise<void> {
  const goal = goalEl.value.trim();
  try {
    await host.compose({ text: prompt + (goal ? goal : "(describe the change)"), mode: "append" });
    await host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." });
  } catch {
    await host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." });
  }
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
    b.addEventListener("click", () => void draft(`${w.prompt}${card.path}`));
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
  if (!board.setup.hasOutput && cards.length === 0) {
    boardEl.replaceChildren(
      el("p", "empty", "No _bmad-output/ or BMAD docs in this project. Use “BMAD setup” above to draft the setup prompt in chat."),
    );
    return;
  }
  renderBoard();
}

const host = connectHost();
const offReady = host.onReady((ready) => {
  applyHostReady(ready, document.documentElement);
  document.documentElement.classList.add("oc-themed");
  root.style.visibility = "visible";
});
void host.onDirectory(() => void load());
$("#refresh").addEventListener("click", () => void load());
$("#q").addEventListener("input", (e) => {
  query = (e.target as HTMLInputElement).value.toLowerCase();
  renderBoard();
});
$("#fast").addEventListener("click", () => void draft(WORKFLOWS[0]!.prompt));
for (const w of WORKFLOWS.slice(1)) {
  const b = el("button", "", w.label) as HTMLButtonElement;
  b.type = "button";
  b.title = w.skill;
  b.addEventListener("click", () => void draft(w.prompt));
  $("#workflows").append(b);
}
for (const a of AGENTS) {
  const li = el("li", "");
  li.append(el("strong", "", `${a.name} — `), el("span", "", a.role), el("span", "muted small", ` (${a.skill})`));
  $("#agent-list").append(li);
}
void load();
window.addEventListener(
  "pagehide",
  () => {
    offReady();
    host.dispose();
  },
  { once: true },
);
