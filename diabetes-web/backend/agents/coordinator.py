import asyncio
from time import perf_counter
from uuid import uuid4

from agents.common import Message
from agents.workers import (
    ExplanationAgent,
    KnowledgeGraphAgent,
    LoggingAgent,
    PredictionAgent,
    RAGAgent,
    RuleBasedAgent,
    ValidationAgent,
)
from fastapi import HTTPException


class CoordinatorAgent:
    async def run(
        self,
        features,
        model="mlp",
        threshold_mode="default",
        question="",
        language="vi",
    ):
        request_id = str(uuid4())
        trace = []
        started = perf_counter()

        async def call(agent, *args, required=False, timeout=15):
            begin = perf_counter()
            name = type(agent).__name__
            try:
                value = await asyncio.wait_for(
                    asyncio.to_thread(agent.run, *args), timeout
                )
                trace.append(
                    Message(
                        request_id=request_id,
                        agent=name,
                        status="ok",
                        duration_ms=(perf_counter() - begin) * 1000,
                    )
                )
                return value
            except Exception as exc:  # noqa: BLE001 - isolate arbitrary agent failures; never expose input values
                trace.append(
                    Message(
                        request_id=request_id,
                        agent=name,
                        status="timeout" if isinstance(exc, TimeoutError) else "error",
                        duration_ms=(perf_counter() - begin) * 1000,
                    )
                )
                if required:
                    await asyncio.to_thread(LoggingAgent().run, request_id, trace)
                    raise HTTPException(
                        503,
                        detail={
                            "message": f"{name} unavailable",
                            "request_id": request_id,
                            "trace": [m.model_dump() for m in trace],
                        },
                    ) from None
                return None

        profile = await call(ValidationAgent(), features, required=True)
        prediction = await call(
            PredictionAgent(), profile, model, threshold_mode, required=True, timeout=40
        )
        if language == "en":
            prediction = {
                **prediction,
                "label": f"Model class {prediction['predicted_class']}",
                "disclaimer": "Research demo: the score classifies a dataset label. It is not a calibrated disease probability, future risk estimate or diagnosis. Model class 0 does not exclude disease.",
            }
        rules = await call(RuleBasedAgent(), profile, prediction, language)
        graph = await call(KnowledgeGraphAgent())
        knowledge = None
        if question.strip():
            knowledge = await call(RAGAgent(), question, language, timeout=5)
        else:
            trace.append(
                Message(request_id=request_id, agent="RAGAgent", status="skipped")
            )
        explanation = await call(ExplanationAgent(), prediction, rules or [], language)
        await call(LoggingAgent(), request_id, trace.copy())
        trace.append(
            Message(
                request_id=request_id,
                agent="ReinforcementLearningAgent",
                status="skipped",
            )
        )
        status = (
            "partial" if any(m.status in ("error", "timeout") for m in trace) else "ok"
        )
        trace.append(
            Message(
                request_id=request_id,
                agent="CoordinatorAgent",
                status="ok",
                duration_ms=(perf_counter() - started) * 1000,
            )
        )
        return {
            "request_id": request_id,
            "status": status,
            "prediction": prediction,
            "rules": rules or [],
            "graph": graph,
            "knowledge": knowledge,
            "explanation": explanation,
            "trace": [m.model_dump() for m in trace],
            "latency_ms": (perf_counter() - started) * 1000,
        }
