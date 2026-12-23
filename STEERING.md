# Is It Clean steering

## Product invariants

- The core flow remains: before photo -> guided after alignment -> comparison -> score.
- Photos are ephemeral by default. Do not add server-side photo persistence without an explicit product decision.
- Alignment/comparability is classical CV and runs in the browser when possible. Semantic cleanliness is judged by the vision LLM.
- The heatmap represents visual change only. Never label heatmap colors as clean/dirty or improvement/regression.
- A low-feature room must have a manual ghost-overlay capture fallback; automatic CV must not make the app unusable.
- If the two photos cannot support a fair comparison, prefer a retake over a fabricated score.

## Cross-platform contract

- The product ships by default as ordinary web, installable PWA, and Android APK.
- The web UI is the source of truth. Do not create a separate native Android UI or duplicate scoring/alignment logic in the wrapper.
- PWA installability (`manifest.webmanifest`, root-scoped service worker, icons, standalone display) is a product invariant, not optional polish.
- The service worker may cache the shell but must not cache scoring API responses or room-photo payloads.
- The Android wrapper hosts the HTTPS web app, bridges camera permissions, preserves optional session behavior, and hands external navigation to Android. The default photo path uses native guided capture on current Android (CameraX shared preview/capture viewport, explicit accessible lenses, saved camera key and zoom, live Before overlay); older wrappers and browsers use the live web guide. Keep Android's installed Camera app as an explicit alternate capture path returning the full-sized image. Never duplicate scoring or alignment. Provide explicit photo import if the OEM capture intent limits lens choices. Persist only lens/field-of-view/device EXIF fields, present the Before reference before After, and warn about detectable mismatches; never claim to have selected or verified an unavailable physical lens.
- The Android build URL must remain configurable; never require source edits to move the production endpoint.
- Keep APK generation automated on `master`. Store signing credentials must never be committed.
- iOS uses the PWA by default unless a native iOS requirement is explicitly added later.

## LLM integration

- Do not add direct OpenRouter, Gemini, OpenAI, or other vendor HTTP calls here.
- Reuse `webapps/llm_providers` through `shared_llm.py`.
- Keep the cleanliness prompt and schema in this repository.
- Treat model output as untrusted: parse and validate every field before returning it to the UI.
- Derive improvement/verdict server-side from validated before/after scores.
- Heatmap-to-LLM input is experimental and controlled by `IS_IT_CLEAN_INCLUDE_HEATMAP`; the user-facing heatmap remains available regardless.

## Camera/alignment

- Use the rear/environment camera by default; expose available lenses and hardware zoom, and do not falsely label digital-only zoom as ultra-wide. Preserve the Before shot's live lens/zoom for After whenever available.
- The core app must be usable signed out; accounts are optional. Rate-limit shared server-side AI scoring without gating local capture/comparison behind sign-in.
- Preserve the original image as a ghost overlay during the after capture.
- Automatic guidance should use stable feature geometry, not changed-pixel quantity.
- Keep a clearly labeled capture-anyway path for insufficient-feature cases.
- Do not score raw pixel difference as cleanliness.

## Verification

- Python changes must pass `python -m py_compile app.py scoring.py shared_llm.py` and `pytest -q`.
- Browser/PWA changes must pass JS syntax checks and manifest JSON validation.
- Android changes must keep the `android-apk` workflow green and produce an installable artifact.
- Camera/CV changes should be exercised on a real mobile browser and the Android wrapper before calling alignment quality complete; CI cannot validate camera hardware or WebView runtime behavior.
