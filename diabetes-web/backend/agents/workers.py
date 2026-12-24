import logging

from knowledge_graph.service import query_graph
from predict import predict
from rag.service import answer
from reinforcement_learning.service import simulate
from rules.engine import evaluate
from schema import Profile


class ValidationAgent:
    def run(self, features):
        return Profile.model_validate(features)


class PredictionAgent:
    def run(self, profile, model, threshold_mode):
        return predict(profile, model, threshold_mode)


class RuleBasedAgent:
    def run(self, profile, prediction, language="vi"):
        return evaluate(profile, prediction, language)


class KnowledgeGraphAgent:
    def run(self):
        return query_graph(node="diabetes", depth=2)


class RAGAgent:
    def run(self, question, language):
        return answer(question, language)


class ExplanationAgent:
    def run(self, prediction, rules, language):
        return (
            f"Model class {prediction['predicted_class']}; score {prediction['model_score']:.4f}, threshold {prediction['threshold']:.4f}. This is dataset classification, not a diagnosis or calibrated disease probability. Rules give context, not feature attribution."
            if language == "en"
            else f"Mô hình gán nhãn {prediction['predicted_class']}; điểm {prediction['model_score']:.4f}, ngưỡng {prediction['threshold']:.4f}. Đây là phân loại nhãn dữ liệu, không phải chẩn đoán hay xác suất bệnh đã hiệu chuẩn. Luật bổ sung bối cảnh, không giải thích đóng góp từng đặc trưng."
        )


class LoggingAgent:
    def run(self, request_id, trace):
        logging.getLogger("diabetes.audit").info(
            "request_id=%s agents=%s",
            request_id,
            [(m.agent, m.status, round(m.duration_ms, 2)) for m in trace],
        )
        return {"health_data_logged": False, "persistent_storage": False}


class ReinforcementLearningAgent:
    def run(self, episodes, seed, epsilon):
        return simulate(episodes, seed, epsilon)
