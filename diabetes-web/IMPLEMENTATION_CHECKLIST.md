# Tiến độ triển khai

Cập nhật: 23/12/2026. Phân biệt kiểm chứng local, kiểm tra cấu hình và triển khai cloud.

## 1. Khảo sát tài liệu và dữ liệu

- [x] Đọc toàn bộ yêu cầu người dùng trong Pasted text.txt.
- [x] Giải nén ZIP và đọc README, mã Python/JS, schema, test, metadata và kết quả huấn luyện.
- [x] Trích xuất báo cáo PDF 64 trang; đối chiếu kiến trúc, RL, luật và hợp đồng agent.
- [x] Ưu tiên stack/giới hạn người dùng; không thực thi hướng dẫn Neo4j, train hay Docker trong tài liệu tham khảo.
- [x] CSV: SHA-256 khớp metadata; 100.000 dòng gốc, 96.146 sau loại trùng, không có ô thiếu.
- [x] Ghi nhận khác biệt checkpoint PyTorch trong PDF và MLP NumPy trong ZIP; chỉ hiển thị số liệu artifact thực tế.

## 2. Backend và inference

- [x] FastAPI Python 3.12, Pydantic, validation thiếu/sai/thừa/ngoài miền và giá trị không hữu hạn.
- [x] MLP inference NumPy từ NPZ có sẵn, kiểm tra shape/giá trị hữu hạn; không random initialize hoặc training trong runtime.
- [x] Sáu model Joblib và preprocessor được tái sử dụng; lazy-load/cache; đúng thứ tự 15 đặc trưng; không fit lại.
- [x] Mọi endpoint yêu cầu, Swagger `/api/docs`, OpenAPI `/api/openapi.json`.
- [x] Không database, Neo4j, auth hay lưu lịch sử/hồ sơ; lỗi validation không echo giá trị sức khỏe; API no-store.
- [x] Chặn KNN trên Vercel khi chưa xác nhận quyền; không upload KNN theo mặc định.

## 3. Tri thức, agents và mô phỏng

- [x] Knowledge JSON song ngữ có nguồn CDC/NIDDK; NetworkX graph có bảy loại node và năm loại relationship.
- [x] Tìm node, lọc quan hệ, duyệt theo node/độ sâu; source ID ổn định.
- [x] TF-IDF, chunking, cosine similarity, tối đa ba tài liệu khác nhau, nguồn thật; không kết quả thì không sinh nguồn.
- [x] Gemini tùy chọn qua env, timeout và fallback; kiểm thử nhánh lỗi mô phỏng.
- [x] Rules có ID/condition/result/explanation/evidence; thiếu bối cảnh glucose, A1C/nhãn bất đồng, R03 gần ngưỡng.
- [x] Chín vai trò agent module hóa; Message contract, request ID và trace đo thật.
- [x] RAG/đồ thị lỗi hoặc timeout vẫn giữ prediction; required prediction lỗi trả 503 an toàn.
- [x] Logging chỉ nhận metadata thực thi, không ghi input/câu hỏi/điểm/nhãn sức khỏe.
- [x] Q-learning đúng MDP báo cáo; epsilon-greedy, Q-table, policy offline, reward và evaluation năm chính sách.
- [x] RL API giới hạn 10–3.000 episode; không lưu trạng thái server; tách khỏi quyết định y tế.

## 4. Frontend

- [x] React/Vite/TypeScript, Tailwind, Shadcn-style Button/Radix, Router, TanStack Query, Recharts, React Flow, Lucide.
- [x] Đủ bảy trang; sidebar, responsive, dark mode, tiếng Việt/Anh, loading/error/empty.
- [x] Prediction đủ tám trường, không mặc định xét nghiệm; chọn model/ngưỡng, giải thích, rules, trace và tải JSON.
- [x] Khóa form trong request; xóa kết quả cũ khi đầu vào thay đổi.
- [x] Chat hiển thị TF-IDF/Gemini và nguồn; cuộc trò chuyện chỉ ở bộ nhớ component.
- [x] Graph tương tác/search/relationship/traversal; comparison có confusion matrix và test/validation/tuned controls.
- [x] RL Lab hiển thị mô phỏng thực tế; Architecture giải thích vai trò/giới hạn; API tương đối `/api/...`.

## 5. Bằng chứng kiểm thử

- [x] **53 test backend đạt**: inference 7 model, parity, validation, shape/order, retrieval, graph, rules, timeout/fallback, logging, KNN, RL và API.
- [x] **5 Playwright end-to-end đạt** với FastAPI/Vite thật: dashboard/ngôn ngữ/dark mode; prediction/JSON; chat; graph/comparison/RL/deep links; mobile navigation/no horizontal overflow.
- [x] Xem screenshot desktop/mobile; sửa nhãn biểu đồ dài và animation trước bàn giao.
- [x] Tái tạo **14.432 mẫu test**, inference cả 7 model: metrics/confusion counts khớp metadata; sai khác điểm MLP tối đa khoảng `1.2e-7`. Xem `docs/artifact-verification.json`.
- [x] RL 1.500 episode seed 42 tái lập `[0,1,2]`; evaluation seed 123: reward 2,898; bước 3,504; completion 99,9%.
- [x] Ruff static checks đạt; TS/CSS/JSON định dạng bằng Prettier; frontend production build.
- [x] Root và frontend `vercel.json` hợp lệ theo snapshot JSON schema chính thức.

## 6. Vercel và bàn giao

- [x] Kiểm tra tài liệu Services, template React/FastAPI và Python runtime ngày 23/12/2026.
- [x] Hai service cùng project/domain; `/api/*` tới FastAPI, phần còn lại tới React; SPA reload fallback.
- [x] Python 3.12, lockfile; artifact/knowledge/policy include; không training ML khi build/request.
- [x] Ignore tài liệu/test/dữ liệu kiểm thử/KNN trong deploy; chặn cache, env, KNN chưa xác nhận trong Git.
- [x] Wheel Linux runtime khoảng 263,74 MB + code/artifact khoảng 6,6 MB: đầu vào dự kiến khoảng 270,4 MB; chưa tính overhead build. Xem `docs/runtime-audit.json`.
- [x] Đo latency và memory local; peak working set khoảng 228 MB khi cache cả 7 model. Không coi là đo cloud/load test.
- [x] README có setup, API, source, cách deploy, quyền KNN và giới hạn thực tế.
- [ ] **Chủ dữ liệu xác nhận quyền phân phối đặc trưng train trong KNN trước công khai.** KNN chỉ sẵn sàng local mặc định.
- [ ] **Xác minh Services trên project/tài khoản Vercel, remote build và preview deployment.** Chưa có project/token/kết nối; không xác nhận đã deploy.
- [ ] Kiểm tra bundle thực, cold start, memory, tải đồng thời và smoke tests trên preview trước production.
- [ ] Kiểm thử Gemini thật nếu chọn nhánh tùy chọn; chưa có API key.

Không đánh dấu cloud/quyền dữ liệu hoàn thành chỉ từ kết quả local. Không tuyên bố đã triển khai FAISS hoặc kiểm định lâm sàng.
