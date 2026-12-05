"""Vision-LLM cleanliness scoring (Blind A/B + decomposed rubric) and validation."""

from __future__ import annotations

import base64
import binascii
import json
import os
import re
import secrets
from typing import Any

from shared_llm import load_llm_api


class ScoringError(ValueError):
    """A request/model result that cannot safely be scored."""


_IMAGE_RE = re.compile(
    r"^data:image/(?P<kind>jpeg|png|webp);base64,(?P<data>[A-Za-z0-9+/=\r\n]+)$",
    re.IGNORECASE,
)

RUBRIC_KEYS = (
    "floors",
    "surfaces",
    "linens",
    "trash_dishes",
    "organization",
)

SYSTEM_PROMPT = """You are the scoring component for Is It Clean?.
Judge only what is visibly supported by the supplied before/after photographs of a scene (a room, desk, yard, garage, or any real-world location). Return JSON only.
Do not provide chain-of-thought or hidden reasoning; provide only the requested concise evidence.
You are shown two photos of the same scene labeled IMAGE A and IMAGE B in random order. Do NOT assume either image is the "before" or "after" photo.
"""

USER_PROMPT = """Compare IMAGE A and IMAGE B of the same scene (room, workspace, yard, garage, or outdoor/general scene) and score visible cleanliness, tidiness, or visual orderliness independently for each image.

IMPORTANT: IMAGE A and IMAGE B are presented in randomized order. Do NOT assume IMAGE B is cleaner than IMAGE A.

Use a 0-100 scale consistently:
- 0: extreme visible disorder, clutter, debris, or trash
- 25: very cluttered or visibly messy
- 50: mixed; significant clutter or disorder remains alongside clearer areas
- 75: mostly clean, clear, and orderly with limited remaining clutter
- 100: exceptionally clean, clear, and orderly in what can actually be seen

Score each applicable rubric category (0-100, or null if that category is not applicable/visible in this scene) for both IMAGE A and IMAGE B:
- floors: clear floors, walkways, ground, or lawn vs. scattered items/debris
- surfaces: clear horizontal surfaces (counters, desks, tables, shelves, patio) vs. clutter
- linens: orderly bedding, pillows, blankets, or towels vs. crumpled/piled (null if not an indoor linen scene)
- trash_dishes: absence of visible trash, wrappers, dirty dishes, yard debris, or spills
- organization: items put away, drawers/doors closed, orderly arrangement vs. strewn or relocated piles

Reward things being put away, clearer floors/ground/surfaces, orderly soft surfaces, and removal of visible trash, debris, or dishes. Do NOT reward moving a pile from one messy location to another. For non-cleaning outdoor or general scenes (e.g. weather/snow, landscape changes), still set comparable=true if they show the same view, describe the main visual differences neutrally, and score visible tidiness/orderliness fairly.

Ignore irrelevant differences such as exposure/lighting, shadows, camera warping, doors or curtains opening/closing, people/pets passing through, or small framing differences. Do not infer invisible sanitation, germs, smell, or areas outside the frame.

Set comparable=false ONLY when the two images do not show substantially the same location/view, a large part is blocked, severe alignment artifacts make comparison unreliable, or the images are not real comparable photos. When comparable=false, scores must be null.

Return exactly one JSON object with this exact shape:
{
  "comparable": true,
  "room_type": "short inferred scene type (e.g. kitchen, desk, backyard, trail)",
  "score_a": 0,
  "score_b": 0,
  "rubric_a": {
    "floors": 0,
    "surfaces": 0,
    "linens": null,
    "trash_dishes": 0,
    "organization": 0
  },
  "rubric_b": {
    "floors": 0,
    "surfaces": 0,
    "linens": null,
    "trash_dishes": 0,
    "organization": 0
  },
  "confidence": 0.0,
  "summary": "one short neutral sentence comparing Image A and Image B",
  "cleaner_in_a": ["up to 4 short observations of things that are cleaner/tidier/clearer in IMAGE A than IMAGE B"],
  "cleaner_in_b": ["up to 4 short observations of things that are cleaner/tidier/clearer in IMAGE B than IMAGE A"],
  "remaining_in_a": ["up to 3 short observations of remaining mess or notable clutter visible in IMAGE A"],
  "remaining_in_b": ["up to 3 short observations of remaining mess or notable clutter visible in IMAGE B"]
}

Confidence is 0.0-1.0 and describes confidence that this pair supports the scores.
"""

