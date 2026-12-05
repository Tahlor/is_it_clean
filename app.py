"""Flask entry point for Is It Clean?."""

from __future__ import annotations

import logging
import os

from flask import Flask, jsonify, render_template, request, send_from_directory
from werkzeug.exceptions import RequestEntityTooLarge

from scoring import ScoringError, score_images, score_single_image
from shared_llm import SharedLLMUnavailable


APP_VERSION = "2.3.0"

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = int(
    os.environ.get("IS_IT_CLEAN_MAX_REQUEST_BYTES", str(24 * 1024 * 1024))
)


@app.after_request
def no_store(response):
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/")
def index():
    return render_template("index.html", app_version=APP_VERSION)


@app.get("/manifest.webmanifest")
def web_manifest():
    return send_from_directory(
        app.static_folder,
        "manifest.webmanifest",
        mimetype="application/manifest+json",
        max_age=0,
    )


@app.get("/service-worker.js")
def service_worker():
    response = send_from_directory(
        app.static_folder,
        "service-worker.js",
        mimetype="application/javascript",
        max_age=0,
    )
    response.headers["Cache-Control"] = "no-cache"
    response.headers["Service-Worker-Allowed"] = "/"
    return response


@app.get("/healthz")
def healthz():
    return jsonify(ok=True, service="is_it_clean", version=APP_VERSION)


@app.get("/api/config")
def api_config():
    include_heatmap = os.environ.get("IS_IT_CLEAN_INCLUDE_HEATMAP", "0").strip().lower()
    return jsonify(
        include_heatmap=include_heatmap in {"1", "true", "yes", "on"},
        version=APP_VERSION,
    )


@app.post("/api/score")
def api_score():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Expected a JSON request body."), 400
    try:
        kwargs = {}
        if "include_heatmap" in payload and payload.get("include_heatmap") is not None:
            kwargs["include_heatmap"] = bool(payload.get("include_heatmap"))
        result = score_images(
            payload.get("before"),
            payload.get("after"),
            payload.get("heatmap"),
            **kwargs,
        )
    except ScoringError as exc:
        return jsonify(error=str(exc)), 400
    except SharedLLMUnavailable:
        logging.exception("Shared LLM provider is unavailable")
        return jsonify(error="The scoring service is not configured on this server."), 503
    except Exception:
        logging.exception("Vision scoring failed")
        return jsonify(error="The vision scorer could not complete this comparison."), 502
    return jsonify(result)


@app.post("/api/score-single")
def api_score_single():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Expected a JSON request body."), 400
    try:
        result = score_single_image(payload.get("image"))
    except ScoringError as exc:
        return jsonify(error=str(exc)), 400
    except SharedLLMUnavailable:
        logging.exception("Shared LLM provider is unavailable")
        return jsonify(error="The scoring service is not configured on this server."), 503
    except Exception:
        logging.exception("Single-photo vision scoring failed")
        return jsonify(error="The vision scorer could not score this photo."), 502
    return jsonify(result)


@app.errorhandler(RequestEntityTooLarge)
def request_too_large(_exc):
    return jsonify(error="The captured images are too large for one scoring request."), 413


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8894"))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG") == "1")
