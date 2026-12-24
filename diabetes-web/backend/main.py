import os
from typing import Literal

from agents.coordinator import CoordinatorAgent
from agents.workers import ReinforcementLearningAgent
from fastapi import FastAPI, HTTPException, Query
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from knowledge_graph.service import query_graph
from predict import ARTIFACTS, DISCLAIMER, load_model, metadata
from pydantic import BaseModel, ConfigDict, Field
from rag.service import answer
from reinforcement_learning.service import prepared_policy
from schema import Profile

ModelName = Literal[
    "mlp",
    "logistic_regression",
    "knn",
    "decision_tree",
    "random_forest",
    "gaussian_nb",
    "gradient_boosting",
]
ThresholdMode = Literal["default", "validation_f1"]
Language = Literal["vi", "en"]
app = FastAPI(
    title="GlucoScope Research API",
    version="1.0.0",
    description=DISCLAIMER,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url="/api/redoc",
)


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    features: Profile
    model: ModelName = "mlp"
    threshold_mode: ThresholdMode = "default"
    question: str = Field(default="", max_length=1000)
    language: Language = "vi"


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str = Field(min_length=1, max_length=1000)
    language: Language = "vi"
    advanced: bool = False


class SimulationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    episodes: int = Field(default=1500, ge=10, le=3000)
    seed: int = Field(default=42, ge=0, le=4294967295)
    epsilon: float = Field(default=0.15, ge=0, le=1)


@app.middleware("http")
async def privacy_headers(request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    # Pydantic's default response includes input values; omit those health values.
    return JSONResponse(
        status_code=422,
        content={
            "detail": [
                {"loc": list(e["loc"]), "type": e["type"], "msg": e["msg"]}
                for e in exc.errors()
            ]
        },
    )


def check_model(model):
    if (
        model == "knn"
        and os.getenv("VERCEL")
        and os.getenv("KNN_REDISTRIBUTION_CONFIRMED", "false").lower() != "true"
    ):
        raise HTTPException(
            403,
            "KNN requires confirmation of training-data redistribution rights before public deployment.",
        )
    if not (ARTIFACTS / metadata()["models"][model]["file"]).is_file():
        raise HTTPException(503, "Model artifact is not installed.")


@app.get("/api/health")
def health():
    required = [
        "metadata.json",
        "preprocessor.joblib",
        metadata()["models"]["mlp"]["file"],
    ]
    available = all((ARTIFACTS / f).is_file() for f in required)
    return JSONResponse(
        status_code=200 if available else 503,
        content={
            "status": "ok" if available else "degraded",
            "artifacts_present": available,
            "inference_checked": False,
        },
    )


@app.get("/api/models")
def models():
    data = metadata()
    return {
        **data,
        "models": {
            name: {
                **info,
                "available": (ARTIFACTS / info["file"]).is_file()
                and not (
                    name == "knn"
                    and os.getenv("VERCEL")
                    and os.getenv("KNN_REDISTRIBUTION_CONFIRMED", "false").lower()
                    != "true"
                ),
            }
            for name, info in data["models"].items()
        },
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/models/comparison")
def comparison(
    split: Literal["test", "validation"] = "test",
    mode: Literal["default", "tuned"] = "default",
):
    return {
        "split": split,
        "mode": mode,
        "source": "artifacts/metadata.json",
        "models": [
            {"name": n, "implementation": m["implementation"], **m[f"{split}_{mode}"]}
            for n, m in metadata()["models"].items()
        ],
    }


@app.post("/api/predict")
async def predict_route(
    profile: Profile,
    model: ModelName = "mlp",
    threshold_mode: ThresholdMode = "default",
):
    check_model(model)
    return await CoordinatorAgent().run(profile.model_dump(), model, threshold_mode)


@app.post("/api/agents/analyze")
async def analyze(body: AnalyzeRequest):
    check_model(body.model)
    return await CoordinatorAgent().run(
        body.features.model_dump(),
        body.model,
        body.threshold_mode,
        body.question,
        body.language,
    )


@app.post("/api/chat")
def chat(body: ChatRequest):
    if not body.question.strip():
        raise HTTPException(422, "Question cannot be blank")
    return answer(body.question, body.language, body.advanced)


@app.get("/api/knowledge/graph")
def knowledge_graph(
    q: str = Query("", max_length=100),
    node: str | None = None,
    depth: int = Query(1, ge=0, le=3),
    relationship: str | None = None,
):
    return query_graph(q, node, depth, relationship)


@app.get("/api/knowledge/search")
def knowledge_search(q: str = Query("", max_length=100)):
    return query_graph(q)


@app.get("/api/rl/policy")
def policy():
    return prepared_policy()


@app.post("/api/rl/simulate")
def simulation(body: SimulationRequest):
    return ReinforcementLearningAgent().run(body.episodes, body.seed, body.epsilon)


@app.get("/api/system/status")
def status():
    return {
        "status": "ok",
        "storage": "none",
        "retrieval": "tfidf",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
        "cached_models": load_model.cache_info().currsize,
        "agents": [
            {"name": name, "role": role, "status": "available"}
            for name, role in [
                ("ValidationAgent", "Validate eight features; no imputation"),
                ("PredictionAgent", "Lazy inference using supplied artifacts"),
                ("RuleBasedAgent", "Context, quality and disagreement checks"),
                ("KnowledgeGraphAgent", "NetworkX traversal and provenance"),
                ("RAGAgent", "TF-IDF extraction; optional Gemini"),
                (
                    "ExplanationAgent",
                    "Template explanation of technical classification",
                ),
                ("LoggingAgent", "Request ID, agent status and latency only"),
                (
                    "ReinforcementLearningAgent",
                    "Independent educational Q-learning simulation",
                ),
                ("CoordinatorAgent", "Sequence, deadlines and partial fallback"),
            ]
        ],
    }
