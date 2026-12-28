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
    assert b"New Shot" in response.data
    assert b"Import photo" in response.data
    assert b'id="lensSelect"' in response.data
    assert b'id="zoomPresets"' in response.data
    assert b'id="fullCameraBtn"' in response.data
    assert b'id="seriesStrip"' in response.data
    assert b"manifest.webmanifest" in response.data
    assert b"installApp" in response.data


def test_pwa_manifest_is_served_at_app_root():
    response = client().get("/manifest.webmanifest")
    assert response.status_code == 200
    assert response.mimetype == "application/manifest+json"
    manifest = response.get_json()
    assert manifest["name"] == "Is It Clean?"
    assert manifest["display"] == "standalone"
    assert manifest["start_url"] == "./"
    assert len(manifest["icons"]) >= 2


def test_service_worker_is_root_scoped_and_not_long_cached():
    response = client().get("/service-worker.js")
    assert response.status_code == 200
    assert response.mimetype == "application/javascript"
    assert response.headers["Service-Worker-Allowed"] == "/"
    assert "no-cache" in response.headers["Cache-Control"]
    assert b"is-it-clean-shell" in response.data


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


def test_score_single_endpoint(monkeypatch):
    expected = {
        "mode": "single",
        "scorable": True,
        "room_type": "desk",
        "score": 76,
        "verdict": "mostly_clean",
        "confidence": 0.88,
        "summary": "Mostly tidy desk.",
        "rubric": {"surfaces": 76},
        "whats_clean": ["Clear desktop"],
        "whats_left": ["Loose cables"],
    }
    monkeypatch.setattr(app_module, "score_single_image", lambda img: expected)
    response = client().post("/api/score-single", json={"image": "data:image/jpeg;base64,abc"})
    assert response.status_code == 200
    assert response.get_json() == expected


def test_shared_score_budget_is_persistent(tmp_path, monkeypatch):
    monkeypatch.setenv("IS_IT_CLEAN_RATE_DB", str(tmp_path / "budget.db"))
    monkeypatch.setenv("IS_IT_CLEAN_MAX_SCORES_PER_HOUR", "2")
    monkeypatch.setenv("IS_IT_CLEAN_MAX_SCORES_PER_DAY", "5")
    monkeypatch.setitem(app_module.app.config, "TESTING", False)
    assert app_module.reserve_score_request()
    assert app_module.reserve_score_request()
    assert not app_module.reserve_score_request()
    response = app_module.app.test_client().post("/api/score-single", json={"image": "dummy"})
    assert response.status_code == 429


def test_score_budget_storage_failure_returns_503(tmp_path, monkeypatch):
    bad_parent = tmp_path / "not_a_dir"
    bad_parent.write_text("blocker")
    monkeypatch.setenv("IS_IT_CLEAN_RATE_DB", str(bad_parent / "budget.db"))
    monkeypatch.setitem(app_module.app.config, "TESTING", False)
    response = app_module.app.test_client().post("/api/score-single", json={"image": "dummy"})
    assert response.status_code == 503
    assert "quota store" in response.get_json()["error"].lower()
