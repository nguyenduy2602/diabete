import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ReactFlow, Background, Controls, MiniMap } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search, Network } from "lucide-react";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, Loading } from "../components/shared";
import { Button } from "../components/ui/button";
import type { GraphData } from "../types";
const colors: Record<string, string> = {
  Disease: "#0d9488",
  Test: "#3b82f6",
  RiskFactor: "#d97706",
  Evidence: "#8b5cf6",
  Source: "#64748b",
  Prevention: "#059669",
  Symptom: "#db2777",
};
export default function Knowledge() {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [node, setNode] = useState("");
  const [relationship, setRelationship] = useState("");
  const [depth, setDepth] = useState(1);
  const [selected, setSelected] = useState<GraphData["nodes"][number] | null>(
    null,
  );
  const graph = useQuery({
    queryKey: ["graph", query, node, relationship, depth],
    queryFn: () =>
      api<GraphData>(
        "/knowledge/graph?" +
          new URLSearchParams({
            q: query,
            ...(node ? { node } : {}),
            depth: String(depth),
            ...(relationship ? { relationship } : {}),
          }),
      ),
  });
  if (graph.isPending) return <Loading />;
  const data = graph.data;
  const nodes =
    data?.nodes.map((n, i) => ({
      ...n,
      data: { label: n.label },
      position: {
        x:
          n.id === "diabetes"
            ? 450
            : 450 +
              Math.cos(
                ((i - 1) / Math.max(1, data.nodes.length - 1)) * 2 * Math.PI,
              ) *
                370,
        y:
          n.id === "diabetes"
            ? 290
            : 290 +
              Math.sin(
                ((i - 1) / Math.max(1, data.nodes.length - 1)) * 2 * Math.PI,
              ) *
                250,
      },
      style: {
        border: `1px solid ${colors[n.type]}`,
        borderRadius: 12,
        background: "var(--surface)",
        color: "var(--text)",
        fontSize: 12,
        width: 170,
        padding: 12,
      },
    })) ?? [];
  return (
    <>
      <Intro
        eyebrow="CONNECTED KNOWLEDGE"
        title={t("Khám phá những kết nối.", "Explore the connections.")}
        description={t(
          "Đồ thị NetworkX từ JSON, không cần database. Chọn một nút để xem bằng chứng và nguồn.",
          "A NetworkX graph built from JSON, with no database. Select a node to inspect its evidence and source.",
        )}
      />
      <ErrorBox error={graph.error} />
      <div className="graph-toolbar">
        <form
          className="search-box"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(search);
            setNode("");
          }}
        >
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Tìm nút tri thức…", "Search knowledge nodes…")}
            aria-label="Search graph"
          />
          <Button type="submit" variant="ghost">
            {t("Tìm", "Search")}
          </Button>
        </form>
        <select
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          aria-label="Relationship"
        >
          <option value="">{t("Tất cả quan hệ", "All relationships")}</option>
          {[
            "HAS_SYMPTOM",
            "HAS_RISK_FACTOR",
            "SCREENED_BY",
            "RELATED_TO",
            "SUPPORTED_BY",
          ].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <Button
          variant="outline"
          onClick={() => {
            setQuery("");
            setNode("");
            setSearch("");
            setRelationship("");
          }}
        >
          {t("Đặt lại", "Reset")}
        </Button>
      </div>
      <div className="graph-grid">
        <Card className="graph-canvas">
          {!nodes.length ? (
            <div className="empty">
              {t("Không tìm thấy nút phù hợp.", "No matching nodes.")}
            </div>
          ) : (
            <ReactFlow
              key={[query, node, relationship, depth].join(":")}
              nodes={nodes}
              edges={
                data?.edges.map((e) => ({
                  ...e,
                  label: e.relationship,
                  style: { stroke: "#a0b5c2" },
                  labelStyle: { fontSize: 9, fill: "#64748b" },
                  labelBgStyle: { fill: "var(--surface)" },
                })) ?? []
              }
              onNodeClick={(_, n) =>
                setSelected(data?.nodes.find((x) => x.id === n.id) ?? null)
              }
              fitView
              nodesDraggable
              nodesConnectable={false}
            >
              <Background color="#aabec9" gap={22} />
              <Controls />
              <MiniMap
                nodeColor={(n) =>
                  colors[
                    data?.nodes.find((x) => x.id === n.id)?.type ?? "Source"
                  ]
                }
                pannable
                zoomable
              />
            </ReactFlow>
          )}
          <div className="graph-key">
            {Object.entries(colors).map(([type, color]) => (
              <span key={type}>
                <i style={{ background: color }} />
                {type}
              </span>
            ))}
          </div>
        </Card>
        <Card>
          <div className="card-heading">
            <h3>{t("Chi tiết nút", "Node details")}</h3>
            <Network size={19} />
          </div>
          {selected ? (
            <>
              <span className="badge">{selected.type}</span>
              <h2>{selected.label}</h2>
              <p>{language === "vi" ? selected.text_vi : selected.text_en}</p>
              {selected.url && (
                <a
                  className="text-link"
                  href={selected.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("Xem nguồn", "Open source")} ↗
                </a>
              )}
              <label className="mt">
                {t("Độ sâu duyệt", "Traversal depth")}
                <select
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value))}
                >
                  {[0, 1, 2, 3].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <Button
                className="wide"
                variant="outline"
                onClick={() => {
                  setNode(selected.id);
                  setQuery("");
                }}
              >
                {t("Duyệt từ nút này", "Traverse from this node")}
              </Button>
              <div className="rule">
                <h3>{t("Quan hệ đang hiển thị", "Visible relationships")}</h3>
                {data?.edges
                  .filter(
                    (e) => e.source === selected.id || e.target === selected.id,
                  )
                  .map((e) => (
                    <p key={e.id} className="small">
                      {e.source} → {e.relationship} → {e.target}
                    </p>
                  ))}
              </div>
            </>
          ) : (
            <p className="muted">
              {t(
                "Nhấn vào một nút để xem chi tiết, nguồn và các quan hệ.",
                "Click a node to inspect its details, source and relationships.",
              )}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
