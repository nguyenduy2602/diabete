import json
from functools import lru_cache
from pathlib import Path

import networkx as nx


@lru_cache
def documents():
    return json.loads(
        (Path(__file__).resolve().parents[1] / "knowledge/knowledge.json").read_text(
            encoding="utf-8"
        )
    )


@lru_cache
def graph():
    g = nx.DiGraph()
    g.add_node("diabetes", label="Diabetes / Tiểu đường", type="Disease")
    for d in documents():
        g.add_node(
            d["id"],
            label=d["title"],
            type=d["type"],
            **{k: v for k, v in d.items() if k not in ("id", "type")},
        )
        rel = {
            "Test": "SCREENED_BY",
            "Symptom": "HAS_SYMPTOM",
            "RiskFactor": "HAS_RISK_FACTOR",
            "Evidence": "SUPPORTED_BY",
        }.get(d["type"], "RELATED_TO")
        g.add_edge("diabetes", d["id"], relationship=rel)
        # Source IDs must be stable across workers and cold starts.
        import hashlib

        source = "source_" + hashlib.sha256(d["url"].encode()).hexdigest()[:10]
        g.add_node(source, label=d["source"], type="Source", url=d["url"])
        g.add_edge(d["id"], source, relationship="SUPPORTED_BY")
    return g


def query_graph(query="", node=None, depth=1, relationship=None):
    g = graph()
    ids = set(g)
    if query:
        ids = {
            n
            for n, d in g.nodes(data=True)
            if query.casefold() in json.dumps(d, ensure_ascii=False).casefold()
        }
    if node:
        ids = (
            set(
                nx.single_source_shortest_path_length(
                    g.to_undirected(), node, cutoff=depth
                )
            )
            if node in g
            else set()
        )
    return {
        "nodes": [{"id": n, **g.nodes[n]} for n in g if n in ids],
        "edges": [
            {"id": f"{a}-{b}", "source": a, "target": b, **d}
            for a, b, d in g.edges(data=True)
            if a in ids
            and b in ids
            and (not relationship or d["relationship"] == relationship)
        ],
    }
