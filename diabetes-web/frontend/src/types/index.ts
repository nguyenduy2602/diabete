export interface Metric {
  threshold: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}
export interface Model {
  file: string;
  implementation: string;
  default_threshold: number;
  validation_f1_threshold: number;
  available: boolean;
  test_default: Metric;
  test_tuned: Metric;
  validation_default: Metric;
  validation_tuned: Metric;
}
export interface Metadata {
  primary_model: string;
  models: Record<string, Model>;
  dataset: {
    raw_rows: number;
    clean_rows: number;
    duplicates_removed: number;
    splits: Record<
      string,
      { total: number; negative: number; positive: number }
    >;
  };
  disclaimer: string;
  transformed_features: string[];
}
export interface Status {
  status: string;
  retrieval: string;
  gemini_configured: boolean;
  cached_models: number;
  agents: { name: string; role: string; status: string }[];
}
export interface KnowledgeAnswer {
  answer: string;
  mode: string;
  references: { id: string; title: string; url: string; similarity: number }[];
}
export interface GraphData {
  nodes: {
    id: string;
    label: string;
    type: string;
    url?: string;
    text_vi?: string;
    text_en?: string;
  }[];
  edges: { id: string; source: string; target: string; relationship: string }[];
}
export interface Analysis {
  request_id: string;
  status: string;
  prediction: {
    model: string;
    model_score: number;
    threshold: number;
    predicted_class: number;
    label: string;
    disclaimer: string;
  };
  rules: {
    rule_id: string;
    condition: string;
    result: string;
    explanation: string;
    evidence_source: string;
  }[];
  explanation: string;
  trace: { agent: string; status: string; duration_ms: number }[];
  knowledge: KnowledgeAnswer | null;
  latency_ms: number;
}
export interface RLResult {
  episodes: number;
  seed: number;
  q_table: number[][];
  policy: number[];
  rewards: { episode: number; reward: number; epsilon: number }[];
  evaluation: Record<
    string,
    {
      mean_reward: number;
      mean_steps: number;
      completion_rate: number;
      episodes: number;
    }
  >;
  spec: { epsilon: number };
}
