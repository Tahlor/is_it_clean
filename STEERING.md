# Is It Clean steering

## Product invariants

- The core flow remains: before photo -> guided after alignment -> comparison -> score.
- Photos are ephemeral by default. Do not add server-side photo persistence without an explicit product decision.
- Alignment/comparability is classical CV and runs in the browser when possible. Semantic cleanliness is judged by the vision LLM.
- The heatmap represents visual change only. Never label heatmap colors as clean/dirty or improvement/regression.
- A low-feature room must have a manual ghost-overlay capture fallback; automatic CV must not make the app unusable.
- If the two photos cannot support a fair comparison, prefer a retake over a fabricated score.

## LLM integration

- Do not add direct OpenRouter, Gemini, OpenAI, or other vendor HTTP calls here.
- Reuse `webapps/llm_providers` through `shared_llm.py`.
- Keep the cleanliness prompt and schema in this repository.
- Treat model output as untrusted: parse and validate every field before returning it to the UI.
- Derive improvement/verdict server-side from validated before/after scores.
- Heatmap-to-LLM input is experimental and controlled by `IS_IT_CLEAN_INCLUDE_HEATMAP`; the user-facing heatmap remains available regardless.

## Camera/alignment

- Use the rear/environment camera by default.
- Preserve the original image as a ghost overlay during the after capture.
- Automatic guidance should use stable feature geometry, not changed-pixel quantity.
- Keep a clearly labeled capture-anyway path for insufficient-feature cases.
- Do not score raw pixel difference as cleanliness.

## Verification

- Python changes must pass `python -m py_compile app.py scoring.py shared_llm.py` and `pytest -q`.
- Camera/CV changes should be exercised on a real mobile browser before calling alignment quality complete; CI cannot validate camera hardware or OpenCV.js runtime behavior.
