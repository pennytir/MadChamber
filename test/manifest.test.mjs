import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
  const panelSrc2 = readFileSync(new URL("../src/panel.ts", import.meta.url), "utf8");
  assert.ok(panelSrc2.includes("miniwin") && panelSrc2.includes("panel-collapsed"), "draggable mini-window popout wired");
  assert.ok(readFileSync(new URL("../src/avatars.ts", import.meta.url), "utf8").includes('"bmad":'), "chief chip uses DiceBear face");
  // Extension icon is a mask-optimized glyph (host renders custom SVG icons monochrome).
  const iconSvg = readFileSync(new URL("../assets/madchamber.svg", import.meta.url), "utf8");
  assert.ok(iconSvg.includes('fill-rule="evenodd"'), "icon glyph has face cutout");
  assert.ok(!iconSvg.includes("<mask"), "icon glyph has no mask element");
  assert.ok(readFileSync(new URL("../src/panel.ts", import.meta.url), "utf8").includes("M8 0C3.58 0 0 3.58 0 8c0"), "official GitHub mark in star button");
  assert.ok(panelHtml.includes("prefers-reduced-transparency"), "reduced-transparency fallback");
  assert.ok(panelHtml.includes("jetbrains-mono-variable.ttf"), "single variable font file");
  assert.ok(!panelHtml.includes("jetbrains-mono-latin"), "no per-weight font files");
  // Footer version in panel must match package version.
  const panelSrc = readFileSync(new URL("../src/panel.ts", import.meta.url), "utf8");
  assert.ok(panelSrc.includes(`const VERSION = "${pkg.version}"`), "panel VERSION sync");
  assert.equal(oc.contributes.service, undefined);
  assert.equal(oc.contributes.statusSection.entry, "pet/index.html");
  assert.ok(existsSync(new URL("../pet/index.html", import.meta.url)));
  assert.equal(oc.contributes.pet.face, "assets/penny.svg");
  assert.ok(existsSync(new URL("../assets/penny.svg", import.meta.url)));
  assert.deepEqual(oc.contributes.origins, ["https://api.github.com"]);
  assert.ok(existsSync(new URL("../panel/index.html", import.meta.url)));
  assert.ok(existsSync(new URL("../assets/madchamber.svg", import.meta.url)));
  assert.equal(oc.icon, "assets/madchamber.svg");
  assert.equal(oc.contributes.panel.icon, "assets/madchamber.svg");
  const poolFiles = [];
  const walkPool = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const f = `${dir}/${e.name}`; if (e.isDirectory()) walkPool(f); else if (e.name.endsWith(".svg")) poolFiles.push(f); } };
  walkPool(fileURLToPath(new URL("../assets/avatars/pool", import.meta.url)));
  assert.equal(poolFiles.length, 750, "avatar pool holds 750 generated avatars");
  assert.ok(existsSync(new URL("../assets/avatars/pool/index.json", import.meta.url)));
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
    "conjure",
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
