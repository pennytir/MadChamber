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

test("plugin registers status, autonomous run, and file-issue tools", () => {
  assert.equal(plugin.id, "madchamber");
  const names = registered().map((t) => t.name).sort();
  assert.deepEqual(names, ["madchamber_file_issue", "madchamber_run", "madchamber_status"]);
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
