import logging
import os
from unittest.mock import patch

import numpy as np
import pytest
from fastapi.testclient import TestClient
from knowledge_graph.service import graph, query_graph
from main import app
from predict import metadata, predict, preprocessor
from rag.service import answer
from reinforcement_learning.service import prepared_policy, simulate
from rules.engine import evaluate
from schema import FEATURES, Profile

SAMPLE = {
    "gender": "Female",
    "age": 50,
    "hypertension": 0,
    "heart_disease": 0,
    "smoking_history": "never",
    "bmi": 27.32,
    "HbA1c_level": 6.0,
    "blood_glucose_level": 140,
}
client = TestClient(app)


@pytest.mark.parametrize("name", list(metadata()["models"]))
def test_every_model_real_inference_and_api_parity(name):
    r = client.post("/api/predict", params={"model": name}, json=SAMPLE)
    assert r.status_code == 200, r.text
    p = r.json()["prediction"]
    assert p == predict(SAMPLE, name)
    assert 0 <= p["model_score"] <= 1
    assert p["predicted_class"] == int(p["model_score"] >= p["threshold"])


@pytest.mark.parametrize("mode", ["default", "validation_f1"])
def test_threshold_matches_artifact_metadata(mode):
    p = client.post(
        "/api/predict", params={"threshold_mode": mode}, json=SAMPLE
    ).json()["prediction"]
    assert (
        p["threshold"]
        == metadata()["models"]["mlp"][
            "default_threshold" if mode == "default" else "validation_f1_threshold"
        ]
    )


@pytest.mark.parametrize(
    "patch_data",
    [
        {"age": 100},
        {"bmi": 0},
        {"gender": "unknown"},
        {"smoking_history": "UNKNOWN"},
        {"blood_glucose_level": 0},
        {"HbA1c_level": None},
        {"diabetes": 1},
        {"age": "nan"},
    ],
)
def test_invalid_data_is_rejected_without_echo(patch_data):
    r = client.post("/api/predict", json={**SAMPLE, **patch_data})
    assert r.status_code == 422
    assert all("input" not in e for e in r.json()["detail"])


@pytest.mark.parametrize("field", FEATURES)
def test_no_imputation(field):
    profile = SAMPLE.copy()
    profile.pop(field)
    assert client.post("/api/predict", json=profile).status_code == 422


def test_preprocessing_shape_and_order_are_fixed():
    import pandas as pd

    prep = preprocessor()
    assert prep.get_feature_names_out().tolist() == metadata()["transformed_features"]
    assert prep.transform(pd.DataFrame([SAMPLE], columns=FEATURES)).shape == (1, 15)


def test_unknown_model_does_not_load_user_path():
    assert client.post("/api/predict?model=../../file", json=SAMPLE).status_code == 422


def test_rules_detect_disagreement_and_report_threshold():
    p = Profile(**{**SAMPLE, "HbA1c_level": 6.5})
    flags = evaluate(p, {"predicted_class": 0, "model_score": 0.49, "threshold": 0.5})
    assert {"A1C_REFERENCE", "DISAGREEMENT", "GLUCOSE_CONTEXT", "R03"} <= {
        f["rule_id"] for f in flags
    }
    assert all(f["evidence_source"] for f in flags)


def test_graph_provenance_types_and_traversal():
    g = graph()
    assert {
        "Disease",
        "Symptom",
        "RiskFactor",
        "Test",
        "Prevention",
        "Evidence",
        "Source",
    } <= {d["type"] for _, d in g.nodes(data=True)}
    assert len(query_graph(node="diabetes", depth=0)["nodes"]) == 1
    assert len(query_graph(node="diabetes", depth=2)["nodes"]) == len(g)
    assert query_graph(node="absent")["nodes"] == []
    assert query_graph(query="HbA1c")["nodes"]
    assert all(
        e["relationship"] == "SUPPORTED_BY"
        for e in query_graph(relationship="SUPPORTED_BY")["edges"]
    )


@pytest.mark.parametrize(
    "question,expected",
    [
        ("HbA1c A1C", "a1c"),
        ("phòng ngừa prevention", "prevention"),
        ("yếu tố nguy cơ tuổi", "risk"),
        ("blood glucose fasting", "glucose"),
    ],
)
def test_retrieval_has_real_provenance(question, expected):
    result = answer(question)
    assert expected in [r["id"] for r in result["references"]]
    assert result["mode"] == "tfidf"


def test_unknown_question_returns_no_invented_source():
    assert answer("xyzzy987654321")["references"] == []
    assert client.post("/api/chat", json={"question": " "}).status_code == 422


def test_optional_gemini_failure_falls_back():
    with (
        patch.dict(os.environ, {"GEMINI_API_KEY": "test"}),
        patch("rag.service.urlopen", side_effect=TimeoutError),
    ):
        result = answer("A1C", "en", True)
    assert result["mode"] == "tfidf_fallback"
    assert result["references"]


