import { useQuery } from "@tanstack/react-query";
import { ReactFlow, Background, Controls } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, Loading } from "../components/shared";
import type { Status } from "../types";
const boxes = [
  ["ui", "React · Vite · TypeScript", 350, 0],
  ["api", "FastAPI · Pydantic", 350, 110],
  ["coord", "Coordinator Agent", 350, 220],
  ["prediction", "Validation → Prediction", 80, 350],
  ["knowledge", "Knowledge Graph → RAG", 620, 350],
  ["explanation", "Rules → Explanation → Logging", 350, 480],
  ["artifacts", "Joblib / NPZ · no fitting", 80, 480],
  ["rl", "RL Agent · independent simulation", 850, 110],
] as const;
const edges = [
  ["ui", "api"],
  ["api", "coord"],
  ["coord", "prediction"],
  ["coord", "knowledge"],
  ["prediction", "explanation"],
  ["knowledge", "explanation"],
  ["artifacts", "prediction"],
  ["api", "rl"],
].map(([s, t]) => ({ id: s + t, source: s, target: t, animated: false }));
export default function Architecture() {
  const { t } = useLanguage();
  const status = useQuery({
    queryKey: ["status"],
    queryFn: () => api<Status>("/system/status"),
  });
  return (
    <>
      <Intro
        eyebrow="SYSTEM DESIGN"
        title={t(
          "Rõ từng vai trò. Rõ từng bước.",
          "Clear roles. Traceable steps.",
        )}
        description={t(
          "Các tác tử Python trong cùng tiến trình, điều phối tập trung qua hợp đồng Message; không phải hệ tác tử phân tán.",
          "Python agents in one process, centrally coordinated through a Message contract; not a distributed agent system.",
        )}
      />
      <Card className="architecture">
        <ReactFlow
          nodes={boxes.map(([id, label, x, y]) => ({
            id,
            data: { label },
            position: { x, y },
            style: {
              width: 240,
              padding: 16,
              borderRadius: 12,
              border: "1px solid #5fb8b0",
              background: "var(--surface)",
              color: "var(--text)",
            },
          }))}
          edges={edges}
          fitView
          nodesConnectable={false}
        >
          <Background gap={22} />
          <Controls />
        </ReactFlow>
      </Card>
      <ErrorBox error={status.error} />
      {status.isPending ? (
        <Loading />
      ) : (
        <div className="three-grid mt">
          {status.data?.agents.map((a, i) => (
            <Card key={a.name}>
              <span className="eyebrow">
                AGENT {String(i + 1).padStart(2, "0")}
              </span>
              <h3>{a.name}</h3>
              <p>{a.role}</p>
              <span className="badge">
                {t("Khả dụng khi được gọi", "Available on invocation")}
              </span>
            </Card>
          ))}
        </div>
      )}
      <Card className="mt">
        <h3>Message contract</h3>
        <pre>
          {
            "{ request_id, agent, status, duration_ms, payload, evidence, version }"
          }
        </pre>
        <p>
          {t(
            "Trace hiển thị thời gian và trạng thái đã thực thi. Lỗi RAG/đồ thị tạo kết quả partial; lỗi dự đoán trả 503. Timeout mỗi tác tử không hủy được native thread đang chạy; deadline Vercel vẫn là giới hạn cuối cùng.",
            "Trace shows measured execution time and status. RAG/graph failures produce a partial result; prediction failure returns 503. Per-agent deadlines cannot terminate running native threads; the Vercel function deadline remains the outer limit.",
          )}
        </p>
        <p>
          {t(
            "Logging chỉ ghi ID, tên tác tử, trạng thái và thời lượng. Không lưu đầu vào, câu hỏi hay kết quả sức khỏe.",
            "Logging records only ID, agent name, status and duration. Inputs, questions and health results are not persisted.",
          )}
        </p>
      </Card>
    </>
  );
}
