import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, Loading } from "../components/shared";
import { names, shortNames } from "./Dashboard";
import type { Metric } from "../types";
export default function Comparison() {
  const { t } = useLanguage();
  const [split, setSplit] = useState("test");
  const [mode, setMode] = useState("default");
  const [selected, setSelected] = useState("mlp");
  const comparison = useQuery({
    queryKey: ["comparison", split, mode],
    queryFn: () =>
      api<{ models: (Metric & { name: string; implementation: string })[] }>(
        "/models/comparison?" + new URLSearchParams({ split, mode }),
      ),
  });
  if (comparison.isPending) return <Loading />;
  if (comparison.error) return <ErrorBox error={comparison.error} />;
  const rows = comparison.data.models;
  const current = rows.find((x) => x.name === selected)!;
  return (
    <>
      <div className="page-heading">
        <Intro
          eyebrow="MODEL BENCHMARKS"
          title={t("So sánh bằng dữ liệu thực.", "Compare with real evidence.")}
          description={t(
            "Chỉ số từ metadata artifact được cung cấp; không dùng kết quả checkpoint PyTorch khác trong báo cáo.",
            "Metrics from the supplied artifact metadata, separate from the different PyTorch checkpoint in the report.",
          )}
        />
        <div className="inline">
          <select
            aria-label="Split"
            value={split}
            onChange={(e) => setSplit(e.target.value)}
          >
            <option value="test">Test</option>
            <option value="validation">Validation</option>
          </select>
          <select
            aria-label="Threshold mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="default">Threshold 0.5</option>
            <option value="tuned">Validation F1 threshold</option>
          </select>
        </div>
      </div>
      <Card>
        <div className="card-heading">
          <div>
            <h3>{t("F1 và Recall", "F1 and Recall")}</h3>
            <p>
              {t(
                "Ngưỡng tuned được chọn trên validation, không tối ưu trên test.",
                "Tuned thresholds were selected on validation, never optimized on test.",
              )}
            </p>
          </div>
          <span className="badge">metadata.json</span>
        </div>
        <div className="chart tall">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows.map((m) => ({
                name: names[m.name],
                F1: m.f1 * 100,
                Recall: m.recall * 100,
              }))}
            >
              <CartesianGrid strokeDasharray="3 5" vertical={false} />
              <XAxis
                tickFormatter={(value: string) => shortNames[value] ?? value}
                dataKey="name"
                tick={{ fontSize: 10 }}
              />
              <YAxis domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                }}
              />
              <Legend />
              <Bar
                isAnimationActive={false}
                dataKey="F1"
                fill="#0d9488"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                isAnimationActive={false}
                dataKey="Recall"
                fill="#93c5fd"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="mt">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                {[
                  "Accuracy",
                  "Precision",
                  "Recall",
                  "F1-score",
                  "ROC-AUC",
                  "Threshold",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.name}
                  className={row.name === selected ? "selected" : ""}
                  onClick={() => setSelected(row.name)}
                >
                  <td>
                    <button
                      className="table-model"
                      onClick={() => setSelected(row.name)}
                    >
                      {names[row.name]}{" "}
                      {row.name === "mlp" && (
                        <span className="badge">PRIMARY</span>
                      )}
                    </button>
                  </td>
                  {(
                    [
                      "accuracy",
                      "precision",
                      "recall",
                      "f1",
                      "roc_auc",
                      "threshold",
                    ] as const
                  ).map((k) => (
                    <td key={k}>
                      {k === "threshold"
                        ? row[k].toFixed(4)
                        : (row[k] * 100).toFixed(2) + "%"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="two-grid mt">
        <Card>
          <div className="card-heading">
            <h3>{t("Ma trận nhầm lẫn", "Confusion matrix")}</h3>
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              aria-label="Confusion matrix model"
            >
              {rows.map((m) => (
                <option key={m.name} value={m.name}>
                  {names[m.name]}
                </option>
              ))}
            </select>
          </div>
          <p>
            {t(
              "Hàng: nhãn thật · Cột: nhãn mô hình",
              "Rows: actual class · Columns: predicted class",
            )}
          </p>
          <div className="confusion">
            <div />
            <span>Predicted 0</span>
            <span>Predicted 1</span>
            <span>Actual 0</span>
            <div>
              <small>TN</small>
              <strong>{current.tn.toLocaleString()}</strong>
            </div>
            <div className="off-diagonal">
              <small>FP</small>
              <strong>{current.fp.toLocaleString()}</strong>
            </div>
            <span>Actual 1</span>
            <div className="off-diagonal">
              <small>FN</small>
              <strong>{current.fn.toLocaleString()}</strong>
            </div>
            <div>
              <small>TP</small>
              <strong>{current.tp.toLocaleString()}</strong>
            </div>
          </div>
        </Card>
        <Card>
          <h3>
            {t("Đọc kết quả một cách đầy đủ", "Read the complete picture")}
          </h3>
          <p>
            {t(
              "Accuracy cao có thể che khuất lỗi bỏ sót khi nhãn 1 chiếm tỷ lệ nhỏ. Recall và số âm giả (FN) cho biết mô hình bỏ sót bao nhiêu mẫu nhãn 1 trong tập đánh giá.",
              "High accuracy can hide missed positives in an imbalanced dataset. Recall and false negatives (FN) show how many label 1 examples were missed in evaluation.",
            )}
          </p>
          <p>
            {t(
              "MLP là model chính theo yêu cầu kiến trúc, không có nghĩa tốt nhất ở mọi chỉ số. Gradient Boosting trong ZIP thực tế dùng HistGradientBoostingClassifier.",
              "MLP is the primary model by architectural requirement, which does not mean it is best on every metric. The supplied Gradient Boosting artifact uses HistGradientBoostingClassifier.",
            )}
          </p>
          <div className="notice compact">
            {t(
              "Chưa đánh giá độc lập trên dân số lâm sàng. Không dùng chỉ số test để khẳng định hiệu quả y khoa.",
              "No independent clinical population validation. Test metrics do not establish clinical effectiveness.",
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
