# GlucoScope — Diabetes Research Workspace

Ứng dụng React + Vite + TypeScript và FastAPI Python 3.12. Bảy trang: tổng quan, phân tích mô hình, trợ lý tri thức, đồ thị tri thức, so sánh mô hình, RL Lab và kiến trúc hệ thống. Có tiếng Việt/Anh, dark mode và responsive.

**Phạm vi:** phân loại nhãn `diabetes` của bộ dữ liệu nghiên cứu. Điểm mô hình không phải xác suất bệnh đã hiệu chuẩn, không dự báo tương lai và không xác nhận hay loại trừ bệnh. Không dùng làm quyết định y tế.

## Chạy ngay trong workspace hiện tại

Python và thư viện đã được cài trong `.venv` ở thư mục cha của `diabetes-web`. Mở hai terminal từ `diabetes-web`:

```powershell
# Terminal 1
..\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --no-access-log
```

```powershell
# Terminal 2
cd frontend
npm.cmd run dev
```

Mở http://127.0.0.1:5173. Swagger: http://127.0.0.1:8000/api/docs. Frontend luôn gọi `/api/...`; Vite proxy tới FastAPI trong local. Không cần API key, tài khoản, database hoặc dịch vụ bên ngoài.

## Cài đặt trên máy khác

Cần Python 3.12 và Node.js 22.12+ (hoặc Node 24 LTS).

```powershell
cd diabetes-web
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --port 8000 --no-access-log
```

Terminal khác:

```powershell
cd diabetes-web\frontend
npm.cmd ci
npm.cmd run dev
```

macOS/Linux: dùng `python3.12 -m venv .venv`, `.venv/bin/python` và `npm` tương ứng. Không cần chạy script huấn luyện. Có `backend/uv.lock` và `frontend/package-lock.json` để tái lập dependency.

## Mô hình và nguồn dữ liệu

- Tái sử dụng artifact trong ZIP do người dùng cung cấp; `preprocessor.joblib` thực hiện StandardScaler cho 6 trường số và One-Hot cho 2 danh mục, đúng thứ tự 15 đặc trưng trong metadata.
- MLP chính: **15 → 64 → 32 → 16 → 1**, ReLU và sigmoid; NumPy float32 đọc trực tiếp `mlp_weights.npz`. Adapter runtime chỉ có inference, không khởi tạo trọng số ngẫu nhiên và không có training code.
- Sáu mô hình đối chứng: Logistic Regression, KNN, Decision Tree, Random Forest, Gaussian NB, HistGradientBoostingClassifier.
- Model và preprocessor được lazy-load, cache trong bộ nhớ. Không nhận đường dẫn artifact từ request. Joblib chỉ được đọc từ thư mục artifact đã bàn giao; không thay bằng pickle không rõ nguồn.
- Báo cáo PDF dùng checkpoint PyTorch khác. ZIP là bộ mô hình huấn luyện riêng theo kiến trúc báo cáo; **mọi số liệu giao diện lấy từ metadata ZIP**, không lấy số liệu PyTorch để gán cho NumPy.
- CSV đã đối chiếu SHA-256 `f233fc470e904201f35310d061cb46ca0a6bc7ca5c3e428b769fb4f87f69929b`: 100.000 dòng, 96.146 dòng sau bỏ trùng, 0 ô thiếu. CSV không được đưa vào deployment.
- Đã tái tạo tập test theo nhóm với seed 42, chạy inference cả 7 model trên 14.432 mẫu và đối chiếu điểm/chỉ số với artifact. Bằng chứng: [artifact-verification.json](docs/artifact-verification.json).
- Ở ngưỡng 0,5, MLP có Accuracy 97,1037%, Recall 67,2427%, F1 80,3756%; TN 13.158, FP 1, FN 417, TP 856. Chưa hiệu chuẩn và chưa có kiểm định lâm sàng độc lập.

## Các chức năng

