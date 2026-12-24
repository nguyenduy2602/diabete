import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ScanHeart,
  Download,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
} from "lucide-react";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, References } from "../components/shared";
import { Button } from "../components/ui/button";
import { names } from "./Dashboard";
import type { Analysis, Metadata } from "../types";
export default function Prediction() {
  const { t, language } = useLanguage();
  const models = useQuery({
    queryKey: ["models"],
    queryFn: () => api<Metadata>("/models"),
  });
  const [model, setModel] = useState("mlp");
  const [threshold, setThreshold] = useState("default");
  const mutation = useMutation({
    mutationFn: (body: unknown) => api<Analysis>("/agents/analyze", body),
  });
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const features = Object.fromEntries(
      [
        "gender",
        "age",
        "hypertension",
        "heart_disease",
        "smoking_history",
        "bmi",
        "HbA1c_level",
        "blood_glucose_level",
      ].map((key) => [
        key,
        ["gender", "smoking_history"].includes(key)
          ? form.get(key)
          : Number(form.get(key)),
      ]),
    );
    mutation.mutate({
      features,
      model,
      threshold_mode: threshold,
      question: String(form.get("question") ?? ""),
      language,
    });
  }
  const result = mutation.data;
  function download() {
    if (!result) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "glucoscope-report.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <Intro
        eyebrow="MODEL INFERENCE"
        title={t("Phân tích mô hình", "Model prediction")}
        description={t(
          "Nhập đủ dữ liệu đã biết. Mô hình phân loại nhãn dữ liệu; không xác nhận có hoặc không có bệnh.",
          "Enter complete, known measurements. The model classifies dataset labels; it does not establish or exclude disease.",
        )}
      />
      <div className="prediction-grid">
        <Card>
          <div className="card-heading">
            <div>
              <h3>{t("Thông tin đầu vào", "Input features")}</h3>
              <p>
                {t(
                  "8 thuộc tính · không lưu trên máy chủ",
                  "8 features · never stored on the server",
                )}
              </p>
            </div>
            <ScanHeart className="teal" />
          </div>
          <form
            onSubmit={submit}
            onChange={() => {
              if (mutation.data) mutation.reset();
            }}
          >
            <fieldset
              disabled={mutation.isPending}
              style={{ border: 0, padding: 0, margin: 0 }}
            >
              <div className="form-grid">
                <label>
                  {t("Giới tính (danh mục CSV)", "Gender (CSV category)")}
                  <select name="gender" required defaultValue="">
                    <option value="" disabled>
                      {t("Chọn", "Select")}
                    </option>
                    <option value="Female">{t("Nữ", "Female")}</option>
                    <option value="Male">{t("Nam", "Male")}</option>
                    <option value="Other">{t("Khác", "Other")}</option>
                  </select>
                </label>
                <label>
                  {t("Tuổi (năm)", "Age (years)")}
                  <input
                    required
                    name="age"
                    type="number"
                    min="0.08"
                    max="80"
                    step="any"
                    placeholder="0.08–80"
                  />
                </label>
                <label>
                  {t("Tăng huyết áp", "Hypertension")}
                  <select name="hypertension" required defaultValue="">
                    <option value="" disabled>
                      {t("Chọn", "Select")}
                    </option>
                    <option value="0">{t("Không", "No")}</option>
                    <option value="1">{t("Có", "Yes")}</option>
                  </select>
                </label>
                <label>
                  {t("Bệnh tim", "Heart disease")}
                  <select name="heart_disease" required defaultValue="">
                    <option value="" disabled>
                      {t("Chọn", "Select")}
                    </option>
                    <option value="0">{t("Không", "No")}</option>
                    <option value="1">{t("Có", "Yes")}</option>
                  </select>
                </label>
                <label className="full">
                  {t("Tiền sử hút thuốc", "Smoking history")}
                  <select name="smoking_history" required defaultValue="">
                    <option value="" disabled>
                      {t("Chọn danh mục đã biết", "Select a known category")}
                    </option>
                    {[
                      ["No Info", t("Không có thông tin", "No information")],
                      ["never", t("Chưa bao giờ", "Never")],
                      ["former", t("Trước đây", "Former")],
                      ["current", t("Hiện tại", "Current")],
                      ["not current", t("Không hút hiện tại", "Not current")],
                      ["ever", t("Đã từng", "Ever")],
                    ].map(([v, label]) => (
                      <option key={v} value={v}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  BMI (kg/m²)
                  <input
                    required
                    name="bmi"
                    type="number"
                    min="10.01"
                    max="95.69"
                    step="any"
                    placeholder="10.01–95.69"
                  />
                </label>
                <label>
                  HbA1c (%)
                  <input
                    required
                    name="HbA1c_level"
                    type="number"
                    min="3.5"
                    max="9"
                    step="any"
                    placeholder="3.5–9"
                  />
                </label>
                <label className="full">
                  {t("Đường huyết (mg/dL)", "Blood glucose (mg/dL)")}
                  <input
                    required
                    name="blood_glucose_level"
                    type="number"
                    min="80"
                    max="300"
                    step="any"
                    placeholder="80–300"
                  />
                </label>
              </div>
              <div className="mini-note">
                <Info size={16} />
                {t(
                  "Khoảng nhập là miền dữ liệu huấn luyện, không phải khoảng bình thường y khoa. Không ước lượng chỉ số xét nghiệm còn thiếu.",
                  "Input limits are training ranges, not clinical normal ranges. Do not estimate missing laboratory measurements.",
                )}
              </div>
              <div className="form-grid">
                <label>
                  {t("Mô hình", "Model")}
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  >
                    {Object.entries(models.data?.models ?? {}).map(
                      ([name, info]) => (
                        <option
                          key={name}
                          value={name}
                          disabled={!info.available}
                        >
                          {names[name]}
                          {!info.available ? " · unavailable" : ""}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  {t("Ngưỡng kỹ thuật", "Technical threshold")}
                  <select
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                  >
                    <option value="default">Default (0.5)</option>
                    <option value="validation_f1">Validation F1</option>
                  </select>
                </label>
                <label className="full">
                  {t(
                    "Câu hỏi bổ sung (tùy chọn)",
                    "Knowledge question (optional)",
                  )}
                  <textarea
                    name="question"
                    rows={2}
                    maxLength={1000}
                    placeholder={t(
                      "Ví dụ: HbA1c phản ánh điều gì?",
                      "Example: What does A1C measure?",
                    )}
                  />
                </label>
              </div>
              <ErrorBox error={models.error} />
              <ErrorBox error={mutation.error} />
              <Button
                className="wide"
                type="submit"
                disabled={mutation.isPending || !models.data}
              >
                {mutation.isPending ? (
                  <Clock size={18} />
                ) : (
                  <ScanHeart size={18} />
                )}{" "}
                {mutation.isPending
                  ? t("Đang phân tích qua API…", "Analyzing through API…")
                  : t("Chạy phân tích", "Run analysis")}
                <ArrowRight size={17} />
              </Button>
            </fieldset>
          </form>
        </Card>
        <div className="result-column">
          <Card>
            {result ? (
              <>
                <div className="card-heading">
                  <h3>{t("Kết quả phân loại", "Classification result")}</h3>
                  <span className="badge">{result.status}</span>
                </div>
                <div className="score-label">
                  {t("Điểm mô hình", "Model score")}
                </div>
                <div className="score-value">
                  {result.prediction.model_score.toFixed(4)}
                </div>
                <div className="score-bar">
                  <span
                    style={{ width: result.prediction.model_score * 100 + "%" }}
                  />
                  <i
                    style={{ left: result.prediction.threshold * 100 + "%" }}
                  />
                </div>
                <div className="score-caption">
                  <span>0</span>
                  <span>
                    {t("Ngưỡng", "Threshold")}{" "}
                    {result.prediction.threshold.toFixed(4)}
                  </span>
                  <span>1</span>
                </div>
                <h3>
                  {t("Nhãn mô hình", "Model class")}{" "}
                  {result.prediction.predicted_class}
                </h3>
                <p>{result.explanation}</p>
                <div className="notice compact">
                  {result.prediction.disclaimer}
                </div>
                <Button onClick={download} variant="outline">
                  <Download size={17} />
                  {t("Tải báo cáo JSON", "Download JSON report")}
                </Button>
              </>
            ) : (
              <div className="empty result-empty">
                <span className="empty-icon">
                  <ScanHeart size={36} />
                </span>
                <h3>
                  {mutation.isPending
                    ? t("Đang thực thi các tác tử", "Agents are running")
                    : t(
                        "Sẵn sàng cho một góc nhìn mới",
                        "Ready for an informed insight",
                      )}
                </h3>
                <p>
                  {t(
                    "Hoàn thành biểu mẫu để xem điểm, nhãn, ngưỡng và giải thích từ hệ thống.",
                    "Complete the form to see the score, class, threshold and system explanation.",
                  )}
                </p>
              </div>
            )}
          </Card>
          <Card>
            <div className="card-heading">
              <div>
                <h3>{t("Luồng tác tử", "Agent execution")}</h3>
                <p>
                  {t(
                    "Trạng thái thực tế sau khi API hoàn tất",
                    "Actual execution trace returned by the API",
                  )}
                </p>
              </div>
              <NetworkIcon />
            </div>
            {result ? (
              <div className="trace">
                {result.trace.map((row) => (
                  <div key={row.agent}>
                    <CheckCircle2
                      size={16}
                      className={row.status === "ok" ? "teal" : ""}
                    />
                    <span>{row.agent}</span>
                    <span className="badge">{row.status}</span>
                    <small>{row.duration_ms.toFixed(1)} ms</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                {mutation.isPending
                  ? t(
                      "Đang chờ trace từ máy chủ; chưa có trạng thái từng tác tử.",
                      "Waiting for server trace; individual statuses are not available yet.",
                    )
                  : t(
                      "Chưa có lần chạy nào trong phiên này.",
                      "No execution in this session.",
                    )}
              </p>
            )}
          </Card>
          {result && (
            <Card>
              <h3>{t("Kết quả Rule Agent", "Rule Agent findings")}</h3>
              {result.rules.map((rule) => (
                <div className="rule" key={rule.rule_id}>
                  <span className="badge">
                    {rule.rule_id} · {rule.result}
                  </span>
                  <code>{rule.condition}</code>
                  <p>{rule.explanation}</p>
                  <a
                    className="text-link"
                    href={
                      rule.evidence_source.startsWith("https://")
                        ? rule.evidence_source
                        : undefined
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Nguồn bằng chứng", "Evidence source")} ↗
                  </a>
                </div>
              ))}
            </Card>
          )}
          {result?.knowledge && (
            <Card>
              <h3>{t("Tri thức liên quan", "Related knowledge")}</h3>
              <p className="pre-wrap">{result.knowledge.answer}</p>
              <References answer={result.knowledge} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
function NetworkIcon() {
  return <span className="badge">TRACE</span>;
}
