# Is It Clean?

A mobile-first before/after room-cleanliness comparison app with one web codebase and three default delivery targets: browser, installable PWA, and Android APK.

The user takes a **before** photo, cleans the room, then returns to the same view. The browser overlays the original photo and uses OpenCV.js feature matching to guide the phone back into alignment. The after photo is warped into the before-photo coordinate system, a change heatmap is generated locally, and a vision-capable LLM assigns a structured visible-cleanliness score.

## Default platforms

### Web

Run the Flask service behind HTTPS and open it in a modern desktop or mobile browser. Camera capture requires a secure origin except on localhost.

### Installable web app (PWA)

The normal web app is also a Progressive Web App:

- root-scoped `manifest.webmanifest`;
- service worker with an offline shell cache;
- 192px, 512px, and Apple touch icons;
- standalone display mode;
- install button when the browser exposes an install prompt;
- iPhone/iPad fallback instructions for Safari **Add to Home Screen**.

The cached shell can open offline after a successful visit, but cleanliness scoring still requires network access to the server/LLM. Room photos and scoring API responses are deliberately not cached by the service worker.

### Android APK

`android/` is a deliberately thin native WebView shell. It does not fork the product UI. It:

- loads the same HTTPS web app;
- grants camera permission for the guided web viewfinder and the default system Camera capture;
- keeps same-host navigation inside the app and sends external navigation to Android;
- shares cookies with the WebView for optional account access; room capture and comparison should work without signing in;
- refuses a non-HTTPS build URL.

Every push to `master` runs `.github/workflows/android-apk.yml` and publishes an installable debug APK artifact named **`is-it-clean-apk`**.

The default APK URL is:

`https://taylorarchibald.com/is_it_clean/`

Set the GitHub repository variable `IS_IT_CLEAN_WEB_URL` to change that URL without changing source. Local builds can override it directly:

```bash
gradle -p android :app:assembleDebug -PwebAppUrl=https://example.com/is_it_clean/
```

The Android build uses API 36, Java 17, AGP 8.13.2, and Gradle 8.13. Debug APKs are intentionally sideloadable; store/release signing is a separate credentialed release step.

On iOS, the PWA is the default installable target. There is no separate native iOS codebase by default.

## Product flow

1. Open **Today's Cleanup** dashboard and tap **Take Before photo** to snap a **Before** photo, tag the room name & person (e.g. `Kitchen` · `Sam`), and optionally tap **Save & Survey Another** to walk around surveying multiple rooms in a row.
2. All active rooms and before photos stay saved locally in IndexedDB on your device so you can lock your phone and clean.
3. Return to the dashboard and tap **Line up After** on any room. Use **Edge Outlines**, **Ghost** (with opacity slider), **Hold-to-Flicker**, a **60fps IMU tilt reticle**, and live OpenCV homography guidance (with optional steady-lock auto-snap) to match the original shot.
4. Immediately explore the **Layered Comparison Studio** (no waiting for an API call):
   - **Fade** (0–100% transparency crossfade slider + quick-jump & hold-to-peek)
   - **Split** (draggable vertical wipe)
   - **Flicker** (hold or auto-blink A/B)
   - **Heatmap** (exposure-normalized visual change overlay)
5. Inspect the **Multidimensional Score Lab**:
   - Instant local CV metrics (**Edge Reduction**, **High-Freq Noise Reduction**, **Open Surface Gain**, **Visual Change %**)
   - Async **Blind A/B Vision AI Rubric** (randomly swaps Image A/B server-side to eliminate confirmation bias; scores Floors, Surfaces, Linens, Trash/Dishes, and Organization).
6. Tap **← Back to Rooms** to switch between any of today's rooms and revisit completed comparisons anytime.

All rooms and photos stay in local browser storage on your device. No photos are persisted on the server.

### Choosing a lens

