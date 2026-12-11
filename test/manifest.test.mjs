import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("manifest is a MadChamber panel-only extension with files+prompt, no service", () => {
  const oc = pkg.openchamber;
  assert.equal(pkg.name, "madchamber");
  assert.equal(oc.apiVersion, 1);
  assert.equal(oc.id, "madchamber");
  assert.equal(oc.contributes.panel.entry, "panel/index.html");
  assert.deepEqual([...oc.contributes.capabilities].sort(), ["files", "model", "prompt"]);
  // Panel follows the host theme: no hard-coded red accent tokens.
  const panelHtml = readFileSync(new URL("../panel/index.html", import.meta.url), "utf8");
  assert.ok(!panelHtml.includes("e5534b") && !panelHtml.includes("--oc-error"), "theme-native colors only");
  assert.ok(panelHtml.includes("--oc-primary-text"), "accent derives from host theme");
  // Responsive to host panel drag-resize (iframe viewport breakpoints).
  assert.ok(panelHtml.includes("@media (min-width: 900px)"), "wide breakpoint");
  assert.ok(panelHtml.includes("@media (min-width: 1400px)"), "extra-wide breakpoint");
  assert.ok(panelHtml.includes("--oc-keyboard"), "keyboard-aware spacing");
  assert.ok(panelHtml.includes("backdrop-filter"), "liquid glass materials");
  assert.ok(panelHtml.includes("prefers-reduced-transparency"), "reduced-transparency fallback");
  // Footer version in panel must match package version.
  const panelSrc = readFileSync(new URL("../src/panel.ts", import.meta.url), "utf8");
  assert.ok(panelSrc.includes(`const VERSION = "${pkg.version}"`), "panel VERSION sync");
  assert.equal(oc.contributes.service, undefined);
  assert.deepEqual(oc.contributes.origins, ["https://api.github.com"]);
  assert.ok(existsSync(new URL("../panel/index.html", import.meta.url)));
  assert.ok(existsSync(new URL("../assets/madchamber.svg", import.meta.url)));
  // Packaged skills + autonomous agent plugin ship inside the extension.
  assert.equal(oc.contributes.skills, "skills");
  assert.equal(oc.contributes.opencodePlugin, "plugin");
  assert.ok(existsSync(new URL("../plugin/index.js", import.meta.url)));
  const skillDirs = readdirSync(new URL("../skills", import.meta.url), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  assert.deepEqual(skillDirs, [
    "annoyed",
    "madchamber-analyze",
    "madchamber-autonomous",
    "madchamber-build",
    "madchamber-design",
    "madchamber-fast-lane",
    "madchamber-file-issue",
    "madchamber-plan",
    "madchamber-retro",
    "madchamber-review",
    "madchamber-setup",
    "madchamber-stories",
  ]);
  for (const name of skillDirs) {
    const md = readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), "utf8");
    assert.match(md, new RegExp(`^---\\nname: ${name}\\ndescription: .+`, "m"), name);
  }
});
