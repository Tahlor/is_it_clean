(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const els = {
    intro: $("intro"), cameraSection: $("cameraSection"), cameraStage: $("cameraStage"), camera: $("camera"),
    ghost: $("ghostCanvas"), alignmentBadge: $("alignmentBadge"), guidance: $("guidance"), guidanceText: $("guidanceText"),
    guidanceDetail: $("guidanceDetail"), alignmentScore: $("alignmentScore"), alignmentMeter: $("alignmentMeter"), cameraFlash: $("cameraFlash"),
    startCamera: $("startCamera"), captureBefore: $("captureBefore"), captureAfter: $("captureAfter"), captureAnyway: $("captureAnyway"), restart: $("restart"), cameraHint: $("cameraHint"),
    processing: $("processing"), processingTitle: $("processingTitle"), processingText: $("processingText"), result: $("result"), errorCard: $("errorCard"), errorText: $("errorText"), errorBack: $("errorBack"),
    newRoomTop: $("newRoomTop"), newRoom: $("newRoom"), retakeAfter: $("retakeAfter"), roomType: $("roomType"), delta: $("delta"), verdict: $("verdict"), summary: $("summary"), beforeScore: $("beforeScore"), afterScore: $("afterScore"), confidence: $("confidence"),
    beforeImage: $("beforeImage"), afterImage: $("afterImage"), heatmapImage: $("heatmapImage"), changedPercent: $("changedPercent"), evidenceCard: $("evidenceCard"), evidence: $("evidence"),
    comparison: $("comparison"), afterClip: $("afterClip"), splitLine: $("splitLine"), compareRange: $("compareRange"), work: $("workCanvas")
  };

  const state = {
    stream: null,
    phase: "intro",
    beforeCanvas: null,
    afterCanvas: null,
    alignedCanvas: null,
    heatmapCanvas: null,
    changedPercent: null,
    cv: null,
    beforeFeatures: null,
    alignmentTimer: null,
    alignmentBusy: false,
    lastAlignment: null,
    manualCapture: false
  };

  const CAPTURE_MAX = 1280;
  const LIVE_ALIGN_MAX = 520;

  function show(el, yes = true) { el.classList.toggle("hidden", !yes); }
  function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
  function flash() { els.cameraFlash.classList.remove("flash"); void els.cameraFlash.offsetWidth; els.cameraFlash.classList.add("flash"); }

  async function waitForOpenCv(timeoutMs = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (window.cv) {
        try {
          if (typeof window.cv.then === "function") window.cv = await window.cv;
          if (window.cv && typeof window.cv.Mat === "function") return window.cv;
        } catch (_) { /* keep polling */ }
      }
      await sleep(120);
    }
    throw new Error("OpenCV.js did not become ready");
  }

  async function startCamera() {
    els.startCamera.disabled = true;
    try {
      state.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      els.camera.srcObject = state.stream;
      await new Promise((resolve) => {
        if (els.camera.readyState >= 2 && els.camera.videoWidth) return resolve();
        els.camera.onloadedmetadata = () => resolve();
      });
      await els.camera.play();
      setStageAspect();
      state.phase = "before";
      show(els.intro, false); show(els.cameraSection); show(els.captureBefore); show(els.restart);
      els.cameraHint.textContent = "Frame the room so fixed edges—doors, walls, furniture—are visible.";
      state.cv = await waitForOpenCv().catch(() => null);
      if (!state.cv) els.cameraHint.textContent += " Automatic alignment is unavailable, but the ghost overlay will still work.";
    } catch (err) {
      els.startCamera.disabled = false;
      showError("Camera access failed. Allow camera permission and open this page over HTTPS (or localhost).", false);
    }
  }

  function setStageAspect() {
    if (!els.camera.videoWidth || !els.camera.videoHeight) return;
    els.cameraStage.style.aspectRatio = `${els.camera.videoWidth} / ${els.camera.videoHeight}`;
  }

  function stopStream() {
    if (state.stream) state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
    els.camera.srcObject = null;
  }

  function canvasFromVideo(maxDim = CAPTURE_MAX) {
    const vw = els.camera.videoWidth, vh = els.camera.videoHeight;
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
    out.width = Math.round(source.width * scale); out.height = Math.round(source.height * scale);
    out.getContext("2d", { alpha: false }).drawImage(source, 0, 0, out.width, out.height);
    return out;
  }

  function canvasDataUrl(canvas, quality = 0.88) { return canvas.toDataURL("image/jpeg", quality); }

  function drawGhost() {
    const source = state.beforeCanvas;
    els.ghost.width = source.width; els.ghost.height = source.height;
    els.ghost.getContext("2d").drawImage(source, 0, 0);
    show(els.ghost);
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
    const mask = new cv.Mat();
    const keypoints = new cv.KeyPointVector();
    const descriptors = new cv.Mat();
    const orb = new cv.ORB();
    try {
      if (typeof orb.setMaxFeatures === "function") orb.setMaxFeatures(900);
      cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
      orb.detectAndCompute(gray, mask, keypoints, descriptors);
      return { keypoints, descriptors, width: inputCanvas.width, height: inputCanvas.height };
    } finally {
      rgba.delete(); gray.delete(); mask.delete(); orb.delete();
    }
  }

  function estimateHomography(beforeCanvas, afterCanvas, maxDim = LIVE_ALIGN_MAX) {
    const cv = state.cv;
    if (!cv) return null;
    const before = computeFeatures(beforeCanvas, maxDim);
    const after = computeFeatures(afterCanvas, maxDim);
    const matcher = new cv.BFMatcher(cv.NORM_HAMMING, true);
    const matches = new cv.DMatchVector();
    let src = null, dst = null, H = null;
    try {
      if (before.descriptors.empty() || after.descriptors.empty()) return null;
      matcher.match(before.descriptors, after.descriptors, matches);
      const rows = [];
      for (let i = 0; i < matches.size(); i++) {
        const m = matches.get(i);
        if (m.distance <= 58) rows.push(m);
      }
      rows.sort((a, b) => a.distance - b.distance);
      const kept = rows.slice(0, 120);
      if (kept.length < 8) return null;
      const afterPts = [], beforePts = [];
      for (const m of kept) {
        const bp = before.keypoints.get(m.queryIdx).pt;
        const ap = after.keypoints.get(m.trainIdx).pt;
        afterPts.push(ap.x, ap.y); beforePts.push(bp.x, bp.y);
      }
      src = cv.matFromArray(kept.length, 1, cv.CV_32FC2, afterPts);
      dst = cv.matFromArray(kept.length, 1, cv.CV_32FC2, beforePts);
      H = cv.findHomography(src, dst, cv.RANSAC, 4.0);
      if (!H || H.empty()) { H?.delete(); return null; }
      const h = Array.from(H.data64F.length ? H.data64F : H.data32F);
      if (h.length < 9 || !h.every(Number.isFinite)) { H.delete(); return null; }
      const errors = [];
      for (let i = 0; i < kept.length; i++) {
        const x = afterPts[i * 2], y = afterPts[i * 2 + 1];
        const den = h[6] * x + h[7] * y + h[8];
        if (Math.abs(den) < 1e-8) continue;
        const px = (h[0] * x + h[1] * y + h[2]) / den;
        const py = (h[3] * x + h[4] * y + h[5]) / den;
        errors.push(Math.hypot(px - beforePts[i * 2], py - beforePts[i * 2 + 1]));
      }
      const inliers = errors.filter((e) => e <= 5).length;
      const result = describeTransform(h, before.width, before.height, after.width, after.height, kept.length, inliers);
      result.h = h;
      result.beforeWidth = before.width; result.beforeHeight = before.height;
      result.afterWidth = after.width; result.afterHeight = after.height;
      H.delete();
      return result;
    } finally {
      before.keypoints.delete(); before.descriptors.delete(); after.keypoints.delete(); after.descriptors.delete();
      matcher.delete(); matches.delete(); src?.delete(); dst?.delete();
    }
  }

  function matchAgainstStoredBefore(currentCanvas) {
    const cv = state.cv, before = state.beforeFeatures;
    if (!cv || !before) return null;
    const current = computeFeatures(currentCanvas, LIVE_ALIGN_MAX);
    const matcher = new cv.BFMatcher(cv.NORM_HAMMING, true);
    const matches = new cv.DMatchVector();
    let src = null, dst = null, H = null;
    try {
      if (before.descriptors.empty() || current.descriptors.empty()) return null;
      matcher.match(before.descriptors, current.descriptors, matches);
      const kept = [];
      for (let i = 0; i < matches.size(); i++) {
        const m = matches.get(i);
        if (m.distance <= 58) kept.push(m);
      }
      kept.sort((a, b) => a.distance - b.distance);
      kept.splice(100);
      if (kept.length < 8) return null;
      const curPts = [], beforePts = [];
      for (const m of kept) {
        const bp = before.keypoints.get(m.queryIdx).pt, cp = current.keypoints.get(m.trainIdx).pt;
        curPts.push(cp.x, cp.y); beforePts.push(bp.x, bp.y);
      }
      src = cv.matFromArray(kept.length, 1, cv.CV_32FC2, curPts);
      dst = cv.matFromArray(kept.length, 1, cv.CV_32FC2, beforePts);
      H = cv.findHomography(src, dst, cv.RANSAC, 4.0);
      if (!H || H.empty()) { H?.delete(); return null; }
      const h = Array.from(H.data64F.length ? H.data64F : H.data32F);
      if (h.length < 9) { H.delete(); return null; }
      let inliers = 0;
      for (let i = 0; i < kept.length; i++) {
        const x = curPts[i * 2], y = curPts[i * 2 + 1], den = h[6] * x + h[7] * y + h[8];
        if (Math.abs(den) < 1e-8) continue;
        const px = (h[0] * x + h[1] * y + h[2]) / den, py = (h[3] * x + h[4] * y + h[5]) / den;
        if (Math.hypot(px - beforePts[i * 2], py - beforePts[i * 2 + 1]) <= 5) inliers++;
      }
      H.delete();
      return describeTransform(h, before.width, before.height, current.width, current.height, kept.length, inliers);
    } finally {
      current.keypoints.delete(); current.descriptors.delete(); matcher.delete(); matches.delete(); src?.delete(); dst?.delete();
    }
  }

  function describeTransform(h, bw, bh, aw, ah, matches, inliers) {
    const cx = aw / 2, cy = ah / 2, den = h[6] * cx + h[7] * cy + h[8];
    const px = (h[0] * cx + h[1] * cy + h[2]) / den, py = (h[3] * cx + h[4] * cy + h[5]) / den;
    const dx = (px - bw / 2) / bw, dy = (py - bh / 2) / bh;
    const scale = Math.sqrt(h[0] * h[0] + h[3] * h[3]) * (aw / bw);
    const angle = Math.atan2(h[3], h[0]) * 180 / Math.PI;
    const perspective = Math.hypot(h[6] * aw, h[7] * ah);
    const inlierRatio = matches ? inliers / matches : 0;
    let score = 100;
    score -= Math.min(42, Math.hypot(dx, dy) * 260);
    score -= Math.min(24, Math.abs(Math.log(Math.max(.2, scale))) * 150);
    score -= Math.min(18, Math.abs(angle) * 1.8);
    score -= Math.min(16, perspective * 80);
    score *= Math.min(1, .55 + inlierRatio * .9);
    if (inliers < 8) score *= .5;
    return { dx, dy, scale, angle, perspective, matches, inliers, inlierRatio, score: Math.max(0, Math.min(100, Math.round(score))) };
  }

  function alignmentInstruction(a) {
    if (!a || a.inliers < 8) return ["Find the original view", "Aim at the same fixed furniture, doors, and wall edges."];
    const moves = [];
    if (a.dx > .045) moves.push("move left"); else if (a.dx < -.045) moves.push("move right");
    if (a.dy > .05) moves.push("raise the phone"); else if (a.dy < -.05) moves.push("lower the phone");
    if (a.scale < .91) moves.push("step back"); else if (a.scale > 1.10) moves.push("move closer");
    if (Math.abs(a.angle) > 5) moves.push(a.angle > 0 ? "rotate left" : "rotate right");
    if (a.perspective > .18) moves.push("match the original tilt");
    if (!moves.length && a.score >= 72) return ["Great match — take the photo", `${a.inliers} stable features agree with the original view.`];
    if (!moves.length) return ["Fine tune the ghost overlay", "Match the largest fixed edges as closely as you can."];
    return [moves.slice(0, 2).join(" · ").replace(/^./, (c) => c.toUpperCase()), `${a.inliers} stable feature matches · ghost overlay is the final reference.`];
  }

  function updateAlignmentUi(a) {
    state.lastAlignment = a;
    const score = a?.score || 0, [title, detail] = alignmentInstruction(a);
    els.guidanceText.textContent = title; els.guidanceDetail.textContent = detail;
    els.alignmentScore.textContent = a ? `${score}%` : "—"; els.alignmentMeter.style.width = `${score}%`;
    els.alignmentBadge.textContent = score >= 72 ? "Aligned" : (a ? `${score}% aligned` : "Finding original view…");
    els.captureAfter.disabled = !(a && score >= 72 && a.inliers >= 8);
  }

  function startAlignmentLoop() {
    stopAlignmentLoop();
    const tick = async () => {
      if (state.phase !== "after" || state.alignmentBusy) return;
      state.alignmentBusy = true;
      try {
        if (!state.cv || !state.beforeFeatures) { updateAlignmentUi(null); return; }
        const current = canvasFromVideo(LIVE_ALIGN_MAX);
        const beforeRatio = state.beforeCanvas.width / state.beforeCanvas.height;
        if (Math.abs((current.width / current.height) - beforeRatio) > .18) {
          els.guidanceText.textContent = "Rotate to the original orientation";
          els.guidanceDetail.textContent = "The before and live camera aspect ratios do not match.";
          els.captureAfter.disabled = true;
          return;
        }
        updateAlignmentUi(matchAgainstStoredBefore(current));
      } catch (_) {
        updateAlignmentUi(null);
      } finally { state.alignmentBusy = false; }
    };
    tick(); state.alignmentTimer = window.setInterval(tick, 800);
  }

  function stopAlignmentLoop() { if (state.alignmentTimer) clearInterval(state.alignmentTimer); state.alignmentTimer = null; }

  async function takeBefore() {
    flash();
    state.beforeCanvas = canvasFromVideo();
    state.phase = "after";
    drawGhost();
    show(els.captureBefore, false); show(els.captureAfter); show(els.captureAnyway); show(els.guidance); show(els.alignmentBadge);
    els.cameraHint.textContent = "Come back after cleaning. The ghost is your original framing.";
    deleteFeatures(state.beforeFeatures); state.beforeFeatures = null;
    if (state.cv) {
      try { state.beforeFeatures = computeFeatures(state.beforeCanvas, LIVE_ALIGN_MAX); }
      catch (_) { state.beforeFeatures = null; }
    }
    startAlignmentLoop();
  }

  async function takeAfter(manual = false) {
    if (!manual && els.captureAfter.disabled) return;
    flash(); stopAlignmentLoop();
    state.manualCapture = manual;
    state.afterCanvas = canvasFromVideo();
    state.phase = "processing";
    show(els.cameraSection, false); show(els.processing); show(els.result, false); show(els.errorCard, false); show(els.newRoomTop);
    els.processingTitle.textContent = "Comparing the room…";
    els.processingText.textContent = "Aligning the photos and measuring visible changes.";
    try {
      await sleep(40);
      const alignment = state.cv ? estimateHomography(state.beforeCanvas, state.afterCanvas, 1000) : null;
      state.alignedCanvas = state.cv && alignment ? warpAfter(state.afterCanvas, state.beforeCanvas, alignment) : cloneCanvas(state.afterCanvas);
      const heat = state.cv ? makeHeatmap(state.beforeCanvas, state.alignedCanvas) : fallbackHeatmap(state.beforeCanvas, state.alignedCanvas);
      state.heatmapCanvas = heat.canvas; state.changedPercent = heat.changedPercent;
      els.processingText.textContent = "Asking the vision scorer whether those changes made it cleaner.";
      const payload = {
        before: canvasDataUrl(state.beforeCanvas),
        after: canvasDataUrl(state.alignedCanvas),
        heatmap: canvasDataUrl(state.heatmapCanvas, .84)
      };
      const response = await fetch("api/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Scoring failed (${response.status})`);
      renderResult(data);
    } catch (err) {
      show(els.processing, false);
      showError(err.message || "The comparison failed.", true);
    }
  }

  function cloneCanvas(source) {
    const out = document.createElement("canvas"); out.width = source.width; out.height = source.height;
    out.getContext("2d", { alpha: false }).drawImage(source, 0, 0); return out;
  }

  function homographyAtFullScale(a) {
    const h = a.h.slice();
    const sxAfter = a.afterWidth / state.afterCanvas.width, syAfter = a.afterHeight / state.afterCanvas.height;
    const sxBefore = a.beforeWidth / state.beforeCanvas.width, syBefore = a.beforeHeight / state.beforeCanvas.height;
    // Hfull = S_before^-1 * Hsmall * S_after
    return [
      h[0] * sxAfter / sxBefore, h[1] * syAfter / sxBefore, h[2] / sxBefore,
      h[3] * sxAfter / syBefore, h[4] * syAfter / syBefore, h[5] / syBefore,
      h[6] * sxAfter, h[7] * syAfter, h[8]
    ];
  }

  function warpAfter(afterCanvas, beforeCanvas, alignment) {
    const cv = state.cv, src = cv.imread(afterCanvas), dst = new cv.Mat();
    const fullH = homographyAtFullScale(alignment);
    const H = cv.matFromArray(3, 3, cv.CV_64F, fullH);
    try {
      cv.warpPerspective(src, dst, H, new cv.Size(beforeCanvas.width, beforeCanvas.height), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(0, 0, 0, 255));
      const canvas = document.createElement("canvas"); canvas.width = beforeCanvas.width; canvas.height = beforeCanvas.height;
      cv.imshow(canvas, dst); return canvas;
    } finally { src.delete(); dst.delete(); H.delete(); }
  }

  function makeHeatmap(beforeCanvas, afterCanvas) {
    const cv = state.cv, before = cv.imread(beforeCanvas), after = cv.imread(afterCanvas);
    const bGray = new cv.Mat(), aGray = new cv.Mat(), diff = new cv.Mat(), changed = new cv.Mat(), base = new cv.Mat(), colors = new cv.Mat(), blend = new cv.Mat(), output = new cv.Mat();
    const kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(5, 5));
    try {
      cv.cvtColor(before, bGray, cv.COLOR_RGBA2GRAY); cv.cvtColor(after, aGray, cv.COLOR_RGBA2GRAY);
      cv.GaussianBlur(bGray, bGray, new cv.Size(7, 7), 0); cv.GaussianBlur(aGray, aGray, new cv.Size(7, 7), 0);
      cv.absdiff(bGray, aGray, diff); cv.threshold(diff, changed, 28, 255, cv.THRESH_BINARY);
      cv.morphologyEx(changed, changed, cv.MORPH_OPEN, kernel); cv.dilate(changed, changed, kernel);
      cv.cvtColor(after, base, cv.COLOR_RGBA2RGB); cv.applyColorMap(diff, colors, cv.COLORMAP_TURBO);
      cv.addWeighted(base, .64, colors, .55, 0, blend); base.copyTo(output); blend.copyTo(output, changed);
      const canvas = document.createElement("canvas"); canvas.width = afterCanvas.width; canvas.height = afterCanvas.height; cv.imshow(canvas, output);
      const pct = changed.rows && changed.cols ? (cv.countNonZero(changed) / (changed.rows * changed.cols) * 100) : 0;
      return { canvas, changedPercent: Math.min(100, Math.round(pct)) };
    } finally {
      [before, after, bGray, aGray, diff, changed, base, colors, blend, output, kernel].forEach((m) => m.delete());
    }
  }

  function fallbackHeatmap(beforeCanvas, afterCanvas) {
    const out = cloneCanvas(afterCanvas); return { canvas: out, changedPercent: null };
  }

  function renderResult(data) {
    show(els.processing, false); show(els.errorCard, false);
    if (!data.comparable) {
      showError(data.summary || "The two views are not comparable enough. Retake the after photo from the original position.", true);
      return;
    }
    state.phase = "result"; show(els.result); show(els.newRoomTop);
    els.roomType.textContent = data.room_type || "Room";
    const delta = Number(data.improvement || 0);
    els.delta.textContent = `${delta > 0 ? "+" : ""}${delta}`; els.delta.classList.toggle("negative", delta < 0);
    const labels = { much_cleaner: "Much cleaner", cleaner: "Cleaner", about_same: "About the same", dirtier: "Dirtier", much_dirtier: "Much dirtier" };
    els.verdict.textContent = labels[data.verdict] || "Compared"; els.summary.textContent = data.summary || "";
    els.beforeScore.textContent = data.before_score; els.afterScore.textContent = data.after_score;
    const conf = Math.round(Number(data.confidence || 0) * 100);
    els.confidence.textContent = `${conf}% scoring confidence` + (state.manualCapture ? " · alignment was manually overridden" : "");
    els.beforeImage.src = canvasDataUrl(state.beforeCanvas); els.afterImage.src = canvasDataUrl(state.alignedCanvas); els.heatmapImage.src = canvasDataUrl(state.heatmapCanvas, .88);
    els.changedPercent.textContent = state.changedPercent == null ? "" : `About ${state.changedPercent}% of the aligned view changed visually`;
    els.compareRange.value = "50"; updateComparison(50);
    els.evidence.replaceChildren();
    const evidence = Array.isArray(data.evidence) ? data.evidence : [];
    for (const item of evidence) { const li = document.createElement("li"); li.textContent = item; els.evidence.appendChild(li); }
    show(els.evidenceCard, evidence.length > 0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateComparison(value) {
    const pct = Math.max(0, Math.min(100, Number(value)));
    els.afterClip.style.width = `${pct}%`; els.splitLine.style.left = `${pct}%`;
    if (els.afterImage.naturalWidth && els.comparison.clientWidth) els.afterImage.style.width = `${els.comparison.clientWidth}px`;
  }

  function showError(message, canReturn) {
    show(els.intro, false); show(els.processing, false); show(els.result, false); show(els.cameraSection, false); show(els.errorCard);
    els.errorText.textContent = message; els.errorBack.textContent = canReturn ? "Back to camera" : "Try again";
  }

  async function returnToAfterCamera() {
    show(els.errorCard, false); show(els.result, false); show(els.processing, false); show(els.cameraSection); show(els.newRoomTop);
    if (!state.stream) await restartStreamOnly();
    state.phase = state.beforeCanvas ? "after" : "before";
    if (state.phase === "after") { drawGhost(); show(els.guidance); show(els.captureAfter); show(els.captureAnyway); show(els.captureBefore, false); startAlignmentLoop(); }
    else { show(els.captureBefore); }
  }

  async function restartStreamOnly() {
    state.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    els.camera.srcObject = state.stream; await els.camera.play(); setStageAspect();
  }

  async function resetAll() {
    stopAlignmentLoop(); deleteFeatures(state.beforeFeatures); state.beforeFeatures = null;
    state.beforeCanvas = state.afterCanvas = state.alignedCanvas = state.heatmapCanvas = null; state.lastAlignment = null; state.manualCapture = false;
    stopStream(); state.phase = "intro";
    show(els.cameraSection, false); show(els.processing, false); show(els.result, false); show(els.errorCard, false); show(els.newRoomTop, false); show(els.intro);
    show(els.captureBefore, false); show(els.captureAfter, false); show(els.captureAnyway, false); show(els.guidance, false); show(els.alignmentBadge, false); show(els.ghost, false);
    els.startCamera.disabled = false;
  }

  async function retakeAfter() {
    show(els.result, false); await returnToAfterCamera();
  }

  els.startCamera.addEventListener("click", startCamera);
  els.captureBefore.addEventListener("click", takeBefore);
  els.captureAfter.addEventListener("click", () => takeAfter(false));
  els.captureAnyway.addEventListener("click", () => takeAfter(true));
  els.restart.addEventListener("click", resetAll); els.newRoom.addEventListener("click", resetAll); els.newRoomTop.addEventListener("click", resetAll);
  els.retakeAfter.addEventListener("click", retakeAfter);
  els.errorBack.addEventListener("click", async () => { if (state.beforeCanvas) await returnToAfterCamera(); else { await resetAll(); } });
  els.compareRange.addEventListener("input", (event) => updateComparison(event.target.value));
  els.comparison.addEventListener("pointerdown", (event) => { els.comparison.setPointerCapture(event.pointerId); updateComparisonFromPointer(event); });
  els.comparison.addEventListener("pointermove", (event) => { if (els.comparison.hasPointerCapture(event.pointerId)) updateComparisonFromPointer(event); });
  function updateComparisonFromPointer(event) { const rect = els.comparison.getBoundingClientRect(); const pct = (event.clientX - rect.left) / rect.width * 100; els.compareRange.value = String(Math.round(pct)); updateComparison(pct); }
  window.addEventListener("resize", () => updateComparison(els.compareRange.value));
  window.addEventListener("beforeunload", stopStream);
})();
