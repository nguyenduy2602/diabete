"""Load only trusted, locally generated joblib artifacts. Do not load user-supplied pickles."""

import json
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd
from mlp import MLP
from schema import FEATURES, Profile

ARTIFACTS = Path(__file__).resolve().parent / "artifacts"
DISCLAIMER = (
    "Demo nghiên cứu: điểm mô hình chỉ phân loại nhãn dữ liệu, không phải xác suất mắc bệnh "
    "đã hiệu chuẩn, dự báo bệnh trong tương lai hay kết luận chẩn đoán. "
    "Kết quả âm tính không loại trừ bệnh."
)


@lru_cache
def metadata():
    return json.loads((ARTIFACTS / "metadata.json").read_text(encoding="utf-8"))


@lru_cache
def preprocessor():
    return joblib.load(ARTIFACTS / "preprocessor.joblib")


@lru_cache(maxsize=7)
def load_model(name):
    item = metadata()["models"][name]
    path = ARTIFACTS / item["file"]
    return MLP.load(path) if name == "mlp" else joblib.load(path)


def predict(profile, model_name="mlp", threshold_mode="default"):
    if model_name not in metadata()["models"]:
        raise ValueError("Unknown model")
    if threshold_mode not in ("default", "validation_f1"):
        raise ValueError("Unknown threshold mode")
    if not isinstance(profile, Profile):
        profile = Profile.model_validate(profile)
    raw = pd.DataFrame([profile.model_dump()], columns=FEATURES)
    x = preprocessor().transform(raw)
    model = load_model(model_name)
    score = float(
        model.predict_proba(x)[0]
        if model_name == "mlp"
        else model.predict_proba(x)[0, 1]
    )
    info = metadata()["models"][model_name]
    threshold = info[
        "default_threshold"
        if threshold_mode == "default"
        else "validation_f1_threshold"
    ]
    label = int(score >= threshold)
    return {
        "model": model_name,
        "model_score": score,
        "threshold": threshold,
        "threshold_mode": threshold_mode,
        "predicted_class": label,
        "label": "Mô hình gán nhãn 1" if label else "Mô hình gán nhãn 0",
        "disclaimer": DISCLAIMER,
    }
