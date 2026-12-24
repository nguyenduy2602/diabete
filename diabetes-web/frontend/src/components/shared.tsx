import type { ReactNode } from "react";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import type { KnowledgeAnswer } from "../types";
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"card " + className}>{children}</section>;
}
export function ErrorBox({ error }: { error: Error | null }) {
  return error ? (
    <div role="alert" className="error">
      <AlertCircle size={18} />
      {error.message}
    </div>
  ) : null;
}
export function Loading() {
  const { t } = useLanguage();
  return (
    <div role="status" className="empty">
      <LoaderCircle className="spin" />
      {t("Đang tải dữ liệu thực tế…", "Loading real data…")}
    </div>
  );
}
export function Intro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="intro">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
export function References({ answer }: { answer: KnowledgeAnswer }) {
  const { t } = useLanguage();
  return (
    <div className="references">
      <span className="badge">
        {answer.mode === "gemini"
          ? "Gemini + retrieval"
          : t(
              "Truy xuất TF-IDF · không phải LLM",
              "TF-IDF retrieval · not an LLM",
            )}
      </span>
      {answer.references.map((r, i) => (
        <a key={r.id + i} href={r.url} target="_blank" rel="noreferrer">
          [{i + 1}] {r.title} ↗ <small>cosine {r.similarity.toFixed(3)}</small>
        </a>
      ))}
    </div>
  );
}
