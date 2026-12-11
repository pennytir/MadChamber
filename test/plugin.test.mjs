import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const plugin = (await import("../plugin/index.js")).default;

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), "madchamber-plugin-"));
  await mkdir(join(dir, "_bmad-output/planning-artifacts"), { recursive: true });
  await mkdir(join(dir, "_bmad-output/implementation-artifacts"), { recursive: true });
  await mkdir(join(dir, "_bmad/custom"), { recursive: true });
  await writeFile(join(dir, "_bmad-output/planning-artifacts/prd-demo.md"), "# Demo PRD\n\n- [ ] a\n");
  await writeFile(join(dir, "_bmad-output/implementation-artifacts/sprint-status.yaml"), "development_status:\n  1-1-login: done\n  1-2-search: in-progress\n");
  await writeFile(join(dir, "_bmad-output/implementation-artifacts/1-2-search.md"), "# Search\n\n- [x] a\n- [ ] b\n");
  return dir;
}

function registered() {
  const added = [];
  plugin.setup({ tool: { transform: (fn) => fn({ add: (t) => added.push(t) }) } });
  return added;
}

test("plugin registers status, autonomous run, file-issue, and install-agent tools", () => {
  assert.equal(plugin.id, "madchamber");
  const names = registered().map((t) => t.name).sort();
  assert.deepEqual(names, ["madchamber_file_issue", "madchamber_install_agent", "madchamber_install_bmad", "madchamber_run", "madchamber_search", "madchamber_status", "madchamber_update_bmad"]);
});

test("setup installs a picker-visible global madchamber agent (mode: all) with routing", async () => {
  const dir = await mkdtemp(join(tmpdir(), "madchamber-agents-"));
  const skillsDir = await mkdtemp(join(tmpdir(), "madchamber-skills-"));
  const prevAgents = process.env.MADCHAMBER_AGENTS_DIR;
  const prevSkills = process.env.MADCHAMBER_SKILLS_DIR;
  process.env.MADCHAMBER_AGENTS_DIR = dir;
  process.env.MADCHAMBER_SKILLS_DIR = skillsDir;
  try {
    await plugin.setup({ tool: { transform: () => {} } });
    const md = await readFile(join(dir, "madchamber.md"), "utf8");
    assert.match(md, /^---\nname: madchamber\n/);
    assert.match(md, /mode: all/);
    assert.match(md, /icon: "🐵"/);
    for (const s of ["madchamber-autonomous", "annoyed", "madchamber-fast-lane", "madchamber-analyze", "madchamber-plan", "madchamber-design", "madchamber-stories", "madchamber-build", "madchamber-review", "madchamber-file-issue", "madchamber_run", "madchamber_status"])
      assert.ok(md.includes(s), s);
    // Packaged skills mirrored into global skills dir ($ menu source).
    for (const id of ["mary", "john", "sally", "winston", "sofia", "amelia"]) {
      const persona = await readFile(join(dir, `${id}.md`), "utf8");
      assert.match(persona, new RegExp(`^---\\nname: ${id}\\n`), id);
      assert.match(persona, /mode: all/, id);
      assert.match(persona, /color: "#[0-9A-F]{6}"/, id);
    }
    const skill = await readFile(join(skillsDir, "madchamber-autonomous", "SKILL.md"), "utf8");
    assert.match(skill, /name: madchamber-autonomous/);
    const tool = registered().find((t) => t.name === "madchamber_install_agent");
    const { content } = await tool.execute({}, {});
    assert.match(content, /madchamber\.md/);
    assert.match(content, /skills installed \(12\)/);
  } finally {
    if (prevAgents === undefined) delete process.env.MADCHAMBER_AGENTS_DIR;
    else process.env.MADCHAMBER_AGENTS_DIR = prevAgents;
    if (prevSkills === undefined) delete process.env.MADCHAMBER_SKILLS_DIR;
    else process.env.MADCHAMBER_SKILLS_DIR = prevSkills;
  }
});

test("madchamber_status scans fixture board with stages and sprint status", async () => {
  const dir = await fixture();
  const tool = registered().find((t) => t.name === "madchamber_status");
  const { content } = await tool.execute({ directory: dir }, {});
  assert.match(content, /planning \(1\)/);
  assert.match(content, /1-2-search\.md \[story · in-progress\] tasks 1\/2/);
  assert.match(content, /_bmad\/ present/);
});