HEATMAP_NOTE = """A third image follows: CHANGE FOCUS MAP. Brightly outlined/glowing regions mark where aligned pixels changed between IMAGE A and IMAGE B (symmetric difference). It does NOT tell you which image is cleaner or dirtier — use it only as an attention spotlight so you don't miss subtle changes when comparing IMAGE A and IMAGE B."""

SINGLE_SYSTEM_PROMPT = """You are the single-photo cleanliness scorer for Is It Clean?.
Judge only what is visibly supported by the supplied photograph of a scene (room, desk, yard, garage, or any real-world location). Return JSON only.
Do not provide chain-of-thought or hidden reasoning; provide only the requested concise observations.
"""

SINGLE_USER_PROMPT = """Inspect this single photograph of a scene (room, workspace, yard, garage, or outdoor/general scene) and score its visible cleanliness, tidiness, and visual orderliness.

Use a 0-100 scale consistently:
- 0: extreme visible disorder, clutter, debris, or trash
- 25: very cluttered or visibly messy
- 50: mixed; significant clutter or disorder remains alongside clearer areas
- 75: mostly clean, clear, and orderly with limited remaining clutter
- 100: exceptionally clean, clear, and orderly in what can actually be seen

Score each applicable rubric category (0-100, or null if not applicable/visible in this scene):
- floors: clear floors, walkways, ground, or lawn vs. scattered items/debris
- surfaces: clear horizontal surfaces (counters, desks, tables, shelves, patio) vs. clutter
- linens: orderly bedding, pillows, blankets, or towels vs. crumpled/piled (null if not applicable)
- trash_dishes: absence of visible trash, wrappers, dirty dishes, yard debris, or spills
- organization: items put away, drawers/doors closed, orderly arrangement vs. strewn piles

Do not infer invisible sanitation, germs, smell, or areas outside the frame. Set scorable=false only if the image is too blurry, dark, blocked, or not a real scene.

Return exactly one JSON object with this exact shape:
{
  "scorable": true,
  "room_type": "short inferred scene type (e.g. kitchen, desk, backyard)",
  "score": 0,
  "rubric": {
    "floors": 0,
    "surfaces": 0,
    "linens": null,
    "trash_dishes": 0,
    "organization": 0
  },
  "confidence": 0.0,
  "summary": "one short user-facing sentence describing visible cleanliness",
  "whats_clean": ["up to 4 short observations of areas that already look clean/orderly"],
  "whats_left": ["up to 4 short observations of remaining mess or things to tidy"]
}
"""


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


def _clean_text_list(value: Any, *, limit: int = 5, max_len: int = 140) -> list[str]:
    if value is None:
        return []
    if not isinstance(value, list):
        raise ScoringError("observation list must be a list")
    return [
        cleaned
        for item in value[:limit]
        if (cleaned := _clean_text(item, max_len=max_len))
    ]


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


def _optional_score(value: Any, field: str) -> int | None:
    if value is None:
        return None
    return _score(value, field)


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


def _parse_rubric_side(raw: Any, label: str) -> dict[str, int | None]:
    if raw is None:
        return {}
    if not isinstance(raw, dict):
        raise ScoringError(f"{label} must be an object")
    out: dict[str, int | None] = {}
    for key in RUBRIC_KEYS:
        if key in raw:
            out[key] = _optional_score(raw.get(key), f"{label}.{key}")
    return out


def _combine_rubrics(
    before_side: dict[str, int | None],
    after_side: dict[str, int | None],
) -> tuple[dict[str, dict[str, int]], int | None, int | None]:
    rubric: dict[str, dict[str, int]] = {}
    b_vals: list[int] = []
    a_vals: list[int] = []
    for key in RUBRIC_KEYS:
        b = before_side.get(key)
        a = after_side.get(key)
        if b is not None and a is not None:
            rubric[key] = {"before": b, "after": a, "delta": a - b}
            b_vals.append(b)
            a_vals.append(a)
    if not b_vals:
        return rubric, None, None
    return (
        rubric,
        int(round(sum(b_vals) / len(b_vals))),
        int(round(sum(a_vals) / len(a_vals))),
    )


