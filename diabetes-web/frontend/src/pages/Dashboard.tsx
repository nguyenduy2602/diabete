import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Database,
  BrainCircuit,
  Layers,
  ScanHeart,
  Network,
  MessagesSquare,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, Loading } from "../components/shared";
import { Button } from "../components/ui/button";
import type { Metadata, Status } from "../types";
export const names: Record<string, string> = {
  mlp: "MLP",
  logistic_regression: "Logistic Regression",
  knn: "KNN",
  decision_tree: "Decision Tree",
  random_forest: "Random Forest",
  gaussian_nb: "Gaussian NB",
  gradient_boosting: "Gradient Boosting",
};
export const shortNames: Record<string, string> = {
  "Logistic Regression": "LR",
  KNN: "KNN",
  "Decision Tree": "Tree",
  "Random Forest": "RF",
  "Gaussian NB": "GNB",
  "Gradient Boosting": "HGB",
  MLP: "MLP",
};
export default function Dashboard() {
  const { t } = useLanguage();
  const m = useQuery({
    queryKey: ["models"],
    queryFn: () => api<Metadata>("/models"),
  });
  const status = useQuery({
    queryKey: ["status"],
    queryFn: () => api<Status>("/system/status"),
  });
  if (m.isPending) return <Loading />;
  if (m.error) return <ErrorBox error={m.error} />;
  const d = m.data;
  const chart = Object.entries(d.models).map(([id, model]) => ({
    name: names[id],
    f1: +(model.test_default.f1 * 100).toFixed(2),
  }));
  const test = d.dataset.splits.test;
  const mlp = d.models.mlp.test_default;
  return (
    <>
      <div className="page-heading">
        <Intro
          eyebrow={t("KHÔNG GIAN NGHIÊN CỨU", "RESEARCH WORKSPACE")}
          title={t(
            "Hiểu dữ liệu. Khám phá mô hình.",
            "Understand data. Explore models.",
          )}
          description={t(
            "Một góc nhìn rõ ràng về hệ thống hỗ trợ sàng lọc tiểu đường.",
            "A clear view of your diabetes screening research system.",
          )}
        />
        <span className="badge online">
          <span className="dot" />
          {status.isSuccess
            ? t("API sẵn sàng", "API available")
            : t("Đang kiểm tra API", "Checking API")}
        </span>
      </div>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-tag">
            <span className="dot" /> INTELLIGENCE WITH CONTEXT
          </span>
          <h2>
            {t("Từ dữ liệu đến", "From data to")}
            <br />
            {t("góc nhìn có cơ sở.", "informed insights.")}
          </h2>
          <p>
            {t(
              "Kết hợp học máy, tri thức có nguồn và tác tử chuyên trách trong một không gian nghiên cứu.",
              "Explore machine learning, sourced knowledge and specialized agents in one research workspace.",
            )}
          </p>
          <Button asChild>
            <Link to="/prediction">
              {t("Bắt đầu phân tích", "Start an analysis")}
              <ArrowRight size={17} />
            </Link>
          </Button>
          <span className="hero-caption">MLP · 15 → 64 → 32 → 16 → 1</span>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="pulse-core">
            <ScanHeart size={64} strokeWidth={1.4} />
          </div>
          <div className="floating floating-one">
            <BrainCircuit size={20} />
            <span>
              7 models<small>ONE WORKSPACE</small>
            </span>
          </div>
          <div className="floating floating-two">
            <Network size={20} />
            <span>
              Connected knowledge<small>CDC & NIDDK</small>
            </span>
          </div>
          <div className="visual-grid" />
        </div>
      </section>
      <div className="stats-grid">
        {[
          [
            Database,
            t("Bản ghi dữ liệu gốc", "Original dataset rows"),
            d.dataset.raw_rows.toLocaleString(),
            t("CSV đã đối chiếu SHA-256", "SHA-256 verified CSV"),
          ],
          [
            BrainCircuit,
            t("Mô hình được cung cấp", "Supplied models"),
            Object.keys(d.models).length,
            t("MLP là mô hình chính", "MLP is the primary model"),
          ],
          [
            Layers,
            t("Đặc trưng sau tiền xử lý", "Transformed features"),
            d.transformed_features.length,
            "StandardScaler + One-Hot",
          ],
          [
            ScanHeart,
            t("F1 của MLP trên test", "MLP test F1"),
            (mlp.f1 * 100).toFixed(2) + "%",
            t("Ngưỡng kỹ thuật 0,5", "Technical threshold 0.5"),
          ],
        ].map(([Icon, label, value, note], i) => {
          const I = Icon as typeof Database;
          return (
            <Card key={i} className="stat">
              <div className={"stat-icon color-" + i}>
                <I size={21} />
              </div>
              <p>{String(label)}</p>
              <strong>{String(value)}</strong>
              <small>{String(note)}</small>
            </Card>
          );
        })}
      </div>
      <div className="dashboard-charts">
        <Card>
          <div className="card-heading">
            <div>
              <h3>{t("Hiệu năng mô hình", "Model performance")}</h3>
              <p>
                {t(
                  "F1-score trên cùng tập test · ngưỡng 0,5",
                  "F1-score on the same test split · threshold 0.5",
                )}
              </p>
            </div>
            <Link className="text-link" to="/models">
              {t("Chi tiết", "Explore")}
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chart}
                margin={{ left: -20, right: 8, bottom: 10 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 5" />
                <XAxis
                  tickFormatter={(value: string) => shortNames[value] ?? value}
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  height={55}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-muted)" }}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                  }}
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="f1"
                  name="F1 (%)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={36}
                >
                  {chart.map((x) => (
                    <Cell
                      key={x.name}
                      fill={x.name === "MLP" ? "#0d9488" : "#a5d8d7"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <div className="card-heading">
            <div>
              <h3>{t("Phân bố tập test", "Test distribution")}</h3>
              <p>
                {test.total.toLocaleString()}{" "}
                {t("mẫu · chia theo nhóm", "samples · grouped split")}
              </p>
            </div>
            <Database size={18} />
          </div>
          <div className="donut">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={[
                    { name: "Label 0", value: test.negative },
                    { name: "Label 1", value: test.positive },
                  ]}
                  dataKey="value"
                  innerRadius={65}
                  outerRadius={86}
                  paddingAngle={4}
                  stroke="none"
                >
                  <Cell fill="#0d9488" />
                  <Cell fill="#99d8d4" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <strong>
                {((test.positive / test.total) * 100).toFixed(2)}%
              </strong>
              <small>{t("nhãn 1", "label 1")}</small>
            </div>
          </div>
          <div className="legend">
            <span>
              <i style={{ background: "#0d9488" }} />
              Label 0 <strong>{test.negative.toLocaleString()}</strong>
            </span>
            <span>
              <i style={{ background: "#99d8d4" }} />
              Label 1 <strong>{test.positive.toLocaleString()}</strong>
            </span>
          </div>
          <div className="mini-note">
            <Info size={15} />
            {t(
              "Dữ liệu mất cân bằng. Xem Recall và F1 cùng Accuracy.",
              "Imbalanced data. Consider Recall and F1 alongside Accuracy.",
            )}
          </div>
        </Card>
      </div>
      <div className="section-title">
        <h3>{t("Khám phá không gian AI", "Explore your AI workspace")}</h3>
        <span>
          {t(
            "Tri thức có nguồn. Kết quả minh bạch.",
            "Sourced knowledge. Transparent results.",
          )}
        </span>
      </div>
      <div className="three-grid">
        {[
          [
            ScanHeart,
            "/prediction",
            t("Phân tích mô hình", "Model prediction"),
            t(
              "Nhập 8 thuộc tính và xem kết quả cùng trace tác tử.",
              "Enter 8 features and explore the result and agent trace.",
            ),
          ],
          [
            MessagesSquare,
            "/chat",
            t("Trợ lý tri thức", "Knowledge assistant"),
            t(
              "Tra cứu tài liệu CDC, NIDDK mà không cần API key.",
              "Retrieve CDC and NIDDK knowledge without an API key.",
            ),
          ],
          [
            Network,
            "/knowledge",
            t("Đồ thị tri thức", "Knowledge graph"),
            t(
              "Khám phá quan hệ giữa yếu tố, xét nghiệm và bằng chứng.",
              "Explore factors, tests and supporting evidence.",
            ),
          ],
        ].map(([Icon, path, title, desc]) => {
          const I = Icon as typeof Network;
          return (
            <Link className="card feature" to={String(path)} key={String(path)}>
              <div className="feature-top">
                <span className="feature-icon">
                  <I size={23} />
                </span>
                <ArrowUpRight size={18} />
              </div>
              <h3>{String(title)}</h3>
              <p>{String(desc)}</p>
            </Link>
          );
        })}
      </div>
      <div className="notice">
        <CheckCircle2 size={19} />
        <p>
          {t(
            "Minh bạch dữ liệu: mọi chỉ số được đọc từ metadata của bộ mô hình. Điểm mô hình không phải xác suất mắc bệnh đã hiệu chuẩn.",
            "Data transparency: all metrics come from the supplied model metadata. Model scores are not calibrated disease probabilities.",
          )}
        </p>
      </div>
      <ErrorBox error={status.error} />
    </>
  );
}
