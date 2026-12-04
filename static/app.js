(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const els = {
    topbar: $("topbar"),
    versionBadge: $("versionBadge"),
    checkUpdatesBtn: $("checkUpdatesBtn"),
    newRoomTop: $("newRoomTop"),

    intro: $("intro"),
    startCamera: $("startCamera"),
    openPickerBtn: $("openPickerBtn"),

    cleaningSection: $("cleaningSection"),
    cleaningTimer: $("cleaningTimer"),
    cleaningBeforeImg: $("cleaningBeforeImg"),
    readyForAfter: $("readyForAfter"),
    retakeBefore: $("retakeBefore"),
    pickAfterDirect: $("pickAfterDirect"),
    discardSession: $("discardSession"),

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

    result: $("result"),
    warpToggleBtn: $("warpToggleBtn"),
    comparison: $("comparison"),
    beforeImage: $("beforeImage"),
    afterLayer: $("afterLayer"),
    afterImage: $("afterImage"),
    heatmapOverlay: $("heatmapOverlay"),
    splitLine: $("splitLine"),
    compareBadge: $("compareBadge"),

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

    roomType: $("roomType"),
    aiLoading: $("aiLoading"),
    aiReady: $("aiReady"),
    aiError: $("aiError"),
    aiErrorText: $("aiErrorText"),
    retryAiBtn: $("retryAiBtn"),
    delta: $("delta"),
    verdict: $("verdict"),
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

    retakeAfter: $("retakeAfter"),
    newRoom: $("newRoom"),

    errorCard: $("errorCard"),
    errorText: $("errorText"),
    errorBack: $("errorBack"),
    errorPickFiles: $("errorPickFiles"),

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
  };

  const CAPTURE_MAX = 1280;
  const LIVE_ALIGN_MAX = 480;
  const METRIC_MAX = 420;
  const RING_CIRCUMFERENCE = 251.33;
  const DB_NAME = "is_it_clean_db";
  const DB_STORE = "sessions";

  const state = {
    stream: null,
    facingMode: "environment",
    phase: "intro", // intro | cleaning | camera-before | camera-after | result | error
    beforeCanvas: null,
    beforeEdgeCanvas: null,
    beforeCreatedAt: null,
    beforeOrientation: null, // { beta, gamma }
    liveOrientation: null,
    afterCanvas: null,
    alignedCanvas: null,
    heatmapCanvas: null,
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
    overlayMode: "edges", // edges | ghost | flicker
    overlayOpacity: 0.65,
    hudPeeking: false,
    hudRafId: null,
    cleaningTimerId: null,
    studioMode: "fade", // fade | split | flicker | heatmap
    fadeValue: 100,
    splitValue: 50,
    heatmapOpacity: 0.75,
    studioPeeking: false,
    autoBlinkId: null,
    blinkShowingBefore: false,
    aiAbortController: null,
    pickerBeforeCanvas: null,
    pickerAfterCanvas: null,
    singleFileTarget: null, // "before" | "after"
  };

  function show(el, yes = true) {
    if (el) el.classList.toggle("hidden", !yes);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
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

  /* -------------------- IndexedDB Persistence -------------------- */

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveActiveSession() {
    if (!state.beforeCanvas) return;
    try {
      const db = await openDb();
      if (!db) return;
      const dataUrl = canvasDataUrl(state.beforeCanvas, 0.9);
      const record = {
        id: "active",
        beforeDataUrl: dataUrl,
        width: state.beforeCanvas.width,
        height: state.beforeCanvas.height,
        orientation: state.beforeOrientation,
        createdAt: state.beforeCreatedAt || Date.now(),
      };
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn("Could not persist session locally", err);
    }
  }

  async function loadActiveSession() {
    try {
      const db = await openDb();
      if (!db) return null;
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).get("active");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function clearActiveSession() {
    try {
      const db = await openDb();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete("active");
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) { /* ignore */ }
  }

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
    if (!vw || !vh) throw new Error("Camera is not ready");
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

  function canvasDataUrl(canvas, quality = 0.88) {
    return canvas.toDataURL("image/jpeg", quality);
  }

  /**
   * Pure-JS fast Sobel edge-outline generator with transparent background.
   * Works instantly even before OpenCV.js finishes loading.
   */
  function buildEdgeOutlineCanvas(sourceCanvas) {
    const small = scaledCanvas(sourceCanvas, 640);
    const w = small.width;
    const h = small.height;
    const ctx = small.getContext("2d", { willReadFrequently: true });
    const src = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
    }

    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const octx = out.getContext("2d");
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;

    // Sobel magnitude + adaptive threshold
    const mags = new Float32Array(w * h);
    let sum = 0;
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const gx =
          -gray[idx - w - 1] + gray[idx - w + 1]
          - 2 * gray[idx - 1] + 2 * gray[idx + 1]
          - gray[idx + w - 1] + gray[idx + w + 1];
        const gy =
          -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1]
          + gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];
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
        const alpha = Math.min(255, Math.round(((m - thresh) / (thresh * 1.4)) * 255));
        // Crisp cyan-emerald structural line
        dst[p] = 74;
        dst[p + 1] = 245;
        dst[p + 2] = 178;
        dst[p + 3] = alpha;
      }
    }
    octx.putImageData(outImg, 0, 0);
    return out;
  }

  /* -------------------- OpenCV Loader & Registration -------------------- */

  async function waitForOpenCv(timeoutMs = 10000) {
    if (state.cv && typeof state.cv.Mat === "function") return state.cv;
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (window.cv) {
        try {
          if (typeof window.cv.then === "function") window.cv = await window.cv;
          if (window.cv && typeof window.cv.Mat === "function") {
            state.cv = window.cv;
            return state.cv;
          }
        } catch (_) { /* keep polling */ }
      }
      await sleep(120);
    }
    return null;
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
    const gray = new cv.Mat();
    const norm = new cv.Mat();
    const mask = new cv.Mat();
    const keypoints = new cv.KeyPointVector();
    const descriptors = new cv.Mat();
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
      rgba.delete();
      gray.delete();
      norm.delete();
      mask.delete();
      orb.delete();
      if (clahe) clahe.delete();
    }
  }

  function isSaneHomography(h, bw, bh, aw, ah) {
    if (!h || h.length < 9 || !h.every(Number.isFinite)) return false;
    const det = h[0] * h[4] - h[1] * h[3];
    if (det <= 0.15 || det >= 6.5) return false;
    // Project 4 corners of after into before space and check convexity + bounds
    const pts = [
      [0, 0],
      [aw, 0],
      [aw, ah],
      [0, ah],
    ].map(([x, y]) => {
      const den = h[6] * x + h[7] * y + h[8];
      if (Math.abs(den) < 1e-6) return null;
      return [(h[0] * x + h[1] * y + h[2]) / den, (h[3] * x + h[4] * y + h[5]) / den];
    });
    if (pts.some((p) => !p)) return false;
    // All cross products must have the same sign (convex quad)
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 4];
      const p2 = pts[(i + 2) % 4];
      const cross = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]);
      if (Math.abs(cross) < 1e-3) return false;
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
    // Ensure corners aren't flying off to infinity
    for (const [x, y] of pts) {
      if (x < -bw * 1.5 || x > bw * 2.5 || y < -bh * 1.5 || y > bh * 2.5) return false;
    }
    return true;
  }

  function describeTransform(h, bw, bh, aw, ah, matches, inliers) {
    const cx = aw / 2;
    const cy = ah / 2;
    const den = h[6] * cx + h[7] * cy + h[8];
    const px = (h[0] * cx + h[1] * cy + h[2]) / den;
    const py = (h[3] * cx + h[4] * cy + h[5]) / den;
    const dx = (px - bw / 2) / bw;
    const dy = (py - bh / 2) / bh;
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

    // Normalized projected quad of the current frame in Before coordinates (0..1)
    const quad = [
      [0, 0],
      [aw, 0],
      [aw, ah],
      [0, ah],
    ].map(([x, y]) => {
      const d = h[6] * x + h[7] * y + h[8];
      return [(h[0] * x + h[1] * y + h[2]) / (d * bw), (h[3] * x + h[4] * y + h[5]) / (d * bh)];
    });

    return {
      dx,
      dy,
      scale,
      angle,
      perspective,
      matches,
      inliers,
      inlierRatio,
      quad,
      score: Math.max(0, Math.min(100, Math.round(score))),
    };
  }

  function matchFeatureSets(before, after) {
    const cv = state.cv;
    const matcher = new cv.BFMatcher(cv.NORM_HAMMING, true);
    const matches = new cv.DMatchVector();
    let src = null;
    let dst = null;
    let H = null;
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

      const afterPts = [];
      const beforePts = [];
      for (const m of kept) {
        const bp = before.keypoints.get(m.queryIdx).pt;
        const ap = after.keypoints.get(m.trainIdx).pt;
        afterPts.push(ap.x, ap.y);
        beforePts.push(bp.x, bp.y);
      }
      src = cv.matFromArray(kept.length, 1, cv.CV_32FC2, afterPts);
      dst = cv.matFromArray(kept.length, 1, cv.CV_32FC2, beforePts);
      H = cv.findHomography(src, dst, cv.RANSAC, 4.5);
      if (!H || H.empty()) return null;
      const h = Array.from(H.data64F.length ? H.data64F : H.data32F);
      if (!isSaneHomography(h, before.width, before.height, after.width, after.height)) return null;

      let inliers = 0;
      for (let i = 0; i < kept.length; i++) {
        const x = afterPts[i * 2];
        const y = afterPts[i * 2 + 1];
        const den = h[6] * x + h[7] * y + h[8];
        if (Math.abs(den) < 1e-8) continue;
        const px = (h[0] * x + h[1] * y + h[2]) / den;
        const py = (h[3] * x + h[4] * y + h[5]) / den;
        if (Math.hypot(px - beforePts[i * 2], py - beforePts[i * 2 + 1]) <= 5.5) inliers++;
      }

      const result = describeTransform(h, before.width, before.height, after.width, after.height, kept.length, inliers);
      result.h = h;
      result.beforeWidth = before.width;
      result.beforeHeight = before.height;
      result.afterWidth = after.width;
      result.afterHeight = after.height;
      return result;
    } finally {
      matcher.delete();
      matches.delete();
      src?.delete();
      dst?.delete();
      H?.delete();
    }
  }

  function matchAgainstStoredBefore(currentCanvas) {
    if (!state.cv || !state.beforeFeatures) return null;
    const current = computeFeatures(currentCanvas, LIVE_ALIGN_MAX);
    try {
      return matchFeatureSets(state.beforeFeatures, current);
    } finally {
      deleteFeatures(current);
    }
  }

  function estimateHomography(beforeCanvas, afterCanvas, maxDim = 900) {
    if (!state.cv) return null;
    const before = computeFeatures(beforeCanvas, maxDim);
    const after = computeFeatures(afterCanvas, maxDim);
    try {
      return matchFeatureSets(before, after);
    } finally {
      deleteFeatures(before);
      deleteFeatures(after);
    }
  }

  function warpAfter(afterCanvas, beforeCanvas, alignment) {
    const cv = state.cv;
    const h = alignment.h;
    const sxAfter = alignment.afterWidth / afterCanvas.width;
    const syAfter = alignment.afterHeight / afterCanvas.height;
    const sxBefore = alignment.beforeWidth / beforeCanvas.width;
    const syBefore = alignment.beforeHeight / beforeCanvas.height;
    const fullH = [
      (h[0] * sxAfter) / sxBefore, (h[1] * syAfter) / sxBefore, h[2] / sxBefore,
      (h[3] * sxAfter) / syBefore, (h[4] * syAfter) / syBefore, h[5] / syBefore,
      h[6] * sxAfter, h[7] * syAfter, h[8],
    ];
    const src = cv.imread(afterCanvas);
    const dst = new cv.Mat();
    const H = cv.matFromArray(3, 3, cv.CV_64F, fullH);
    try {
      cv.warpPerspective(
        src,
        dst,
        H,
        new cv.Size(beforeCanvas.width, beforeCanvas.height),
        cv.INTER_LINEAR,
        cv.BORDER_CONSTANT,
        new cv.Scalar(0, 0, 0, 255)
      );
      const canvas = document.createElement("canvas");
      canvas.width = beforeCanvas.width;
      canvas.height = beforeCanvas.height;
      cv.imshow(canvas, dst);
      return canvas;
    } finally {
      src.delete();
      dst.delete();
      H.delete();
    }
  }

  /* -------------------- Local Multidimensional CV Metrics -------------------- */

  /**
   * Computes exposure-normalized multidimensional CV cleanliness metrics
   * and a visual change heatmap in pure JS/Canvas (works with or without OpenCV!).
   */
  function computeLocalMetricsAndHeatmap(beforeCanvas, afterCanvas) {
    const bSmall = scaledCanvas(beforeCanvas, METRIC_MAX);
    const w = bSmall.width;
    const h = bSmall.height;
    const aSmall = document.createElement("canvas");
    aSmall.width = w;
    aSmall.height = h;
    aSmall.getContext("2d", { alpha: false }).drawImage(afterCanvas, 0, 0, w, h);

    const bData = bSmall.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const aData = aSmall.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const n = w * h;

    const bGray = new Float32Array(n);
    const aGray = new Float32Array(n);
    const valid = new Uint8Array(n);

    // Valid overlap mask: exclude pure black warped borders in afterCanvas
    let validCount = 0;
    let bSum = 0;
    let aSum = 0;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const bg = 0.299 * bData[p] + 0.587 * bData[p + 1] + 0.114 * bData[p + 2];
      const ag = 0.299 * aData[p] + 0.587 * aData[p + 1] + 0.114 * aData[p + 2];
      bGray[i] = bg;
      aGray[i] = ag;
      const isBorder = aData[p] <= 2 && aData[p + 1] <= 2 && aData[p + 2] <= 2;
      if (!isBorder) {
        valid[i] = 1;
        validCount++;
        bSum += bg;
        aSum += ag;
      }
    }
    if (validCount < 100) {
      valid.fill(1);
      validCount = n;
    }

    // Photometric normalization (match after mean & std luminance to before)
    const bMean = bSum / validCount;
    const aMean = aSum / validCount;
    let bVar = 0;
    let aVar = 0;
    for (let i = 0; i < n; i++) {
      if (!valid[i]) continue;
      const db = bGray[i] - bMean;
      const da = aGray[i] - aMean;
      bVar += db * db;
      aVar += da * da;
    }
    const bStd = Math.sqrt(bVar / validCount) || 1;
    const aStd = Math.sqrt(aVar / validCount) || 1;
    const gain = Math.max(0.55, Math.min(1.8, bStd / aStd));

    const aNorm = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      aNorm[i] = Math.max(0, Math.min(255, (aGray[i] - aMean) * gain + bMean));
    }

    // Compute Edge Density (Sobel), High-Freq Energy (Laplacian), Open Surface (low gradient), & Change Diff
    let bEdges = 0;
    let aEdges = 0;
    let bHf = 0;
    let aHf = 0;
    let bOpen = 0;
    let aOpen = 0;
    let innerCount = 0;
    let changedCount = 0;

    const heatCanvas = document.createElement("canvas");
    heatCanvas.width = w;
    heatCanvas.height = h;
    const hCtx = heatCanvas.getContext("2d");
    const heatImg = hCtx.createImageData(w, h);
    const hDst = heatImg.data;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        if (!valid[i] || !valid[i - 1] || !valid[i + 1] || !valid[i - w] || !valid[i + w]) continue;
        innerCount++;

        // Before Sobel & Laplacian
        const bgx = -bGray[i - w - 1] + bGray[i - w + 1] - 2 * bGray[i - 1] + 2 * bGray[i + 1] - bGray[i + w - 1] + bGray[i + w + 1];
        const bgy = -bGray[i - w - 1] - 2 * bGray[i - w] - bGray[i - w + 1] + bGray[i + w - 1] + 2 * bGray[i + w] + bGray[i + w + 1];
        const bMag = Math.abs(bgx) + Math.abs(bgy);
        const bLap = Math.abs(4 * bGray[i] - bGray[i - 1] - bGray[i + 1] - bGray[i - w] - bGray[i + w]);

        // After (normalized) Sobel & Laplacian
        const agx = -aNorm[i - w - 1] + aNorm[i - w + 1] - 2 * aNorm[i - 1] + 2 * aNorm[i + 1] - aNorm[i + w - 1] + aNorm[i + w + 1];
        const agy = -aNorm[i - w - 1] - 2 * aNorm[i - w] - aNorm[i - w + 1] + aNorm[i + w - 1] + 2 * aNorm[i + w] + aNorm[i + w + 1];
        const aMag = Math.abs(agx) + Math.abs(agy);
        const aLap = Math.abs(4 * aNorm[i] - aNorm[i - 1] - aNorm[i + 1] - aNorm[i - w] - aNorm[i + w]);

        if (bMag > 110) bEdges++;
        if (aMag > 110) aEdges++;
        if (bMag < 38) bOpen++;
        if (aMag < 38) aOpen++;
        bHf += bLap;
        aHf += aLap;

        // Exposure-normalized pixel difference (combining luma + chroma)
        const p = i * 4;
        const lDiff = Math.abs(bGray[i] - aNorm[i]);
        const cDiff = (Math.abs(bData[p] - aData[p]) + Math.abs(bData[p + 1] - aData[p + 1]) + Math.abs(bData[p + 2] - aData[p + 2])) / 3;
        const diff = 0.65 * lDiff + 0.35 * cDiff;

        if (diff > 26) {
          changedCount++;
          const t = Math.min(1, (diff - 26) / 75);
          // Warm amber -> magenta -> bright cyan-white heatmap palette
          hDst[p] = Math.round(255 * Math.min(1, t * 1.6));
          hDst[p + 1] = Math.round(220 * (1 - Math.abs(t - 0.45) * 1.8));
          hDst[p + 2] = Math.round(60 + 195 * Math.max(0, 1 - t * 1.4));
          hDst[p + 3] = Math.round(90 + 150 * t);
        }
      }
    }
    hCtx.putImageData(heatImg, 0, 0);

    // Upscale heatmap smoothly to match beforeCanvas dimensions
    const fullHeat = document.createElement("canvas");
    fullHeat.width = beforeCanvas.width;
    fullHeat.height = beforeCanvas.height;
    const fCtx = fullHeat.getContext("2d");
    fCtx.filter = "blur(3px)";
    fCtx.drawImage(heatCanvas, 0, 0, fullHeat.width, fullHeat.height);

    const denom = Math.max(1, innerCount);
    const bEdgePct = (bEdges / denom) * 100;
    const aEdgePct = (aEdges / denom) * 100;
    const edgeReductionPct = bEdgePct > 0.2 ? Math.round(((bEdgePct - aEdgePct) / bEdgePct) * 100) : 0;

    const bHfMean = bHf / denom;
    const aHfMean = aHf / denom;
    const hfReductionPct = bHfMean > 0.2 ? Math.round(((bHfMean - aHfMean) / bHfMean) * 100) : 0;

    const bOpenPct = (bOpen / denom) * 100;
    const aOpenPct = (aOpen / denom) * 100;
    const openSurfaceGainPts = Math.round(aOpenPct - bOpenPct);

    const changedPercent = Math.min(100, Math.round((changedCount / denom) * 100));

    return {
      heatmapCanvas: fullHeat,
      changedPercent,
      edgeReductionPct: Math.max(-100, Math.min(100, edgeReductionPct)),
      beforeEdgePct: Math.round(bEdgePct * 10) / 10,
      afterEdgePct: Math.round(aEdgePct * 10) / 10,
      hfReductionPct: Math.max(-100, Math.min(100, hfReductionPct)),
      openSurfaceGainPts,
      beforeOpenPct: Math.round(bOpenPct),
      afterOpenPct: Math.round(aOpenPct),
    };
  }

  /* -------------------- IMU Orientation Sensors -------------------- */

  function onDeviceOrientation(event) {
    if (event.beta == null || event.gamma == null) return;
    if (!state.liveOrientation) {
      state.liveOrientation = { beta: event.beta, gamma: event.gamma };
    } else {
      // Smooth EMA
      state.liveOrientation.beta = state.liveOrientation.beta * 0.72 + event.beta * 0.28;
      state.liveOrientation.gamma = state.liveOrientation.gamma * 0.72 + event.gamma * 0.28;
    }
  }

  async function enableOrientationSensor() {
    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== "granted") return;
      }
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      window.addEventListener("deviceorientation", onDeviceOrientation, { passive: true });
    } catch (_) { /* sensor optional */ }
  }

  /* -------------------- Camera & Alignment HUD -------------------- */

  async function openCameraStream() {
    stopStream();
    state.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: state.facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    });
    els.camera.srcObject = state.stream;
    await new Promise((resolve) => {
      if (els.camera.readyState >= 2 && els.camera.videoWidth) return resolve();
      els.camera.onloadedmetadata = () => resolve();
    });
    await els.camera.play();
  }

  function stopStream() {
    stopAlignmentLoop();
    stopHudRenderLoop();
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    els.camera.srcObject = null;
  }

  function drawGhostOverlay() {
    if (!state.beforeCanvas) return;
    const isPeek = state.hudPeeking;
    const mode = state.overlayMode;
    const source = isPeek || mode === "ghost" ? state.beforeCanvas : state.beforeEdgeCanvas || state.beforeCanvas;

    els.ghost.width = source.width;
    els.ghost.height = source.height;
    const ctx = els.ghost.getContext("2d");
    ctx.clearRect(0, 0, els.ghost.width, els.ghost.height);
    ctx.drawImage(source, 0, 0);

    if (isPeek) {
      els.ghost.style.opacity = "1";
      els.ghost.style.mixBlendMode = "normal";
      show(els.ghost, true);
    } else if (mode === "flicker") {
      show(els.ghost, false);
    } else if (mode === "edges") {
      els.ghost.style.opacity = String(state.overlayOpacity);
      els.ghost.style.mixBlendMode = "screen";
      show(els.ghost, true);
    } else {
      // ghost translucent
      els.ghost.style.opacity = String(Math.min(0.85, state.overlayOpacity * 0.78));
      els.ghost.style.mixBlendMode = "normal";
      show(els.ghost, true);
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
    const clamped = Math.max(0, Math.min(1, fraction));
    els.shutterProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
  }

  function renderHudCanvas() {
    const canvas = els.alignHud;
    const rect = els.cameraStage.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    // Subtle rule-of-thirds + corner brackets
    const padX = w * 0.08;
    const padY = h * 0.14;
    const fw = w - padX * 2;
    const fh = h - padY * 2;
    const a = state.lastAlignment;
    const aligned = Boolean(a && a.score >= 70 && a.inliers >= 8);

    // Corner viewfinder brackets
    const bracketLen = Math.min(w, h) * 0.055;
    ctx.strokeStyle = aligned ? "rgba(74, 222, 128, 0.95)" : "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = (aligned ? 4 : 2.5) * dpr;
    ctx.lineCap = "round";
    const corners = [
      [padX, padY, 1, 1],
      [w - padX, padY, -1, 1],
      [padX, h - padY, 1, -1],
      [w - padX, h - padY, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * bracketLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * bracketLen);
      ctx.stroke();
    }

    if (state.phase === "camera-after") {
      // Draw live warped target quad when homography has a match
      if (a && a.quad && a.inliers >= 8) {
        ctx.save();
        ctx.strokeStyle = aligned ? "rgba(74, 222, 128, 0.9)" : "rgba(251, 191, 36, 0.8)";
        ctx.lineWidth = 2.5 * dpr;
        ctx.setLineDash(aligned ? [] : [8 * dpr, 6 * dpr]);
        ctx.beginPath();
        a.quad.forEach(([qx, qy], idx) => {
          const px = padX + qx * fw;
          const py = padY + qy * fh;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Draw 60fps IMU pitch/roll reticle in the center if we have orientation data
      if (state.beforeOrientation && state.liveOrientation) {
        const dBeta = state.liveOrientation.beta - state.beforeOrientation.beta;
        const dGamma = state.liveOrientation.gamma - state.beforeOrientation.gamma;
        const imuOk = Math.hypot(dBeta, dGamma) < 4.5;
        const cx = w / 2;
        const cy = h / 2;
        const r = 24 * dpr;
        const maxOffset = 68 * dpr;
        const ox = Math.max(-maxOffset, Math.min(maxOffset, dGamma * 2.6 * dpr));
        const oy = Math.max(-maxOffset, Math.min(maxOffset, dBeta * 2.6 * dpr));

        // Target center ring
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = imuOk ? "rgba(74, 222, 128, 0.9)" : "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2 * dpr;
        ctx.stroke();

        // Crosshair ticks
        ctx.beginPath();
        ctx.moveTo(cx - r - 8 * dpr, cy);
        ctx.lineTo(cx - r + 4 * dpr, cy);
        ctx.moveTo(cx + r - 4 * dpr, cy);
        ctx.lineTo(cx + r + 8 * dpr, cy);
        ctx.stroke();

        // Live tilt dot
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 7 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = imuOk ? "#4ade80" : "#fbbf24";
        ctx.fill();
      }
    }

    if (state.phase === "camera-before" || state.phase === "camera-after") {
      state.hudRafId = requestAnimationFrame(renderHudCanvas);
    }
  }

  function startHudRenderLoop() {
    stopHudRenderLoop();
    state.hudRafId = requestAnimationFrame(renderHudCanvas);
  }

  function stopHudRenderLoop() {
    if (state.hudRafId) cancelAnimationFrame(state.hudRafId);
    state.hudRafId = null;
  }

  function alignmentInstruction(a) {
    if (!a || a.inliers < 8) {
      return ["Match the cyan outlines", "Point at the same walls, doors, or furniture."];
    }
    const moves = [];
    if (a.dx > 0.045) moves.push("Move left");
    else if (a.dx < -0.045) moves.push("Move right");
    if (a.dy > 0.05) moves.push("Tilt up");
    else if (a.dy < -0.05) moves.push("Tilt down");
    if (a.scale < 0.90) moves.push("Step back");
    else if (a.scale > 1.11) moves.push("Step closer");
    if (Math.abs(a.angle) > 5) moves.push(a.angle > 0 ? "Rotate left" : "Rotate right");
    if (a.perspective > 0.2) moves.push("Level tilt");

    if (!moves.length && a.score >= 70) {
      return ["Good lock — hold steady!", `${a.inliers} landmarks matched`];
    }
    if (!moves.length) {
      return ["Almost there — fine tune edges", `${a.inliers} landmarks matched`];
    }
    return [moves.slice(0, 2).join(" · "), `${a.inliers} landmarks matched`];
  }

  function updateAlignmentUi(a) {
    state.lastAlignment = a;
    const score = a?.score || 0;
    const [title] = alignmentInstruction(a);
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
        state.steadyTicks = 0;
        setShutterProgress(0);
        haptic(40);
        captureAfterFromCamera();
      }
    } else {
      state.steadyTicks = 0;
      setShutterProgress(0);
    }
  }

  function startAlignmentLoop() {
    stopAlignmentLoop();
    const tick = async () => {
      if (state.phase !== "camera-after" || state.alignmentBusy) return;
      state.alignmentBusy = true;
      try {
        if (!state.cv || !state.beforeFeatures) {
          updateAlignmentUi(null);
          return;
        }
        const current = canvasFromVideo(LIVE_ALIGN_MAX);
        const beforeRatio = state.beforeCanvas.width / state.beforeCanvas.height;
        if (Math.abs(current.width / current.height - beforeRatio) > 0.22) {
          els.guidanceText.textContent = "Rotate phone to match Before orientation";
          els.alignmentBadge.textContent = "Rotate phone";
          els.alignmentScore.textContent = "—";
          state.steadyTicks = 0;
          setShutterProgress(0);
          return;
        }
        updateAlignmentUi(matchAgainstStoredBefore(current));
      } catch (_) {
        updateAlignmentUi(null);
      } finally {
        state.alignmentBusy = false;
      }
    };
    tick();
    state.alignmentTimer = window.setInterval(tick, 420);
  }

  function stopAlignmentLoop() {
    if (state.alignmentTimer) clearInterval(state.alignmentTimer);
    state.alignmentTimer = null;
    state.steadyTicks = 0;
    setShutterProgress(0);
  }

  /* -------------------- Screen Transitions -------------------- */

  function setScreen(phase) {
    state.phase = phase;
    stopCleaningTimer();
    stopAutoBlink();

    const isCamera = phase === "camera-before" || phase === "camera-after";
    show(els.topbar, !isCamera);
    show(els.intro, phase === "intro");
    show(els.cleaningSection, phase === "cleaning");
    show(els.cameraSection, isCamera);
    show(els.result, phase === "result");
    show(els.errorCard, phase === "error");
    show(els.newRoomTop, phase === "result" || phase === "cleaning");
  }

  async function enterCameraBefore() {
    enableOrientationSensor();
    try {
      await openCameraStream();
      setScreen("camera-before");
      show(els.ghost, false);
      show(els.afterControls, false);
      show(els.autoSnapToggle, false);
      show(els.beforeThumbBtn, false);
      show(els.thumbSpacer, true);
      els.alignmentBadge.classList.remove("locked", "close");
      els.alignmentBadge.textContent = "Before photo";
      els.shutterBtn.classList.remove("aligned");
      els.cameraHint.textContent = "Include fixed walls, doors, or furniture so After locks on cleanly.";
      startHudRenderLoop();
      waitForOpenCv();
    } catch (err) {
      showError("Camera access failed. Allow camera permission and open over HTTPS (or pick photos from your library).");
    }
  }

  async function handleBeforeCaptured(canvas) {
    state.beforeCanvas = canvas;
    state.beforeEdgeCanvas = buildEdgeOutlineCanvas(canvas);
    state.beforeCreatedAt = Date.now();
    state.beforeOrientation = state.liveOrientation ? { ...state.liveOrientation } : null;
    deleteFeatures(state.beforeFeatures);
    state.beforeFeatures = null;

    await saveActiveSession();
    stopStream();
    enterCleaningScreen();
  }

  function enterCleaningScreen() {
    setScreen("cleaning");
    els.cleaningBeforeImg.src = canvasDataUrl(state.beforeCanvas, 0.85);
    updateCleaningTimer();
    state.cleaningTimerId = window.setInterval(updateCleaningTimer, 1000);
  }

  function updateCleaningTimer() {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - (state.beforeCreatedAt || Date.now())) / 1000));
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    els.cleaningTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function stopCleaningTimer() {
    if (state.cleaningTimerId) clearInterval(state.cleaningTimerId);
    state.cleaningTimerId = null;
  }

  async function enterCameraAfter() {
    if (!state.beforeCanvas) {
      return enterCameraBefore();
    }
    enableOrientationSensor();
    try {
      await openCameraStream();
      setScreen("camera-after");
      show(els.afterControls, true);
      show(els.autoSnapToggle, true);
      show(els.beforeThumbBtn, true);
      show(els.thumbSpacer, false);
      els.beforeThumbImg.src = canvasDataUrl(scaledCanvas(state.beforeCanvas, 160), 0.7);
      els.cameraHint.textContent = "Line up the outlines until the ring turns green — or tap shutter anytime.";

      if (!state.beforeEdgeCanvas) {
        state.beforeEdgeCanvas = buildEdgeOutlineCanvas(state.beforeCanvas);
      }
      setOverlayMode(state.overlayMode);
      startHudRenderLoop();

      // Prepare OpenCV features asynchronously without blocking the HUD
      waitForOpenCv().then((cv) => {
        if (!cv || state.phase !== "camera-after") return;
        if (!state.beforeFeatures && state.beforeCanvas) {
          try {
            state.beforeFeatures = computeFeatures(state.beforeCanvas, LIVE_ALIGN_MAX);
          } catch (_) {
            state.beforeFeatures = null;
          }
        }
        startAlignmentLoop();
      });
    } catch (err) {
      showError("Camera access failed. Allow camera permission or pick an After photo from your library.");
    }
  }

  async function captureBeforeFromCamera() {
    flash();
    haptic(25);
    const canvas = canvasFromVideo(CAPTURE_MAX);
    await handleBeforeCaptured(canvas);
  }

  async function captureAfterFromCamera() {
    flash();
    haptic(35);
    stopAlignmentLoop();
    const canvas = canvasFromVideo(CAPTURE_MAX);
    stopStream();
    await finalizeComparison(canvas);
  }

  /* -------------------- Instant Comparison Studio & Async AI -------------------- */

  async function finalizeComparison(afterCanvas) {
    state.afterCanvas = afterCanvas;
    setScreen("result");

    // 1. Auto-align (homography warp) if OpenCV is available & produces a sane transform
    let alignment = null;
    if (state.cv) {
      try {
        alignment = estimateHomography(state.beforeCanvas, state.afterCanvas, 900);
      } catch (_) {
        alignment = null;
      }
    }

    if (alignment && alignment.inliers >= 8) {
      state.alignedCanvas = warpAfter(state.afterCanvas, state.beforeCanvas, alignment);
      state.warpValid = true;
      state.useWarp = true;
      els.warpToggleBtn.textContent = `Aligned ✓ (${alignment.score}%)`;
      els.warpToggleBtn.classList.add("active");
      els.warpToggleBtn.disabled = false;
    } else {
      state.alignedCanvas = cloneCanvas(state.afterCanvas);
      state.warpValid = false;
      state.useWarp = false;
      els.warpToggleBtn.textContent = "Raw (no lock)";
      els.warpToggleBtn.classList.remove("active");
      els.warpToggleBtn.disabled = true;
    }

    // 2. Compute instant local CV metrics + exposure-normalized heatmap
    const activeAfter = state.useWarp ? state.alignedCanvas : state.afterCanvas;
    const local = computeLocalMetricsAndHeatmap(state.beforeCanvas, activeAfter);
    state.heatmapCanvas = local.heatmapCanvas;
    state.cvMetrics = local;

    // 3. Populate Comparison Studio immediately
    els.beforeImage.src = canvasDataUrl(state.beforeCanvas, 0.9);
    els.afterImage.src = canvasDataUrl(activeAfter, 0.9);
    els.heatmapOverlay.src = state.heatmapCanvas.toDataURL("image/png");
    els.changedPercent.textContent = `About ${local.changedPercent}% of the aligned view changed (exposure-normalized).`;

    renderCvMetrics(local);
    setStudioMode("fade");
    setFadeValue(100);
    window.scrollTo({ top: 0, behavior: "smooth" });

    // 4. Kick off non-blocking Blind A/B Vision AI scoring in the background
    requestAiScore();
  }

  function renderCvMetrics(m) {
    const fmtSigned = (v, suffix = "%") => `${v > 0 ? "+" : ""}${v}${suffix}`;

    // Edge reduction: positive means fewer edges (cleaner!)
    els.cvEdgeDelta.textContent = fmtSigned(m.edgeReductionPct, "%");
    els.cvEdgeDelta.className = `metric-val ${m.edgeReductionPct > 3 ? "pos" : m.edgeReductionPct < -3 ? "neg" : ""}`;
    els.cvEdgeBar.style.width = `${Math.min(100, Math.abs(m.edgeReductionPct) * 1.4)}%`;
    els.cvEdgeBar.className = `metric-bar-fill ${m.edgeReductionPct < -3 ? "neg" : ""}`;
    els.cvEdgeDetail.textContent = `Edge density ${m.beforeEdgePct}% → ${m.afterEdgePct}%`;

    // High-freq noise reduction: positive means less visual chaos
    els.cvHfDelta.textContent = fmtSigned(m.hfReductionPct, "%");
    els.cvHfDelta.className = `metric-val ${m.hfReductionPct > 3 ? "pos" : m.hfReductionPct < -3 ? "neg" : ""}`;
    els.cvHfBar.style.width = `${Math.min(100, Math.abs(m.hfReductionPct) * 1.4)}%`;
    els.cvHfBar.className = `metric-bar-fill ${m.hfReductionPct < -3 ? "neg" : ""}`;
    els.cvHfDetail.textContent = m.hfReductionPct >= 0
      ? "Less high-frequency clutter/noise"
      : "More high-frequency detail (clutter or sharper focus)";

    // Open surface gain
    els.cvOpenDelta.textContent = fmtSigned(m.openSurfaceGainPts, " pts");
    els.cvOpenDelta.className = `metric-val ${m.openSurfaceGainPts > 1 ? "pos" : m.openSurfaceGainPts < -1 ? "neg" : ""}`;
    els.cvOpenBar.style.width = `${Math.min(100, Math.abs(m.openSurfaceGainPts) * 2.5)}%`;
    els.cvOpenBar.className = `metric-bar-fill ${m.openSurfaceGainPts < -1 ? "neg" : ""}`;
    els.cvOpenDetail.textContent = `Smooth open area ${m.beforeOpenPct}% → ${m.afterOpenPct}%`;

    // Visual change
    els.cvChangeVal.textContent = `${m.changedPercent}%`;
    els.cvChangeBar.style.width = `${m.changedPercent}%`;
    els.cvChangeDetail.textContent = m.changedPercent < 4
      ? "Very little changed in frame"
      : "Exposure-normalized changed pixels";
  }

  async function requestAiScore() {
    if (state.aiAbortController) {
      state.aiAbortController.abort();
    }
    const controller = new AbortController();
    state.aiAbortController = controller;

    els.roomType.textContent = "Scoring…";
    show(els.aiLoading, true);
    show(els.aiReady, false);
    show(els.aiError, false);
    show(els.rubricSection, false);
    show(els.notesSection, false);

    try {
      const activeAfter = state.useWarp ? state.alignedCanvas : state.afterCanvas;
      const payload = {
        before: canvasDataUrl(state.beforeCanvas, 0.85),
        after: canvasDataUrl(activeAfter, 0.85),
        heatmap: canvasDataUrl(state.heatmapCanvas, 0.8),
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
      renderAiResult(data);
    } catch (err) {
      if (err.name === "AbortError") return;
      show(els.aiLoading, false);
      show(els.aiError, true);
      els.roomType.textContent = "CV Only";
      els.aiErrorText.textContent = err.message || "AI scorer is unavailable. Local CV metrics are ready below.";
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
    els.roomType.textContent = data.room_type || "Room";
    const delta = Number(data.improvement || 0);
    els.delta.textContent = `${delta > 0 ? "+" : ""}${delta}`;
    els.delta.className = `delta ${delta < 0 ? "negative" : delta === 0 ? "neutral" : ""}`;

    const labels = {
      much_cleaner: "Much cleaner",
      cleaner: "Cleaner",
      about_same: "About the same",
      dirtier: "Dirtier",
      much_dirtier: "Much dirtier",
    };
    els.verdict.textContent = labels[data.verdict] || "Compared";
    els.verdict.className = `verdict-pill ${delta < 0 ? "negative" : ""}`;

    els.beforeScore.textContent = data.before_score;
    els.afterScore.textContent = data.after_score;
    els.summary.textContent = data.summary || "";
    const conf = Math.round(Number(data.confidence || 0) * 100);
    els.confidence.textContent = `${conf}% confidence` + (data.blind_ab ? " · Blind A/B order" : "");

    // Rubric breakdown
    const rubric = data.rubric || {};
    const rubricLabels = {
      floors: "Floors",
      surfaces: "Surfaces",
      linens: "Linens & Bed",
      trash_dishes: "Trash & Dishes",
      organization: "Organization",
    };
    els.rubricList.replaceChildren();
    const keys = Object.keys(rubric).filter((k) => rubricLabels[k]);
    for (const key of keys) {
      const item = rubric[key];
      const row = document.createElement("div");
      row.className = "rubric-row";
      const d = item.delta;
      const dClass = d > 0 ? "pos" : d < 0 ? "neg" : "";
      row.innerHTML = `
        <span class="rubric-name">${rubricLabels[key]}</span>
        <div class="rubric-track">
          <div class="rubric-before-bar" style="width:${item.before}%"></div>
          <div class="rubric-after-bar" style="width:${item.after}%;opacity:0.85"></div>
        </div>
        <span class="rubric-nums">${item.before}→${item.after} <em class="${dClass}">(${d > 0 ? "+" : ""}${d})</em></span>
      `;
      els.rubricList.appendChild(row);
    }
    show(els.rubricSection, keys.length > 0);

    // What got cleaner & What's left
    const cleaner = Array.isArray(data.whats_cleaner) ? data.whats_cleaner : (data.evidence || []);
    const left = Array.isArray(data.whats_left) ? data.whats_left : [];
    els.whatsCleaner.replaceChildren();
    els.whatsLeft.replaceChildren();
    cleaner.forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      els.whatsCleaner.appendChild(li);
    });
    left.forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      els.whatsLeft.appendChild(li);
    });
    show(els.cleanerNotesWrap, cleaner.length > 0);
    show(els.leftNotesWrap, left.length > 0);
    show(els.notesSection, cleaner.length > 0 || left.length > 0);
  }

  /* -------------------- Comparison Studio Controls -------------------- */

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
      els.afterLayer.style.width = "100%";
      els.afterImage.style.width = "100%";
      setFadeValue(state.fadeValue);
    } else if (mode === "split") {
      els.afterLayer.style.opacity = "1";
      setSplitValue(state.splitValue);
    } else if (mode === "flicker") {
      els.afterLayer.style.width = "100%";
      els.afterImage.style.width = "100%";
      els.afterLayer.style.opacity = "1";
      els.compareBadge.textContent = "After (hold for Before)";
    } else if (mode === "heatmap") {
      els.afterLayer.style.width = "100%";
      els.afterImage.style.width = "100%";
      els.afterLayer.style.opacity = "1";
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
      if (pct === 0) els.compareBadge.textContent = "Before 100%";
      else if (pct === 100) els.compareBadge.textContent = "After 100%";
      else els.compareBadge.textContent = `Blend ${pct}% After`;
    }
  }

  function setSplitValue(val) {
    const pct = Math.max(0, Math.min(100, Number(val)));
    state.splitValue = pct;
    els.compareRange.value = String(pct);
    els.afterLayer.style.width = `${pct}%`;
    els.splitLine.style.left = `${pct}%`;
    if (els.comparison.clientWidth) {
      els.afterImage.style.width = `${els.comparison.clientWidth}px`;
    }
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
    state.autoBlinkId = null;
    state.blinkShowingBefore = false;
    els.autoBlinkBtn.setAttribute("aria-pressed", "false");
    els.autoBlinkBtn.textContent = "Auto-blink: Off";
  }

  function toggleAutoBlink() {
    if (state.autoBlinkId) {
      stopAutoBlink();
      els.afterLayer.style.opacity = "1";
      els.compareBadge.textContent = "After (hold for Before)";
      return;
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
    state.heatmapCanvas = local.heatmapCanvas;
    state.cvMetrics = local;
    els.heatmapOverlay.src = state.heatmapCanvas.toDataURL("image/png");
    renderCvMetrics(local);
  }

  function showError(message) {
    stopStream();
    setScreen("error");
    els.errorText.textContent = message;
  }

  async function resetAll() {
    if (state.aiAbortController) state.aiAbortController.abort();
    stopStream();
    deleteFeatures(state.beforeFeatures);
    state.beforeFeatures = null;
    state.beforeCanvas = null;
    state.beforeEdgeCanvas = null;
    state.afterCanvas = null;
    state.alignedCanvas = null;
    state.heatmapCanvas = null;
    state.beforeCreatedAt = null;
    state.beforeOrientation = null;
    state.lastAlignment = null;
    await clearActiveSession();
    setScreen("intro");
  }

  /* -------------------- File Picker Modal -------------------- */

  function openFileModal() {
    state.pickerBeforeCanvas = null;
    state.pickerAfterCanvas = null;
    els.beforeFileInput.value = "";
    els.afterFileInput.value = "";
    show(els.beforeFilePreview, false);
    show(els.afterFilePreview, false);
    show(els.beforeFileLabel, true);
    show(els.afterFileLabel, true);
    els.compareFilesBtn.disabled = true;
    show(els.fileModal, true);
  }

  function closeFileModal() {
    show(els.fileModal, false);
  }

  async function onPickerFile(which, file) {
    if (!file) return;
    const canvas = await loadCanvasFromFile(file, CAPTURE_MAX);
    const url = canvasDataUrl(scaledCanvas(canvas, 400), 0.8);
    if (which === "before") {
      state.pickerBeforeCanvas = canvas;
      els.beforeFilePreview.src = url;
      show(els.beforeFilePreview, true);
      show(els.beforeFileLabel, false);
    } else {
      state.pickerAfterCanvas = canvas;
      els.afterFilePreview.src = url;
      show(els.afterFilePreview, true);
      show(els.afterFileLabel, false);
    }
    els.compareFilesBtn.disabled = !(state.pickerBeforeCanvas && state.pickerAfterCanvas);
  }

  /* -------------------- Native Android Bridge -------------------- */

  function initNativeBridge() {
    const webVer = document.body.dataset.appVersion || "2.0.0";
    if (window.IsItCleanNative) {
      try {
        const nativeVer = window.IsItCleanNative.getVersionName?.() || webVer;
        const nativeCode = window.IsItCleanNative.getVersionCode?.() || "";
        els.versionBadge.textContent = nativeCode ? `v${nativeVer} (b${nativeCode})` : `v${nativeVer}`;
        show(els.checkUpdatesBtn, true);
      } catch (_) { /* ignore */ }
    } else {
      els.versionBadge.textContent = `v${webVer}`;
    }
  }

  /* -------------------- Event Wiring -------------------- */

  els.startCamera.addEventListener("click", enterCameraBefore);
  els.openPickerBtn.addEventListener("click", openFileModal);
  els.checkUpdatesBtn.addEventListener("click", () => {
    try { window.IsItCleanNative?.checkForUpdates?.(); } catch (_) { /* ignore */ }
  });

  els.readyForAfter.addEventListener("click", enterCameraAfter);
  els.retakeBefore.addEventListener("click", enterCameraBefore);
  els.discardSession.addEventListener("click", resetAll);
  els.pickAfterDirect.addEventListener("click", () => {
    state.singleFileTarget = "after";
    els.singleFileInput.value = "";
    els.singleFileInput.click();
  });

  els.cameraClose.addEventListener("click", () => {
    stopStream();
    if (state.beforeCanvas) enterCleaningScreen();
    else setScreen("intro");
  });

  els.autoSnapToggle.addEventListener("click", () => {
    state.autoSnap = !state.autoSnap;
    els.autoSnapToggle.setAttribute("aria-pressed", String(state.autoSnap));
    els.autoSnapToggle.textContent = state.autoSnap ? "Auto" : "Manual";
    if (!state.autoSnap) {
      state.steadyTicks = 0;
      setShutterProgress(0);
    }
  });

  els.flipCameraBtn.addEventListener("click", async () => {
    state.facingMode = state.facingMode === "environment" ? "user" : "environment";
    try {
      await openCameraStream();
    } catch (_) {
      state.facingMode = state.facingMode === "environment" ? "user" : "environment";
    }
  });

  els.shutterBtn.addEventListener("click", () => {
    if (state.phase === "camera-before") captureBeforeFromCamera();
    else if (state.phase === "camera-after") captureAfterFromCamera();
  });

  els.hudFileBtn.addEventListener("click", () => {
    state.singleFileTarget = state.phase === "camera-after" ? "after" : "before";
    els.singleFileInput.value = "";
    els.singleFileInput.click();
  });

  els.singleFileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const canvas = await loadCanvasFromFile(file, CAPTURE_MAX);
    if (state.singleFileTarget === "after" && state.beforeCanvas) {
      stopStream();
      await waitForOpenCv(2500);
      await finalizeComparison(canvas);
    } else {
      await handleBeforeCaptured(canvas);
    }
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

  bindHoldPeek(els.hudPeekBtn, (on) => {
    state.hudPeeking = on;
    els.hudPeekBtn.classList.toggle("peeking", on);
    drawGhostOverlay();
  });
  bindHoldPeek(els.beforeThumbBtn, (on) => {
    state.hudPeeking = on;
    drawGhostOverlay();
  });

  // Comparison studio controls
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

  // Direct pointer interaction on the comparison viewport
  els.comparison.addEventListener("pointerdown", (e) => {
    if (state.studioMode === "split") {
      els.comparison.setPointerCapture(e.pointerId);
      const rect = els.comparison.getBoundingClientRect();
      setSplitValue(((e.clientX - rect.left) / rect.width) * 100);
    } else if (state.studioMode === "flicker") {
      stopAutoBlink();
      setStudioPeeking(true);
    }
  });
  els.comparison.addEventListener("pointermove", (e) => {
    if (state.studioMode === "split" && els.comparison.hasPointerCapture(e.pointerId)) {
      const rect = els.comparison.getBoundingClientRect();
      setSplitValue(((e.clientX - rect.left) / rect.width) * 100);
    }
  });
  const endComparisonPeek = () => {
    if (state.studioMode === "flicker" && state.studioPeeking) setStudioPeeking(false);
  };
  els.comparison.addEventListener("pointerup", endComparisonPeek);
  els.comparison.addEventListener("pointercancel", endComparisonPeek);

  els.retryAiBtn.addEventListener("click", requestAiScore);
  els.retakeAfter.addEventListener("click", enterCameraAfter);
  els.newRoom.addEventListener("click", resetAll);
  els.newRoomTop.addEventListener("click", resetAll);

  els.errorBack.addEventListener("click", () => {
    if (state.beforeCanvas) enterCleaningScreen();
    else setScreen("intro");
  });
  els.errorPickFiles.addEventListener("click", openFileModal);

  // File modal
  els.closeFileModal.addEventListener("click", closeFileModal);
  els.fileModal.addEventListener("click", (e) => {
    if (e.target === els.fileModal) closeFileModal();
  });
  els.beforeFileInput.addEventListener("change", (e) => onPickerFile("before", e.target.files?.[0]));
  els.afterFileInput.addEventListener("change", (e) => onPickerFile("after", e.target.files?.[0]));
  els.compareFilesBtn.addEventListener("click", async () => {
    if (!state.pickerBeforeCanvas || !state.pickerAfterCanvas) return;
    closeFileModal();
    state.beforeCanvas = state.pickerBeforeCanvas;
    state.beforeEdgeCanvas = buildEdgeOutlineCanvas(state.beforeCanvas);
    state.beforeCreatedAt = Date.now();
    await saveActiveSession();
    await waitForOpenCv(2500);
    await finalizeComparison(state.pickerAfterCanvas);
  });

  window.addEventListener("resize", () => {
    if (state.studioMode === "split" && state.phase === "result") {
      setSplitValue(state.splitValue);
    }
  });
  window.addEventListener("beforeunload", stopStream);

  /* -------------------- Startup -------------------- */

  async function init() {
    initNativeBridge();
    waitForOpenCv(8000);
    const saved = await loadActiveSession();
    if (saved && saved.beforeDataUrl) {
      try {
        const img = await loadImageFromUrl(saved.beforeDataUrl);
        state.beforeCanvas = canvasFromImage(img, CAPTURE_MAX);
        state.beforeEdgeCanvas = buildEdgeOutlineCanvas(state.beforeCanvas);
        state.beforeCreatedAt = saved.createdAt || Date.now();
        state.beforeOrientation = saved.orientation || null;
        enterCleaningScreen();
        return;
      } catch (_) {
        await clearActiveSession();
      }
    }
    setScreen("intro");
  }

  init();
})();
