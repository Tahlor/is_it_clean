"""Vision-LLM cleanliness scoring and response validation."""

from __future__ import annotations

import base64
import binascii
import json
import os
import re
from typing import Any

from shared_llm import load_llm_api


class ScoringError(ValueError):
    """A request/model result that cannot safely be scored."""


_IMAGE_RE = re.compile(
    r"^data:image/(?P<kind>jpeg|png|webp);base64,(?P<data>[A-Za-z0-9+/=\r\n]+)$",
    re.IGNORECASE,
)

SYSTEM_PROMPT = """You are the scoring component for Is It Clean?.
Judge only what is visibly supported by the supplied room photographs. Return JSON only.
Do not provide chain-of-thought or hidden reasoning; provide only the requested concise evidence.
"""

USER_PROMPT = """Compare BEFORE and AFTER photographs of the same room and score visible cleanliness/tidiness.

Use a 0-100 scale consistently:
- 0: extreme visible disorder / trash / essentially no clear usable surfaces or floor
- 25: very cluttered or visibly dirty
- 50: mixed; significant clutter remains but some areas are orderly
- 75: mostly clean and tidy with limited remaining clutter
- 100: exceptionally clean, clear, and orderly in what can actually be seen

Judge both the absolute state and the pairwise change. Reward things being put away, clearer floors and horizontal surfaces, orderly bedding/soft surfaces, and removal of visible trash or dishes. Do NOT reward moving a pile from one messy location to another. Do not confuse decor, normal furniture, toys actively in an organized play area, or ordinary room contents with dirt by default.

Ignore irrelevant differences such as exposure/lighting, shadows, camera warping, doors or curtains opening/closing, people/pets passing through, or small framing differences. Do not infer invisible sanitation, germs, smell, or areas outside the frame.

Set comparable=false when the two images do not show substantially the same room/view, a large part is blocked, alignment artifacts make comparison unreliable, or image quality is inadequate. When comparable=false, before_score and after_score must be null.

Return exactly one JSON object with this shape:
{
  "comparable": true,
  "room_type": "short inferred room type",
  "before_score": 0,
  "after_score": 0,
  "confidence": 0.0,
  "summary": "one short user-facing sentence",
  "evidence": ["up to five short visible observations"]
}

Confidence is 0.0-1.0 and describes confidence that this pair supports the scores.
"""

HEATMAP_NOTE = """A third image follows: CHANGE HEATMAP. It is only an attention aid showing where aligned pixels changed. Heatmap color/intensity does NOT mean cleaner or dirtier. Base the semantic judgment on BEFORE and AFTER."""


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _max_image_bytes() -> int:
    return int(os.environ.get("IS_IT_CLEAN_MAX_IMAGE_BYTES", str(6 * 1024 * 1024)))


