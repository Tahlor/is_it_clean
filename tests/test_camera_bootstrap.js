"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const source = fs.readFileSync(path.join(__dirname, "../static/app.js"), "utf8");
const bootstrap = source.slice(0, source.indexOf("  const els = {")) + "})();";
const lensIds = ["lensSelect", "zoomPresets", "fullCameraBtn", "lensStatus"];

function loadShell(existing, hasHud = true) {
  const ids = new Set(existing);
  const inserted = [];
  const shutterRow = { insertAdjacentHTML(where, html) {
    assert.equal(where, "beforebegin");
    inserted.push(html);
    for (const match of html.matchAll(/id="([^"]+)"/g)) {
      assert.ok(!ids.has(match[1]), "no duplicate IDs");
      ids.add(match[1]);
    }
  }};
  vm.runInNewContext(bootstrap, {document: {
    getElementById: id => ids.has(id) ? {} : null,
    querySelector: selector => selector === "#cameraSection .shutter-row" && hasHud ? shutterRow : null,
  }});
  return { ids, inserted };
}

test("cached 2.3 shell gains all new camera elements before event wiring", () => {
  const result = loadShell([]);
  for (const id of lensIds) assert.ok(result.ids.has(id), id);
  assert.equal(result.inserted.length, 2);
});

test("current shell does not gain duplicate controls", () => {
  const result = loadShell(lensIds);
  assert.equal(result.inserted.length, 0);
});

test("partial shell gets only missing controls; missing viewfinder is tolerated", () => {
  const result = loadShell(["lensSelect", "lensStatus"]);
  for (const id of lensIds) assert.ok(result.ids.has(id), id);
  assert.equal(result.inserted.length, 1);
  assert.equal(loadShell([], false).inserted.length, 0);
});
