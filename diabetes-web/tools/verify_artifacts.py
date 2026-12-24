"""Offline verification only: reproduce the grouped test split, never fit models."""

import argparse
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from predict import load_model, metadata, preprocessor
from schema import FEATURES


def verify(path):
    meta = metadata()
    assert hashlib.sha256(path.read_bytes()).hexdigest() == meta["dataset"]["sha256"], (
        "CSV does not match training source"
    )
    d = pd.read_csv(path).drop_duplicates().reset_index(drop=True)
    x, y = d[FEATURES], d.diabetes
    groups = x.groupby(FEATURES, sort=False, dropna=False).ngroup()
    strata = y.groupby(groups).max()
    _, tmp = train_test_split(
        strata.index.to_numpy(), test_size=0.30, stratify=strata, random_state=42
    )
    _, test = train_test_split(
        tmp, test_size=0.5, stratify=strata.loc[tmp], random_state=42
    )
    mask = groups.isin(test)
    transformed = preprocessor().transform(x.loc[mask])
    actual = y.loc[mask].to_numpy()
    saved = pd.read_csv(ROOT / "backend/artifacts/test_predictions.csv")
    np.testing.assert_array_equal(actual, saved.actual)
    checks = []
    for name, info in meta["models"].items():
        model = load_model(name)
        scores = model.predict_proba(transformed)
        scores = scores if name == "mlp" else scores[:, 1]
        np.testing.assert_allclose(scores, saved[name + "_score"], atol=2e-6, rtol=2e-5)
        label = (scores >= 0.5).astype(int)
        metrics = {
            "accuracy": accuracy_score(actual, label),
            "precision": precision_score(actual, label),
            "recall": recall_score(actual, label),
            "f1": f1_score(actual, label),
            "roc_auc": roc_auc_score(actual, scores),
        }
        for metric, value in metrics.items():
            assert abs(value - info["test_default"][metric]) < 1e-5, (
                name,
                metric,
                value,
            )
        checks.append(
            {
                "model": name,
                "samples": len(actual),
                "max_score_difference": float(
                    np.max(np.abs(scores - saved[name + "_score"]))
                ),
                "metrics": metrics,
                "confusion_matrix": confusion_matrix(actual, label).tolist(),
            }
        )
    result = {"csv_sha256_verified": True, "checks": checks}
    (ROOT / "docs/artifact-verification.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, required=True)
    verify(parser.parse_args().csv)