def _rewrite_ab_labels(text: str, *, swapped: bool) -> str:
    """Replace literal 'Image A' / 'Image B' references with Before / After."""
    if not text:
        return text
    first, second = ("After", "Before") if swapped else ("Before", "After")
    # Use placeholder tokens so A->B doesn't collide with B->A.
    out = re.sub(r"\bIMAGE\s+A\b", "__FIRST_IMG__", text, flags=re.IGNORECASE)
    out = re.sub(r"\bIMAGE\s+B\b", "__SECOND_IMG__", out, flags=re.IGNORECASE)
    out = out.replace("__FIRST_IMG__", first).replace("__SECOND_IMG__", second)
    return out


def validate_model_result(value: dict[str, Any], *, swapped: bool = False) -> dict[str, Any]:
    comparable = value.get("comparable")
    if not isinstance(comparable, bool):
        raise ScoringError("comparable must be true or false")

    room_type = _clean_text(value.get("room_type"), max_len=60, fallback="room") or "room"
    confidence = _confidence(value.get("confidence"))
    raw_summary = _clean_text(value.get("summary"), max_len=320)

    is_blind_shape = "score_a" in value or "score_b" in value or "rubric_a" in value
    summary = _rewrite_ab_labels(raw_summary, swapped=swapped) if is_blind_shape else raw_summary

    if not comparable:
        evidence = _clean_text_list(value.get("evidence"), limit=5) if "evidence" in value else []
        return {
            "comparable": False,
            "room_type": room_type,
            "before_score": None,
            "after_score": None,
            "holistic_before": None,
            "holistic_after": None,
            "improvement": None,
            "verdict": "needs_retake",
            "confidence": confidence,
            "summary": summary or "These photos are not comparable enough for a fair score.",
            "evidence": evidence,
            "rubric": {},
            "whats_cleaner": [],
            "whats_left": [],
            "blind_ab": is_blind_shape,
        }

    if is_blind_shape:
        score_a = _score(value.get("score_a"), "score_a")
        score_b = _score(value.get("score_b"), "score_b")
        rubric_a = _parse_rubric_side(value.get("rubric_a"), "rubric_a")
        rubric_b = _parse_rubric_side(value.get("rubric_b"), "rubric_b")

        holistic_before, holistic_after = (score_b, score_a) if swapped else (score_a, score_b)
        before_rubric_side, after_rubric_side = (rubric_b, rubric_a) if swapped else (rubric_a, rubric_b)
        rubric, rubric_before, rubric_after = _combine_rubrics(before_rubric_side, after_rubric_side)

        # Blend rubric mean with holistic when rubric is present so scores stay grounded.
        if rubric_before is not None and rubric_after is not None:
            before = int(round(0.65 * rubric_before + 0.35 * holistic_before))
            after = int(round(0.65 * rubric_after + 0.35 * holistic_after))
        else:
            before, after = holistic_before, holistic_after

        cleaner_in_a = [_rewrite_ab_labels(s, swapped=swapped) for s in _clean_text_list(value.get("cleaner_in_a"), limit=4)]
        cleaner_in_b = [_rewrite_ab_labels(s, swapped=swapped) for s in _clean_text_list(value.get("cleaner_in_b"), limit=4)]
        remaining_in_a = [_rewrite_ab_labels(s, swapped=swapped) for s in _clean_text_list(value.get("remaining_in_a"), limit=3)]
        remaining_in_b = [_rewrite_ab_labels(s, swapped=swapped) for s in _clean_text_list(value.get("remaining_in_b"), limit=3)]

        whats_cleaner = cleaner_in_a if swapped else cleaner_in_b
        whats_worse = cleaner_in_b if swapped else cleaner_in_a
        whats_left = remaining_in_a if swapped else remaining_in_b

        evidence = (whats_cleaner + [f"Regressed: {item}" for item in whats_worse])[:5]
    else:
        before = _score(value.get("before_score"), "before_score")
        after = _score(value.get("after_score"), "after_score")
        holistic_before, holistic_after = before, after
        rubric = {}
        evidence = _clean_text_list(value.get("evidence"), limit=5)
        whats_cleaner = evidence
        whats_left = []

    delta = after - before
    return {
        "comparable": True,
        "room_type": room_type,
        "before_score": before,
        "after_score": after,
        "holistic_before": holistic_before,
        "holistic_after": holistic_after,
        "improvement": delta,
        "verdict": _verdict(delta),
        "confidence": confidence,
        "summary": summary or "The room comparison was scored from the visible before and after states.",
        "evidence": evidence,
        "rubric": rubric,
        "whats_cleaner": whats_cleaner,
        "whats_left": whats_left,
        "blind_ab": is_blind_shape,
    }


