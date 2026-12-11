import { connectHost } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { AVATARS } from "./avatars.js";
import { PERSONA_DEFS, WORKFLOWS, type PersonaDef } from "./model.js";

const root = document.querySelector<HTMLElement>("#root");
if (!root) throw new Error("Status root is missing");
const rootEl: HTMLElement = root;

const MASCOT = AVATARS.bmad ?? "";
const WORKFLOW_AGENT: Record<string, string> = { annoyed: "bmad-agent-dev", "fast-lane": "bmad-agent-dev" };

let personas: PersonaDef[] = PERSONA_DEFS.map((x) => ({ ...x }));
let exampleActive = false;
let cardCount = 0;

function avatarHtml(persona: PersonaDef): string {
  return `<span class="avatar">${AVATARS[persona.skill] ?? MASCOT}</span>`;
}

function render(): void {
  rootEl.innerHTML = `
    <div class="head"><span class="brand">${MASCOT}</span><strong>Penny's Mad Chamber</strong></div>
    <p class="muted" id="status-line">${exampleActive ? "Example board" : `${cardCount} artifacts`}</p>
    <div class="agents" id="agents"></div>
    <div class="row"><input id="goal" placeholder="What do you want to change?" /><button type="button" id="send" class="primary">Send</button></div>
    <div class="row">
      <button type="button" data-wf="annoyed">Just build it</button>
      <button type="button" data-wf="plan">Plan first</button>
      <button type="button" data-wf="review">Review</button>
    </div>`;
  const row = rootEl.querySelector<HTMLElement>("#agents")!;
  for (const persona of personas) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = persona.enabled ? "" : "disabled";
    b.title = `${persona.name} — ${persona.role}`;
    b.innerHTML = avatarHtml(persona);
    b.addEventListener("click", () => void draftFor(persona));
    row.append(b);
  }
  const send = (workflowId: string) => {
    const goal = rootEl.querySelector<HTMLInputElement>("#goal")?.value.trim() ?? "";
    let prompt = "";
    let skill = "bmad-agent-dev";
    if (workflowId === "plan") { prompt = "Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n"; skill = "bmad-agent-pm"; }
    else if (workflowId === "review") prompt = "Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n";
    else prompt = WORKFLOWS.find((w) => w.id === workflowId)?.prompt ?? WORKFLOWS[0]!.prompt;
    void host.compose({ text: prompt + goal, mode: "append" })
      .then(() => host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." }))
      .catch(() => host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." }));
  };
  rootEl.querySelector("#send")!.addEventListener("click", () => send("fast-lane"));
  rootEl.querySelector<HTMLInputElement>("#goal")!.addEventListener("keydown", (e) => { if (e.key === "Enter") send("fast-lane"); });
  for (const b of [...rootEl.querySelectorAll<HTMLButtonElement>("[data-wf]")]) b.addEventListener("click", () => send(b.dataset.wf!));
}

async function draftFor(persona: PersonaDef): Promise<void> {
  if (!persona.enabled) { await host.toast({ kind: "info", message: `${persona.name} is off — drafting with Penny (chief) instead.` }); }
  const wf = WORKFLOWS.find((w) => w.skill === persona.skill);
  const prompt = wf?.prompt ?? `Use the ${persona.skill} skill as ${persona.name} (${persona.role}).\n\n`;
  const goal = rootEl.querySelector<HTMLInputElement>("#goal")?.value.trim() ?? "";
  await host.compose({ text: prompt + goal, mode: "append" })
    .then(() => host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." }))
    .catch(() => host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." }));
}

async function refresh(): Promise<void> {
  try {
    const raw = JSON.parse((await host.readFile("_bmad-output/madchamber-agents.json")).content) as { agents?: PersonaDef[] };
    if (Array.isArray(raw.agents)) {
      personas = PERSONA_DEFS.map((x) => ({ ...x }));
      for (const entry of raw.agents) {
        if (!entry || typeof entry.id !== "string") continue;
        const idx = personas.findIndex((x) => x.id === entry.id);
        if (idx >= 0) personas[idx] = { ...personas[idx]!, ...entry };
        else personas.push({ ...entry, enabled: entry.enabled !== false });
      }
    }
  } catch { personas = PERSONA_DEFS.map((x) => ({ ...x })); }
  let count = 0;
  try {
    const entries = (await host.listDir("_bmad-output")).entries;
    count = entries.filter((e) => e.kind === "file" || e.kind === "directory").length;
  } catch { count = 0; }
  cardCount = count;
  exampleActive = false;
  render();
  void host.setHeight(Math.min(320, 150 + Math.ceil(personas.length / 8) * 36)).catch(() => {});
}

const host = connectHost();
host.onReady((ready) => {
  applyHostReady(ready, document.documentElement);
  document.documentElement.classList.add("oc-themed");
  rootEl.style.visibility = "visible";
});
void host.onDirectory(() => void refresh());
void refresh();
