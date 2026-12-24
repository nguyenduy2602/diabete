"""Schema from the supplied report and CSV. Ranges describe training data, not clinical cutoffs."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

FEATURES = [
    "gender",
    "age",
    "hypertension",
    "heart_disease",
    "smoking_history",
    "bmi",
    "HbA1c_level",
    "blood_glucose_level",
]
NUMERIC = [
    "age",
    "hypertension",
    "heart_disease",
    "bmi",
    "HbA1c_level",
    "blood_glucose_level",
]
CATEGORICAL = ["gender", "smoking_history"]
GENDERS = ["Female", "Male", "Other"]
SMOKING = ["No Info", "never", "former", "current", "not current", "ever"]
TARGET = "diabetes"


class Profile(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    gender: Literal["Female", "Male", "Other"]
    age: float = Field(ge=0.08, le=80, description="Years; observed dataset range")
    hypertension: Literal[0, 1]
    heart_disease: Literal[0, 1]
    smoking_history: Literal[
        "No Info", "never", "former", "current", "not current", "ever"
    ]
    bmi: float = Field(ge=10.01, le=95.69, description="kg/m²; observed dataset range")
    HbA1c_level: float = Field(
        ge=3.5, le=9, description="Percent; observed dataset range"
    )
    blood_glucose_level: float = Field(
        ge=80, le=300, description="mg/dL; observed dataset range"
    )
