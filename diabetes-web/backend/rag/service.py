import json
import os
from functools import lru_cache
from urllib.request import Request, urlopen

from knowledge_graph.service import documents
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


@lru_cache
def index():
    chunks = []
    for d in documents():
        # Bounded overlapping word chunks; preserve provenance on every chunk.
        text = d["title"] + " " + d["text_vi"] + " " + d["text_en"]
        words = text.split()
        for start in range(0, len(words), 100):
            chunks.append(
                {**d, "chunk": " ".join(words[max(0, start - 20) : start + 120])}
            )
    vec = TfidfVectorizer(
        strip_accents="unicode", ngram_range=(1, 2), sublinear_tf=True
    )
    matrix = vec.fit_transform([d["chunk"] for d in chunks])
    return chunks, vec, matrix


def answer(question, language="vi", advanced=False):
    chunks, vec, matrix = index()
    similarities = cosine_similarity(vec.transform([question]), matrix)[0]
    hits = []
    seen = set()
    for i in similarities.argsort()[::-1]:
        if similarities[i] > 0.035 and chunks[i]["id"] not in seen:
            hits.append({**chunks[i], "similarity": float(similarities[i])})
            seen.add(chunks[i]["id"])
        if len(hits) == 3:
            break
    fallback = (
        "Không tìm thấy nội dung phù hợp trong kho tri thức."
        if language == "vi"
        else "No relevant information found in this knowledge base."
    )
    text = "\n\n".join(d["text_" + language] for d in hits) or fallback
    mode = "tfidf"
    if advanced and hits and os.getenv("GEMINI_API_KEY"):
        try:
            model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            body = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": f"Answer in {language}, using ONLY the following references. Do not diagnose or prescribe. If unsupported say so. Cite reference titles.\n"
                                + json.dumps(hits, ensure_ascii=False)
                                + "\nQuestion: "
                                + question
                            }
                        ]
                    }
                ]
            }
            req = Request(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                data=json.dumps(body).encode(),
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": os.environ["GEMINI_API_KEY"],
                },
            )
            with urlopen(req, timeout=8) as response:
                result = json.load(response)
            generated = result["candidates"][0]["content"]["parts"][0]["text"]
            if not isinstance(generated, str) or not generated.strip():
                raise ValueError("Empty generation")
            text = generated
            mode = "gemini"
        except Exception:  # noqa: BLE001 - optional generation must always fall back to retrieved text
            mode = "tfidf_fallback"
    return {
        "answer": text,
        "mode": mode,
        "references": [
            {
                "id": h["id"],
                "title": h["source"],
                "url": h["url"],
                "similarity": h["similarity"],
            }
            for h in hits
        ],
    }
