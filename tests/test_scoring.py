import base64

import pytest

from scoring import ScoringError, parse_model_json, validate_image_data_url, validate_model_result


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