**Phân tích:** phải nhập đủ 8 trường, không tự điền xét nghiệm. Giới hạn nhập theo miền quan sát trong CSV, không phải ngưỡng bình thường y khoa. Cho chọn model/ngưỡng, đọc điểm và nhãn kỹ thuật, xem luật, trace thực tế và tải báo cáo JSON. Kết quả bị xóa khỏi giao diện khi thay đổi đầu vào; form bị khóa trong lúc chạy để tránh kết quả gắn với dữ liệu đã sửa.

**Knowledge Graph:** JSON và NetworkX; bảy loại nút, năm loại quan hệ; API tìm kiếm, lọc quan hệ, duyệt BFS theo nút/độ sâu; React Flow cho kéo, zoom, chọn nút và xem nguồn. ID nguồn ổn định giữa các worker.

**Chat:** sáu ghi chú biên soạn song ngữ có nguồn CDC/NIDDK, chia chunk có phần giao, TF-IDF unigram/bigram và cosine similarity. Chỉ trích nội dung trong kho, tối đa ba kết quả; không có bằng chứng thì báo không tìm thấy. Đây là kho mới dựa trên nguồn được kiểm tra, không giả định đã nhận đủ corpus notebook gốc của báo cáo.

Chọn Gemini tùy chọn trong giao diện và đặt `GEMINI_API_KEY`, `GEMINI_MODEL` ở backend. Không có key hoặc lỗi dịch vụ sẽ giữ TF-IDF. Gemini gọi HTTPS với timeout 8 giây; nhánh này đã kiểm thử fallback bằng lỗi mô phỏng, **chưa kiểm thử API Gemini thật**. FAISS không cần thiết cho kho nhỏ, nên không đưa vào runtime.

**Rules:** gồm Rule ID, condition, result, explanation và evidence source. Kiểm tra A1C tham khảo có điều kiện, tuổi, thiếu bối cảnh nhịn đói, tiền sử chưa rõ, bất đồng A1C/nhãn và điểm gần ngưỡng (R03 từ báo cáo, mục 6.1 trang gốc 33). API từ chối dữ liệu thiếu/ngoài miền; không impute và không diễn giải glucose như xét nghiệm đói khi chưa biết bối cảnh. Đây là giải thích theo luật và mẫu, không phải SHAP hay đóng góp nhân quả của từng đặc trưng.

**Agents:** Validation, Prediction, RuleBased, KnowledgeGraph, RAG, Explanation, Logging, ReinforcementLearning và Coordinator. Message có `request_id`, `agent`, `status`, `duration_ms`, `payload`, `evidence`, `version`. API trả trace có cùng ID và thời gian đo thật; không trả lại hồ sơ chuẩn hóa. RAG không chạy khi không có câu hỏi. RL luôn được bỏ qua trong phân tích hồ sơ.

Coordinator gọi từng agent trong thread với deadline; RAG/đồ thị lỗi vẫn giữ prediction, báo `partial`. Prediction lỗi trả 503. Deadline asyncio không tiêu diệt thread native đang chạy; deadline 60 giây của Function là giới hạn ngoài. Logging chỉ nhận request ID/tên agent/trạng thái/thời lượng; không ghi hồ sơ, câu hỏi, score hoặc nhãn sức khỏe. Không có file log sức khỏe hay lưu trữ lịch sử.

**RL:** môi trường giáo dục đúng mục 6.2–6.5 báo cáo: S/A = {0,1,2}; P thành công 0,85 khi a=s, còn lại 0,20; reward +1/−0,2; tối đa 8 bước; α=0,1; γ=0,9; ε-greedy mặc định 0,15. Policy offline ở `backend/reinforcement_learning/policy.json`. API chỉ mô phỏng Q-learning, giới hạn 10–3.000 episode, không training mô hình phân loại. Seed 42, 1.500 episode tái lập policy [0,1,2]; seed đánh giá 123 cho completion 99,9%/1.000 lượt. Không có thuốc, liều lượng hoặc hành động y tế trong môi trường.

## API