def validate_image_data_url(value: Any, label: str) -> str:
    if not isinstance(value, str):
        raise ScoringError(f"{label} must be an image data URL")
    match = _IMAGE_RE.fullmatch(value)
    if not match:
        raise ScoringError(f"{label} must be a base64 JPEG, PNG, or WebP data URL")
    try:
        decoded = base64.b64decode(match.group("data"), validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ScoringError(f"{label} contains invalid base64 data") from exc
    if len(decoded) < 64:
        raise ScoringError(f"{label} is too small to be a valid room photo")
    if len(decoded) > _max_image_bytes():
        raise ScoringError(f"{label} exceeds the per-image size limit")
    return value


def parse_model_json(text: Any) -> dict[str, Any]:
    if not isinstance(text, str) or not text.strip():
        raise ScoringError("The vision model returned an empty response")
    candidate = text.strip()
    if candidate.startswith("```"):
        candidate = re.sub(r"^```(?:json)?\s*", "", candidate, flags=re.IGNORECASE)
        candidate = re.sub(r"\s*```$", "", candidate)
    if not candidate.startswith("{"):
        start, end = candidate.find("{"), candidate.rfind("}")
        if start < 0 or end <= start:
            raise ScoringError("The vision model did not return a JSON object")
        candidate = candidate[start : end + 1]
    try:
        value = json.loads(candidate)
    except json.JSONDecodeError as exc:
        raise ScoringError("The vision model returned malformed JSON") from exc
    if not isinstance(value, dict):
        raise ScoringError("The vision model result must be a JSON object")
    return value


def _clean_text(value: Any, *, max_len: int, fallback: str = "") -> str:
    if not isinstance(value, str):
        return fallback
    return " ".join(value.split())[:max_len]


def _confidence(value: Any) -> float:
    if isinstance(value, bool):
        raise ScoringError("confidence must be numeric")
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ScoringError("confidence must be numeric") from exc
    if not 0.0 <= number <= 1.0:
        raise ScoringError("confidence must be between 0 and 1")
    return round(number, 3)


def _score(value: Any, field: str) -> int:
    if isinstance(value, bool):
        raise ScoringError(f"{field} must be numeric")
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ScoringError(f"{field} must be numeric") from exc
    if not 0 <= number <= 100:
        raise ScoringError(f"{field} must be between 0 and 100")
    return int(round(number))


def _verdict(delta: int) -> str:
    if delta <= -15:
        return "much_dirtier"
    if delta <= -4:
        return "dirtier"
    if delta <= 3:
        return "about_same"
    if delta < 15:
        return "cleaner"
    return "much_cleaner"


def validate_model_result(value: dict[str, Any]) -> dict[str, Any]:
    comparable = value.get("comparable")
    if not isinstance(comparable, bool):
        raise ScoringError("comparable must be true or false")

    room_type = _clean_text(value.get("room_type"), max_len=60, fallback="room") or "room"
    confidence = _confidence(value.get("confidence"))
    summary = _clean_text(value.get("summary"), max_len=320)

    evidence_raw = value.get("evidence", [])
    if not isinstance(evidence_raw, list):
        raise ScoringError("evidence must be a list")
    evidence = [
        cleaned
        for item in evidence_raw[:5]
        if (cleaned := _clean_text(item, max_len=140))
    ]

    if not comparable:
        return {
            "comparable": False,
            "room_type": room_type,
            "before_score": None,
            "after_score": None,
            "improvement": None,
            "verdict": "needs_retake",
            "confidence": confidence,
            "summary": summary or "These photos are not comparable enough for a fair score.",
            "evidence": evidence,
        }

    before = _score(value.get("before_score"), "before_score")
    after = _score(value.get("after_score"), "after_score")
    delta = after - before
    return {
        "comparable": True,
        "room_type": room_type,
        "before_score": before,
        "after_score": after,
        "improvement": delta,
        "verdict": _verdict(delta),
        "confidence": confidence,
        "summary": summary or "The room comparison was scored from the visible before and after states.",
        "evidence": evidence,
    }


def score_images(before: Any, after: Any, heatmap: Any = None) -> dict[str, Any]:
    before_url = validate_image_data_url(before, "before")
    after_url = validate_image_data_url(after, "after")
    heatmap_url = None
    if heatmap is not None:
        heatmap_url = validate_image_data_url(heatmap, "heatmap")

    llm = load_llm_api()
    model = os.environ.get("IS_IT_CLEAN_MODEL", "").strip()
    client = llm.get_chat_client(model=model) if model else llm.get_chat_client()

    content: list[Any] = [
        llm.text_part(USER_PROMPT + "\n\nIMAGE 1: BEFORE"),
        llm.image_url_part(before_url),
        llm.text_part("IMAGE 2: AFTER (registered to the BEFORE view when registration succeeded)"),
        llm.image_url_part(after_url),
    ]
    if heatmap_url and _env_bool("IS_IT_CLEAN_INCLUDE_HEATMAP"):
        content.extend([llm.text_part(HEATMAP_NOTE), llm.image_url_part(heatmap_url)])

    response = client.complete_chat(
        [
            llm.ChatMessage(role="system", content=SYSTEM_PROMPT),
            llm.ChatMessage(role="user", content=content),
        ],
        temperature=0.0,
    )
    return validate_model_result(parse_model_json(response))
