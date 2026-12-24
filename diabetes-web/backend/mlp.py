"""Inference-only adapter for the supplied trained NumPy weights.
No initialization, fitting or PyTorch dependency. Same float32 forward pass as reference/mlp.py.
"""

from itertools import pairwise
from pathlib import Path

import numpy as np

DIMS = (15, 64, 32, 16, 1)


class MLP:
    def __init__(self, params):
        self.params = params

    def predict_proba(self, x):
        h = np.asarray(x, dtype=np.float32)
        for i in range(4):
            h = h @ self.params[2 * i] + self.params[2 * i + 1]
            if i < 3:
                h = np.maximum(h, 0)
        return (1 / (1 + np.exp(-np.clip(h, -60, 60)))).ravel()

    @classmethod
    def load(cls, path):
        with np.load(Path(path), allow_pickle=False) as data:
            params = [data[f"p{i}"] for i in range(8)]
        for i, (a, b) in enumerate(pairwise(DIMS)):
            if params[2 * i].shape != (a, b) or params[2 * i + 1].shape != (b,):
                raise ValueError("Unexpected MLP weight dimensions")
        if not all(np.isfinite(p).all() for p in params):
            raise ValueError("Non-finite MLP parameters")
        return cls(params)
