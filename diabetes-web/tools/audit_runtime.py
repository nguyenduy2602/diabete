"""Measure local inference latency/memory and uncompressed deployment inputs.
Run offline; this is an estimate, not a Vercel build or cloud load test.
"""

import ctypes
import json
import os
import platform
import sys
from pathlib import Path
from time import perf_counter

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from predict import metadata, predict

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


def size(path):
    return sum(p.stat().st_size for p in path.rglob("*") if p.is_file())


def main():
    timings = []
    for name in metadata()["models"]:
        start = perf_counter()
        predict(SAMPLE, name)
        cold = (perf_counter() - start) * 1000
        values = []
        for _ in range(10):
            start = perf_counter()
            predict(SAMPLE, name)
            values.append((perf_counter() - start) * 1000)
        timings.append(
            {
                "model": name,
                "first_call_ms": cold,
                "warm_p50_ms": float(np.median(values)),
                "warm_p95_ms": float(np.percentile(values, 95)),
            }
        )
    peak = None
    if os.name == "nt":

        class Memory(ctypes.Structure):
            _fields_ = [("cb", ctypes.c_ulong), ("PageFaultCount", ctypes.c_ulong)] + [
                (key, ctypes.c_size_t)
                for key in [
                    "PeakWorkingSetSize",
                    "WorkingSetSize",
                    "QuotaPeakPagedPoolUsage",
                    "QuotaPagedPoolUsage",
                    "QuotaPeakNonPagedPoolUsage",
                    "QuotaNonPagedPoolUsage",
                    "PagefileUsage",
                    "PeakPagefileUsage",
                ]
            ]

        counters = Memory()
        counters.cb = ctypes.sizeof(counters)
        ctypes.windll.kernel32.GetCurrentProcess.restype = ctypes.c_void_p
        ctypes.windll.psapi.GetProcessMemoryInfo.argtypes = [
            ctypes.c_void_p,
            ctypes.POINTER(Memory),
            ctypes.c_ulong,
        ]
        ok = ctypes.windll.psapi.GetProcessMemoryInfo(
            ctypes.windll.kernel32.GetCurrentProcess(),
            ctypes.byref(counters),
            counters.cb,
        )
        peak = counters.PeakWorkingSetSize if ok else None
    linux = ROOT.parent / ".bundle-audit"
    files = [
        p
        for p in (ROOT / "backend").rglob("*")
        if p.is_file()
        and "tests" not in p.parts
        and "__pycache__" not in p.parts
        and p.name
        not in [
            "knn.joblib",
            "test_predictions.csv",
            "mlp_history.csv",
            "model_comparison.csv",
        ]
    ]
    result = {
        "platform": platform.platform(),
        "python": platform.python_version(),
        "timing_scope": "local direct inference; 10 warm calls, all seven models cached; not HTTP/cloud",
        "latency": timings,
        "local_peak_working_set_bytes": peak,
        "linux_wheel_dependencies_bytes": size(linux) if linux.exists() else None,
        "backend_source_and_artifacts_without_knn_bytes": sum(
            p.stat().st_size for p in files
        ),
        "frontend_dist_bytes": size(ROOT / "frontend/dist"),
        "vercel_build_verified": False,
        "vercel_project_services_verified": False,
    }
    result["estimated_uncompressed_python_inputs_bytes"] = (
        result["linux_wheel_dependencies_bytes"] or 0
    ) + result["backend_source_and_artifacts_without_knn_bytes"]
    (ROOT / "docs/runtime-audit.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
