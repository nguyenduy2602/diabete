from knowledge_graph.service import documents


def evaluate(profile, prediction, language="vi"):
    sources = {d["id"]: d for d in documents()}
    results = []

    def add(rule, condition, result, explanation, source):
        results.append(
            {
                "rule_id": rule,
                "condition": condition,
                "result": result,
                "explanation": explanation,
                "evidence_source": sources[source]["url"],
            }
        )

    if profile.HbA1c_level >= 6.5:
        add(
            "A1C_REFERENCE",
            "HbA1c >= 6.5%",
            "review",
            "HbA1c đạt ngưỡng tham khảo xét nghiệm; cần bác sĩ đánh giá và xét nghiệm xác nhận khi phù hợp. Không phải chẩn đoán.",
            "testing",
        )
    if profile.age >= 45:
        add(
            "AGE_ASSOCIATION",
            "age >= 45 years",
            "factor",
            "Tuổi từ 45 là một yếu tố liên quan nguy cơ ở mức quần thể.",
            "risk",
        )
    add(
        "GLUCOSE_CONTEXT",
        "fasting context unavailable",
        "limitation",
        "Không có thông tin nhịn đói; không áp ngưỡng chẩn đoán đường huyết đói.",
        "glucose",
    )
    if profile.HbA1c_level >= 6.5 and prediction["predicted_class"] == 0:
        add(
            "DISAGREEMENT",
            "A1C reference raised AND model class = 0",
            "disagreement",
            "Nhãn mô hình và tín hiệu xét nghiệm không nhất quán. Kết quả nhãn 0 không loại trừ bệnh.",
            "testing",
        )
    if profile.smoking_history == "No Info":
        add(
            "UNKNOWN_HISTORY",
            "smoking_history = No Info",
            "missing_context",
            "Tiền sử hút thuốc chưa rõ; giữ nguyên danh mục đã huấn luyện, không suy đoán.",
            "risk",
        )
    if abs(prediction["model_score"] - prediction["threshold"]) < 0.05:
        results.append(
            {
                "rule_id": "R03",
                "condition": "abs(score - threshold) < 0.05",
                "result": "near_threshold",
                "explanation": "Điểm gần ngưỡng kỹ thuật; thay đổi nhỏ có thể thay đổi nhãn. Luật chất lượng theo báo cáo, trang gốc 33.",
                "evidence_source": "report:section-6.1-page-33",
            }
        )
    if language == "en":
        translations = {
            "A1C_REFERENCE": "A1C reaches a reference testing threshold; clinical assessment and confirmatory testing may be needed. This is not a diagnosis.",
            "AGE_ASSOCIATION": "Age 45 or above is a population-level risk association.",
            "GLUCOSE_CONTEXT": "Fasting status is unknown; a fasting glucose diagnostic cutoff cannot be applied.",
            "DISAGREEMENT": "The model label and testing signal disagree. Model class 0 does not exclude disease.",
            "UNKNOWN_HISTORY": "Smoking history is unknown. The original trained category is preserved without imputation.",
            "R03": "The score is close to the technical threshold; small changes may change the class. Report section 6.1, original page 33.",
        }
        for row in results:
            row["explanation"] = translations[row["rule_id"]]
    return results