test("madchamber_run prompts mode writes swarm fan-out prompts, fast lane has 2 groups", async () => {
  const dir = await fixture();
  const tool = registered().find((t) => t.name === "madchamber_run");
  const { content } = await tool.execute({ goal: "fix typo in readme", lane: "fast", mode: "prompts", directory: dir }, {});
  assert.match(content, /lane=fast · mode=prompts/);
  assert.match(content, /\[build\]/);
  assert.match(content, /\[review\]/);
  assert.match(content, /summary\.txt|run folder/);
  const runs = await readFile(join(dir, content.match(/run folder: (\S+)/)[1], "summary.txt"), "utf8");
  assert.match(runs, /madchamber_run|MadChamber autonomous run/);
});

test("madchamber_run full lane fans out analyze+recon in parallel group", async () => {
  const dir = await fixture();
  const tool = registered().find((t) => t.name === "madchamber_run");
  const { content } = await tool.execute({ goal: "Build a billing platform with subscriptions, invoicing, and dunning", lane: "full", mode: "prompts", directory: dir }, {});
  for (const id of ["analyze", "recon", "plan", "ux", "architecture", "stories", "build", "review"])
    assert.match(content, new RegExp(`\\[${id}\\]`), id);
});

test("madchamber_file_issue dry run composes template body without gh", async () => {
  const tool = registered().find((t) => t.name === "madchamber_file_issue");
  const { content } = await tool.execute({ title: "Card missing", kind: "bug", summary: "PRD card absent", reproduce: "open board", dryRun: true }, {});
  assert.match(content, /gh issue create --repo pennytir\/MadChamber/);
  assert.match(content, /## Steps to reproduce/);
  assert.match(content, /open board/);
});

test("madchamber_install_bmad dry run previews official installer command", async () => {
  const tool = registered().find((t) => t.name === "madchamber_install_bmad");
  const { content } = await tool.execute({ directory: "/tmp", dryRun: true }, {});
  assert.match(content, /npx -y bmad-method install -m method -t opencode -y/);
  assert.match(content, /prereqs:/);
});

test("madchamber_update_bmad dry run previews update command", async () => {
  const tool = registered().find((t) => t.name === "madchamber_update_bmad");
  const { content } = await tool.execute({ directory: "/tmp", dryRun: true }, {});
  assert.match(content, /bmad-method update -m method -t opencode -y/);
});

test("madchamber_search ranks content matches with snippets (local RAG-lite)", async () => {
  const dir = await fixture();
  const tool = registered().find((t) => t.name === "madchamber_search");
  const { content } = await tool.execute({ directory: dir, query: "search" }, {});
  assert.match(content, /1-2-search\.md \(score/);
  assert.match(content, /L\d+: # Search|Index/);
});

test("custom agents from project file install with demographics; disabled hides", async () => {
  const dir = await fixture();
  await writeFile(join(dir, "_bmad-output/madchamber-agents.json"), JSON.stringify({ agents: [
    { id: "amelia", enabled: false },
    { id: "zeta", name: "Zeta", role: "Custom advisor", skill: "madchamber-build", pronouns: "ze/zir", ageGroup: "teen", emotion: "playful", bio: "Chaos gremlin.", color: "#123456", enabled: true },
  ] }));
  const agentsDir = await mkdtemp(join(tmpdir(), "madchamber-agents2-"));
  const prev = process.env.MADCHAMBER_AGENTS_DIR;
  process.env.MADCHAMBER_AGENTS_DIR = agentsDir;
  try {
    const tool = registered().find((t) => t.name === "madchamber_install_agent");
    await tool.execute({ directory: dir }, {});
    const zeta = await readFile(join(agentsDir, "zeta.md"), "utf8");
    assert.match(zeta, /Pronouns ze\/zir/);
    assert.match(zeta, /Chaos gremlin/);
    const amelia = await readFile(join(agentsDir, "amelia.md"), "utf8");
    assert.match(amelia, /hidden: true/);
  } finally {
    if (prev === undefined) delete process.env.MADCHAMBER_AGENTS_DIR; else process.env.MADCHAMBER_AGENTS_DIR = prev;
  }
});

test("madchamber_run skips disabled agent steps without stopping", async () => {
  const dir = await fixture();
  await writeFile(join(dir, "_bmad-output/madchamber-agents.json"), JSON.stringify({ agents: [{ id: "amelia", enabled: false }] }));
  const tool = registered().find((t) => t.name === "madchamber_run");
  const { content } = await tool.execute({ goal: "Build a billing platform with subscriptions", lane: "full", mode: "prompts", directory: dir }, {});
  assert.match(content, /\[build\].*skipped \(amelia is off\)/);
  assert.match(content, /\[review\].*skipped \(amelia is off\)/);
  assert.match(content, /\[plan\]/);
});