def test_optional_agents_failure_preserves_prediction():
    with (
        patch(
            "agents.workers.RAGAgent.run",
            side_effect=RuntimeError("secret-health-value"),
        ),
        patch("agents.workers.KnowledgeGraphAgent.run", side_effect=RuntimeError),
    ):
        r = client.post(
            "/api/agents/analyze", json={"features": SAMPLE, "question": "A1C"}
        )
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"]["model_score"] == predict(SAMPLE)["model_score"]
    assert body["status"] == "partial"
    assert "secret-health-value" not in r.text
    assert any(
        m["agent"] == "RAGAgent" and m["status"] == "error" for m in body["trace"]
    )


def test_required_model_failure_returns_safe_503():
    with patch(
        "agents.workers.PredictionAgent.run", side_effect=RuntimeError("private-input")
    ):
        r = client.post("/api/predict", json=SAMPLE)
    assert r.status_code == 503
    assert "private-input" not in r.text


def test_rag_deadline_returns_partial_prediction():
    import asyncio
    import time

    original = asyncio.wait_for

    async def limited(awaitable, timeout):
        return await original(awaitable, 0.001 if timeout == 5 else timeout)

    def slow(*args):
        time.sleep(0.02)
        return {"answer": "late", "references": []}

    with (
        patch("agents.workers.RAGAgent.run", side_effect=slow),
        patch("agents.coordinator.asyncio.wait_for", side_effect=limited),
    ):
        response = client.post(
            "/api/agents/analyze", json={"features": SAMPLE, "question": "A1C"}
        )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "partial"
    assert any(
        row["agent"] == "RAGAgent" and row["status"] == "timeout"
        for row in body["trace"]
    )
    assert body["prediction"]["model_score"] == predict(SAMPLE)["model_score"]


def test_english_analysis_uses_english_explanation_and_rules():
    body = client.post(
        "/api/agents/analyze", json={"features": SAMPLE, "language": "en"}
    ).json()
    assert "Model class" in body["explanation"]
    assert (
        "Fasting status is unknown"
        in next(row for row in body["rules"] if row["rule_id"] == "GLUCOSE_CONTEXT")[
            "explanation"
        ]
    )


def test_trace_and_privacy_logs(caplog):
    with caplog.at_level(logging.INFO, logger="diabetes.audit"):
        r = client.post(
            "/api/agents/analyze", json={"features": SAMPLE, "question": "HbA1c"}
        )
    data = r.json()
    assert len(data["trace"]) == 9
    assert all(m["request_id"] == data["request_id"] for m in data["trace"])
    assert (
        next(m for m in data["trace"] if m["agent"] == "ReinforcementLearningAgent")[
            "status"
        ]
        == "skipped"
    )
    for token in ["27.32", "HbA1c", "Female", "smoking_history"]:
        assert token not in caplog.text
    assert r.headers["cache-control"] == "no-store"


def test_knn_public_deployment_guard(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("KNN_REDISTRIBUTION_CONFIRMED", "false")
    assert client.post("/api/predict?model=knn", json=SAMPLE).status_code == 403
    assert not client.get("/api/models").json()["models"]["knn"]["available"]
    assert client.post("/api/predict", json=SAMPLE).status_code == 200


def test_rl_reproduces_report_and_prepared_policy():
    r = simulate()
    assert r["policy"] == [0, 1, 2]
    np.testing.assert_allclose(r["q_table"], prepared_policy()["q_table"])
    assert r["evaluation"]["learned"]["completion_rate"] == 0.999
    assert r["evaluation"]["learned"]["mean_reward"] == 2.898
    assert (
        r["evaluation"]["learned"]["mean_reward"]
        > r["evaluation"]["random"]["mean_reward"]
    )


def test_rl_limits_and_determinism():
    assert client.post("/api/rl/simulate", json={"episodes": 3001}).status_code == 422
    assert client.post("/api/rl/simulate", json={"epsilon": -1}).status_code == 422
    assert simulate(20, 7) == simulate(20, 7)


@pytest.mark.parametrize(
    "path",
    [
        "/api/health",
        "/api/models",
        "/api/models/comparison",
        "/api/knowledge/graph",
        "/api/knowledge/search?q=A1C",
        "/api/rl/policy",
        "/api/system/status",
        "/api/docs",
        "/api/openapi.json",
    ],
)
def test_read_endpoints(path):
    assert client.get(path).status_code == 200


def test_comparison_confusion_counts_and_metrics_are_consistent():
    for row in client.get("/api/models/comparison").json()["models"]:
        n = row["tp"] + row["tn"] + row["fp"] + row["fn"]
        assert n == metadata()["dataset"]["splits"]["test"]["total"]
        assert row["accuracy"] == pytest.approx((row["tp"] + row["tn"]) / n)
        assert row["recall"] == pytest.approx(row["tp"] / (row["tp"] + row["fn"]))
