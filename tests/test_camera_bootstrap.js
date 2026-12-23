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
  assert.match(source, /els\.startCamera\.addEventListener\("click", \(\) => openGuidedCapture\("new-before"\)\)/);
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
  assert.match(java, /GUIDED_CAPTURE_REQUEST/);
});

const lensCode = source.slice(source.indexOf("  /* -------------------- Photo lens metadata"), source.indexOf("  /* -------------------- End photo lens metadata"));
const lensApi = vm.runInNewContext(lensCode + "\n({parsePhotoLens, photoLensLabel, comparePhotoLenses})");
function jpegExif(focal, equivalent, littleEndian = true) {
  const b = Buffer.alloc(128);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  v.setUint16(0, 0xffd8); v.setUint16(2, 0xffe1); v.setUint16(4, 122);
  b.write("Exif\0\0", 6);
  const base = 12, u16=(p,x)=>v.setUint16(base+p,x,littleEndian), u32=(p,x)=>v.setUint32(base+p,x,littleEndian);
  v.setUint16(base,littleEndian ? 0x4949 : 0x4d4d); u16(2,42); u32(4,8);
  u16(8,2); u16(10,0x0110); u16(12,2); u32(14,6); u32(18,38);
  u16(22,0x8769); u16(24,4); u32(26,1); u32(30,44); b.write("Pixel\0",base+38);
  u16(44,2); u16(46,0x920a); u16(48,5); u32(50,1); u32(54,80);
  u16(58,0xa405); u16(60,3); u32(62,1); u16(66,equivalent); u32(80,Math.round(focal*100)); u32(84,100);
  v.setUint16(126,0xffd9);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
test("reads physical and equivalent focal length before canvas strips EXIF, both byte orders", () => {
  for (const le of [true,false]) {
    const lens = lensApi.parsePhotoLens(jpegExif(2.25,13,le));
    assert.equal(lens.focalMm,2.25); assert.equal(lens.equivalentMm,13); assert.equal(lens.model,"Pixel");
    assert.match(lensApi.photoLensLabel(lens),/Ultra-wide/);
  }
});
test("detects different lenses and zoom; missing metadata is not a verified match", () => {
  const wide=lensApi.parsePhotoLens(jpegExif(2.25,13));
  const main=lensApi.parsePhotoLens(jpegExif(6.9,24));
  const zoom={...wide,equivalentMm:26};
  assert.equal(lensApi.comparePhotoLenses(wide,wide).status,"match");
  assert.equal(lensApi.comparePhotoLenses(wide,main).status,"different");
  assert.equal(lensApi.comparePhotoLenses(wide,zoom).status,"different");
  assert.equal(lensApi.comparePhotoLenses(wide,null).status,"unknown");
  assert.equal(lensApi.parsePhotoLens(new ArrayBuffer(2)),null);
  assert.equal(lensApi.parsePhotoLens(jpegExif(2.25,13).slice(0,30)),null);
});
test("After and retake default to live guided capture and alternate system camera shows the reference", () => {
  assert.match(source,/afterBtn\.addEventListener\("click", \(e\) => \{ e\.stopPropagation\(\); openGuidedCapture/);
  assert.match(source,/openGuidedCapture\("after", state\.activeShotId, false\)/);
  assert.match(source,/title:"Match your Before photo", image:ref\.dataUrl/);
  assert.match(source,/result\.status === "different"/);
});

test("guided native path restores camera key and zoom; native activity pins both use cases and uses shared viewport", () => {
  const java = fs.readFileSync(path.join(__dirname, "../android/app/src/main/java/com/taylorarchibald/isitclean/LensCameraActivity.java"), "utf8");
  assert.match(source, /key: ref\?\.nativeCamera\?\.key/);
  assert.match(source, /zoom: ref\?\.nativeCamera\?\.zoom/);
  assert.match(source, /openPhotoInput\(els\.nativeCameraInput, mode, shotId, appendMode, true\)/);
  assert.equal((java.match(/setPhysicalCameraId\(lens\.physicalId\)/g) || []).length, 2);
  assert.match(java, /setViewPort\(vp\)/);
  assert.match(java, /ghost\.setImageBitmap\(reference\)/);
  assert.match(java, /locked=after && !savedKey\.isEmpty\(\)/);
  assert.match(java, /info\.put\("zoom",zoom\)/);
});
