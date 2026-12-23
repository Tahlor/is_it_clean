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

function captureHarness() {
  const state = { cameraTargetMode: "new-before", cameraTargetShotId: null, cameraAppendMode: true };
  const calls = [];
  const els = {
    nativeCameraInput: { value: "old", click() { calls.push(["camera", state.singleFileTarget, this.value]); } },
    singleFileInput: { value: "old", click() { calls.push(["gallery", state.singleFileTarget, this.value]); } },
  };
  const code = source.slice(source.indexOf("  function openPhotoInput("), source.indexOf("  els.fullCameraBtn?.addEventListener"));
  const api = vm.runInNewContext(code + "\n({openSystemCamera, openSinglePhotoPicker, openFullCamera})", {
    state, els, getShot: id => id === "shot" ? {id} : null, stopStream: () => calls.push(["stop"])
  });
  return { state, calls, api };
}

test("system camera is the default before, after and retake path", () => {
  const { state, calls, api } = captureHarness();
  api.openSystemCamera("new-before");
  assert.equal(JSON.stringify(calls[1]), JSON.stringify(["camera", {mode:"new-before", shotId:null, appendMode:true}, ""]));
  api.openSystemCamera("after", "shot", false);
  assert.equal(state.cameraAppendMode, false);
  assert.equal(JSON.stringify(calls[3]), JSON.stringify(["camera", {mode:"after", shotId:"shot", appendMode:false}, ""]));
  api.openFullCamera();
  assert.equal(state.singleFileTarget.appendMode, false);
  assert.match(source, /els\.startCamera\.addEventListener\("click", \(\) => openSystemCamera\("new-before"\)\)/);
});

test("gallery import targets the selected shot without starting camera; invalid targets do nothing", () => {
  const { calls, api } = captureHarness();
  api.openSystemCamera("after", "missing");
  assert.equal(calls.length, 0);
  api.openSinglePhotoPicker("after", "shot");
  assert.equal(JSON.stringify(calls[0]), JSON.stringify(["gallery", {mode:"after", shotId:"shot", appendMode:true}, ""]));
});

test("native capture requests full resolution from the system camera and handles null result intent", () => {
  const java = fs.readFileSync(path.join(__dirname, "../android/app/src/main/java/com/taylorarchibald/isitclean/MainActivity.java"), "utf8");
  assert.match(java, /new Intent\(MediaStore\.ACTION_IMAGE_CAPTURE\)/);
  assert.match(java, /intent\.putExtra\(MediaStore\.EXTRA_OUTPUT, cameraOutputUri\)/);
  assert.match(java, /intent\.setClipData\(ClipData\.newRawUri/);
  assert.match(java, /resultCode == RESULT_OK && cameraOutputUri != null/);
  assert.match(java, /cameraOutputFile\.length\(\) > 0/);
  assert.match(java, /captured \? new Uri\[\]\{cameraOutputUri\} : null/);
  assert.doesNotMatch(java, /LensCameraActivity/);
});