Use the lens selector and zoom shortcuts in the guided viewfinder when the browser exposes multiple cameras or zoom ratios. A saved live-camera selection is reused for the matching After shot. On Android 2.6+, **Take Before photo** and **Line up After** open the native guided viewfinder. After overlays the Before photo or its cyan outline, offers adjustable opacity, and restores and locks the saved logical/physical camera and zoom. Cameras exposed by Android are explicitly listed; physical Ultra-wide selection is offered when exposed. **Phone camera** opens the installed Camera app via image capture intent. Camera controls are determined by that Camera app; select the same lens and framing for both photos. If capture mode restricts the ultra-wide lens, use the standalone Camera app and **Import photo** for each shot. The Before reference screen reminds you of the saved lens/field of view. JPEG focal length and zoom metadata are saved locally before canvas processing; mismatched metadata triggers a retake prompt. Missing metadata is not treated as a match. Browser and older Android wrappers retain the original live web alignment overlay; native guided capture provides visual ghost/outline alignment and post-capture OpenCV registration.

## Why two systems?

**Classical CV owns comparability.** OpenCV.js handles image registration, camera guidance, warping, and the change map. A change map says *where pixels changed*, not whether the change was good.

**The vision LLM owns semantics.** The model judges visible tidiness/cleanliness, including whether items were actually put away rather than merely moved to a different pile.

The heatmap is shown to the user unconditionally. By default it is **not** sent to the LLM; set `IS_IT_CLEAN_INCLUDE_HEATMAP=1` to include it as a third image and evaluate whether it improves scoring consistency.

## Shared LLM integration

This repository intentionally contains no OpenRouter/Gemini HTTP client. It discovers the canonical `llm_providers` package from `Tahlor/webapps` in this order:

1. already importable on `PYTHONPATH`;
2. `WEBAPPS_ROOT`;
3. sibling `../webapps`;
4. `/home/ubuntu/Projects/webapps`;
5. `/home/ubuntu/personal_projects/webapps`.

The shared provider supports multimodal image data URLs and chooses OpenRouter/Gemini according to the `webapps` provider configuration.

## Run locally

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
export WEBAPPS_ROOT=/path/to/webapps
python app.py
```

Open `http://localhost:8894/`. For a production-style process:

```bash
./DEPLOY.sh
./APP.sh
```

`APP.sh` binds to `127.0.0.1:${PORT:-8894}` by default and is intended to sit behind an HTTPS reverse proxy.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `WEBAPPS_ROOT` | auto-discovered | Path containing `llm_providers/` |
| `IS_IT_CLEAN_MODEL` | provider default | Optional model override passed to `get_chat_client()` |
| `IS_IT_CLEAN_INCLUDE_HEATMAP` | `0` | Send heatmap to the vision model as a third image |
| `IS_IT_CLEAN_MAX_IMAGE_BYTES` | `6291456` | Maximum decoded bytes per uploaded image |
| `IS_IT_CLEAN_MAX_REQUEST_BYTES` | `25165824` | Flask request-size limit |
| `IS_IT_CLEAN_MAX_SCORES_PER_HOUR` | `50` | Shared rolling one-hour AI scoring request budget for guests and signed-in users |
| `IS_IT_CLEAN_MAX_SCORES_PER_DAY` | `200` | Shared rolling 24-hour AI scoring request budget |
| `IS_IT_CLEAN_RATE_DB` | `instance/score_budget.sqlite3` | Shared SQLite usage counter across server workers (no images or identities) |
| `PORT` | `8894` | Development / APP.sh port |
| `BIND` | `127.0.0.1:$PORT` | Gunicorn bind address |

Provider credentials and model restrictions remain owned by `webapps/llm_providers`; do not put API keys in this repo.

## Scoring contract

The model receives a strict prompt with visible-cleanliness anchors from 0–100. It must:

- compare the same room at two moments;
- ignore lighting/exposure, small camera distortions, people/pets, doors/curtains, and other irrelevant visual changes;
- reward clear floors/surfaces, items put away, orderly bedding/soft surfaces, and removal of visible trash/dishes;
- avoid rewarding clutter that was only relocated;
- return `comparable=false` when the images cannot support a fair comparison.

The server validates returned JSON and derives the displayed improvement/verdict from the two scores so contradictory model fields cannot leak into the UI.

## Tests

```bash
pytest -q
node --check static/app.js
node --check static/pwa.js
python -m json.tool static/manifest.webmanifest > /dev/null
```

GitHub Actions runs those checks on every push and pull request. A separate Android workflow builds the APK on every `master` push.
