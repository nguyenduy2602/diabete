import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Send, BookOpen, Sparkles, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { useLanguage } from "../hooks/useLanguage";
import { Card, ErrorBox, Intro, References } from "../components/shared";
import { Button } from "../components/ui/button";
import type { KnowledgeAnswer } from "../types";
export default function Chat() {
  const { t, language } = useLanguage();
  const [question, setQuestion] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [messages, setMessages] = useState<
    { question: string; response: KnowledgeAnswer }[]
  >([]);
  const chat = useMutation({
    mutationFn: (q: string) =>
      api<KnowledgeAnswer>("/chat", { question: q, language, advanced }),
    onSuccess: (response, q) => {
      setMessages((m) => [...m, { question: q, response }]);
      setQuestion("");
    },
  });
  return (
    <>
      <Intro
        eyebrow="EVIDENCE-BASED KNOWLEDGE"
        title={t(
          "Một cuộc trò chuyện có nguồn.",
          "A conversation with sources.",
        )}
        description={t(
          "Tra cứu kho tri thức CDC và NIDDK. Mặc định dùng TF-IDF và trích xuất văn bản, không giả lập LLM.",
          "Search the CDC and NIDDK knowledge base. Default mode uses TF-IDF and text extraction, not a simulated LLM.",
        )}
      />
      <Card className="chat-card">
        <div className="card-heading">
          <div className="inline">
            <span className="feature-icon">
              <BookOpen size={22} />
            </span>
            <div>
              <h3>{t("Trợ lý tri thức", "Knowledge assistant")}</h3>
              <p>
                {t(
                  "Không lưu cuộc trò chuyện khi rời trang",
                  "Conversation is discarded when you leave this page",
                )}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={() => setMessages([])}
            disabled={chat.isPending}
          >
            <Trash2 size={16} />
            {t("Xóa", "Clear")}
          </Button>
        </div>
        <div className="chat-messages" aria-live="polite">
          {!messages.length && (
            <div className="empty">
              <Sparkles size={36} className="teal" />
              <h2>
                {t(
                  "Bạn muốn tìm hiểu điều gì?",
                  "What would you like to understand?",
                )}
              </h2>
              <p>
                {t(
                  "Tìm hiểu về xét nghiệm, yếu tố nguy cơ và phòng ngừa.",
                  "Learn about tests, risk factors and prevention.",
                )}
              </p>
              <div className="suggestions">
                {[
                  t("HbA1c phản ánh điều gì?", "What does A1C measure?"),
                  t(
                    "Những yếu tố nguy cơ tiểu đường típ 2?",
                    "What are type 2 diabetes risk factors?",
                  ),
                  t(
                    "Phòng ngừa tiểu đường như thế nào?",
                    "How can type 2 diabetes be prevented?",
                  ),
                ].map((q) => (
                  <button key={q} onClick={() => setQuestion(q)}>
                    {q} ↗
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div className="chat-pair" key={i}>
              <div className="user-message">{m.question}</div>
              <div className="assistant-message">
                <span className="badge">KNOWLEDGE ASSISTANT</span>
                <p className="pre-wrap">{m.response.answer}</p>
                <References answer={m.response} />
              </div>
            </div>
          ))}
          {chat.isPending && (
            <p role="status">
              {t("Đang truy xuất tài liệu…", "Retrieving documents…")}
            </p>
          )}
        </div>
        <ErrorBox error={chat.error} />
        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) chat.mutate(question);
          }}
        >
          <label className="sr-only" htmlFor="question">
            {t("Câu hỏi", "Question")}
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={2}
            maxLength={1000}
            required
            placeholder={t(
              "Đặt câu hỏi về kiến thức tiểu đường…",
              "Ask a question about diabetes knowledge…",
            )}
          />
          <Button
            disabled={chat.isPending || !question.trim()}
            type="submit"
            aria-label={t("Gửi câu hỏi", "Send question")}
          >
            <Send size={19} />
          </Button>
        </form>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={advanced}
            onChange={(e) => setAdvanced(e.target.checked)}
          />
          {t(
            "Thử Gemini nếu máy chủ đã cấu hình; tự fallback TF-IDF khi lỗi.",
            "Try Gemini if configured on the server; automatically fall back to TF-IDF on errors.",
          )}
        </label>
        <p className="small muted">
          {t(
            "Không nhập thông tin nhận dạng hoặc hồ sơ sức khỏe. Chatbot không đưa phác đồ điều trị cá nhân.",
            "Do not enter identifying information or health profiles. This assistant does not provide personalized treatment plans.",
          )}
        </p>
      </Card>
    </>
  );
}
