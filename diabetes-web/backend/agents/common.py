from typing import Any, Literal

from pydantic import BaseModel, Field


class Message(BaseModel):
    request_id: str
    agent: str
    status: Literal["ok", "error", "timeout", "skipped"]
    duration_ms: float = 0
    payload: dict[str, Any] = Field(default_factory=dict)
    evidence: list = Field(default_factory=list)
    version: str = "1.0"
