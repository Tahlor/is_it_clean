(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // A service worker or WebView may briefly retain the old HTML during a rollout.
  // Restore missing camera controls before wiring any events so an old shell cannot
  // prevent the live camera from starting with a null-element TypeError.
  function ensureLensControls() {
    const shutterRow = document.querySelector("#cameraSection .shutter-row");
    if (!shutterRow) return;
    const controls = [];
    if (!$("lensSelect")) controls.push('<select id="lensSelect" class="hud-pill-btn hidden" aria-label="Camera lens"></select>');
    if (!$("zoomPresets")) controls.push('<div id="zoomPresets" class="zoom-presets hidden" role="group" aria-label="Camera zoom"></div>');
    if (!$("fullCameraBtn")) controls.push('<button id="fullCameraBtn" class="hud-pill-btn" type="button" title="Open the device camera with more lens controls">Full camera</button>');
    if (controls.length) shutterRow.insertAdjacentHTML("beforebegin", `<div class="lens-controls">${controls.join("")}</div>`);
    if (!$("lensStatus")) shutterRow.insertAdjacentHTML("beforebegin", '<p id="lensStatus" class="hud-hint" role="status"></p>');
  }
  ensureLensControls();

  const els = {
    drawerBackdrop: $("drawerBackdrop"),
    appLayout: $("appLayout"),
    sceneSidebar: $("sceneSidebar"),
    versionBadge: $("versionBadge"),
    mobileVersionBadge: $("mobileVersionBadge"),
    closeDrawerBtn: $("closeDrawerBtn"),
    openDrawerBtn: $("openDrawerBtn"),
    mobileSceneName: $("mobileSceneName"),
    addSceneBtn: $("addSceneBtn"),
    sceneList: $("sceneList"),
    checkUpdatesBtn: $("checkUpdatesBtn"),
    backToSceneTop: $("backToSceneTop"),

    sceneView: $("sceneView"),
    sceneTitleInput: $("sceneTitleInput"),
    deleteSceneBtn: $("deleteSceneBtn"),
    sceneSubtitle: $("sceneSubtitle"),
    sceneStats: $("sceneStats"),
    statTotal: $("statTotal"),
    statWaiting: $("statWaiting"),
    statDone: $("statDone"),
    startCamera: $("startCamera"),
    startCameraLabel: $("startCameraLabel"),
    guidedBeforeBtn: $("guidedBeforeBtn"),
    importBeforeBtn: $("importBeforeBtn"),
    guidedAfterBtn: $("guidedAfterBtn"),
    openPickerBtn: $("openPickerBtn"),
    emptySceneCard: $("emptySceneCard"),
    shotsPanel: $("shotsPanel"),
    shotsHeading: $("shotsHeading"),
    clearDoneBtn: $("clearDoneBtn"),
    shotList: $("shotList"),

    result: $("result"),
    backToSceneBtn: $("backToSceneBtn"),
    backSceneName: $("backSceneName"),
    addNextCaptureBtn: $("addNextCaptureBtn"),
    retakeAfterTop: $("retakeAfterTop"),
    studioShotTitle: $("studioShotTitle"),
    studioTimestamp: $("studioTimestamp"),
    warpToggleBtn: $("warpToggleBtn"),
    comparison: $("comparison"),
    beforeImage: $("beforeImage"),
    afterLayer: $("afterLayer"),
    afterImage: $("afterImage"),
    heatmapOverlay: $("heatmapOverlay"),
    splitLine: $("splitLine"),
    compareBadge: $("compareBadge"),
    timelineBar: $("timelineBar"),
    compareASelect: $("compareASelect"),
    compareBSelect: $("compareBSelect"),
    studioModesBar: $("studioModesBar"),

    fadeControls: $("fadeControls"),
    fadeRange: $("fadeRange"),
    studioPeekBtn: $("studioPeekBtn"),
    splitControls: $("splitControls"),
    compareRange: $("compareRange"),
    flickerControls: $("flickerControls"),
    flickerHoldBtn: $("flickerHoldBtn"),
    autoBlinkBtn: $("autoBlinkBtn"),
    heatmapControls: $("heatmapControls"),
    heatmapRange: $("heatmapRange"),
    changedPercent: $("changedPercent"),

    scoreLabHeading: $("scoreLabHeading"),
    aiDeltaToggleWrap: $("aiDeltaToggleWrap"),
    aiDeltaToggle: $("aiDeltaToggle"),
    roomType: $("roomType"),
    aiLoading: $("aiLoading"),
    aiReady: $("aiReady"),
    aiError: $("aiError"),
    aiErrorText: $("aiErrorText"),
    retryAiBtn: $("retryAiBtn"),
    delta: $("delta"),
    verdict: $("verdict"),
    scorePairCompact: $("scorePairCompact"),
    beforeScore: $("beforeScore"),
    afterScore: $("afterScore"),
    summary: $("summary"),
    confidence: $("confidence"),

    cvEdgeDelta: $("cvEdgeDelta"),
    cvEdgeBar: $("cvEdgeBar"),
    cvEdgeDetail: $("cvEdgeDetail"),
    cvHfDelta: $("cvHfDelta"),
    cvHfBar: $("cvHfBar"),
    cvHfDetail: $("cvHfDetail"),
    cvOpenDelta: $("cvOpenDelta"),
    cvOpenBar: $("cvOpenBar"),
    cvOpenDetail: $("cvOpenDetail"),
    cvChangeVal: $("cvChangeVal"),
    cvChangeBar: $("cvChangeBar"),
    cvChangeDetail: $("cvChangeDetail"),

    rubricSection: $("rubricSection"),
    rubricList: $("rubricList"),
    notesSection: $("notesSection"),
    cleanerNotesWrap: $("cleanerNotesWrap"),
    whatsCleaner: $("whatsCleaner"),
    leftNotesWrap: $("leftNotesWrap"),
    whatsLeft: $("whatsLeft"),

    cameraSection: $("cameraSection"),
    cameraStage: $("cameraStage"),
    camera: $("camera"),
    ghost: $("ghostCanvas"),
    alignHud: $("alignHudCanvas"),
    cameraFlash: $("cameraFlash"),
    cameraClose: $("cameraClose"),
    alignmentBadge: $("alignmentBadge"),
    autoSnapToggle: $("autoSnapToggle"),
    flipCameraBtn: $("flipCameraBtn"),
    lensSelect: $("lensSelect"),
    zoomPresets: $("zoomPresets"),
    lensStatus: $("lensStatus"),
    fullCameraBtn: $("fullCameraBtn"),
    afterControls: $("afterControls"),
    guidanceText: $("guidanceText"),
    alignmentScore: $("alignmentScore"),
    alignmentMeter: $("alignmentMeter"),
    overlayOpacityWrap: $("overlayOpacityWrap"),
    overlayOpacity: $("overlayOpacity"),
    hudPeekBtn: $("hudPeekBtn"),
    beforeThumbBtn: $("beforeThumbBtn"),
    beforeThumbImg: $("beforeThumbImg"),
    thumbSpacer: $("thumbSpacer"),
    shutterBtn: $("shutterBtn"),
    shutterProgress: $("shutterProgress"),
    hudFileBtn: $("hudFileBtn"),
    cameraHint: $("cameraHint"),

    errorCard: $("errorCard"),
    errorText: $("errorText"),
    errorNativeCam: $("errorNativeCam"),
    errorPickFiles: $("errorPickFiles"),
    errorBack: $("errorBack"),

    fileModal: $("fileModal"),
    closeFileModal: $("closeFileModal"),
    beforeFileInput: $("beforeFileInput"),
    afterFileInput: $("afterFileInput"),
    beforeFilePreview: $("beforeFilePreview"),
    afterFilePreview: $("afterFilePreview"),
    beforeFileLabel: $("beforeFileLabel"),
    afterFileLabel: $("afterFileLabel"),
    compareFilesBtn: $("compareFilesBtn"),
    singleFileInput: $("singleFileInput"),
    nativeCameraInput: $("nativeCameraInput"),
  };

  const CAPTURE_MAX = 1280;
  const LIVE_ALIGN_MAX = 480;
  const METRIC_MAX = 420;
  const RING_CIRCUMFERENCE = 251.33;
  const DB_NAME = "is_it_clean_db";
  const DB_VERSION = 3;
  const SCENES_STORE = "scenes";
  const SHOTS_STORE = "shots";
  const DEFAULT_SCENE_NAMES = ["Kitchen", "Living Room", "Bedroom", "Yard", "General"];

  const state = {
    scenes: [],
    shots: [],
    activeSceneId: null,
    activeShotId: null,
    cameraTargetMode: "new-before", // new-before | after
    cameraTargetShotId: null,
    cameraAppendMode: true, // true = add capture to timeline; false = replace latest

    stream: null,
    facingMode: "environment",
    cameraGeneration: 0,
    cameraChanging: false,
    cameraPreference: null,
    phase: "scene", // scene | camera-before | camera-after | result | error

    beforeCanvas: null,
    beforeEdgeCanvas: null,
    beforeOrientation: null,
    liveOrientation: null,
    afterCanvas: null,
    alignedCanvas: null,
    heatmapCanvas: null,
    aiDeltaCanvas: null,
    warpValid: false,
    useWarp: true,
    cvMetrics: null,
    cv: null,
    beforeFeatures: null,
    alignmentTimer: null,
    alignmentBusy: false,
    lastAlignment: null,
    steadyTicks: 0,
    autoSnap: true,
    overlayMode: "edges",
    overlayOpacity: 0.65,
    hudPeeking: false,
    hudRafId: null,
    tickerId: null,

    studioIsSingle: false,
    compareAIndex: 0,
    compareBIndex: 1,
    includeDeltaForAi: localStorage.getItem("is_it_clean_include_delta") === "1",
    studioMode: "fade",
    fadeValue: 100,
    splitValue: 50,
    heatmapOpacity: 0.85,
    studioPeeking: false,
    autoBlinkId: null,
    blinkShowingBefore: false,
    aiAbortController: null,

    pickerBeforeCanvas: null,
    pickerAfterCanvas: null,
    pickerBeforeLens: null,
    pickerAfterLens: null,
    singleFileTarget: null, // { mode: "new-before"|"after", shotId? }
  };

  function show(el, yes = true) {
    if (el) el.classList.toggle("hidden", !yes);
  }

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function flash() {
    els.cameraFlash.classList.remove("flash");
    void els.cameraFlash.offsetWidth;
    els.cameraFlash.classList.add("flash");
  }

  function haptic(ms = 30) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) { /* ignore */ }
  }

  function formatElapsed(ts) {
    const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 60) return `${sec}s`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch (_) {
      return "";
    }
  }

  function dayGroupLabel(ts) {
    const d = new Date(ts || Date.now());
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((startOfToday - startOfDay) / 86400000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    try {
      return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    } catch (_) {
      return "Earlier";
    }
  }

  function ensureShotCaptures(shot) {
    if (!shot) return shot;
    if (Array.isArray(shot.captures) && shot.captures.length > 0) return shot;
    const captures = [];
    if (shot.beforeDataUrl) {
      captures.push({
        id: uid("cap"),
        dataUrl: shot.beforeDataUrl,
        alignedDataUrl: shot.beforeDataUrl,
        warpValid: false,
        orientation: shot.orientation || null,
        takenAt: shot.createdAt || Date.now(),
      });
    }
    if (shot.afterDataUrl) {
      captures.push({
        id: uid("cap"),
        dataUrl: shot.afterDataUrl,
        alignedDataUrl: shot.alignedDataUrl || shot.afterDataUrl,
        warpValid: Boolean(shot.warpValid),
        orientation: null,
        takenAt: shot.completedAt || Date.now(),
      });
    }
    shot.captures = captures;
    return shot;
  }

  function getActiveScene() {
    return state.scenes.find((s) => s.id === state.activeSceneId) || state.scenes[0] || null;
  }

  function getShotsForScene(sceneId) {
    return state.shots
      .filter((sh) => sh.sceneId === sceneId)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function getShot(shotId) {
    return state.shots.find((sh) => sh.id === shotId) || null;
  }

  /* -------------------- IndexedDB (Scenes + Shots) -------------------- */

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SCENES_STORE)) {
          db.createObjectStore(SCENES_STORE, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(SHOTS_STORE)) {
          db.createObjectStore(SHOTS_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAll(storeName) {
    try {
      const db = await openDb();
      if (!db || !db.objectStoreNames.contains(storeName)) return [];
      return await new Promise((resolve) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function dbPut(storeName, record) {
    try {
      const db = await openDb();
      if (!db) return;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn("IndexedDB write failed", err);
    }
  }

  async function dbDelete(storeName, id) {
    try {
      const db = await openDb();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) { /* ignore */ }
  }

  async function loadAndMigrateData() {
    let scenes = await dbGetAll(SCENES_STORE);
    let shots = await dbGetAll(SHOTS_STORE);

    if (scenes.length === 0) {
      const now = Date.now();
      scenes = DEFAULT_SCENE_NAMES.map((name, idx) => ({
        id: uid("sc"),
        name,
        createdAt: now + idx,
      }));
      for (const sc of scenes) await dbPut(SCENES_STORE, sc);

      // Migrate any v2 rooms into matching scenes if present
      const legacyRooms = await dbGetAll("rooms");
      for (const rm of legacyRooms) {
        if (!rm.beforeDataUrl) continue;
        let targetScene = scenes.find((s) => s.name.toLowerCase() === (rm.name || "").trim().toLowerCase());
        if (!targetScene) {
          targetScene = { id: uid("sc"), name: rm.name || "General", createdAt: Date.now() };
          scenes.push(targetScene);
          await dbPut(SCENES_STORE, targetScene);
        }
        const shot = {
          id: rm.id || uid("sh"),
          sceneId: targetScene.id,
          label: rm.assignee ? `${rm.name} (${rm.assignee})` : "Shot 1",
          status: rm.status === "done" ? "done" : "waiting",
          createdAt: rm.createdAt || Date.now(),
          completedAt: rm.completedAt || null,
          beforeDataUrl: rm.beforeDataUrl,
          afterDataUrl: rm.afterDataUrl || null,
          alignedDataUrl: rm.alignedDataUrl || null,
          warpValid: Boolean(rm.warpValid),
          orientation: rm.orientation || null,
          cvMetrics: rm.cvMetrics || null,
          aiResult: rm.aiResult || null,
        };
        shots.push(shot);
        await dbPut(SHOTS_STORE, shot);
      }
    }

    scenes.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    state.scenes = scenes;
    state.shots = shots.map(ensureShotCaptures);
    const savedActive = localStorage.getItem("is_it_clean_active_scene");
    state.activeSceneId = scenes.some((s) => s.id === savedActive) ? savedActive : scenes[0].id;
  }

  async function upsertShot(shot) {
    const idx = state.shots.findIndex((s) => s.id === shot.id);
    if (idx >= 0) state.shots[idx] = shot;
    else state.shots.unshift(shot);
    await dbPut(SHOTS_STORE, shot);
  }

  async function removeShot(shotId) {
    state.shots = state.shots.filter((s) => s.id !== shotId);
    await dbDelete(SHOTS_STORE, shotId);
    renderSidebar();
    renderActiveScene();
  }

  /* -------------------- Photo lens metadata -------------------- */
  // Read only lens/device fields from JPEG EXIF, before canvas re-encoding strips metadata.
  // No location, original timestamps or other EXIF values are retained.
  function parsePhotoLens(buffer) {
    try {
      const v = new DataView(buffer);
      if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
      for (let p = 2; p + 4 <= v.byteLength;) {
        if (v.getUint8(p++) !== 0xff) break;
        while (p < v.byteLength && v.getUint8(p) === 0xff) p++;
        const marker = v.getUint8(p++);
        if (marker === 0xda || marker === 0xd9 || p + 2 > v.byteLength) break;
        const len = v.getUint16(p), end = p + len, base = p + 8;
        if (len < 2 || end > v.byteLength) break;
        if (marker === 0xe1 && len >= 16 && v.getUint32(p + 2) === 0x45786966 && v.getUint16(p + 6) === 0) {
          const order = v.getUint16(base);
          if (order !== 0x4949 && order !== 0x4d4d) return null;
          const le = order === 0x4949, u16 = x => v.getUint16(x, le), u32 = x => v.getUint32(x, le);
          if (u16(base + 2) !== 42) return null;
          const within = (x, n) => Number.isSafeInteger(x) && x >= base && n >= 0 && x + n <= end;
          function ifd(offset) {
            const start = base + offset, tags = {};
            if (!within(start, 2)) return tags;
            const n = u16(start);
            if (n > 512 || !within(start + 2, 12 * n)) return tags;
            for (let i = 0; i < n; i++) {
              const at = start + 2 + 12 * i, tag = u16(at), type = u16(at + 2), count = u32(at + 4);
              if (![0x010f,0x0110,0x8769,0x920a,0xa404,0xa405,0xa434].includes(tag)) continue;
              const size = ({2:1,3:2,4:4,5:8})[type];
              if (!size || !count || count > 256) continue;
              const bytes = count * size, data = bytes <= 4 ? at + 8 : base + u32(at + 8);
              if (!within(data, bytes)) continue;
              if (type === 2) {
                let val = "";
                for (let j = 0; j < count && v.getUint8(data + j); j++) val += String.fromCharCode(v.getUint8(data + j));
                tags[tag] = val.trim();
              } else if (count === 1) {
                if (type === 3) tags[tag] = u16(data);
                else if (type === 4) tags[tag] = u32(data);
                else if (type === 5 && u32(data + 4)) tags[tag] = u32(data) / u32(data + 4);
              }
            }
            return tags;
          }
          const main = ifd(u32(base + 4)), sub = main[0x8769] ? ifd(main[0x8769]) : {};
          const positive = x => Number.isFinite(x) && x > 0 ? x : null;
          const out = { make: main[0x010f] || null, model: main[0x0110] || null,
            focalMm: positive(sub[0x920a]), equivalentMm: positive(sub[0xa405]),
            digitalZoom: positive(sub[0xa404]), lensModel: sub[0xa434] || null };
          return out.focalMm || out.equivalentMm || out.lensModel ? out : null;
        }
        p = end;
      }
    } catch (_) { /* Invalid or unsupported metadata is unknown, never a match. */ }
    return null;
  }

  async function readPhotoLens(file) {
    try { return parsePhotoLens(await file.slice(0, 1024 * 1024).arrayBuffer()); }
    catch (_) { return null; }
  }

  function photoLensLabel(lens) {
    if (!lens) return "Lens not recorded";
    if (lens.equivalentMm) {
      const mm = lens.equivalentMm;
      return (mm <= 18 ? "Ultra-wide view · " : "") + mm + " mm equivalent";
    }
    if (lens.focalMm) return Number(lens.focalMm.toFixed(2)) + " mm focal length";
    return lens.lensModel || "Lens not recorded";
  }

  function comparePhotoLenses(before, after) {
    if (!before || !after) return { status: "unknown", reason: "Lens metadata unavailable for one or both photos." };
    const different = (a,b,absolute,relative) => a && b && Math.abs(a-b) > Math.max(absolute, Math.min(a,b)*relative);
    const sameDevice = before.model && after.model && before.model.toLowerCase() === after.model.toLowerCase()
      && (!before.make || !after.make || before.make.toLowerCase() === after.make.toLowerCase());
    if (before.model && after.model && !sameDevice)
      return { status:"different", reason:"The photos report different camera devices." };
    if (different(before.equivalentMm,after.equivalentMm,1,0.08))
      return { status:"different", reason:"The photos report different fields of view (zoom or lens)." };
    if (sameDevice && different(before.focalMm,after.focalMm,0.15,0.05))
      return { status:"different", reason:"The photos report different physical focal lengths." };
    if (different(before.digitalZoom,after.digitalZoom,0.1,0.08))
      return { status:"different", reason:"The photos report different digital zoom." };
    if (sameDevice && before.focalMm && after.focalMm)
      return { status:"match", reason:"Reported physical focal lengths match; check framing too." };
    if (before.equivalentMm && after.equivalentMm)
      return { status:"unknown", reason:"Reported fields of view are similar; physical lens is unverified." };
    return { status:"unknown", reason:"There is not enough metadata to verify the physical lens." };
  }

  /* -------------------- End photo lens metadata -------------------- */

  /* -------------------- Image & Canvas Helpers -------------------- */

  function canvasFromImage(img, maxDim = CAPTURE_MAX) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext("2d", { alpha: false }).drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = url;
    });
  }

  function loadCanvasFromFile(file, maxDim = CAPTURE_MAX) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const img = await loadImageFromUrl(reader.result);
          resolve(canvasFromImage(img, maxDim));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
  }

  function canvasFromVideo(maxDim = CAPTURE_MAX) {
    const vw = els.camera.videoWidth;
    const vh = els.camera.videoHeight;
    if (!vw || !vh) throw new Error("Camera frame is not ready yet");
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    canvas.getContext("2d", { alpha: false }).drawImage(els.camera, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function scaledCanvas(source, maxDim) {
    if (Math.max(source.width, source.height) <= maxDim) return source;
    const scale = maxDim / Math.max(source.width, source.height);
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(source.width * scale));
    out.height = Math.max(1, Math.round(source.height * scale));
    out.getContext("2d", { alpha: false }).drawImage(source, 0, 0, out.width, out.height);
    return out;
  }

  function cloneCanvas(source) {
    const out = document.createElement("canvas");
    out.width = source.width;
    out.height = source.height;
    out.getContext("2d", { alpha: false }).drawImage(source, 0, 0);
    return out;
  }

  function canvasDataUrl(canvas, quality = 0.85) {
    return canvas.toDataURL("image/jpeg", quality);
  }

  function buildEdgeOutlineCanvas(sourceCanvas) {
    const small = scaledCanvas(sourceCanvas, 640);
    const w = small.width, h = small.height;
    const src = small.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
    }

    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    const octx = out.getContext("2d");
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;

    const mags = new Float32Array(w * h);
    let sum = 0;
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const gx = -gray[idx - w - 1] + gray[idx - w + 1] - 2 * gray[idx - 1] + 2 * gray[idx + 1] - gray[idx + w - 1] + gray[idx + w + 1];
        const gy = -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] + gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];
        const m = Math.abs(gx) + Math.abs(gy);
        mags[idx] = m;
        sum += m;
      }
    }
    const mean = sum / Math.max(1, (w - 2) * (h - 2));
    const thresh = Math.max(70, mean * 2.1);

    for (let i = 0, p = 0; i < mags.length; i++, p += 4) {
      const m = mags[i];
      if (m > thresh) {
        dst[p] = 74; dst[p + 1] = 245; dst[p + 2] = 178;
        dst[p + 3] = Math.min(255, Math.round(((m - thresh) / (thresh * 1.4)) * 255));
      }
    }
    octx.putImageData(outImg, 0, 0);
    return out;
  }

  /* -------------------- OpenCV Registration (Deadlock-Free!) -------------------- */

  let cvWaitPromise = null;

  function waitForOpenCv(timeoutMs = 12000) {
    if (state.cv && typeof state.cv.Mat === "function") return Promise.resolve(true);
    if (cvWaitPromise) return cvWaitPromise;

    cvWaitPromise = new Promise((resolve) => {
      let settled = false;
      let timerId = null;
      const finish = (ready) => {
        if (settled) return;
        settled = true;
        if (timerId) clearTimeout(timerId);
        resolve(Boolean(ready));
      };
      const poll = () => {
        if (settled) return;
        const c = window.cv;
        if (c && typeof c.Mat === "function") {
          state.cv = c;
          return finish(true);
        }
        timerId = setTimeout(poll, 180);
      };
      poll();
      setTimeout(() => {
        if (!settled) {
          cvWaitPromise = null;
          finish(false);
        }
      }, timeoutMs);
    });
    return cvWaitPromise;
  }

  function deleteFeatures(features) {
    if (!features) return;
    for (const key of ["keypoints", "descriptors"]) {
      try { features[key]?.delete(); } catch (_) { /* no-op */ }
    }
  }

  function computeFeatures(canvas, maxDim = LIVE_ALIGN_MAX) {
    const cv = state.cv;
    const inputCanvas = scaledCanvas(canvas, maxDim);
    const rgba = cv.imread(inputCanvas);
    const gray = new cv.Mat(), norm = new cv.Mat(), mask = new cv.Mat();
    const keypoints = new cv.KeyPointVector(), descriptors = new cv.Mat();
    const orb = new cv.ORB();
    let clahe = null;
    try {
      if (typeof orb.setMaxFeatures === "function") orb.setMaxFeatures(900);
      cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
      if (typeof cv.CLAHE === "function") {
        clahe = new cv.CLAHE(2.0, new cv.Size(8, 8));
        clahe.apply(gray, norm);
        orb.detectAndCompute(norm, mask, keypoints, descriptors);
      } else {
        orb.detectAndCompute(gray, mask, keypoints, descriptors);
      }
      return { keypoints, descriptors, width: inputCanvas.width, height: inputCanvas.height };
    } finally {
      rgba.delete(); gray.delete(); norm.delete(); mask.delete(); orb.delete();
      if (clahe) clahe.delete();
    }
  }

  function isSaneHomography(h, bw, bh, aw, ah) {
    if (!h || h.length < 9 || !h.every(Number.isFinite)) return false;
    const det = h[0] * h[4] - h[1] * h[3];
    if (det <= 0.15 || det >= 6.5) return false;
    const pts = [[0, 0], [aw, 0], [aw, ah], [0, ah]].map(([x, y]) => {
      const den = h[6] * x + h[7] * y + h[8];
      if (Math.abs(den) < 1e-6) return null;
      return [(h[0] * x + h[1] * y + h[2]) / den, (h[3] * x + h[4] * y + h[5]) / den];
    });
    if (pts.some((p) => !p)) return false;
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % 4], p2 = pts[(i + 2) % 4];
      const cross = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]);
      if (Math.abs(cross) < 1e-3) return false;
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s; else if (sign !== s) return false;
    }
    for (const [x, y] of pts) {
      if (x < -bw * 1.5 || x > bw * 2.5 || y < -bh * 1.5 || y > bh * 2.5) return false;
    }
    return true;
  }

  function describeTransform(h, bw, bh, aw, ah, matches, inliers) {
    const cx = aw / 2, cy = ah / 2, den = h[6] * cx + h[7] * cy + h[8];
    const px = (h[0] * cx + h[1] * cy + h[2]) / den, py = (h[3] * cx + h[4] * cy + h[5]) / den;
    const dx = (px - bw / 2) / bw, dy = (py - bh / 2) / bh;
    const scale = Math.sqrt(h[0] * h[0] + h[3] * h[3]) * (aw / bw);
    const angle = (Math.atan2(h[3], h[0]) * 180) / Math.PI;
    const perspective = Math.hypot(h[6] * aw, h[7] * ah);
    const inlierRatio = matches ? inliers / matches : 0;

    let score = 100;
    score -= Math.min(42, Math.hypot(dx, dy) * 260);
    score -= Math.min(24, Math.abs(Math.log(Math.max(0.2, scale))) * 150);
    score -= Math.min(18, Math.abs(angle) * 1.8);
    score -= Math.min(16, perspective * 80);
    score *= Math.min(1, 0.55 + inlierRatio * 0.9);
    if (inliers < 8) score *= 0.45;

    const quad = [[0, 0], [aw, 0], [aw, ah], [0, ah]].map(([x, y]) => {
      const d = h[6] * x + h[7] * y + h[8];
      return [(h[0] * x + h[1] * y + h[2]) / (d * bw), (h[3] * x + h[4] * y + h[5]) / (d * bh)];
    });
    return { dx, dy, scale, angle, perspective, matches, inliers, inlierRatio, quad, score: Math.max(0, Math.min(100, Math.round(score))) };
  }

  function matchFeatureSets(before, after) {
    const cv = state.cv;
    const matcher = new cv.BFMatcher(cv.NORM_HAMMING, true);
    const matches = new cv.DMatchVector();
    let src = null, dst = null, H = null;
    try {
      if (before.descriptors.empty() || after.descriptors.empty()) return null;
      matcher.match(before.descriptors, after.descriptors, matches);
      const kept = [];
      for (let i = 0; i < matches.size(); i++) {
        const m = matches.get(i);
        if (m.distance <= 60) kept.push(m);
      }
      kept.sort((a, b) => a.distance - b.distance);
      kept.splice(120);
      if (kept.length < 8) return null;

      const afterPts = [], beforePts = [];
      for (const m of kept) {
        const bp = before.keypoints.get(m.queryIdx).pt;
        const ap = after.keypoints.get(m.trainIdx).pt;
        afterPts.push(ap.x, ap.y); beforePts.push(bp.x, bp.y);
      }
      src = cv.matFromArray(kept.length, 1, cv.CV_32FC2, afterPts);
      dst = cv.matFromArray(kept.length, 1, cv.CV_32FC2, beforePts);
      H = cv.findHomography(src, dst, cv.RANSAC, 4.5);
      if (!H || H.empty()) return null;
      const h = Array.from(H.data64F.length ? H.data64F : H.data32F);
      if (!isSaneHomography(h, before.width, before.height, after.width, after.height)) return null;

      let inliers = 0;
      for (let i = 0; i < kept.length; i++) {
        const x = afterPts[i * 2], y = afterPts[i * 2 + 1], den = h[6] * x + h[7] * y + h[8];
        if (Math.abs(den) < 1e-8) continue;
        const px = (h[0] * x + h[1] * y + h[2]) / den, py = (h[3] * x + h[4] * y + h[5]) / den;
        if (Math.hypot(px - beforePts[i * 2], py - beforePts[i * 2 + 1]) <= 5.5) inliers++;
      }
      const result = describeTransform(h, before.width, before.height, after.width, after.height, kept.length, inliers);
      result.h = h; result.beforeWidth = before.width; result.beforeHeight = before.height;
      result.afterWidth = after.width; result.afterHeight = after.height;
      return result;
    } finally {
      matcher.delete(); matches.delete(); src?.delete(); dst?.delete(); H?.delete();
    }
  }

  function matchAgainstStoredBefore(currentCanvas) {
    if (!state.cv || !state.beforeFeatures) return null;
    const current = computeFeatures(currentCanvas, LIVE_ALIGN_MAX);
    try { return matchFeatureSets(state.beforeFeatures, current); }
    finally { deleteFeatures(current); }
  }

  function estimateHomography(beforeCanvas, afterCanvas, maxDim = 900) {
    if (!state.cv) return null;
    const before = computeFeatures(beforeCanvas, maxDim);
    const after = computeFeatures(afterCanvas, maxDim);
    try { return matchFeatureSets(before, after); }
    finally { deleteFeatures(before); deleteFeatures(after); }
  }

  function warpAfter(afterCanvas, beforeCanvas, alignment) {
    const cv = state.cv, h = alignment.h;
    const sxAfter = alignment.afterWidth / afterCanvas.width, syAfter = alignment.afterHeight / afterCanvas.height;
    const sxBefore = alignment.beforeWidth / beforeCanvas.width, syBefore = alignment.beforeHeight / beforeCanvas.height;
    const fullH = [
      (h[0] * sxAfter) / sxBefore, (h[1] * syAfter) / sxBefore, h[2] / sxBefore,
      (h[3] * sxAfter) / syBefore, (h[4] * syAfter) / syBefore, h[5] / syBefore,
      h[6] * sxAfter, h[7] * syAfter, h[8],
    ];
    const src = cv.imread(afterCanvas), dst = new cv.Mat(), H = cv.matFromArray(3, 3, cv.CV_64F, fullH);
    try {
      cv.warpPerspective(src, dst, H, new cv.Size(beforeCanvas.width, beforeCanvas.height), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(0, 0, 0, 255));
      const canvas = document.createElement("canvas");
      canvas.width = beforeCanvas.width; canvas.height = beforeCanvas.height;
      cv.imshow(canvas, dst);
      return canvas;
    } finally { src.delete(); dst.delete(); H.delete(); }
  }

  /* -------------------- Local CV Metrics & Heatmap -------------------- */

  function computeLocalMetricsAndHeatmap(beforeCanvas, afterCanvas) {
    const bSmall = scaledCanvas(beforeCanvas, METRIC_MAX);
    const w = bSmall.width, h = bSmall.height;
    const aSmall = document.createElement("canvas");
    aSmall.width = w; aSmall.height = h;
    aSmall.getContext("2d", { alpha: false }).drawImage(afterCanvas, 0, 0, w, h);

    const bData = bSmall.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const aData = aSmall.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const n = w * h;
    const bGray = new Float32Array(n), aGray = new Float32Array(n), valid = new Uint8Array(n);

    let validCount = 0, bSum = 0, aSum = 0;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const bg = 0.299 * bData[p] + 0.587 * bData[p + 1] + 0.114 * bData[p + 2];
      const ag = 0.299 * aData[p] + 0.587 * aData[p + 1] + 0.114 * aData[p + 2];
      bGray[i] = bg; aGray[i] = ag;
      if (!(aData[p] <= 2 && aData[p + 1] <= 2 && aData[p + 2] <= 2)) {
        valid[i] = 1; validCount++; bSum += bg; aSum += ag;
      }
    }
    if (validCount < 100) { valid.fill(1); validCount = n; }

    const bMean = bSum / validCount, aMean = aSum / validCount;
    let bVar = 0, aVar = 0;
    for (let i = 0; i < n; i++) {
      if (!valid[i]) continue;
      const db = bGray[i] - bMean, da = aGray[i] - aMean;
      bVar += db * db; aVar += da * da;
    }
    const gain = Math.max(0.55, Math.min(1.8, (Math.sqrt(bVar / validCount) || 1) / (Math.sqrt(aVar / validCount) || 1)));
    const aNorm = new Float32Array(n);
    for (let i = 0; i < n; i++) aNorm[i] = Math.max(0, Math.min(255, (aGray[i] - aMean) * gain + bMean));

    let bEdges = 0, aEdges = 0, bHf = 0, aHf = 0, bOpen = 0, aOpen = 0, innerCount = 0;
    const rawDiff = new Float32Array(n);

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        if (!valid[i] || !valid[i - 1] || !valid[i + 1] || !valid[i - w] || !valid[i + w]) continue;
        innerCount++;

        const bgx = -bGray[i - w - 1] + bGray[i - w + 1] - 2 * bGray[i - 1] + 2 * bGray[i + 1] - bGray[i + w - 1] + bGray[i + w + 1];
        const bgy = -bGray[i - w - 1] - 2 * bGray[i - w] - bGray[i - w + 1] + bGray[i + w - 1] + 2 * bGray[i + w] + bGray[i + w + 1];
        const bMag = Math.abs(bgx) + Math.abs(bgy);
        const bLap = Math.abs(4 * bGray[i] - bGray[i - 1] - bGray[i + 1] - bGray[i - w] - bGray[i + w]);

        const agx = -aNorm[i - w - 1] + aNorm[i - w + 1] - 2 * aNorm[i - 1] + 2 * aNorm[i + 1] - aNorm[i + w - 1] + aNorm[i + w + 1];
        const agy = -aNorm[i - w - 1] - 2 * aNorm[i - w] - aNorm[i - w + 1] + aNorm[i + w - 1] + 2 * aNorm[i + w] + aNorm[i + w + 1];
        const aMag = Math.abs(agx) + Math.abs(agy);
        const aLap = Math.abs(4 * aNorm[i] - aNorm[i - 1] - aNorm[i + 1] - aNorm[i - w] - aNorm[i + w]);

        if (bMag > 110) bEdges++; if (aMag > 110) aEdges++;
        if (bMag < 38) bOpen++; if (aMag < 38) aOpen++;
        bHf += bLap; aHf += aLap;

        const p = i * 4;
        const lDiff = Math.abs(bGray[i] - aNorm[i]);
        const cDiff = (Math.abs(bData[p] - aData[p]) + Math.abs(bData[p + 1] - aData[p + 1]) + Math.abs(bData[p + 2] - aData[p + 2])) / 3;
        rawDiff[i] = 0.6 * lDiff + 0.4 * cDiff;
      }
    }

    // Separable 5x5 box blur on diff map so sensor noise disappears and real changes form solid blobs
    const tmpDiff = new Float32Array(n);
    const smoothDiff = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 2; x < w - 2; x++) {
        const i = row + x;
        tmpDiff[i] = (rawDiff[i - 2] + rawDiff[i - 1] + rawDiff[i] + rawDiff[i + 1] + rawDiff[i + 2]) * 0.2;
      }
    }
    for (let y = 2; y < h - 2; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        smoothDiff[i] = (tmpDiff[i - 2 * w] + tmpDiff[i - w] + tmpDiff[i] + tmpDiff[i + w] + tmpDiff[i + 2 * w]) * 0.2;
      }
    }

    // Binary changed mask + punchy glow + crisp bright contour outlines
    const mask = new Uint8Array(n);
    let changedCount = 0;
    for (let i = 0; i < n; i++) {
      if (valid[i] && smoothDiff[i] > 21) {
        mask[i] = 1;
        changedCount++;
      }
    }

    const heatCanvas = document.createElement("canvas");
    heatCanvas.width = w; heatCanvas.height = h;
    const hCtx = heatCanvas.getContext("2d");
    const heatImg = hCtx.createImageData(w, h);
    const hDst = heatImg.data;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        const p = i * 4;
        if (!mask[i]) {
          // Subtle dark dim on unchanged areas so changed zones pop immediately
          hDst[p] = 8; hDst[p + 1] = 14; hDst[p + 2] = 12; hDst[p + 3] = 115;
          continue;
        }
        const isEdge = !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w];
        if (isEdge) {
          // Crisp neon-yellow contour outline around every changed blob
          hDst[p] = 255; hDst[p + 1] = 242; hDst[p + 2] = 56; hDst[p + 3] = 255;
        } else {
          const t = Math.min(1, (smoothDiff[i] - 21) / 55);
          // Vivid amber -> coral -> hot magenta fill
          hDst[p] = 255;
          hDst[p + 1] = Math.round(185 * (1 - t * 0.85));
          hDst[p + 2] = Math.round(40 + 180 * t);
          hDst[p + 3] = Math.round(135 + 85 * t);
        }
      }
    }
    hCtx.putImageData(heatImg, 0, 0);

    const fullHeat = document.createElement("canvas");
    fullHeat.width = beforeCanvas.width; fullHeat.height = beforeCanvas.height;
    const fCtx = fullHeat.getContext("2d");
    fCtx.imageSmoothingEnabled = true;
    fCtx.drawImage(heatCanvas, 0, 0, fullHeat.width, fullHeat.height);

    // Composited Change-Focus image for Gemini (After photo + outlined changed blobs)
    const aiDeltaCanvas = document.createElement("canvas");
    aiDeltaCanvas.width = beforeCanvas.width; aiDeltaCanvas.height = beforeCanvas.height;
    const adCtx = aiDeltaCanvas.getContext("2d", { alpha: false });
    adCtx.drawImage(afterCanvas, 0, 0, aiDeltaCanvas.width, aiDeltaCanvas.height);
    adCtx.globalAlpha = 0.85;
    adCtx.drawImage(fullHeat, 0, 0, aiDeltaCanvas.width, aiDeltaCanvas.height);
    adCtx.globalAlpha = 1;

    const denom = Math.max(1, innerCount);
    const bEdgePct = (bEdges / denom) * 100, aEdgePct = (aEdges / denom) * 100;
    const bHfMean = bHf / denom, aHfMean = aHf / denom;
    const bOpenPct = (bOpen / denom) * 100, aOpenPct = (aOpen / denom) * 100;

    return {
      heatmapCanvas: fullHeat,
      aiDeltaCanvas,
      changedPercent: Math.min(100, Math.round((changedCount / denom) * 100)),
      edgeReductionPct: Math.max(-100, Math.min(100, bEdgePct > 0.2 ? Math.round(((bEdgePct - aEdgePct) / bEdgePct) * 100) : 0)),
      beforeEdgePct: Math.round(bEdgePct * 10) / 10,
      afterEdgePct: Math.round(aEdgePct * 10) / 10,
      hfReductionPct: Math.max(-100, Math.min(100, bHfMean > 0.2 ? Math.round(((bHfMean - aHfMean) / bHfMean) * 100) : 0)),
      openSurfaceGainPts: Math.round(aOpenPct - bOpenPct),
      beforeOpenPct: Math.round(bOpenPct),
      afterOpenPct: Math.round(aOpenPct),
    };
  }

  function computeSinglePhotoCvMetrics(canvas) {
    const small = scaledCanvas(canvas, METRIC_MAX);
    const w = small.width, h = small.height;
    const data = small.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const n = w * h;
    const gray = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }
    let edges = 0, open = 0, hf = 0, count = 0;
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        count++;
        const gx = -gray[i - w - 1] + gray[i - w + 1] - 2 * gray[i - 1] + 2 * gray[i + 1] - gray[i + w - 1] + gray[i + w + 1];
        const gy = -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
        const mag = Math.abs(gx) + Math.abs(gy);
        const lap = Math.abs(4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w]);
        if (mag > 110) edges++;
        if (mag < 38) open++;
        hf += lap;
      }
    }
    const denom = Math.max(1, count);
    return {
      edgePct: Math.round((edges / denom) * 1000) / 10,
      openPct: Math.round((open / denom) * 100),
      hfMean: Math.round((hf / denom) * 10) / 10,
    };
  }

  /* -------------------- IMU Orientation Sensors -------------------- */

  function onDeviceOrientation(event) {
    if (event.beta == null || event.gamma == null) return;
    if (!state.liveOrientation) state.liveOrientation = { beta: event.beta, gamma: event.gamma };
    else {
      state.liveOrientation.beta = state.liveOrientation.beta * 0.72 + event.beta * 0.28;
      state.liveOrientation.gamma = state.liveOrientation.gamma * 0.72 + event.gamma * 0.28;
    }
  }

  function enableOrientationSensorNonBlocking() {
    try {
      if (typeof DeviceOrientationEvent === "undefined") return;
      if (typeof DeviceOrientationEvent.requestPermission === "function") {
        DeviceOrientationEvent.requestPermission().then((res) => {
          if (res === "granted") {
            window.removeEventListener("deviceorientation", onDeviceOrientation);
            window.addEventListener("deviceorientation", onDeviceOrientation, { passive: true });
          }
        }).catch(() => {});
      } else {
        window.removeEventListener("deviceorientation", onDeviceOrientation);
        window.addEventListener("deviceorientation", onDeviceOrientation, { passive: true });
      }
    } catch (_) { /* optional */ }
  }

  /* -------------------- Camera Stream -------------------- */

  async function openCameraStream(preference = state.cameraPreference, strictDevice = false) {
    stopStream();
    const generation = state.cameraGeneration;
    state.cameraChanging = true;
    els.shutterBtn.disabled = true;
    if (els.lensStatus) els.lensStatus.textContent = "Opening camera…";
    show(els.lensSelect, false);
    show(els.zoomPresets, false);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      throw new Error("This browser does not expose camera access on this page (HTTPS required).");
    }
    const resolution = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const attempts = preference?.deviceId ? [{ audio: false, video: { deviceId: { exact: preference.deviceId }, ...resolution } }] : [];
    if (!strictDevice) attempts.push(
      { audio: false, video: { facingMode: { ideal: state.facingMode }, ...resolution } },
      { audio: false, video: { facingMode: state.facingMode } },
      { audio: false, video: true },
    );
    let stream = null, lastErr = null;
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastErr = err;
        if (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) throw err;
      }
    }
    if (!stream) throw lastErr || new Error("Could not acquire a camera stream.");

    if (generation !== state.cameraGeneration) {
      stream.getTracks().forEach(track => track.stop());
      return false;
    }
    state.stream = stream;
    els.camera.srcObject = stream;
    els.camera.setAttribute("playsinline", "true");
    els.camera.muted = true;

    await new Promise((resolve) => {
      if (els.camera.readyState >= 1 && els.camera.videoWidth > 0) return resolve();
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        els.camera.removeEventListener("loadedmetadata", done);
        els.camera.removeEventListener("canplay", done);
        resolve();
      };
      els.camera.addEventListener("loadedmetadata", done, { once: true });
      els.camera.addEventListener("canplay", done, { once: true });
      setTimeout(done, 3000);
    });
    try { await els.camera.play(); } catch (_) { /* muted autoplay fallback */ }
    if (generation !== state.cameraGeneration) return false;
    const track = stream.getVideoTracks()[0];
    if (Number.isFinite(preference?.zoom)) {
      await applyTrackZoom(track, preference.zoom).catch(() => {});
    }
    if (generation !== state.cameraGeneration) return false;
    rememberCamera();
    await refreshLensControls();
    if (generation !== state.cameraGeneration) return false;
    state.cameraChanging = false;
    els.shutterBtn.disabled = false;
    return true;
  }

  function stopStream() {
    state.cameraGeneration++;
    state.cameraChanging = false;
    els.shutterBtn.disabled = true;
    stopAlignmentLoop();
    stopHudRenderLoop();
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    els.camera.srcObject = null;
  }

  function currentCamera() {
    const settings = state.stream?.getVideoTracks()[0]?.getSettings() || {};
    return { deviceId: settings.deviceId || state.cameraPreference?.deviceId || null, zoom: Number.isFinite(settings.zoom) ? settings.zoom : null, facingMode: settings.facingMode || state.facingMode };
  }

  function rememberCamera() {
    state.cameraPreference = currentCamera();
    state.facingMode = state.cameraPreference.facingMode;
    try { localStorage.setItem("is_it_clean_camera", JSON.stringify(state.cameraPreference)); } catch (_) {}
  }

  function readCameraPreference() {
    try { return JSON.parse(localStorage.getItem("is_it_clean_camera") || "null"); } catch (_) { return null; }
  }

  function zoomRange(track) {
    const range = track?.getCapabilities?.()?.zoom;
    return range && Number.isFinite(range.min) && Number.isFinite(range.max) && range.max > range.min ? range : null;
  }

  async function applyTrackZoom(track, requested) {
    const range = zoomRange(track);
    if (!range) return;
    const clamped = Math.min(range.max, Math.max(range.min, requested));
    const step = range.step || 0.01;
    const zoom = Math.min(range.max, Math.max(range.min, range.min + Math.round((clamped - range.min) / step) * step));
    await track.applyConstraints({ advanced: [{ zoom }] });
  }

  async function refreshLensControls() {
    if (!els.lensSelect || !els.zoomPresets || !els.lensStatus) return;
    const track = state.stream?.getVideoTracks()[0];
    if (!track) return;
    const settings = track.getSettings();
    let cameras = [];
    try { cameras = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === "videoinput" && device.deviceId); } catch (_) {}
    if (track !== state.stream?.getVideoTracks()[0]) return;
    els.lensSelect.replaceChildren();
    if (!cameras.some(device => device.deviceId === settings.deviceId) && settings.deviceId) {
      cameras.unshift({ deviceId: settings.deviceId, label: track.label });
    }
    cameras.forEach((device, i) => {
      const option = document.createElement("option");
      option.value = device.deviceId;
      option.textContent = device.label || `Camera ${i + 1}`;
      els.lensSelect.append(option);
    });
    if (settings.deviceId) els.lensSelect.value = settings.deviceId;
    show(els.lensSelect, cameras.length > 1);
    els.zoomPresets.replaceChildren();
    const range = zoomRange(track);
    if (range) {
      const ratios = [...new Set([range.min, 1, 2, 3, 5].filter(ratio => ratio >= range.min && ratio <= range.max).map(ratio => +ratio.toFixed(2)))];
      ratios.forEach(ratio => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hud-pill-btn";
        btn.textContent = `${ratio}×`;
        btn.setAttribute("aria-label", ratio < 1 ? `Ultra-wide ${ratio} times` : `${ratio} times zoom`);
        btn.setAttribute("aria-pressed", String(Math.abs((settings.zoom || 1) - ratio) < 0.04));
        btn.addEventListener("click", () => changeZoom(ratio));
        els.zoomPresets.append(btn);
      });
    }
    show(els.zoomPresets, els.zoomPresets.childElementCount > 0);
    // Never advertise a digital zoom-out as an optical ultra-wide lens.
    if (els.lensStatus) els.lensStatus.textContent = range?.min < 1 ? "Camera supports ultra-wide zoom." :
      "For more lenses, use Full camera.";
  }

  async function changeZoom(ratio) {
    const track = state.stream?.getVideoTracks()[0];
    if (!track || state.cameraChanging) return;
    state.cameraChanging = true;
    els.shutterBtn.disabled = true;
    stopAlignmentLoop();
    try {
      await applyTrackZoom(track, ratio);
      if (track !== state.stream?.getVideoTracks()[0]) return;
      rememberCamera();
      await refreshLensControls();
    } catch (_) {
      if (els.lensStatus) els.lensStatus.textContent = "This zoom isn't available. Try Full camera.";
    } finally {
      if (track === state.stream?.getVideoTracks()[0]) {
        state.cameraChanging = false;
        els.shutterBtn.disabled = false;
        if (state.phase === "camera-after" && state.beforeFeatures) startAlignmentLoop();
      }
    }
  }

  async function switchCamera(preference, facingMode = state.facingMode) {
    if (state.cameraChanging) return;
    const previous = state.stream ? currentCamera() : state.cameraPreference || { facingMode: state.facingMode };
    state.facingMode = facingMode;
    state.lastAlignment = null;
    if (state.phase === "camera-after") updateAlignmentUi(null);
    try {
      if (!await openCameraStream(preference, Boolean(preference?.deviceId))) return;
    } catch (_) {
      state.facingMode = previous.facingMode;
      try { if (!await openCameraStream(previous)) return; }
      catch (err) { showError(formatCameraError(err)); return; }
      if (els.lensStatus) els.lensStatus.textContent = "That lens could not open. Try Full camera.";
    }
    startHudRenderLoop();
    if (state.phase === "camera-after" && state.beforeFeatures) startAlignmentLoop();
  }

  function formatCameraError(err) {
    const name = err?.name || "", msg = err?.message || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return "Camera permission was denied. Allow camera access in your browser site settings, or use the phone camera app button below.";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return "No camera was found on this device. You can still compare photos from your library.";
    }
    return `Could not start live camera (${name || "Error"}${msg ? ": " + msg : ""}). You can still use your phone's camera app below.`;
  }

  /* -------------------- Camera Alignment HUD -------------------- */

  function drawGhostOverlay() {
    if (!state.beforeCanvas) return;
    const isPeek = state.hudPeeking, mode = state.overlayMode;
    const source = isPeek || mode === "ghost" ? state.beforeCanvas : state.beforeEdgeCanvas || state.beforeCanvas;
    els.ghost.width = source.width; els.ghost.height = source.height;
    const ctx = els.ghost.getContext("2d");
    ctx.clearRect(0, 0, els.ghost.width, els.ghost.height);
    ctx.drawImage(source, 0, 0);

    if (isPeek) {
      els.ghost.style.opacity = "1"; els.ghost.style.mixBlendMode = "normal"; show(els.ghost, true);
    } else if (mode === "flicker") {
      show(els.ghost, false);
    } else if (mode === "edges") {
      els.ghost.style.opacity = String(state.overlayOpacity); els.ghost.style.mixBlendMode = "screen"; show(els.ghost, true);
    } else {
      els.ghost.style.opacity = String(Math.min(0.85, state.overlayOpacity * 0.78)); els.ghost.style.mixBlendMode = "normal"; show(els.ghost, true);
    }
  }

  function setOverlayMode(mode) {
    state.overlayMode = mode;
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.overlay === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    show(els.overlayOpacityWrap, mode !== "flicker");
    show(els.hudPeekBtn, mode === "flicker");
    drawGhostOverlay();
  }

  function setShutterProgress(fraction) {
    els.shutterProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction))));
  }

  function renderHudCanvas() {
    const canvas = els.alignHud;
    const rect = els.cameraStage.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    const padX = w * 0.08, padY = h * 0.14, fw = w - padX * 2, fh = h - padY * 2;
    const a = state.lastAlignment, aligned = Boolean(a && a.score >= 70 && a.inliers >= 8);
    const bracketLen = Math.min(w, h) * 0.055;
    ctx.strokeStyle = aligned ? "rgba(74, 222, 128, 0.95)" : "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = (aligned ? 4 : 2.5) * dpr;
    ctx.lineCap = "round";
    for (const [cx, cy, sx, sy] of [[padX, padY, 1, 1], [w - padX, padY, -1, 1], [padX, h - padY, 1, -1], [w - padX, h - padY, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * bracketLen, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * bracketLen); ctx.stroke();
    }

    if (state.phase === "camera-after") {
      if (a && a.quad && a.inliers >= 8) {
        ctx.save();
        ctx.strokeStyle = aligned ? "rgba(74, 222, 128, 0.9)" : "rgba(251, 191, 36, 0.8)";
        ctx.lineWidth = 2.5 * dpr;
        ctx.setLineDash(aligned ? [] : [8 * dpr, 6 * dpr]);
        ctx.beginPath();
        a.quad.forEach(([qx, qy], idx) => {
          const px = padX + qx * fw, py = padY + qy * fh;
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath(); ctx.stroke(); ctx.restore();
      }
      if (state.beforeOrientation && state.liveOrientation) {
        const dBeta = state.liveOrientation.beta - state.beforeOrientation.beta;
        const dGamma = state.liveOrientation.gamma - state.beforeOrientation.gamma;
        const imuOk = Math.hypot(dBeta, dGamma) < 4.5;
        const cx = w / 2, cy = h / 2, r = 24 * dpr, maxOffset = 68 * dpr;
        const ox = Math.max(-maxOffset, Math.min(maxOffset, dGamma * 2.6 * dpr));
        const oy = Math.max(-maxOffset, Math.min(maxOffset, dBeta * 2.6 * dpr));
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = imuOk ? "rgba(74, 222, 128, 0.9)" : "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2 * dpr; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 7 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = imuOk ? "#4ade80" : "#fbbf24"; ctx.fill();
      }
    }
    if (state.phase === "camera-before" || state.phase === "camera-after") {
      state.hudRafId = requestAnimationFrame(renderHudCanvas);
    }
  }

  function startHudRenderLoop() { stopHudRenderLoop(); state.hudRafId = requestAnimationFrame(renderHudCanvas); }
  function stopHudRenderLoop() { if (state.hudRafId) cancelAnimationFrame(state.hudRafId); state.hudRafId = null; }

  function alignmentInstruction(a) {
    if (!a || a.inliers < 8) return ["Match the cyan outlines", "Point at fixed landmarks."];
    const moves = [];
    if (a.dx > 0.045) moves.push("Move left"); else if (a.dx < -0.045) moves.push("Move right");
    if (a.dy > 0.05) moves.push("Tilt up"); else if (a.dy < -0.05) moves.push("Tilt down");
    if (a.scale < 0.90) moves.push("Step back"); else if (a.scale > 1.11) moves.push("Step closer");
    if (Math.abs(a.angle) > 5) moves.push(a.angle > 0 ? "Rotate left" : "Rotate right");
    if (a.perspective > 0.2) moves.push("Level tilt");
    if (!moves.length && a.score >= 70) return ["Good lock — hold steady!", `${a.inliers} landmarks`];
    if (!moves.length) return ["Almost there — fine tune edges", `${a.inliers} landmarks`];
    return [moves.slice(0, 2).join(" · "), `${a.inliers} landmarks`];
  }

  function updateAlignmentUi(a) {
    state.lastAlignment = a;
    const score = a?.score || 0, [title] = alignmentInstruction(a);
    const locked = Boolean(a && score >= 70 && a.inliers >= 8);
    const close = Boolean(a && score >= 45 && !locked);
    els.guidanceText.textContent = title;
    els.alignmentScore.textContent = a ? `${score}%` : "—";
    els.alignmentMeter.style.width = `${score}%`;
    els.alignmentBadge.classList.toggle("locked", locked);
    els.alignmentBadge.classList.toggle("close", close);
    els.alignmentBadge.textContent = locked ? `Aligned · ${score}%` : (a ? `${title} · ${score}%` : "Line up outlines");
    els.shutterBtn.classList.toggle("aligned", locked);

    if (locked && state.autoSnap) {
      state.steadyTicks++;
      setShutterProgress(state.steadyTicks / 3);
      if (state.steadyTicks >= 3) {
        state.steadyTicks = 0; setShutterProgress(0); haptic(40); captureAfterFromCamera();
      }
    } else {
      state.steadyTicks = 0; setShutterProgress(0);
    }
  }

  function startAlignmentLoop() {
    stopAlignmentLoop();
    const tick = async () => {
      if (state.phase !== "camera-after" || state.alignmentBusy || state.cameraChanging || !state.stream) return;
      state.alignmentBusy = true;
      try {
        if (!state.cv || !state.beforeFeatures) { updateAlignmentUi(null); return; }
        const current = canvasFromVideo(LIVE_ALIGN_MAX);
        const beforeRatio = state.beforeCanvas.width / state.beforeCanvas.height;
        if (Math.abs(current.width / current.height - beforeRatio) > 0.22) {
          els.guidanceText.textContent = "Rotate phone to match Before orientation";
          els.alignmentBadge.textContent = "Rotate phone";
          els.alignmentScore.textContent = "—";
          state.steadyTicks = 0; setShutterProgress(0); return;
        }
        updateAlignmentUi(matchAgainstStoredBefore(current));
      } catch (_) { updateAlignmentUi(null); }
      finally { state.alignmentBusy = false; }
    };
    tick();
    state.alignmentTimer = window.setInterval(tick, 420);
  }

  function stopAlignmentLoop() {
    if (state.alignmentTimer) clearInterval(state.alignmentTimer);
    state.alignmentTimer = null; state.steadyTicks = 0; setShutterProgress(0);
  }

  /* -------------------- Sidebar & Drawer -------------------- */

  function openDrawer() {
    els.sceneSidebar.classList.add("open");
    show(els.drawerBackdrop, true);
  }

  function closeDrawer() {
    els.sceneSidebar.classList.remove("open");
    show(els.drawerBackdrop, false);
  }

  function renderSidebar() {
    els.sceneList.replaceChildren();
    for (const scene of state.scenes) {
      const shots = getShotsForScene(scene.id);
      const done = shots.filter((s) => s.status === "done").length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scene-nav-item ${scene.id === state.activeSceneId ? "active" : ""}`;
      btn.innerHTML = `<span class="scene-nav-name"></span><span class="scene-nav-count"></span>`;
      btn.querySelector(".scene-nav-name").textContent = scene.name;
      const countEl = btn.querySelector(".scene-nav-count");
      if (shots.length > 0) {
        countEl.textContent = done > 0 ? `${done}/${shots.length}` : String(shots.length);
      } else {
        countEl.classList.add("hidden");
      }
      btn.addEventListener("click", () => {
        selectScene(scene.id);
        closeDrawer();
      });
      els.sceneList.appendChild(btn);
    }
  }

  function selectScene(sceneId) {
    state.activeSceneId = sceneId;
    localStorage.setItem("is_it_clean_active_scene", sceneId);
    setScreen("scene");
  }

  async function addNewScene() {
    const num = state.scenes.length + 1;
    const scene = { id: uid("sc"), name: `Scene ${num}`, createdAt: Date.now() };
    state.scenes.push(scene);
    await dbPut(SCENES_STORE, scene);
    selectScene(scene.id);
    closeDrawer();
    setTimeout(() => {
      els.sceneTitleInput.focus();
      els.sceneTitleInput.select();
    }, 50);
  }

  async function renameActiveScene(newName) {
    const scene = getActiveScene();
    if (!scene) return;
    const cleaned = newName.trim();
    if (!cleaned) {
      els.sceneTitleInput.value = scene.name;
      return;
    }
    if (cleaned === scene.name) return;
    scene.name = cleaned;
    await dbPut(SCENES_STORE, scene);
    els.mobileSceneName.textContent = scene.name;
    renderSidebar();
  }

  async function deleteActiveScene() {
    if (state.scenes.length <= 1) return;
    const scene = getActiveScene();
    if (!scene) return;
    const sceneShots = getShotsForScene(scene.id);
    for (const sh of sceneShots) await dbDelete(SHOTS_STORE, sh.id);
    state.shots = state.shots.filter((sh) => sh.sceneId !== scene.id);
    state.scenes = state.scenes.filter((s) => s.id !== scene.id);
    await dbDelete(SCENES_STORE, scene.id);
    selectScene(state.scenes[0].id);
  }

  /* -------------------- Active Scene View -------------------- */

  function setScreen(phase) {
    state.phase = phase;
    stopAutoBlink();
    const isCamera = phase === "camera-before" || phase === "camera-after";
    show(els.appLayout, !isCamera);
    show(els.cameraSection, isCamera);
    show(els.sceneView, phase === "scene");
    show(els.result, phase === "result");
    show(els.errorCard, phase === "error");
    show(els.backToSceneTop, phase === "result");

    if (phase === "scene") {
      renderSidebar();
      renderActiveScene();
    }
  }

  function renderActiveScene() {
    const scene = getActiveScene();
    if (!scene) return;
    els.sceneTitleInput.value = scene.name;
    els.mobileSceneName.textContent = scene.name;
    els.backSceneName.textContent = scene.name;
    show(els.deleteSceneBtn, state.scenes.length > 1);

    const shots = getShotsForScene(scene.id);
    const waiting = shots.filter((s) => s.status !== "done").length;
    const done = shots.filter((s) => s.status === "done").length;

    els.statTotal.textContent = String(shots.length);
    els.statWaiting.textContent = String(waiting);
    els.statDone.textContent = String(done);
    show(els.sceneStats, shots.length > 0);
    show(els.emptySceneCard, shots.length === 0);
    show(els.shotsPanel, shots.length > 0);
    show(els.clearDoneBtn, done > 0);

    els.startCameraLabel.textContent = "Take Before photo";
    if (els.guidedBeforeBtn) els.guidedBeforeBtn.textContent = "Phone camera";
    if (els.guidedAfterBtn) els.guidedAfterBtn.textContent = "Phone camera";
    els.shotsHeading.textContent = `${shots.length} ${shots.length === 1 ? "Shot" : "Shots"} in ${scene.name}`;
    els.sceneSubtitle.textContent = shots.length === 0
      ? "Take as many Before & After shots of this scene as you want — room, desk, yard, or outdoors."
      : `${waiting > 0 ? `${waiting} waiting for After` : "All shots compared"} · tap any completed shot to fade & compare.`;

    els.shotList.replaceChildren();
    // Group shots automatically by day (Today, Yesterday, formatted date)
    const groups = new Map();
    for (const shot of shots) {
      const label = dayGroupLabel(shot.createdAt);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(shot);
    }
    const multipleDays = groups.size > 1;
    for (const [label, list] of groups.entries()) {
      const grp = document.createElement("div");
      grp.className = "day-group";
      if (multipleDays || label !== "Today") {
        const heading = document.createElement("p");
        heading.className = "day-label";
        heading.textContent = label;
        grp.appendChild(heading);
      }
      for (const shot of list) grp.appendChild(buildShotCard(shot));
      els.shotList.appendChild(grp);
    }
  }

  function buildShotCard(shot) {
    ensureShotCaptures(shot);
    const caps = shot.captures;
    const isDone = caps.length >= 2;
    const card = document.createElement("article");
    card.className = `shot-card ${isDone ? "is-done" : "is-waiting"}`;

    const thumb = document.createElement("div");
    thumb.className = "shot-thumb";
    if (isDone) {
      const first = caps[0];
      const latest = caps[caps.length - 1];
      const split = document.createElement("div");
      split.className = "shot-thumb-split";
      const imgB = document.createElement("img"); imgB.src = first.dataUrl; imgB.alt = `${shot.label} before`;
      const imgA = document.createElement("img"); imgA.src = latest.alignedDataUrl || latest.dataUrl; imgA.alt = `${shot.label} after`;
      const div = document.createElement("div"); div.className = "shot-thumb-divider";
      split.append(imgB, imgA, div);
      thumb.appendChild(split);
    } else {
      const img = document.createElement("img"); img.src = caps[0]?.dataUrl || shot.beforeDataUrl; img.alt = `${shot.label} photo`;
      thumb.appendChild(img);
    }
    const badge = document.createElement("span");
    badge.className = `thumb-status ${isDone ? "done" : "waiting"}`;
    badge.textContent = isDone
      ? (caps.length > 2 ? `${caps.length} photos` : "Compared")
      : `1 photo · ${formatElapsed(shot.createdAt)}`;
    thumb.appendChild(badge);

    const body = document.createElement("div");
    body.className = "shot-body";
    const title = document.createElement("div");
    title.className = "shot-title";
    title.textContent = shot.label || "Shot";
    const meta = document.createElement("div");
    meta.className = "shot-meta";
    meta.textContent = isDone
      ? `${formatTime(caps[0].takenAt)} → ${formatTime(caps[caps.length - 1].takenAt)}`
      : `Taken at ${formatTime(shot.createdAt)}`;
    if (caps[0]?.photoLens) meta.textContent += " · " + photoLensLabel(caps[0].photoLens);
    else if (caps[0]?.nativeCamera) meta.textContent += " · " + caps[0].nativeCamera.label + " " + caps[0].nativeCamera.zoom + "×";
    body.append(title, meta);

    // Score chips (either pairwise or single-photo!)
    const strip = document.createElement("div");
    strip.className = "shot-score-strip";
    if (isDone && shot.aiResult && shot.aiResult.comparable) {
      const d = Number(shot.aiResult.improvement || 0);
      const chip = document.createElement("span");
      chip.className = `score-chip ${d > 3 ? "pos" : d < -3 ? "neg" : "neutral"}`;
      chip.textContent = `AI ${d > 0 ? "+" : ""}${d} (${shot.aiResult.before_score}→${shot.aiResult.after_score})`;
      strip.appendChild(chip);
    } else if (!isDone && shot.singleAiResult && shot.singleAiResult.scorable) {
      const s = Number(shot.singleAiResult.score);
      const chip = document.createElement("span");
      chip.className = `score-chip ${s >= 70 ? "pos" : s < 45 ? "neg" : "neutral"}`;
      chip.textContent = `Cleanliness ${s}/100`;
      strip.appendChild(chip);
    }
    if (isDone && shot.cvMetrics) {
      const e = shot.cvMetrics.edgeReductionPct;
      const chip = document.createElement("span");
      chip.className = `score-chip ${e > 3 ? "pos" : e < -3 ? "neg" : "neutral"}`;
      chip.textContent = `Edges ${e > 0 ? "+" : ""}${e}%`;
      strip.appendChild(chip);
    }
    if (strip.children.length > 0) body.appendChild(strip);

    const actions = document.createElement("div");
    actions.className = "shot-actions";
    if (isDone) {
      const openBtn = document.createElement("button");
      openBtn.type = "button"; openBtn.className = "primary"; openBtn.textContent = "Open Fade Studio";
      openBtn.addEventListener("click", (e) => { e.stopPropagation(); openShotStudio(shot.id); });
      actions.appendChild(openBtn);

      const addNextBtn = document.createElement("button");
      addNextBtn.type = "button"; addNextBtn.className = "shot-icon-btn"; addNextBtn.textContent = "＋ Add shot";
      addNextBtn.addEventListener("click", (e) => { e.stopPropagation(); openGuidedCapture("after", shot.id, true); });
      actions.appendChild(addNextBtn);
    } else {
      const afterBtn = document.createElement("button");
      afterBtn.type = "button"; afterBtn.className = "primary"; afterBtn.textContent = "Line up After";
      afterBtn.addEventListener("click", (e) => { e.stopPropagation(); openGuidedCapture("after", shot.id, true); });
      actions.appendChild(afterBtn);

      const scoreSingleBtn = document.createElement("button");
      scoreSingleBtn.type = "button"; scoreSingleBtn.className = "shot-icon-btn"; scoreSingleBtn.textContent = "Score photo";
      scoreSingleBtn.addEventListener("click", (e) => { e.stopPropagation(); openShotStudio(shot.id); });
      actions.appendChild(scoreSingleBtn);

    }

    const guidedBtn = document.createElement("button");
    guidedBtn.type = "button"; guidedBtn.className = "shot-icon-btn"; guidedBtn.textContent = "Phone camera";
    guidedBtn.addEventListener("click", (e) => { e.stopPropagation(); showAfterReference(shot.id, true); });
    actions.appendChild(guidedBtn);

    const fileBtn = document.createElement("button");
    fileBtn.type = "button"; fileBtn.className = "shot-icon-btn"; fileBtn.textContent = "Import photo";
    fileBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openSinglePhotoPicker("after", shot.id, true);
    });
    actions.appendChild(fileBtn);

    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "shot-icon-btn danger"; delBtn.textContent = "✕";
    delBtn.setAttribute("aria-label", `Delete ${shot.label}`);
    delBtn.addEventListener("click", (e) => { e.stopPropagation(); removeShot(shot.id); });
    actions.appendChild(delBtn);

    body.appendChild(actions);
    card.append(thumb, body);
    if (isDone) card.addEventListener("click", () => openShotStudio(shot.id));
    return card;
  }

  /* -------------------- Camera Capture Flows (Zero-Modal!) -------------------- */

  async function enterCameraBefore() {
    const scene = getActiveScene();
    state.cameraTargetMode = "new-before";
    state.cameraTargetShotId = null;

    setScreen("camera-before");
    show(els.ghost, false);
    show(els.afterControls, false);
    show(els.autoSnapToggle, false);
    show(els.beforeThumbBtn, false);
    show(els.thumbSpacer, true);
    els.alignmentBadge.classList.remove("locked", "close");
    els.alignmentBadge.textContent = `${scene ? scene.name : "Scene"} · Before`;
    els.shutterBtn.classList.remove("aligned");
    els.cameraHint.textContent = "Include fixed landmarks (walls, furniture, trees, horizon) so After locks easily.";

    enableOrientationSensorNonBlocking();
    try {
      const preferred = readCameraPreference();
      state.facingMode = preferred?.facingMode || "environment";
      if (!await openCameraStream(preferred)) return;
      startHudRenderLoop();
      waitForOpenCv();
    } catch (err) {
      showError(formatCameraError(err));
    }
  }

  async function enterCameraAfterForShot(shotId, appendMode = true) {
    const shot = ensureShotCaptures(getShot(shotId));
    const refCap = shot?.captures?.[0];
    if (!shot || !refCap?.dataUrl) return;
    state.activeShotId = shot.id;
    state.cameraTargetMode = "after";
    state.cameraTargetShotId = shot.id;
    state.cameraAppendMode = appendMode;

    setScreen("camera-after");
    show(els.afterControls, true);
    show(els.autoSnapToggle, true);
    show(els.beforeThumbBtn, true);
    show(els.thumbSpacer, false);
    els.alignmentBadge.classList.remove("locked", "close");
    els.alignmentBadge.textContent = `${shot.label} · Line up`;
    els.cameraHint.textContent = "Line up the cyan outlines until the ring turns green — or tap shutter anytime.";

    enableOrientationSensorNonBlocking();
    try {
      const preferred = refCap.camera || readCameraPreference();
      state.facingMode = preferred?.facingMode || "environment";
      const img = await loadImageFromUrl(refCap.dataUrl);
      if (state.phase !== "camera-after" || state.cameraTargetShotId !== shotId) return;
      state.beforeCanvas = canvasFromImage(img, CAPTURE_MAX);
      state.beforeEdgeCanvas = buildEdgeOutlineCanvas(state.beforeCanvas);
      state.beforeOrientation = refCap.orientation || shot.orientation || null;
      deleteFeatures(state.beforeFeatures);
      state.beforeFeatures = null;

      els.beforeThumbImg.src = canvasDataUrl(scaledCanvas(state.beforeCanvas, 160), 0.7);
      setOverlayMode(state.overlayMode);

      if (!await openCameraStream(preferred)) return;
      startHudRenderLoop();

      waitForOpenCv().then((ready) => {
        if (!ready || !state.cv || state.phase !== "camera-after") return;
        if (!state.beforeFeatures && state.beforeCanvas) {
          try { state.beforeFeatures = computeFeatures(state.beforeCanvas, LIVE_ALIGN_MAX); }
          catch (_) { state.beforeFeatures = null; }
        }
        startAlignmentLoop();
      });
    } catch (err) {
      showError(formatCameraError(err));
    }
  }

  async function captureBeforeFromCamera() {
    if (state.cameraChanging || !state.stream || !els.camera.videoWidth) return;
    flash();
    haptic(25);
    const canvas = canvasFromVideo(CAPTURE_MAX);
    const orientation = state.liveOrientation ? { ...state.liveOrientation } : null;
    const camera = currentCamera();
    stopStream();
    await addBeforeShotToActiveScene(canvas, orientation, camera);
  }

  async function addBeforeShotToActiveScene(canvas, orientation = null, camera = null, photoLens = null, nativeCamera = null) {
    const scene = getActiveScene();
    if (!scene) return;
    const existing = getShotsForScene(scene.id);
    const now = Date.now();
    const url = canvasDataUrl(canvas, 0.86);
    const shot = {
      id: uid("sh"),
      sceneId: scene.id,
      label: `Shot ${existing.length + 1}`,
      status: "waiting",
      createdAt: now,
      completedAt: null,
      beforeDataUrl: url,
      afterDataUrl: null,
      alignedDataUrl: null,
      warpValid: false,
      orientation,
      captures: [
        { id: uid("cap"), dataUrl: url, alignedDataUrl: url, warpValid: false, orientation, camera, photoLens, nativeCamera, takenAt: now },
      ],
      cvMetrics: null,
      aiResult: null,
      singleAiResult: null,
    };
    await upsertShot(shot);
    setScreen("scene");
  }

  async function captureAfterFromCamera() {
    if (state.cameraChanging || !state.stream || !els.camera.videoWidth) return;
    flash();
    haptic(35);
    stopAlignmentLoop();
    const canvas = canvasFromVideo(CAPTURE_MAX);
    stopStream();
    await finalizeShotComparison(state.activeShotId, canvas);
  }

  /* -------------------- Comparison Studio & Async AI -------------------- */

  async function finalizeShotComparison(shotId, afterCanvas, photoLens = null, nativeCamera = null) {
    const shot = ensureShotCaptures(getShot(shotId));
    if (!shot) return;
    state.activeShotId = shot.id;

    const refCap = shot.captures[0];
    if (!state.beforeCanvas && refCap?.dataUrl) {
      const img = await loadImageFromUrl(refCap.dataUrl);
      state.beforeCanvas = canvasFromImage(img, CAPTURE_MAX);
    }

    let alignment = null;
    if (state.cv) {
      try { alignment = estimateHomography(state.beforeCanvas, afterCanvas, 900); }
      catch (_) { alignment = null; }
    }

    const warpValid = Boolean(alignment && alignment.inliers >= 8);
    const alignedCanvas = warpValid ? warpAfter(afterCanvas, state.beforeCanvas, alignment) : cloneCanvas(afterCanvas);

    const newCapture = {
      id: uid("cap"),
      dataUrl: canvasDataUrl(afterCanvas, 0.85),
      alignedDataUrl: warpValid ? canvasDataUrl(alignedCanvas, 0.85) : null,
      warpValid,
      photoLens,
      nativeCamera,
      orientation: state.liveOrientation ? { ...state.liveOrientation } : null,
      takenAt: Date.now(),
    };

    if (!state.cameraAppendMode && shot.captures.length >= 2) {
      shot.captures[shot.captures.length - 1] = newCapture;
    } else {
      shot.captures.push(newCapture);
    }

    shot.status = "done";
    shot.completedAt = newCapture.takenAt;
    shot.afterDataUrl = newCapture.dataUrl;
    shot.alignedDataUrl = newCapture.alignedDataUrl;
    shot.warpValid = warpValid;
    shot.aiResult = null;
    await upsertShot(shot);
    renderSidebar();

    await openShotStudio(shot.id, 0, shot.captures.length - 1, true);
  }

  function populateTimelineSelectors(shot) {
    const caps = shot.captures;
    const multi = caps.length >= 3;
    show(els.timelineBar, multi);
    if (!multi) return;

    els.compareASelect.replaceChildren();
    els.compareBSelect.replaceChildren();
    caps.forEach((cap, idx) => {
      const text = `#${idx + 1} · ${dayGroupLabel(cap.takenAt)} ${formatTime(cap.takenAt)}`;
      const optA = document.createElement("option");
      optA.value = String(idx); optA.textContent = text;
      const optB = document.createElement("option");
      optB.value = String(idx); optB.textContent = text;
      els.compareASelect.appendChild(optA);
      els.compareBSelect.appendChild(optB);
    });
    els.compareASelect.value = String(state.compareAIndex);
    els.compareBSelect.value = String(state.compareBIndex);
  }

  async function openShotStudio(shotId, idxA = null, idxB = null, forceFreshAi = false) {
    const shot = ensureShotCaptures(getShot(shotId));
    if (!shot || !shot.captures.length) return;
    state.activeShotId = shot.id;
    const caps = shot.captures;

    // Single-photo cleanliness mode!
    if (caps.length === 1) {
      state.studioIsSingle = true;
      const img = await loadImageFromUrl(caps[0].dataUrl);
      state.beforeCanvas = canvasFromImage(img, CAPTURE_MAX);
      state.afterCanvas = null;
      state.alignedCanvas = null;
      state.heatmapCanvas = null;
      state.aiDeltaCanvas = null;

      setScreen("result");
      const scene = getActiveScene();
      els.studioShotTitle.textContent = `${scene ? scene.name + " · " : ""}${shot.label || "Shot"}`;
      els.studioTimestamp.textContent = `Single photo · ${dayGroupLabel(caps[0].takenAt)} ${formatTime(caps[0].takenAt)}`;
      els.scoreLabHeading.textContent = "Is it clean?";
      show(els.warpToggleBtn, false);
      show(els.retakeAfterTop, false);
      show(els.timelineBar, false);
      show(els.studioModesBar, false);
      show(els.fadeControls, false);
      show(els.splitControls, false);
      show(els.flickerControls, false);
      show(els.heatmapControls, false);
      show(els.splitLine, false);
      show(els.heatmapOverlay, false);
      show(els.afterLayer, false);
      show(els.aiDeltaToggleWrap, false);

      els.beforeImage.src = caps[0].dataUrl;
      els.compareBadge.textContent = "Single photo";

      const singleCv = computeSinglePhotoCvMetrics(state.beforeCanvas);
      renderSingleCvMetrics(singleCv);

      if (shot.singleAiResult && !forceFreshAi) renderSingleAiResult(shot.singleAiResult);
      else requestSingleAiScore(shot.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Pairwise Before <-> After mode (supports 2 or 3+ timeline captures!)
    state.studioIsSingle = false;
    state.compareAIndex = idxA != null ? Math.max(0, Math.min(caps.length - 1, idxA)) : 0;
    state.compareBIndex = idxB != null ? Math.max(0, Math.min(caps.length - 1, idxB)) : caps.length - 1;
    if (state.compareAIndex === state.compareBIndex) {
      state.compareAIndex = 0;
      state.compareBIndex = caps.length - 1;
    }

    const capA = caps[state.compareAIndex];
    const capB = caps[state.compareBIndex];
    const [imgA, imgB] = await Promise.all([
      loadImageFromUrl(capA.alignedDataUrl || capA.dataUrl),
      loadImageFromUrl(capB.dataUrl),
    ]);
    state.beforeCanvas = canvasFromImage(imgA, CAPTURE_MAX);
    state.afterCanvas = canvasFromImage(imgB, CAPTURE_MAX);

    if (capB.alignedDataUrl && capB.warpValid) {
      const alImg = await loadImageFromUrl(capB.alignedDataUrl);
      state.alignedCanvas = canvasFromImage(alImg, CAPTURE_MAX);
      state.warpValid = true; state.useWarp = true;
      els.warpToggleBtn.textContent = "Aligned ✓";
      els.warpToggleBtn.classList.add("active");
      els.warpToggleBtn.disabled = false;
    } else {
      state.alignedCanvas = cloneCanvas(state.afterCanvas);
      state.warpValid = false; state.useWarp = false;
      els.warpToggleBtn.textContent = "Raw";
      els.warpToggleBtn.classList.remove("active");
      els.warpToggleBtn.disabled = true;
    }

    const activeAfter = state.useWarp ? state.alignedCanvas : state.afterCanvas;
    const local = computeLocalMetricsAndHeatmap(state.beforeCanvas, activeAfter);
    state.heatmapCanvas = local.heatmapCanvas;
    state.aiDeltaCanvas = local.aiDeltaCanvas;
    state.cvMetrics = {
      changedPercent: local.changedPercent,
      edgeReductionPct: local.edgeReductionPct,
      beforeEdgePct: local.beforeEdgePct,
      afterEdgePct: local.afterEdgePct,
      hfReductionPct: local.hfReductionPct,
      openSurfaceGainPts: local.openSurfaceGainPts,
      beforeOpenPct: local.beforeOpenPct,
      afterOpenPct: local.afterOpenPct,
    };

    if (state.compareAIndex === 0 && state.compareBIndex === caps.length - 1) {
      shot.cvMetrics = state.cvMetrics;
      await upsertShot(shot);
    }

    setScreen("result");
    show(els.warpToggleBtn, true);
    show(els.retakeAfterTop, true);
    show(els.studioModesBar, true);
    show(els.afterLayer, true);
    show(els.aiDeltaToggleWrap, true);
    els.aiDeltaToggle.checked = state.includeDeltaForAi;
    els.scoreLabHeading.textContent = "Is it cleaner?";

    const scene = getActiveScene();
    els.studioShotTitle.textContent = `${scene ? scene.name + " · " : ""}${shot.label || "Shot"}`;
    els.studioTimestamp.textContent = `#${state.compareAIndex + 1} (${formatTime(capA.takenAt)}) → #${state.compareBIndex + 1} (${formatTime(capB.takenAt)})`;
    const lensResult = comparePhotoLenses(capA.photoLens, capB.photoLens);
    if (capA.photoLens || capB.photoLens) els.studioTimestamp.textContent += " · " + lensResult.reason;
    if (!state.warpValid) els.studioTimestamp.textContent += " · Automatic alignment unavailable; retake from the same position for a fair comparison.";
    populateTimelineSelectors(shot);

    els.beforeImage.src = capA.alignedDataUrl || capA.dataUrl;
    els.afterImage.src = state.useWarp ? (capB.alignedDataUrl || capB.dataUrl) : capB.dataUrl;
    els.heatmapOverlay.src = state.heatmapCanvas.toDataURL("image/png");
    els.changedPercent.textContent = `About ${state.cvMetrics.changedPercent}% of the aligned view changed (outlined in yellow/magenta).`;

    renderCvMetrics(state.cvMetrics);
    setStudioMode("fade");
    setFadeValue(100);

    const isDefaultPair = state.compareAIndex === 0 && state.compareBIndex === caps.length - 1;
    if (isDefaultPair && shot.aiResult && !forceFreshAi) renderAiResult(shot.aiResult);
    else requestAiScore(shot.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSingleCvMetrics(m) {
    els.cvEdgeDelta.textContent = `${m.edgePct}%`;
    els.cvEdgeDelta.className = "metric-val";
    els.cvEdgeBar.style.width = `${Math.min(100, m.edgePct * 2.5)}%`;
    els.cvEdgeBar.className = "metric-bar-fill neutral";
    els.cvEdgeDetail.textContent = "Current structural & clutter edge density";

    els.cvHfDelta.textContent = `${m.hfMean}`;
    els.cvHfDelta.className = "metric-val";
    els.cvHfBar.style.width = `${Math.min(100, m.hfMean * 3)}%`;
    els.cvHfBar.className = "metric-bar-fill neutral";
    els.cvHfDetail.textContent = "High-frequency visual complexity index";

    els.cvOpenDelta.textContent = `${m.openPct}%`;
    els.cvOpenDelta.className = `metric-val ${m.openPct >= 55 ? "pos" : ""}`;
    els.cvOpenBar.style.width = `${m.openPct}%`;
    els.cvOpenBar.className = "metric-bar-fill";
    els.cvOpenDetail.textContent = "Smooth open surfaces (floor, wall, counter)";

    els.cvChangeVal.textContent = "—";
    els.cvChangeBar.style.width = "0%";
    els.cvChangeDetail.textContent = "Add a 2nd photo to measure before/after delta";
  }

  function renderCvMetrics(m) {
    const fmtSigned = (v, suffix = "%") => `${v > 0 ? "+" : ""}${v}${suffix}`;
    els.cvEdgeDelta.textContent = fmtSigned(m.edgeReductionPct, "%");
    els.cvEdgeDelta.className = `metric-val ${m.edgeReductionPct > 3 ? "pos" : m.edgeReductionPct < -3 ? "neg" : ""}`;
    els.cvEdgeBar.style.width = `${Math.min(100, Math.abs(m.edgeReductionPct) * 1.4)}%`;
    els.cvEdgeBar.className = `metric-bar-fill ${m.edgeReductionPct < -3 ? "neg" : ""}`;
    els.cvEdgeDetail.textContent = `Edge density ${m.beforeEdgePct}% → ${m.afterEdgePct}%`;

    els.cvHfDelta.textContent = fmtSigned(m.hfReductionPct, "%");
    els.cvHfDelta.className = `metric-val ${m.hfReductionPct > 3 ? "pos" : m.hfReductionPct < -3 ? "neg" : ""}`;
    els.cvHfBar.style.width = `${Math.min(100, Math.abs(m.hfReductionPct) * 1.4)}%`;
    els.cvHfBar.className = `metric-bar-fill ${m.hfReductionPct < -3 ? "neg" : ""}`;
    els.cvHfDetail.textContent = m.hfReductionPct >= 0 ? "Less high-frequency visual noise" : "More high-frequency detail";

    els.cvOpenDelta.textContent = fmtSigned(m.openSurfaceGainPts, " pts");
    els.cvOpenDelta.className = `metric-val ${m.openSurfaceGainPts > 1 ? "pos" : m.openSurfaceGainPts < -1 ? "neg" : ""}`;
    els.cvOpenBar.style.width = `${Math.min(100, Math.abs(m.openSurfaceGainPts) * 2.5)}%`;
    els.cvOpenBar.className = `metric-bar-fill ${m.openSurfaceGainPts < -1 ? "neg" : ""}`;
    els.cvOpenDetail.textContent = `Smooth open area ${m.beforeOpenPct}% → ${m.afterOpenPct}%`;

    els.cvChangeVal.textContent = `${m.changedPercent}%`;
    els.cvChangeBar.style.width = `${m.changedPercent}%`;
    els.cvChangeDetail.textContent = m.changedPercent < 4 ? "Very little changed in frame" : "Exposure-normalized changed pixels";
  }

  async function requestSingleAiScore(shotId) {
    if (state.aiAbortController) state.aiAbortController.abort();
    const controller = new AbortController();
    state.aiAbortController = controller;

    els.roomType.textContent = "Scoring…";
    show(els.aiLoading, true); show(els.aiReady, false); show(els.aiError, false);
    show(els.rubricSection, false); show(els.notesSection, false);

    try {
      const res = await fetch("api/score-single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: canvasDataUrl(state.beforeCanvas, 0.85) }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Scoring failed (${res.status})`);
      if (controller.signal.aborted) return;

      const shot = getShot(shotId);
      if (shot) {
        shot.singleAiResult = data;
        await upsertShot(shot);
      }
      if (state.activeShotId === shotId && state.phase === "result" && state.studioIsSingle) {
        renderSingleAiResult(data);
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      show(els.aiLoading, false);
      show(els.aiError, true);
      els.roomType.textContent = "CV Only";
      els.aiErrorText.textContent = err.message || "AI scorer unavailable. Local CV metrics are ready below.";
    }
  }

  function renderSingleAiResult(data) {
    show(els.aiLoading, false);
    if (!data.scorable) {
      show(els.aiError, true);
      els.roomType.textContent = "Not scorable";
      els.aiErrorText.textContent = data.summary || "This photo wasn't clear enough to score.";
      return;
    }

    show(els.aiReady, true);
    show(els.scorePairCompact, false);
    els.roomType.textContent = data.room_type || "Scene";
    const s = Number(data.score || 0);
    els.delta.textContent = `${s}/100`;
    els.delta.className = `delta ${s < 45 ? "negative" : s < 70 ? "neutral" : ""}`;

    const labels = { spotless: "Spotless", mostly_clean: "Mostly clean", mixed: "Mixed", cluttered: "Cluttered", very_messy: "Very messy" };
    els.verdict.textContent = labels[data.verdict] || "Scored";
    els.verdict.className = `verdict-pill ${s < 45 ? "negative" : ""}`;
    els.summary.textContent = data.summary || "";
    els.confidence.textContent = `${Math.round(Number(data.confidence || 0) * 100)}% confidence · Single-photo Gemini`;

    const rubric = data.rubric || {};
    const rubricLabels = { floors: "Floor / Ground", surfaces: "Surfaces", linens: "Linens & Bed", trash_dishes: "Trash & Debris", organization: "Orderliness" };
    els.rubricList.replaceChildren();
    const keys = Object.keys(rubric).filter((k) => rubricLabels[k]);
    for (const key of keys) {
      const val = rubric[key];
      const row = document.createElement("div");
      row.className = "rubric-row";
      row.innerHTML = `
        <span class="rubric-name">${rubricLabels[key]}</span>
        <div class="rubric-track"><div class="rubric-after-bar" style="width:${val}%"></div></div>
        <span class="rubric-nums">${val}/100</span>
      `;
      els.rubricList.appendChild(row);
    }
    show(els.rubricSection, keys.length > 0);

    const clean = Array.isArray(data.whats_clean) ? data.whats_clean : [];
    const left = Array.isArray(data.whats_left) ? data.whats_left : [];
    els.whatsCleaner.replaceChildren();
    els.whatsLeft.replaceChildren();
    clean.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; els.whatsCleaner.appendChild(li); });
    left.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; els.whatsLeft.appendChild(li); });
    show(els.cleanerNotesWrap, clean.length > 0);
    show(els.leftNotesWrap, left.length > 0);
    show(els.notesSection, clean.length > 0 || left.length > 0);
  }

  async function requestAiScore(shotId) {
    if (state.aiAbortController) state.aiAbortController.abort();
    const controller = new AbortController();
    state.aiAbortController = controller;

    els.roomType.textContent = "Scoring…";
    show(els.aiLoading, true); show(els.aiReady, false); show(els.aiError, false);
    show(els.rubricSection, false); show(els.notesSection, false);

    try {
      const activeAfter = state.useWarp ? state.alignedCanvas : state.afterCanvas;
      const payload = {
        before: canvasDataUrl(state.beforeCanvas, 0.85),
        after: canvasDataUrl(activeAfter, 0.85),
        heatmap: state.aiDeltaCanvas ? canvasDataUrl(state.aiDeltaCanvas, 0.82) : null,
        include_heatmap: state.includeDeltaForAi,
      };
      const res = await fetch("api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Scoring failed (${res.status})`);
      if (controller.signal.aborted) return;

      const shot = ensureShotCaptures(getShot(shotId));
      if (shot && state.compareAIndex === 0 && state.compareBIndex === shot.captures.length - 1) {
        shot.aiResult = data;
        await upsertShot(shot);
      }
      if (state.activeShotId === shotId && state.phase === "result" && !state.studioIsSingle) {
        renderAiResult(data);
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      show(els.aiLoading, false);
      show(els.aiError, true);
      els.roomType.textContent = "CV Only";
      els.aiErrorText.textContent = err.message || "AI scorer unavailable. Local CV metrics are ready below.";
    }
  }

  function renderAiResult(data) {
    show(els.aiLoading, false);
    if (!data.comparable) {
      show(els.aiError, true);
      els.roomType.textContent = "Not comparable";
      els.aiErrorText.textContent = data.summary || "The AI couldn't fairly compare these views — try retaking After from the same spot.";
      return;
    }

    show(els.aiReady, true);
    show(els.scorePairCompact, true);
    els.roomType.textContent = data.room_type || "Scene";
    const delta = Number(data.improvement || 0);
    els.delta.textContent = `${delta > 0 ? "+" : ""}${delta}`;
    els.delta.className = `delta ${delta < 0 ? "negative" : delta === 0 ? "neutral" : ""}`;

    const labels = { much_cleaner: "Much cleaner", cleaner: "Cleaner", about_same: "About the same", dirtier: "More cluttered", much_dirtier: "Much messier" };
    els.verdict.textContent = labels[data.verdict] || "Compared";
    els.verdict.className = `verdict-pill ${delta < 0 ? "negative" : ""}`;

    els.beforeScore.textContent = data.before_score;
    els.afterScore.textContent = data.after_score;
    els.summary.textContent = data.summary || "";
    const conf = Math.round(Number(data.confidence || 0) * 100);
    els.confidence.textContent = `${conf}% confidence`
      + (data.blind_ab ? " · Blind A/B Gemini" : "")
      + (data.used_heatmap ? " + Change Map" : "");

    const rubric = data.rubric || {};
    const rubricLabels = { floors: "Floor / Ground", surfaces: "Surfaces", linens: "Linens & Bed", trash_dishes: "Trash & Debris", organization: "Orderliness" };
    els.rubricList.replaceChildren();
    const keys = Object.keys(rubric).filter((k) => rubricLabels[k]);
    for (const key of keys) {
      const item = rubric[key], d = item.delta;
      const row = document.createElement("div");
      row.className = "rubric-row";
      row.innerHTML = `
        <span class="rubric-name">${rubricLabels[key]}</span>
        <div class="rubric-track">
          <div class="rubric-before-bar" style="width:${item.before}%"></div>
          <div class="rubric-after-bar" style="width:${item.after}%;opacity:0.85"></div>
        </div>
        <span class="rubric-nums">${item.before}→${item.after} <em class="${d > 0 ? "pos" : d < 0 ? "neg" : ""}">(${d > 0 ? "+" : ""}${d})</em></span>
      `;
      els.rubricList.appendChild(row);
    }
    show(els.rubricSection, keys.length > 0);

    const cleaner = Array.isArray(data.whats_cleaner) ? data.whats_cleaner : (data.evidence || []);
    const left = Array.isArray(data.whats_left) ? data.whats_left : [];
    els.whatsCleaner.replaceChildren();
    els.whatsLeft.replaceChildren();
    cleaner.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; els.whatsCleaner.appendChild(li); });
    left.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; els.whatsLeft.appendChild(li); });
    show(els.cleanerNotesWrap, cleaner.length > 0);
    show(els.leftNotesWrap, left.length > 0);
    show(els.notesSection, cleaner.length > 0 || left.length > 0);
  }

  /* -------------------- Studio Controls -------------------- */

  function setStudioMode(mode) {
    state.studioMode = mode;
    stopAutoBlink();
    document.querySelectorAll(".mode-tab").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    els.comparison.classList.toggle("mode-split", mode === "split");
    show(els.fadeControls, mode === "fade");
    show(els.splitControls, mode === "split");
    show(els.flickerControls, mode === "flicker");
    show(els.heatmapControls, mode === "heatmap");
    show(els.splitLine, mode === "split");
    show(els.heatmapOverlay, mode === "heatmap");

    if (mode === "fade") {
      els.afterLayer.style.width = "100%"; els.afterImage.style.width = "100%"; setFadeValue(state.fadeValue);
    } else if (mode === "split") {
      els.afterLayer.style.opacity = "1"; setSplitValue(state.splitValue);
    } else if (mode === "flicker") {
      els.afterLayer.style.width = "100%"; els.afterImage.style.width = "100%"; els.afterLayer.style.opacity = "1";
      els.compareBadge.textContent = "After (hold for Before)";
    } else if (mode === "heatmap") {
      els.afterLayer.style.width = "100%"; els.afterImage.style.width = "100%"; els.afterLayer.style.opacity = "1";
      els.heatmapOverlay.style.opacity = String(state.heatmapOpacity);
      els.compareBadge.textContent = `Heatmap ${Math.round(state.heatmapOpacity * 100)}%`;
    }
  }

  function setFadeValue(val) {
    const pct = Math.max(0, Math.min(100, Number(val)));
    state.fadeValue = pct;
    els.fadeRange.value = String(pct);
    if (state.studioMode === "fade" && !state.studioPeeking) {
      els.afterLayer.style.opacity = String(pct / 100);
      els.compareBadge.textContent = pct === 0 ? "Before 100%" : pct === 100 ? "After 100%" : `Blend ${pct}% After`;
    }
  }

  function setSplitValue(val) {
    const pct = Math.max(0, Math.min(100, Number(val)));
    state.splitValue = pct;
    els.compareRange.value = String(pct);
    els.afterLayer.style.width = `${pct}%`;
    els.splitLine.style.left = `${pct}%`;
    if (els.comparison.clientWidth) els.afterImage.style.width = `${els.comparison.clientWidth}px`;
    els.compareBadge.textContent = `Split ${Math.round(pct)}%`;
  }

  function setStudioPeeking(on) {
    state.studioPeeking = on;
    els.studioPeekBtn.classList.toggle("peeking", on);
    if (on) {
      els.afterLayer.style.opacity = "0";
      els.compareBadge.textContent = "Before (peeking)";
    } else if (state.studioMode === "fade") {
      setFadeValue(state.fadeValue);
    } else if (state.studioMode === "flicker") {
      els.afterLayer.style.opacity = "1";
      els.compareBadge.textContent = "After (hold for Before)";
    }
  }

  function stopAutoBlink() {
    if (state.autoBlinkId) clearInterval(state.autoBlinkId);
    state.autoBlinkId = null; state.blinkShowingBefore = false;
    els.autoBlinkBtn.setAttribute("aria-pressed", "false");
    els.autoBlinkBtn.textContent = "Auto-blink: Off";
  }

  function toggleAutoBlink() {
    if (state.autoBlinkId) {
      stopAutoBlink(); els.afterLayer.style.opacity = "1"; els.compareBadge.textContent = "After (hold for Before)"; return;
    }
    els.autoBlinkBtn.setAttribute("aria-pressed", "true");
    els.autoBlinkBtn.textContent = "Auto-blink: On";
    state.autoBlinkId = window.setInterval(() => {
      state.blinkShowingBefore = !state.blinkShowingBefore;
      els.afterLayer.style.opacity = state.blinkShowingBefore ? "0" : "1";
      els.compareBadge.textContent = state.blinkShowingBefore ? "Before" : "After";
    }, 850);
  }

  function toggleWarp() {
    if (!state.warpValid) return;
    state.useWarp = !state.useWarp;
    const activeAfter = state.useWarp ? state.alignedCanvas : state.afterCanvas;
    els.afterImage.src = canvasDataUrl(activeAfter, 0.9);
    els.warpToggleBtn.classList.toggle("active", state.useWarp);
    els.warpToggleBtn.textContent = state.useWarp ? "Aligned ✓" : "Raw photo";
    const local = computeLocalMetricsAndHeatmap(state.beforeCanvas, activeAfter);
    state.heatmapCanvas = local.heatmapCanvas; state.cvMetrics = local;
    els.heatmapOverlay.src = state.heatmapCanvas.toDataURL("image/png");
    renderCvMetrics(local);
  }

  function showError(message) {
    stopStream();
    setScreen("error");
    els.errorText.textContent = message;
  }

  /* -------------------- File Picker Modal -------------------- */

  function openFileModal() {
    state.pickerBeforeCanvas = null; state.pickerAfterCanvas = null;
    state.pickerBeforeLens = null; state.pickerAfterLens = null;
    els.beforeFileInput.value = ""; els.afterFileInput.value = "";
    show(els.beforeFilePreview, false); show(els.afterFilePreview, false);
    show(els.beforeFileLabel, true); show(els.afterFileLabel, true);
    els.compareFilesBtn.disabled = true;
    show(els.fileModal, true);
  }

  async function onPickerFile(which, file) {
    if (!file) return;
    const [canvas, lens] = await Promise.all([loadCanvasFromFile(file, CAPTURE_MAX), readPhotoLens(file)]);
    const url = canvasDataUrl(scaledCanvas(canvas, 400), 0.8);
    if (which === "before") {
      state.pickerBeforeCanvas = canvas; state.pickerBeforeLens = lens; els.beforeFilePreview.src = url;
      show(els.beforeFilePreview, true); show(els.beforeFileLabel, false);
    } else {
      state.pickerAfterCanvas = canvas; state.pickerAfterLens = lens; els.afterFilePreview.src = url;
      show(els.afterFilePreview, true); show(els.afterFileLabel, false);
    }
    els.compareFilesBtn.disabled = !(state.pickerBeforeCanvas && state.pickerAfterCanvas);
  }

  /* -------------------- Native Android Bridge -------------------- */

  function initNativeBridge() {
    const webVer = document.body.dataset.appVersion || "2.2.0";
    let label = `v${webVer}`;
    if (window.IsItCleanNative) {
      try {
        const nativeVer = window.IsItCleanNative.getVersionName?.() || webVer;
        const nativeCode = window.IsItCleanNative.getVersionCode?.() || "";
        label = nativeVer === webVer && nativeCode ? `v${webVer} (b${nativeCode})` : `v${webVer}`;
        show(els.checkUpdatesBtn, true);
      } catch (_) { /* ignore */ }
    }
    els.versionBadge.textContent = label;
    els.mobileVersionBadge.textContent = label;
  }

  /* -------------------- Event Wiring -------------------- */

  els.openDrawerBtn.addEventListener("click", openDrawer);
  els.closeDrawerBtn.addEventListener("click", closeDrawer);
  els.drawerBackdrop.addEventListener("click", closeDrawer);
  els.addSceneBtn.addEventListener("click", addNewScene);

  els.sceneTitleInput.addEventListener("input", () => {
    const cleaned = els.sceneTitleInput.value.trim();
    if (cleaned) renameActiveScene(cleaned);
  });
  els.sceneTitleInput.addEventListener("change", () => renameActiveScene(els.sceneTitleInput.value));
  els.sceneTitleInput.addEventListener("blur", () => renameActiveScene(els.sceneTitleInput.value));
  els.sceneTitleInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); els.sceneTitleInput.blur(); }
  });
  els.deleteSceneBtn.addEventListener("click", deleteActiveScene);

  els.startCamera.addEventListener("click", () => openGuidedCapture("new-before"));
  els.guidedBeforeBtn?.addEventListener("click", () => openSystemCamera("new-before"));
  els.importBeforeBtn?.addEventListener("click", () => openSinglePhotoPicker("new-before"));
  els.guidedAfterBtn?.addEventListener("click", () => {
    if (state.activeShotId) showAfterReference(state.activeShotId, true);
  });
  els.openPickerBtn.addEventListener("click", openFileModal);
  els.checkUpdatesBtn.addEventListener("click", () => {
    try { window.IsItCleanNative?.checkForUpdates?.(); } catch (_) { /* ignore */ }
  });
  els.backToSceneBtn.addEventListener("click", () => setScreen("scene"));
  els.backToSceneTop.addEventListener("click", () => setScreen("scene"));
  els.addNextCaptureBtn.addEventListener("click", () => {
    if (state.activeShotId) openGuidedCapture("after", state.activeShotId, true);
  });
  els.retakeAfterTop.addEventListener("click", () => {
    if (state.activeShotId) openGuidedCapture("after", state.activeShotId, false);
  });
  els.compareASelect.addEventListener("change", () => {
    if (!state.activeShotId) return;
    const a = Number(els.compareASelect.value);
    const b = Number(els.compareBSelect.value);
    if (a !== b) openShotStudio(state.activeShotId, a, b, false);
  });
  els.compareBSelect.addEventListener("change", () => {
    if (!state.activeShotId) return;
    const a = Number(els.compareASelect.value);
    const b = Number(els.compareBSelect.value);
    if (a !== b) openShotStudio(state.activeShotId, a, b, false);
  });
  els.aiDeltaToggle.addEventListener("change", () => {
    state.includeDeltaForAi = els.aiDeltaToggle.checked;
    localStorage.setItem("is_it_clean_include_delta", state.includeDeltaForAi ? "1" : "0");
    if (state.activeShotId && !state.studioIsSingle) {
      requestAiScore(state.activeShotId);
    }
  });

  els.clearDoneBtn.addEventListener("click", async () => {
    const scene = getActiveScene();
    if (!scene) return;
    const toRemove = state.shots.filter((s) => s.sceneId === scene.id && s.status === "done");
    for (const sh of toRemove) await dbDelete(SHOTS_STORE, sh.id);
    state.shots = state.shots.filter((s) => !(s.sceneId === scene.id && s.status === "done"));
    renderSidebar();
    renderActiveScene();
  });

  els.cameraClose.addEventListener("click", () => { stopStream(); setScreen("scene"); });
  els.autoSnapToggle.addEventListener("click", () => {
    state.autoSnap = !state.autoSnap;
    els.autoSnapToggle.setAttribute("aria-pressed", String(state.autoSnap));
    els.autoSnapToggle.textContent = state.autoSnap ? "Auto" : "Manual";
    if (!state.autoSnap) { state.steadyTicks = 0; setShutterProgress(0); }
  });
  els.flipCameraBtn.addEventListener("click", () => {
    switchCamera(null, state.facingMode === "environment" ? "user" : "environment");
  });
  els.lensSelect?.addEventListener("change", () => switchCamera({ deviceId: els.lensSelect.value }));
  function openPhotoInput(input, mode, shotId = null, appendMode = true, guided = false) {
    if (mode === "after" && !getShot(shotId)) return;
    state.cameraTargetMode = mode;
    state.cameraTargetShotId = shotId;
    state.cameraAppendMode = appendMode;
    state.singleFileTarget = { mode, shotId, appendMode };
    if (guided) state.singleFileTarget.guided = true;
    else if (typeof window !== "undefined") {
      try { window.IsItCleanNative?.clearGuidedCapture?.(); } catch (_) {}
    }
    if (input === els.nativeCameraInput) stopStream();
    // Keep this synchronous: browsers must see a direct user gesture to launch capture.
    input.value = "";
    input.click();
  }
  function openSystemCamera(mode, shotId = null, appendMode = true) {
    openPhotoInput(els.nativeCameraInput, mode, shotId, appendMode);
  }
  function openSinglePhotoPicker(mode, shotId = null, appendMode = true) {
    openPhotoInput(els.singleFileInput, mode, shotId, appendMode);
  }
  function openGuidedCapture(mode, shotId = null, appendMode = true) {
    const ref = mode === "after" ? ensureShotCaptures(getShot(shotId))?.captures?.[0] : null;
    if (mode === "after" && !ref?.dataUrl) return;
    const bridge = window.IsItCleanNative;
    if (typeof bridge?.prepareGuidedCapture === "function") {
      try {
        const params = {
          after: mode === "after", key: ref?.nativeCamera?.key || "",
          zoom: ref?.nativeCamera?.zoom || 1,
          focalMm: ref?.photoLens?.focalMm || 0,
          equivalentMm: ref?.photoLens?.equivalentMm || 0,
        };
        if (bridge.prepareGuidedCapture(JSON.stringify(params), ref?.dataUrl || "")) {
          openPhotoInput(els.nativeCameraInput, mode, shotId, appendMode, true);
          return;
        }
      } catch (_) { /* older wrapper or unsupported native launch: keep live web guide */ }
    }
    if (mode === "after") enterCameraAfterForShot(shotId, appendMode);
    else enterCameraBefore();
  }
  function consumeGuidedCamera() {
    try {
      const info = JSON.parse(window.IsItCleanNative?.consumeGuidedCaptureInfo?.() || "null");
      if (typeof info?.key === "string" && info.key.length <= 120 && Number.isFinite(info.zoom) && info.zoom > 0)
        return {key:info.key, zoom:info.zoom, label:String(info.label || "Camera").slice(0,100), physicalId:info.physicalId || null};
    } catch (_) {}
    return null;
  }
  function openFullCamera() {
    openSystemCamera(state.cameraTargetMode, state.cameraTargetShotId, state.cameraAppendMode);
  }

  // A real reference image before entering the OEM camera; OEM UIs cannot display our live overlay.
  function showPhotoPrompt({title, image, detail, primary, secondary, cancel, onPrimary, onSecondary, onCancel}) {
    const dialog = document.createElement("dialog");
    dialog.className = "capture-reference";
    dialog.setAttribute("aria-label", title);
    const heading = document.createElement("h2"); heading.textContent = title;
    dialog.appendChild(heading);
    if (image) {
      const photo = document.createElement("img"); photo.src = image; photo.alt = "Before photo reference";
      dialog.appendChild(photo);
    }
    const message = document.createElement("p"); message.textContent = detail; dialog.appendChild(message);
    const actions = document.createElement("div"); actions.className = "reference-actions";
    const close = () => { dialog.close(); dialog.remove(); };
    function button(label, css, fn) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.className = css;
      b.addEventListener("click", () => { close(); fn?.(); }); actions.appendChild(b);
    }
    button(primary, "primary", onPrimary);
    if (secondary) button(secondary, "secondary", onSecondary);
    button(cancel || "Cancel", "secondary", onCancel);
    dialog.appendChild(actions);
    dialog.addEventListener("cancel", e => { e.preventDefault(); close(); onCancel?.(); });
    document.body.appendChild(dialog); dialog.showModal();
  }

  function showAfterReference(shotId, appendMode = true) {
    const ref = ensureShotCaptures(getShot(shotId))?.captures?.[0];
    if (!ref?.dataUrl) return;
    const lens = ref.photoLens;
    const info = lens ? photoLensLabel(lens) : "Original lens not recorded";
    const tip = lens?.equivalentMm && lens.equivalentMm <= 18
      ? "Select the same ultra-wide zoom in your Camera app (for example 0.5×)."
      : "Select the same lens and zoom you used for Before.";
    showPhotoPrompt({
      title:"Match your Before photo", image:ref.dataUrl,
      detail:info + ". " + tip + " Stand in the same spot and match walls, corners and furniture.",
      primary:"Open phone camera", secondary:"Import After photo",
      onPrimary:() => openSystemCamera("after", shotId, appendMode),
      onSecondary:() => openSinglePhotoPicker("after", shotId, appendMode),
    });
  }
  els.fullCameraBtn?.addEventListener("click", openFullCamera);
  function cancelSystemCamera() {
    state.singleFileTarget = null;
    if (state.phase === "camera-before" || state.phase === "camera-after") switchCamera(state.cameraPreference);
  }
  els.nativeCameraInput.addEventListener("cancel", cancelSystemCamera);
  els.singleFileInput.addEventListener("cancel", () => { state.singleFileTarget = null; });
  els.shutterBtn.addEventListener("click", () => {
    if (state.phase === "camera-before") captureBeforeFromCamera();
    else if (state.phase === "camera-after") captureAfterFromCamera();
  });
  els.hudFileBtn.addEventListener("click", () => {
    openSinglePhotoPicker(
      state.phase === "camera-after" ? "after" : "new-before",
      state.cameraTargetShotId,
      state.cameraAppendMode,
    );
  });

  async function handlePickedSinglePhoto(file) {
    if (!file) return;
    const target = state.singleFileTarget || { mode: "new-before", shotId: null, appendMode: true };
    state.singleFileTarget = null;
    const nativeCamera = target.guided ? consumeGuidedCamera() : null;
    const [canvas, photoLens] = await Promise.all([loadCanvasFromFile(file, CAPTURE_MAX), readPhotoLens(file)]);
    stopStream();
    state.cameraAppendMode = target.appendMode !== false;
    state.liveOrientation = null;
    if (target.mode === "after" && target.shotId) {
      const shot = ensureShotCaptures(getShot(target.shotId));
      if (!shot?.captures?.[0]?.dataUrl) return;
      const ref = shot.captures[0];
      const result = comparePhotoLenses(ref.photoLens, photoLens);
      if (ref.nativeCamera && nativeCamera && (ref.nativeCamera.key !== nativeCamera.key || Math.abs(ref.nativeCamera.zoom - nativeCamera.zoom) > .04)) {
        result.status = "different";
        result.reason = "The selected native camera or zoom differs from the saved Before settings.";
      }
      if (result.status === "different") {
        const usePhoto = await new Promise(resolve => showPhotoPrompt({
          title:"Lens or zoom differs", image:ref.dataUrl,
          detail:photoLensLabel(ref.photoLens) + " → " + photoLensLabel(photoLens) + ". " + result.reason + " Retaking is recommended.",
          primary:"Retake photo", secondary:"Use anyway", cancel:"Cancel",
          onPrimary:() => { resolve(false); if (target.guided) openGuidedCapture("after", target.shotId, target.appendMode); else openSystemCamera("after", target.shotId, target.appendMode); },
          onSecondary:() => resolve(true), onCancel:() => { resolve(false); if (state.phase.startsWith("camera-")) setScreen("scene"); },
        }));
        if (!usePhoto) return;
      }
      state.beforeCanvas = canvasFromImage(await loadImageFromUrl(ref.dataUrl), CAPTURE_MAX);
      await waitForOpenCv(2500);
      await finalizeShotComparison(target.shotId, canvas, photoLens, nativeCamera);
    } else {
      await addBeforeShotToActiveScene(canvas, null, null, photoLens, nativeCamera);
    }
  }
  els.singleFileInput.addEventListener("change", (e) => {
    if (e.target.files?.[0]) handlePickedSinglePhoto(e.target.files[0]).catch(err => showError(err.message || "Could not load photo."));
    else state.singleFileTarget = null;
  });
  els.nativeCameraInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handlePickedSinglePhoto(file).catch(err => showError(err.message || "Could not load photo."));
    else cancelSystemCamera();
  });

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => setOverlayMode(btn.dataset.overlay));
  });
  els.overlayOpacity.addEventListener("input", (e) => {
    state.overlayOpacity = Number(e.target.value) / 100;
    drawGhostOverlay();
  });

  function bindHoldPeek(el, onState) {
    const down = (e) => { e.preventDefault(); onState(true); };
    const up = () => onState(false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  }
  bindHoldPeek(els.hudPeekBtn, (on) => { state.hudPeeking = on; els.hudPeekBtn.classList.toggle("peeking", on); drawGhostOverlay(); });
  bindHoldPeek(els.beforeThumbBtn, (on) => { state.hudPeeking = on; drawGhostOverlay(); });

  els.warpToggleBtn.addEventListener("click", toggleWarp);
  document.querySelectorAll(".mode-tab").forEach((btn) => {
    btn.addEventListener("click", () => setStudioMode(btn.dataset.mode));
  });
  els.fadeRange.addEventListener("input", (e) => setFadeValue(e.target.value));
  document.querySelectorAll("[data-fade]").forEach((btn) => {
    btn.addEventListener("click", () => setFadeValue(btn.dataset.fade));
  });
  bindHoldPeek(els.studioPeekBtn, setStudioPeeking);
  bindHoldPeek(els.flickerHoldBtn, setStudioPeeking);
  els.autoBlinkBtn.addEventListener("click", toggleAutoBlink);
  els.compareRange.addEventListener("input", (e) => setSplitValue(e.target.value));
  els.heatmapRange.addEventListener("input", (e) => {
    state.heatmapOpacity = Number(e.target.value) / 100;
    els.heatmapOverlay.style.opacity = String(state.heatmapOpacity);
    els.compareBadge.textContent = `Heatmap ${e.target.value}%`;
  });

  els.comparison.addEventListener("pointerdown", (e) => {
    if (state.studioMode === "split") {
      els.comparison.setPointerCapture(e.pointerId);
      const rect = els.comparison.getBoundingClientRect();
      setSplitValue(((e.clientX - rect.left) / rect.width) * 100);
    } else if (state.studioMode === "flicker") {
      stopAutoBlink(); setStudioPeeking(true);
    }
  });
  els.comparison.addEventListener("pointermove", (e) => {
    if (state.studioMode === "split" && els.comparison.hasPointerCapture(e.pointerId)) {
      const rect = els.comparison.getBoundingClientRect();
      setSplitValue(((e.clientX - rect.left) / rect.width) * 100);
    }
  });
  const endComparisonPeek = () => { if (state.studioMode === "flicker" && state.studioPeeking) setStudioPeeking(false); };
  els.comparison.addEventListener("pointerup", endComparisonPeek);
  els.comparison.addEventListener("pointercancel", endComparisonPeek);

  els.retryAiBtn.addEventListener("click", () => {
    if (!state.activeShotId) return;
    if (state.studioIsSingle) requestSingleAiScore(state.activeShotId);
    else requestAiScore(state.activeShotId);
  });
  els.errorNativeCam.addEventListener("click", openFullCamera);
  els.errorPickFiles.addEventListener("click", openFileModal);
  els.errorBack.addEventListener("click", () => setScreen("scene"));

  els.closeFileModal.addEventListener("click", () => show(els.fileModal, false));
  els.fileModal.addEventListener("click", (e) => { if (e.target === els.fileModal) show(els.fileModal, false); });
  els.beforeFileInput.addEventListener("change", (e) => onPickerFile("before", e.target.files?.[0]));
  els.afterFileInput.addEventListener("change", (e) => onPickerFile("after", e.target.files?.[0]));
  els.compareFilesBtn.addEventListener("click", async () => {
    if (!state.pickerBeforeCanvas || !state.pickerAfterCanvas) return;
    const lensResult = comparePhotoLenses(state.pickerBeforeLens, state.pickerAfterLens);
    if (lensResult.status === "different") {
      const proceed = await new Promise(resolve => showPhotoPrompt({
        title:"Lens or zoom differs", detail:lensResult.reason + " Choose a matching photo for a fair comparison.",
        primary:"Choose another photo", secondary:"Use anyway",
        onPrimary:() => resolve(false), onSecondary:() => resolve(true), onCancel:() => resolve(false),
      }));
      if (!proceed) return;
    }
    show(els.fileModal, false);
    const scene = getActiveScene();
    const existing = getShotsForScene(scene.id);
    const now = Date.now();
    const beforeUrl = canvasDataUrl(state.pickerBeforeCanvas, 0.85);
    const shot = {
      id: uid("sh"),
      sceneId: scene.id,
      label: `Shot ${existing.length + 1}`,
      status: "waiting",
      createdAt: now,
      completedAt: null,
      beforeDataUrl: beforeUrl,
      afterDataUrl: null,
      alignedDataUrl: null,
      warpValid: false,
      orientation: null,
      captures: [
        { id: uid("cap"), dataUrl: beforeUrl, alignedDataUrl: beforeUrl, warpValid: false, orientation: null, photoLens: state.pickerBeforeLens, takenAt: now },
      ],
      cvMetrics: null,
      aiResult: null,
      singleAiResult: null,
    };
    state.cameraAppendMode = true;
    await upsertShot(shot);
    state.beforeCanvas = state.pickerBeforeCanvas;
    state.beforeEdgeCanvas = buildEdgeOutlineCanvas(state.beforeCanvas);
    await waitForOpenCv(2500);
    await finalizeShotComparison(shot.id, state.pickerAfterCanvas, state.pickerAfterLens);
  });

  window.addEventListener("resize", () => {
    if (state.studioMode === "split" && state.phase === "result") setSplitValue(state.splitValue);
  });
  window.addEventListener("beforeunload", stopStream);

  /* -------------------- Startup -------------------- */

  async function init() {
    initNativeBridge();
    waitForOpenCv(8000);
    await loadAndMigrateData();
    setScreen("scene");

    state.tickerId = window.setInterval(() => {
      if (state.phase === "scene" && getShotsForScene(state.activeSceneId).some((s) => s.status !== "done")) {
        renderActiveScene();
      }
    }, 15000);
  }

  init();
})();
