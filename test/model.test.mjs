import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildBoard,
  parseFrontmatter,
  parseSprintStatus,
  stageOf,
  kindOf,
  WORKFLOWS,
  EXAMPLE_FILES,
  deriveTags,
} from "../build/model.mjs";

test("v7 planning artifacts land in analysis/planning/solutioning", () => {
  const board = buildBoard([
    { path: "_bmad-output/planning-artifacts/product-brief-x.md", content: "# Launch pad\n" },
    { path: "_bmad-output/planning-artifacts/prd-x.md", content: "# PRD\n" },
    { path: "_bmad-output/planning-artifacts/architecture.md", content: "# Arch\n" },
    { path: "_bmad-output/planning-artifacts/epics.md", content: "# Epics\n" },
  ]);
  assert.deepEqual(
    board.cards.map((c) => [c.kind, c.stage]),
    [
      ["brief", "analysis"],
      ["prd", "planning"],
      ["architecture", "solutioning"],
      ["epics", "solutioning"],
    ],
  );
  assert.equal(board.setup.hasOutput, true);
});

test("v6 docs layout maps the same way", () => {
  const board = buildBoard([
    { path: "docs/prd.md", content: "# PRD\n" },
    { path: "docs/architecture.md", content: "# A\n" },
    { path: "docs/stories/1-1-login.md", content: "# Login\n- [x] a\n- [ ] b\n" },
  ]);
  assert.equal(board.cards.find((c) => c.path === "docs/prd.md").stage, "planning");
  assert.equal(board.cards.find((c) => c.path === "docs/architecture.md").stage, "solutioning");
  const story = board.cards.find((c) => c.kind === "story");
  assert.equal(story.stage, "implementation");
  assert.deepEqual([story.tasksDone, story.tasksTotal], [1, 2]);
});

test("sprint-status overrides story status; done stories go to Done", () => {
  const board = buildBoard([
    {
      path: "_bmad-output/implementation-artifacts/sprint-status.yaml",
      content: "development_status:\n  1-1-login: done\n  1-2-search: in-progress\n",
    },
    { path: "_bmad-output/implementation-artifacts/1-1-login.md", content: "# Login\n" },
    { path: "_bmad-output/implementation-artifacts/1-2-search.md", content: "# Search\n" },
  ]);
  assert.equal(board.cards.find((c) => c.storyKey === "1-1").stage, "done");
  const live = board.cards.find((c) => c.storyKey === "1-2");
  assert.deepEqual([live.stage, live.status], ["implementation", "in-progress"]);
  assert.equal(board.setup.hasSprintStatus, true);
});

test("frontmatter title/status win; retro is done", () => {
  const board = buildBoard([
    {
      path: "_bmad-output/implementation-artifacts/epic-1-retro.md",
      content: "---\ntitle: Epic 1 retro\nstatus: done\n---\n# x\n",
    },
  ]);
  assert.equal(board.cards[0].title, "Epic 1 retro");
  assert.equal(board.cards[0].stage, "done");
});

test("parsers are conservative on junk", () => {
  assert.deepEqual(parseFrontmatter("no fm"), {});
  assert.deepEqual(parseSprintStatus("x: 1\n"), {});
  assert.equal(stageOf("other", "unknown"), "planning");
  assert.equal(kindOf("_bmad-output/implementation-artifacts/2-3-pay.md"), "story");
});

test("duplicate paths from overlapping scan roots collapse to one card", () => {
  const f = { path: "docs/prd.md", content: "# PRD\n" };
  assert.equal(buildBoard([f, f]).cards.length, 1);
});

test("deriveTags tags stage/kind/status/epic and title words", () => {
  const tags = deriveTags({ path: "x", title: "Password Reset Flow", kind: "story", stage: "implementation", status: "in-progress", storyKey: "2-3", tasksDone: 0, tasksTotal: 1 });
  assert.ok(tags.includes("implementation") && tags.includes("story") && tags.includes("in-progress"));
  assert.ok(tags.includes("epic-2"));
  assert.ok(tags.includes("password") && tags.includes("reset"));
});

test("packaged example files build a full demo board across all stages", () => {
  const board = buildBoard(EXAMPLE_FILES);
  const byStage = {};
  for (const c of board.cards) byStage[c.stage] = (byStage[c.stage] || 0) + 1;
  assert.deepEqual(byStage, { analysis: 1, planning: 1, solutioning: 3, implementation: 2, done: 1 });
  assert.equal(board.setup.hasOutput, true);
});

test("every workflow names a real BMAD v7 skill", () => {
  const skills = new Set([
    "bmad", "bmad-build", "bmad-build-auto", "bmad-code-review", "bmad-retrospective",
    "bmad-agent-analyst", "bmad-agent-pm", "bmad-agent-ux-designer", "bmad-agent-architect",
    "bmad-agent-po", "bmad-agent-dev", "annoyed",
  ]);
  for (const w of WORKFLOWS) assert.ok(skills.has(w.skill), w.id);
  assert.ok(WORKFLOWS.some((w) => w.id === "fast-lane"));
});