| Method | Endpoint | Chức năng |
|---|---|---|
| GET | `/api/health` | Metadata/artifact presence; không giả định đã inference |
| GET | `/api/models` | Metadata, khả dụng, dataset/split và disclaimer |
| GET | `/api/models/comparison?split=test&mode=default` | Chỉ số và confusion counts; hỗ trợ validation/tuned |
| POST | `/api/predict?model=mlp&threshold_mode=default` | Body gồm 8 trường; trả analysis và trace |
| POST | `/api/agents/analyze` | Body `{features, model, threshold_mode, question, language}` |
| POST | `/api/chat` | Body `{question, language, advanced}` |
| GET | `/api/knowledge/graph?q=&node=&depth=1&relationship=` | Lọc, truy vấn và duyệt đồ thị |
| GET | `/api/knowledge/search?q=HbA1c` | Tìm nút theo nội dung |
| GET | `/api/rl/policy` | Chính sách offline và đánh giá |
| POST | `/api/rl/simulate` | Body `{episodes:1500, seed:42, epsilon:0.15}` |
| GET | `/api/system/status` | Khả dụng cấu hình, cache và vai trò agent |

Swagger/OpenAPI ở `/api/docs` và `/api/openapi.json`, đi qua cùng routing backend trên Vercel. Phản hồi API có `Cache-Control: no-store`; lỗi validation không echo giá trị sức khỏe đầu vào. Không bật CORS rộng vì UI/API cùng origin.

## Kiểm thử

Từ `diabetes-web`, dùng Python môi trường của bạn:

```powershell
..\.venv\Scripts\python.exe -m pytest backend\tests -q
..\.venv\Scripts\python.exe tools\verify_artifacts.py --csv 'C:\Users\Owner\BT\diabetes.csv'
cd frontend
npm.cmd run build
```

Playwright (gọi backend thật, không mock API):

```powershell
cd diabetes-web\frontend
$env:PYTHON_EXECUTABLE=(Resolve-Path '..\..\.venv\Scripts\python.exe').Path
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\..\..\.playwright"
npx.cmd playwright install chromium
npx.cmd playwright test --reporter=line
```

Nếu tạo `.venv` ngay trong `diabetes-web`, đổi đường dẫn Python thành `..\.venv\Scripts\python.exe` từ frontend. Bộ test tự mở/đóng server local. Ảnh giao diện được tạo ở [desktop](docs/dashboard-desktop.png) và [mobile](docs/dashboard-mobile.png).

Kết quả kiểm thử và các giới hạn còn lại trong [IMPLEMENTATION_CHECKLIST.md](IMPLEMENTATION_CHECKLIST.md). Hai cảnh báo local từ TestClient/httpx và cơ chế dò số core trên Windows không ảnh hưởng kết quả inference; không che giấu hoặc đánh đồng chúng với lỗi test.

## Vercel Services — cấu hình đã kiểm tra, chưa deploy

