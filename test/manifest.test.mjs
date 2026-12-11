import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("manifest is a MadChamber panel-only extension with files+prompt, no service", () => {
  const oc = pkg.openchamber;
  assert.equal(pkg.name, "madchamber");
  assert.equal(oc.apiVersion, 1);
  assert.equal(oc.id, "madchamber");
  assert.equal(oc.contributes.panel.entry, "panel/index.html");
  assert.deepEqual([...oc.contributes.capabilities].sort(), ["files", "prompt"]);
  assert.equal(oc.contributes.service, undefined);
  assert.ok(existsSync(new URL("../panel/index.html", import.meta.url)));
  assert.ok(existsSync(new URL("../assets/madchamber.svg", import.meta.url)));
});
