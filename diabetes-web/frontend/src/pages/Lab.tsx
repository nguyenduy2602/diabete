import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Play, FlaskConical } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, Loading } from "../components/shared";
import { Button } from "../components/ui/button";
import type { RLResult } from "../types";
export default function Lab() {
  const { t } = useLanguage();
  const [episodes, setEpisodes] = useState(1500);
  const [seed, setSeed] = useState(42);
  const [epsilon, setEpsilon] = useState(0.15);
  const prepared = useQuery({
    queryKey: ["policy"],
    queryFn: () => api<RLResult>("/rl/policy"),
  });
  const simulation = useMutation({
    mutationFn: () =>
      api<RLResult>("/rl/simulate", { episodes, seed, epsilon }),
  });
  const result = simulation.data ?? prepared.data;
  const rewardChart = result?.rewards
    .filter((_, i) => i % 20 === 0)
    .map((v) => ({
      ...v,
      reward:
        result.rewards
          .slice(Math.max(0, v.episode - 20), v.episode)
          .reduce((s, r) => s + r.reward, 0) / Math.min(20, v.episode),
    }));
  return (
    <>
      <Intro
        eyebrow="REINFORCEMENT LEARNING LAB"
        title={t("Học qua thử nghiệm.", "Learn through experimentation.")}
        description={t(
          "Q-learning trong môi trường bài học mô phỏng của báo cáo. Không tham gia phân loại hoặc quyết định y tế.",
          "Q-learning in the report’s simulated lesson environment. Separate from classification and medical decisions.",
        )}
      />
      <div className="notice">
        <FlaskConical size={20} />
        <p>
          {t(
            "S = {0,1,2}; A = {0,1,2}; thành công 0,85 khi a = s, còn lại 0,20. Thưởng +1 / −0,2; tối đa 8 bước; α = 0,1; γ = 0,9.",
            "S = {0,1,2}; A = {0,1,2}; success probability 0.85 when a = s, otherwise 0.20. Rewards +1 / −0.2; at most 8 steps; α = 0.1; γ = 0.9.",
          )}
        </p>
      </div>
      <Card>
        <form
          className="lab-form"
          onSubmit={(e) => {
            e.preventDefault();
            simulation.mutate();
          }}
        >
          <label>
            Episodes (10–3000)
            <input
              type="number"
              min={10}
              max={3000}
              value={episodes}
              required
              onChange={(e) => setEpisodes(Number(e.target.value))}
            />
          </label>
          <label>
            Seed
            <input
              type="number"
              min={0}
              max={4294967295}
              value={seed}
              required
              onChange={(e) => setSeed(Number(e.target.value))}
            />
          </label>
          <label>
            ε (exploration)
            <input
              type="number"
              min={0}
              max={1}
              step="0.01"
              value={epsilon}
              required
              onChange={(e) => setEpsilon(Number(e.target.value))}
            />
          </label>
          <Button type="submit" disabled={simulation.isPending}>
            <Play size={16} />
            {simulation.isPending
              ? t("Đang mô phỏng…", "Simulating…")
              : t("Chạy mô phỏng", "Run simulation")}
          </Button>
        </form>
        <ErrorBox error={simulation.error ?? prepared.error} />
      </Card>
      {!result ? (
        prepared.isPending && <Loading />
      ) : (
        <>
          <div className="two-grid mt">
            <Card>
              <div className="card-heading">
                <h3>Reward · rolling mean (20)</h3>
                <span className="badge">
                  {simulation.data
                    ? t("Kết quả vừa chạy", "Live simulation")
                    : t(
                        "Chính sách chuẩn bị offline",
                        "Offline prepared policy",
                      )}
                </span>
              </div>
              <p>
                {result.episodes} episodes · seed {result.seed} · ε{" "}
                {result.spec.epsilon}
              </p>
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={rewardChart}>
                    <CartesianGrid strokeDasharray="3 5" />
                    <XAxis dataKey="episode" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      isAnimationActive={false}
                      dataKey="reward"
                      stroke="#0d9488"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <h3>Q-table & greedy policy</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>State</th>
                      <th>A0</th>
                      <th>A1</th>
                      <th>A2</th>
                      <th>Policy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.q_table.map((row, i) => (
                      <tr key={i}>
                        <td>S{i}</td>
                        {row.map((v, j) => (
                          <td
                            key={j}
                            className={j === result.policy[i] ? "teal" : ""}
                          >
                            {v.toFixed(4)}
                          </td>
                        ))}
                        <td>
                          <span className="badge">A{result.policy[i]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted">
                Q(s,a) ← Q(s,a) + α [r + γ max Q(s′,a′) − Q(s,a)]
              </p>
              <p>
                {t(
                  "Thành phần giá trị tương lai bằng 0 khi episode kết thúc. Chính sách chọn mức bài học, không chọn can thiệp y tế.",
                  "The bootstrap value is zero on terminal transitions. This policy selects lesson levels, not medical interventions.",
                )}
              </p>
            </Card>
          </div>
          <Card className="mt">
            <h3>
              {t(
                "Đánh giá chính sách · 1.000 lượt mỗi chính sách",
                "Policy evaluation · 1,000 episodes per policy",
              )}
            </h3>
            <p>
              {t(
                "Seed đánh giá 123; không cập nhật Q-table trong đánh giá.",
                "Evaluation seed 123; no Q-table updates during evaluation.",
              )}
            </p>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Policy</th>
                    <th>Mean reward</th>
                    <th>Mean steps</th>
                    <th>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(result.evaluation).map(([name, r]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{r.mean_reward.toFixed(3)}</td>
                      <td>{r.mean_steps.toFixed(3)}</td>
                      <td>{(r.completion_rate * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
