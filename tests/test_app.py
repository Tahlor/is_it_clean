import app as app_module


def client():
    app_module.app.config.update(TESTING=True)
    return app_module.app.test_client()


def test_healthz():
    response = client().get("/healthz")
    assert response.status_code == 200
    assert response.get_json()["service"] == "is_it_clean"


def test_index_serves_camera_app():
    response = client().get("/")
    assert response.status_code == 200
    assert b"Is It Clean?" in response.data
    assert b"Start camera" in response.data


def test_score_rejects_non_json():
    response = client().post("/api/score", data="nope", content_type="text/plain")
    assert response.status_code == 400


def test_score_endpoint_returns_validated_scorer_result(monkeypatch):
    expected = {
        "comparable": True,
        "before_score": 20,
        "after_score": 70,
        "improvement": 50,
        "verdict": "much_cleaner",
        "confidence": .9,
        "room_type": "bedroom",
        "summary": "Cleaner",
        "evidence": [],
    }
    seen = {}

    def fake_score(before, after, heatmap):
        seen.update(before=before, after=after, heatmap=heatmap)
        return expected

    monkeypatch.setattr(app_module, "score_images", fake_score)
    response = client().post("/api/score", json={"before": "a", "after": "b", "heatmap": "c"})
    assert response.status_code == 200
    assert response.get_json() == expected
    assert seen == {"before": "a", "after": "b", "heatmap": "c"}


def test_config_defaults_heatmap_off(monkeypatch):
    monkeypatch.delenv("IS_IT_CLEAN_INCLUDE_HEATMAP", raising=False)
    response = client().get("/api/config")
    assert response.get_json()["include_heatmap"] is False