Theo [tài liệu Services](https://vercel.com/docs/services), Services đang Beta trên mọi plan tại thời điểm kiểm tra 23/12/2026. [Configuration reference](https://vercel.com/docs/services/config-reference) xác định `root`, `entrypoint`, framework và function options theo service. JSON ở root đã qua JSON schema chính thức tải từ `https://openapi.vercel.sh/vercel.json`; snapshot schema ở `docs/vercel-schema.json`.

`vercel.json` định nghĩa frontend Vite và backend FastAPI Python; rewrite `/api/(.*)` giữ nguyên prefix vào backend, các route khác tới frontend. `frontend/vercel.json` fallback React Router vào `index.html` và giữ static assets. Artifact/knowledge/policy được include trong backend. Python 3.12 được chỉ định bằng `.python-version` và `pyproject.toml`.

**Chưa có project/token/kết nối Vercel của người dùng trong phiên này. Chưa xác minh Services trên tài khoản, chưa chạy Vercel remote build, chưa có URL deployment.** Kiểm tra schema/tài liệu và build local không thay thế những bước này.

Quy trình deploy khi đã có tài khoản/project:

1. Đặt Root Directory của project là **`diabetes-web`**, nơi chứa `vercel.json` khai báo cả hai service. Không đặt root riêng frontend.
2. Giữ `GEMINI_API_KEY` trống nếu chỉ dùng core. Cấu hình key tùy chọn ở môi trường backend; không dùng biến VITE cho secret. Khi chạy local muốn dùng biến môi trường, export vào shell hoặc dùng trình nạp `.env` của bạn; file `.env` không tự nạp bởi app.
3. Link đúng project bằng Vercel CLI hoặc import repository qua dashboard; xác nhận project chấp nhận Services. Có thể dùng `npx vercel@latest dev -L` để thử Services local mà không đăng nhập theo [hướng dẫn chính thức](https://vercel.com/kb/guide/vercel-services).
4. Tạo preview deployment, kiểm tra build log của cả hai service và thực hiện các endpoint/bài test trên preview. Chỉ xác nhận deploy một project thành công sau khi có bằng chứng thực tế.
5. Kiểm tra reload `/prediction`, assets, `/api/docs`, inference, TF-IDF, graph và RL trên preview trước promotion production.

### KNN và phân phối dữ liệu

KNN giữ đặc trưng tập train trong artifact. Artifact có ở workspace và đã kiểm thử local, nhưng **bị loại khỏi Git và Vercel upload theo mặc định**. Metadata/benchmark KNN vẫn hiển thị; selector KNN bị vô hiệu khi artifact không có hoặc chưa xác nhận quyền trên Vercel. Sáu model khác và mọi chức năng cốt lõi vẫn hoạt động.

Chỉ sau khi xác minh quyền phân phối, bỏ dòng `backend/artifacts/knn.joblib` khỏi `.gitignore`/`.vercelignore`, đưa đúng artifact đã cung cấp vào source deploy và đặt `KNN_REDISTRIBUTION_CONFIRMED=true`. Không chỉ bật env var mà bỏ quên artifact. Không thể xác nhận quyền thay cho chủ sở hữu dữ liệu.

### Dung lượng, bộ nhớ và thời gian

Đã cài riêng wheel Linux CPython 3.12 manylinux_2_28 để đo dependency runtime. Dependency khoảng 263,74 MB, code/artifact không KNN khoảng 6,60 MB: tổng đầu vào chưa nén khoảng **270,34 MB**; frontend build khoảng **1,10 MB**. Đây là phép đo đầu vào, chưa tính bytecode/adapter/runtime của bản build Vercel. Theo [Python runtime](https://vercel.com/docs/functions/runtimes/python), giới hạn tiêu chuẩn hiện tại 500 MB chưa nén; phải kiểm tra bundle thực tế trong remote build.

`docs/runtime-audit.json` ghi latency inference local và peak working set của tiến trình khi cache cả 7 model. Không suy diễn số này thành cold start, tải đồng thời hoặc memory cloud. Thời hạn Function cấu hình 60 giây; simulation bị giới hạn episode; Gemini có timeout 8 giây; không ghi filesystem trong request. Không có PyTorch/TensorFlow/FAISS làm nặng bundle.

Chạy lại `tools/audit_runtime.py` sau thay đổi dependency/artifact. Thư mục `.bundle-audit` dùng đo wheel nằm ngoài project; không được deploy. Bộ test chỉ cần `requirements-dev.txt`, production dùng `requirements.txt`/`uv.lock`.

## Nguồn và nội dung báo cáo

- Báo cáo người dùng: `projectThi_06_04_duynhk.PDF` (64 trang, bản sao local ở `docs/report.pdf`, loại khỏi Git/deploy).
- ZIP người dùng: `diabetes_model_suite.zip`; mã gốc đã đọc và giải nén ở thư mục `reference` cạnh project. Chỉ adapter runtime được sửa; trọng số/preprocessor giữ nguyên.
- [CDC — Diabetes Risk Factors](https://www.cdc.gov/diabetes/risk-factors/index.html)
- [NIDDK — Diabetes Tests & Diagnosis](https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis)
- [NIDDK — The A1C Test & Diabetes](https://www.niddk.nih.gov/health-information/diagnostic-tests/a1c-test)

Yêu cầu người dùng trong tệp văn bản được ưu tiên. Các nhánh Neo4j, Ollama, PyTorch, database/log file và frontend HTML cũ được mô tả trong PDF chỉ là tài liệu tham khảo; ứng dụng mới dùng stack và giới hạn người dùng chỉ định.
