import base64

import pytest

from scoring import (
    ScoringError,
    parse_model_json,
    validate_image_data_url,
    validate_model_result,
    validate_single_result,
)


def tiny_image_url(kind="jpeg"):
    return f"data:image/{kind};base64," + base64.b64encode(b"x" * 128).decode()


def test_image_data_url_accepts_supported_types():
    assert validate_image_data_url(tiny_image_url("jpeg"), "before").startswith("data:image/jpeg")
    assert validate_image_data_url(tiny_image_url("png"), "after").startswith("data:image/png")


def test_image_data_url_rejects_non_image():
    with pytest.raises(ScoringError):
        validate_image_data_url("data:text/plain;base64,eHh4", "before")


def test_parse_model_json_handles_code_fence():
    result = parse_model_json('```json\n{"comparable": true}\n```')
    assert result == {"comparable": True}


def test_validate_result_derives_delta_and_verdict():
    result = validate_model_result({
        "comparable": True,
        "room_type": " bedroom ",
        "before_score": 31,
        "after_score": 78,
        "confidence": .94,
        "summary": " Much cleaner. ",
        "evidence": ["Floor cleared", "Desk organized"],
    })
    assert result["improvement"] == 47
    assert result["verdict"] == "much_cleaner"
    assert result["room_type"] == "bedroom"


def test_validate_blind_ab_unswaps_scores_rubric_and_labels():
    payload = {
        "comparable": True,
        "room_type": "kitchen",
        "score_a": 88,
        "score_b": 32,
        "rubric_a": {
            "floors": 90,
            "surfaces": 85,
            "linens": None,
            "trash_dishes": 95,
            "organization": 82,
        },
        "rubric_b": {
            "floors": 40,
            "surfaces": 25,
            "linens": None,
            "trash_dishes": 20,
            "organization": 35,
        },
        "confidence": 0.91,
        "summary": "Image A has clear counters compared to Image B.",
        "cleaner_in_a": ["Counters cleared in Image A", "Dishes removed"],
        "cleaner_in_b": [],
        "remaining_in_a": ["One mug by the sink"],
        "remaining_in_b": ["Sink full of dishes"],
    }
    # When swapped=True, Image A is AFTER and Image B is BEFORE.
    result = validate_model_result(payload, swapped=True)
    assert result["blind_ab"] is True
    assert result["holistic_before"] == 32
    assert result["holistic_after"] == 88
    assert result["after_score"] > result["before_score"]
    assert result["verdict"] == "much_cleaner"
    assert set(result["rubric"].keys()) == {"floors", "surfaces", "trash_dishes", "organization"}
    assert result["rubric"]["surfaces"] == {"before": 25, "after": 85, "delta": 60}
    assert "After has clear counters compared to Before." == result["summary"]
    assert result["whats_cleaner"][0] == "Counters cleared in After"
    assert result["whats_left"] == ["One mug by the sink"]


def test_validate_blind_ab_unswapped_false_keeps_order():
    payload = {
        "comparable": True,
        "room_type": "desk",
        "score_a": 30,
        "score_b": 80,
        "rubric_a": {"surfaces": 20},
        "rubric_b": {"surfaces": 80},
        "confidence": 0.85,
        "summary": "Image B is tidier than Image A.",
        "cleaner_in_a": [],
        "cleaner_in_b": ["Papers stacked"],
        "remaining_in_a": ["Cables tangled"],
        "remaining_in_b": ["Sticky notes left"],
    }
    result = validate_model_result(payload, swapped=False)
    assert result["holistic_before"] == 30
    assert result["holistic_after"] == 80
    assert result["whats_cleaner"] == ["Papers stacked"]
    assert result["whats_left"] == ["Sticky notes left"]
    assert result["summary"] == "After is tidier than Before."


def test_validate_incomparable_does_not_require_scores():
    result = validate_model_result({
        "comparable": False,
        "room_type": "room",
        "before_score": None,
        "after_score": None,
        "confidence": .2,
        "summary": "Different viewpoint",
        "evidence": [],
    })
    assert result["verdict"] == "needs_retake"
    assert result["before_score"] is None


def test_bad_score_is_rejected():
    with pytest.raises(ScoringError):
        validate_model_result({
            "comparable": True,
            "room_type": "room",
            "before_score": -1,
            "after_score": 50,
            "confidence": .8,
            "summary": "x",
            "evidence": [],
        })


def test_validate_single_result_blends_rubric_and_holistic():
    result = validate_single_result({
        "scorable": True,
        "room_type": "kitchen",
        "score": 80,
        "rubric": {
            "floors": 90,
            "surfaces": 80,
            "linens": None,
            "trash_dishes": 70,
            "organization": 80,
        },
        "confidence": 0.9,
        "summary": "Counters are mostly clear.",
        "whats_clean": ["Floor is clear"],
        "whats_left": ["A few mugs by sink"],
    })
    assert result["mode"] == "single"
    assert result["scorable"] is True
    assert result["score"] == 80
    assert result["verdict"] == "mostly_clean"
    assert set(result["rubric"].keys()) == {"floors", "surfaces", "trash_dishes", "organization"}
    assert result["whats_clean"] == ["Floor is clear"]
    assert result["whats_left"] == ["A few mugs by sink"]


def test_validate_single_unscorable():
    result = validate_single_result({
        "scorable": False,
        "room_type": "unknown",
        "score": None,
        "confidence": 0.1,
        "summary": "Too blurry",
    })
    assert result["scorable"] is False
    assert result["score"] is None
    assert result["verdict"] == "not_scorable"