def score_images(
    before: Any,
    after: Any,
    heatmap: Any = None,
    *,
    blind_swap: bool | None = None,
    include_heatmap: bool | None = None,
) -> dict[str, Any]:
    before_url = validate_image_data_url(before, "before")
    after_url = validate_image_data_url(after, "after")
    heatmap_url = None
    if heatmap is not None:
        heatmap_url = validate_image_data_url(heatmap, "heatmap")

    swapped = (secrets.randbelow(2) == 1) if blind_swap is None else bool(blind_swap)
    image_a, image_b = (after_url, before_url) if swapped else (before_url, after_url)

    use_heatmap = (
        bool(include_heatmap)
        if include_heatmap is not None
        else _env_bool("IS_IT_CLEAN_INCLUDE_HEATMAP")
    )
    sent_heatmap = bool(heatmap_url and use_heatmap)

    llm = load_llm_api()
    model = os.environ.get("IS_IT_CLEAN_MODEL", "").strip()
    client = llm.get_chat_client(model=model) if model else llm.get_chat_client()

    content: list[Any] = [
        llm.text_part(USER_PROMPT + "\n\nIMAGE A:"),
        llm.image_url_part(image_a),
        llm.text_part("IMAGE B:"),
        llm.image_url_part(image_b),
    ]
    if sent_heatmap and heatmap_url:
        content.extend([llm.text_part(HEATMAP_NOTE), llm.image_url_part(heatmap_url)])

    response = client.complete_chat(
        [
            llm.ChatMessage(role="system", content=SYSTEM_PROMPT),
            llm.ChatMessage(role="user", content=content),
        ],
        temperature=0.0,
    )
    result = validate_model_result(parse_model_json(response), swapped=swapped)
    result["used_heatmap"] = sent_heatmap
    return result


def _single_verdict(score: int) -> str:
    if score >= 88:
        return "spotless"
    if score >= 70:
        return "mostly_clean"
    if score >= 45:
        return "mixed"
    if score >= 25:
        return "cluttered"
    return "very_messy"


def validate_single_result(value: dict[str, Any]) -> dict[str, Any]:
    scorable = value.get("scorable")
    if not isinstance(scorable, bool):
        raise ScoringError("scorable must be true or false")

    room_type = _clean_text(value.get("room_type"), max_len=60, fallback="scene") or "scene"
    confidence = _confidence(value.get("confidence"))
    summary = _clean_text(value.get("summary"), max_len=320)

    if not scorable:
        return {
            "mode": "single",
            "scorable": False,
            "room_type": room_type,
            "score": None,
            "verdict": "not_scorable",
            "confidence": confidence,
            "summary": summary or "This photo is not clear enough to score visible cleanliness.",
            "rubric": {},
            "whats_clean": [],
            "whats_left": [],
        }

    holistic = _score(value.get("score"), "score")
    raw_rubric = _parse_rubric_side(value.get("rubric"), "rubric")
    rubric = {k: v for k, v in raw_rubric.items() if v is not None}
    if rubric:
        rubric_mean = sum(rubric.values()) / len(rubric)
        final_score = int(round(0.65 * rubric_mean + 0.35 * holistic))
    else:
        final_score = holistic

    whats_clean = _clean_text_list(value.get("whats_clean"), limit=4)
    whats_left = _clean_text_list(value.get("whats_left"), limit=4)

    return {
        "mode": "single",
        "scorable": True,
        "room_type": room_type,
        "score": final_score,
        "verdict": _single_verdict(final_score),
        "confidence": confidence,
        "summary": summary or "Visible cleanliness was scored from this single photo.",
        "rubric": rubric,
        "whats_clean": whats_clean,
        "whats_left": whats_left,
    }


def score_single_image(image: Any) -> dict[str, Any]:
    image_url = validate_image_data_url(image, "image")
    llm = load_llm_api()
    model = os.environ.get("IS_IT_CLEAN_MODEL", "").strip()
    client = llm.get_chat_client(model=model) if model else llm.get_chat_client()

    response = client.complete_chat(
        [
            llm.ChatMessage(role="system", content=SINGLE_SYSTEM_PROMPT),
            llm.ChatMessage(
                role="user",
                content=[
                    llm.text_part(SINGLE_USER_PROMPT),
                    llm.image_url_part(image_url),
                ],
            ),
        ],
        temperature=0.0,
    )
    return validate_single_result(parse_model_json(response))
