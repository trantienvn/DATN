# Kiểm chứng mã nguồn và đối chiếu báo cáo

Ngày kiểm chứng: 21/12/2026. Commit: `2c5c8a4` (nhánh `develop`) **cộng các thay đổi chưa commit** bổ sung phần còn thiếu của tuần 1 đến tuần 6. Mục ghi "đã sửa" là kết quả sau thay đổi; mục 2.1 và 2.2 chạy trên `2c5c8a4`, chưa chạy lại. Không sửa `.tex`.

## 1. Tóm tắt

1. Mã build, lint và typecheck sạch. Trên PostgreSQL 16 chạy bằng Docker: migration trên DB trống, seed và **56/56 test đạt**. CI thành công với `2c5c8a4`; các thay đổi chưa commit chưa qua CI. Bộ Docker production build và chạy được trên máy cục bộ (mục 2.1).
2. Backend có đủ 15 bảng, 41 API và 5 tool, vượt chuẩn đề cương (12 bảng, 20 API, 5 tool).
3. Giao diện đã có màn quản lý tài khoản, đề thi và giao đề thủ công, điểm từng sinh viên, biểu đồ phân bố. **Còn thiếu** màn đổi mật khẩu.
4. Agent dừng đúng ở `PENDING_CONFIRM` và không có đường nào tự xác nhận.
5. Chưa có số liệu đánh giá Agent: `pnpm agent:eval` chỉ in danh sách 3 case, không chạy gì.

**Rủi ro lớn nhất trước 21/01/2027** (R2, R3, R4 đã xử lý):

| # | Rủi ro | PI bị ảnh hưởng |
|---|---|---|
| R1 | Chưa có trình chạy 20 câu đánh giá, nên các bảng kết quả Agent ở Chương 4 chưa có nguồn số liệu | 4.1 |
| ~~R2~~ | Đã sửa: `search_question_bank` nhận câu không gắn chương; form câu hỏi cho chọn chương | 3.2, 3.4 |
| ~~R3~~ | Đã sửa: có màn quản lý tài khoản và màn đề thi, giao đề không cần Agent | 3.1 |
| ~~R4~~ | Đã sửa: nhật ký tool được lưu ngay sau từng lần gọi | 3.2 |
| R5 | Bộ production mới chạy được trên máy cục bộ với chứng chỉ tự ký, chưa có bằng chứng trên VPS có tên miền; thiếu hướng dẫn cho quản trị viên | 4.2 |

## 2. Kết quả chạy kiểm tra (B1)

Máy kiểm chứng: Windows 11, Node 22.23.4, pnpm 9.15.0. Docker 29.8.2, Compose 5.5.1 (chạy lại các phần cần Docker sau khi cài WSL). Các lệnh ghi DB chạy trên container PostgreSQL 16 tạm ở cổng 55432, không chạm DB trong `.env`; container này đã được xóa.

| Lệnh | Mã thoát | Thời gian | Kết quả |
|---|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | 6 s | Đạt, lockfile khớp |
| `prisma validate --schema database/schema.prisma` | 0 | 1 s | Đạt |
| `pnpm lint` (ESLint cho API, `tsc --noEmit` cho cả 3 gói) | 0 | 10 s | Đạt |
| `pnpm build` (validation, api, web) | 0 | 9 s | Đạt; 1 cảnh báo CSS vượt ngân sách 722 byte |
| `pnpm db:migrate` trên DB trống | 0 | 2 s | Đạt, tạo đủ 15 bảng; `prisma migrate diff` không thấy lệch với `schema.prisma` |
| `pnpm db:seed`, chạy 2 lần | 0 | 1 s mỗi lần | Đạt, chạy lại không lỗi |
| `pnpm db:seed:demo --confirm-demo`, chạy 2 lần | 0 | 1 s mỗi lần | Đạt, chạy lại không lỗi |
| `pnpm test` (có DB) | 0 | 10 s | **56/56 test đạt, 14/14 file** (trước khi sửa: 51/51, 13 file) |
| `pnpm agent:eval` | 0 | 1 s | Chỉ in kế hoạch 3 case, không đánh giá |
| Khởi động app trong tiến trình thử, gọi `/health` | – | – | HTTP 200 |
| Gọi `/agent/sessions` không token / token sinh viên | – | – | 401 / 403, đúng |
| CI trên GitHub cho `2c5c8a4` | – | – | Đạt (lần chạy `48916124793`, 12/12/2026) |
| Đăng nhập bằng tài khoản seed (`admin`, `teacher`, `student1`) | – | – | Đạt, trả đúng vai trò ADMIN, TEACHER, STUDENT |
| `latexmk -pdf main.tex` (xuất ra thư mục tạm) | 0 | – | Đạt, 38 trang, không thiếu trích dẫn |

Trạng thái CI lấy từ API công khai của GitHub; log chi tiết cần đăng nhập nên chưa đọc được.

**Lưu ý cho máy của bạn:** container `aoe-postgres` đang chạy nhưng DB `aoe_dev` còn trống, chưa có bảng nào. Trước khi chạy `pnpm dev` cần:

```powershell
pnpm db:migrate; pnpm db:seed
```

Test ghi dữ liệu vào DB đang cấu hình, nên chỉ chạy với DB phát triển.

### 2.1 Chạy thử bộ production bằng Docker

Chạy từ bản xuất sạch của `2c5c8a4`, dưới tên project riêng, secret sinh ngẫu nhiên, chứng chỉ tự ký cho `localhost`, cổng 18080 và 18443. **LLM là máy chủ giả lập**, không gửi dữ liệu ra ngoài. Đã xóa toàn bộ container, volume và ảnh sau khi thử.

| Kiểm tra | Kết quả |
|---|---|
| `docker compose config`, `build` | Đạt, build 160 s. Ảnh API 926 MB, ảnh web 102 MB |
| `up -d --wait` | Đạt, 17 s; `db`, `api` healthy; migration tự chạy khi API khởi động |
| `nginx -t`; HTTP chuyển sang HTTPS; HSTS, CSP | Đạt (308; có đủ header) |
| Cổng API và DB | Compose không mở ra máy chủ, chỉ Nginx có cổng |
| Khởi động với secret yếu | Đạt: API từ chối chạy, mã thoát 1 |
| `scripts/smoke.sh` | Đạt: đăng nhập, tạo lớp, SSE 30 mẩu chữ tới dần. Thời gian phản hồi không dùng cho báo cáo vì LLM là giả lập |
| `backup.sh`, `restore.sh` | Đạt: số dòng của câu hỏi, bài nộp, câu trả lời khớp sau phục hồi; từ chối ghi đè DB không rỗng |
| `down` rồi `up` | Đạt: dữ liệu và tệp tải lên còn nguyên |
| `/api/docs` | Truy cập công khai được ở production; cân nhắc tắt |

**Chưa thử:** cấp chứng chỉ Let's Encrypt, tên miền thật, `deploy.sh` trên Linux, LLM thật.

### 2.2 Luồng nghiệp vụ đầu-cuối qua HTTPS

Script tạm gọi API trên bộ production ở trên: **21/21 kiểm tra đạt**. Đây là kiểm tra thủ công một lần, **không phải test có trong repo**, nên không cộng vào con số 56.

- Đề chưa xác nhận không giao được (409); bài giao chưa xác nhận thì sinh viên không vào được (409).
- Đề phát cho sinh viên không chứa đáp án; hạn nộp đúng 5 phút; vào lại giữ đáp án đã lưu và giữ nguyên hạn nộp.
- Sinh viên khác không đọc hay ghi được bài (404); nộp được 7/10 điểm đúng như dự tính; nộp lại không đổi; tự lưu sau khi nộp bị chặn (409).
- Tác vụ nền tự chốt và chấm bài quá hạn (hạn nộp được chỉnh lùi trong DB thử).
- Đáp án ẩn tới khi bài giao đóng, sau đó xem được; thống kê đúng (trung bình 5, thấp nhất 3, cao nhất 7).
- Agent gọi tool trên lớp không sở hữu thì nhận `DENIED` và có ghi nhật ký; tạo đề dừng ở `PENDING_CONFIRM`.

Bốn lỗi đã **tái hiện trên DB thật**. Ba lỗi đã sửa và có test: mất nhật ký tool khi LLM lỗi (BR-07), sinh sai số lượng và loại câu hỏi, tài khoản bị khóa vẫn dùng được token cũ. Còn lại: tên tệp tiếng Việt bị hỏng.

### 2.3 Thử các màn hình mới trên trình duyệt

Script tạm điều khiển Chrome trên bản web production build và API thật: **21/21 kiểm tra đạt**, không có lỗi JavaScript. Đây cũng là kiểm tra thủ công một lần, không phải test trong repo.

- Giảng viên: tạo câu hỏi có chương; tạo, sửa, xem trước và xác nhận đề; khung giờ sai bị chặn; giao đề và xác nhận bản giao; xem kết quả, biểu đồ, điểm từng sinh viên.
- Sinh viên không thấy bản giao khi chưa được xác nhận.
- Quản trị viên: tạo tài khoản; khóa có hiệu lực ngay với token đang dùng (401); mở khóa; đổi vai trò; email trùng bị báo lỗi; không tự khóa được mình.

**CI không kiểm tra:** test giao diện (repo không có file `*.spec.ts` nào), ESLint cho `apps/web` (chỉ typecheck), build ảnh Docker và `docker-compose.prod.yml` (đã thử tay, mục 2.1), `seed-demo.mjs`, `agent:eval`, độ bao phủ test, định dạng Prettier.

## 3. Đối chiếu yêu cầu (B2)

### 3.1 Dữ liệu và kiến trúc

| Mục | Kết quả | Bằng chứng | Ghi chú |
|---|---|---|---|
| 15 bảng, 10 enum | Đạt | `database/schema.prisma`; migration có 15 lệnh `CREATE TABLE` | Tên và giá trị enum khớp thiết kế |
| Ràng buộc duy nhất | Đạt | `schema.prisma`: `joinCode`, `@@unique` ở Enrollment, ExamQuestion, Submission | Khớp báo cáo |
| Trạng thái `CLOSED`, `SUBMITTED` | Một phần | `assignments.service.ts:69-71`, `submissions.repository.ts:92` | Không có đường API nào ghi hai giá trị này. `CLOSED` được suy ra khi đọc; bài nộp chuyển thẳng sang `GRADED` |
| Liên kết câu hỏi AI với tài liệu nguồn | Đạt (đã sửa) | `questions.service.ts:17`; test trong `agent-persistence.test.ts` | Chỉ nhận tài liệu cùng lớp; API công khai không nhận trường này |
| Chỉ repository gọi Prisma | **Một phần** | Ngoài repository: `ai-agent/agent.routes.ts`, `ai-agent/context-snapshot.ts`, `ai-agent/real-services.ts`, `ai-agent/logs/prisma-tool-call-logger.ts`, `modules/results/results.service.ts` | 5 file |
| Tool chỉ gọi service | **Một phần** | `real-services.ts` | Tìm câu hỏi và đọc tài liệu gọi thẳng Prisma; các tool ghi đi qua service |
| `packages/` | Một phần | Chỉ có `packages/validation` | Không có `shared-types`, `api-contracts` như thiết kế |

### 3.2 API-01 đến API-41

Đếm trên router thật: **41 route**, khớp danh sách API tuần 2. Route `/health` và `/api/docs` không tính. Mọi route trừ đăng nhập đều qua `authenticate`; các route có giới hạn vai trò dùng `requireRole`.

| API | Nhóm | Quyền | Zod | Test HTTP có kiểm tra chức năng |
|---|---|---|---|---|
| 01–04 | Xác thực | Đạt | Đạt | Có: 01, 03. Chưa có: 02 đăng xuất, 04 đổi mật khẩu |
| 05–07 | Người dùng | ADMIN | Một phần: 05 không kiểm tra query, không lọc theo vai trò như đặc tả | Đủ 3 (đã thêm 07) |
| 08–14 | Lớp, chương | Đạt | Đạt | Đủ 7 |
| 15–16 | Tài liệu | TEACHER | Đạt | Chỉ thử 401 cho 16 |
| 17–22 | Câu hỏi | TEACHER | Đạt | Chỉ thử 401 cho 17, 18 |
| 23–27 | Đề | TEACHER | Đạt | Có 4/5; chưa có 24 danh sách đề |
| 28–30 | Giao đề | Đạt | Đạt | Đủ 3 |
| 31–34 | Làm bài | Đạt | Đạt | **Không có** |
| 35–36 | Kết quả | TEACHER | Một phần: `page`, `limit` ép kiểu tay | **Không có** |
| 37–41 | Agent | TEACHER; 41 thêm ADMIN | Body có Zod; query phân tích tay | Có: tạo phiên, gửi tin nhắn (đã thêm). Chưa có: 3 API còn lại |

Tổng: 21/41 API có test chức năng, 3 API chỉ thử 401, 17 API không có test HTTP. Nhóm 31–36 đã chạy thử thủ công đạt (mục 2.2, 2.3) nhưng vẫn cần test trong repo. Swagger mô tả 36/41, **thiếu cả 5 API Agent**.

### 3.3 Quy tắc nghiệp vụ

| Mã | Kết quả | Nơi thực thi | Test |
|---|---|---|---|
| BR-01 | Đạt | `exams.service.ts:41-44`, kiểm tra lại khi xác nhận ở dòng 37; `assignments.service.ts:18` | `exams-assignments.test.ts` |
| BR-02 | Đạt ở máy chủ | `assignments.service.ts:25,29-34`; `create_exam` ghi `PENDING_CONFIRM` | `exams-assignments.test.ts`, `ai-agent-tools.test.ts` |
| BR-03 | Đạt | `questions.service.ts:12` ép `DRAFT` khi nguồn là AI | Chỉ có test với dịch vụ giả |
| BR-04 | Đạt | `execute-tool.ts:16-19`; `userId` lấy từ JWT ở `agent.routes.ts:142`; schema tool dùng `.strict()` nên không nhận `userId` từ LLM | `ai-agent.test.ts`, `ai-agent-tools.test.ts` |
| BR-05 | Đạt với dữ liệu hệ thống tự gửi | `context-snapshot.ts` chỉ chọn id và tên; kết quả lớp lọc qua `results.schema.ts` | Có, với dữ liệu giả. Không lọc tên sinh viên nằm trong tài liệu hoặc do giảng viên tự gõ |
| BR-06 | Đạt | Danh sách cố định 5 tool ở `guardrails.ts`; không có tool xóa, công bố hay xác nhận | Test quét mã thư mục `tools` |
| BR-07 | Đạt (đã sửa) | `agent-loop.ts:101` chờ `PrismaToolCallLogger` ghi DB ngay sau từng lần gọi tool | `agent-persistence.test.ts`, gồm trường hợp LLM lỗi giữa chừng |

Các điểm kiểm tra riêng:

- **(a) Agent không xác nhận được:** Đạt. Tìm `confirm` trong `ai-agent/` chỉ ra tên sự kiện.
- **(d) `ToolCallLog`:** Đạt (đã sửa). Lần gọi thành công, lỗi và bị từ chối đều được ghi ngay, trong cùng transaction với tin nhắn TOOL. LLM lỗi hoặc người dùng bấm Dừng ở vòng sau không làm mất nhật ký của tool đã chạy xong. Trước khi sửa, nhật ký chỉ được lưu khi cả lượt kết thúc bình thường.
- **(e) Luật đáp án dùng chung:** Một phần. `validateQuestionOptions` trong `packages/validation` dùng cho API và Agent, nhưng `questions.service.ts:84-90` có một bản chép lại cho bước duyệt.

### 3.4 Agent

| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Vòng lặp, tối đa 6 vòng tool, ≤ 20 tin gần nhất | Đạt | `agent-loop.ts:59`, `guardrails.ts:11`, `agent.routes.ts:206` |
| Sửa tham số tối đa 2 lần | **Một phần** | `agent-loop.ts:124` dừng ở lần sai **thứ hai**, tức LLM chỉ được sửa 1 lần. `ai-agent.test.ts:85` xác nhận hành vi này |
| `generate_questions` thử lại ≤ 2 lần | Đạt | `agent-tools.ts:23` (3 lượt gọi); có test |
| `generate_questions` đúng số lượng và loại | Đạt (đã sửa) | `agent-tools.ts:112`: sai số lượng hoặc loại thì yêu cầu LLM sinh lại, hết lượt thì báo lỗi và không lưu; có test |
| `search_question_bank` | Đạt (đã sửa) | `question-bank.schema.ts` cho phép `chapter` rỗng; test chạy trên DB thật |
| 6 sự kiện SSE | Đạt | `agent.routes.ts:252-310`; chạy thử qua Nginx nhận đủ cả 6 loại |
| Chống chèn lệnh qua tài liệu | Đạt mức cơ bản | `agent-tools.ts:87,92-94`. Nội dung chứa `</document_data>` không được xử lý; không có test riêng |
| System prompt | **Cũ** | `system-prompt.ts:4` ghi "hai công cụ" dù có 5; không nhắc tới nháp và xác nhận |
| Ngày giờ hiện tại | **Thiếu** | Prompt và ngữ cảnh không có thời gian hay múi giờ, nên "8h sáng thứ Hai tuần sau" phải do LLM đoán. Ảnh hưởng trực tiếp T06 |
| Đề đã xác nhận trong ngữ cảnh | **Thiếu** | `context-snapshot.ts` chỉ có lớp, chương, tài liệu. Ở phiên mới, Agent không biết `examId` để giao đề cũ |
| Thời gian chờ LLM | Thiếu | Không đặt giới hạn ở `vercel-llm-client.ts`; NFR-04 yêu cầu dưới 30 giây |

### 3.5 Giao diện

| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Khung chat, dòng thời gian tool, nút Dừng, nhật ký | Đạt (đọc mã) | `ai-assistant.component.html` |
| Thẻ xác nhận | **Một phần** | Dòng 80-105 chỉ có mã và số câu; không có tên đề, nội dung câu, lớp hay giờ mở và đóng |
| Thẻ xác nhận sau khi tải lại trang | **Một phần** | Thẻ trong chat vẫn mất khi đổi phiên hoặc tải lại, nhưng đề và bản giao đang chờ nay xác nhận được ở tab **Đề thi và giao đề** |
| Sinh viên làm bài | Đạt (đọc mã) | `assignments.component.ts`: đếm ngược theo giờ máy chủ, tự lưu, tự nộp |
| Kết quả của sinh viên | Đạt (đọc mã) | `assignments.component.html:20-34` |
| Quản trị viên | Đạt (đã sửa) | `/admin/users`, `features/users/users.component.ts` |
| Đề thi và giao đề thủ công | Đạt (đã sửa) | `features/classrooms/class-exams.component.ts` |
| Điểm từng sinh viên cho giảng viên | Đạt (đã sửa) | `features/classrooms/class-results.component.ts` |
| Biểu đồ phân bố điểm | Đạt (đã sửa) | `features/classrooms/class-results.component.ts` |
| Đổi mật khẩu | **Không đạt** | Frontend không gọi `/auth/password` |
| Chọn chương khi tạo câu hỏi | Đạt (đã sửa) | `classrooms.component.html`, `classrooms.component.ts` |
| Trang tổng quan | Cần dọn | Ngày ghi cứng "THỨ HAI, 07 THÁNG 12, 2026"; ba thẻ vẫn ghi "SẮP RA MẮT" dù một số màn đã có |

### 3.6 Triển khai và bảo mật

| Mục | Kết quả | Bằng chứng |
|---|---|---|
| Compose production, Nginx HTTPS, tắt buffer SSE, proxy `/api` | Đạt trên máy cục bộ | `docker-compose.prod.yml`, `proxy.conf.template`; kết quả chạy ở mục 2.1 |
| Chạy thật trên VPS | **Không kiểm chứng được** | `docs/decisions.md` ghi chưa có VPS hay tên miền để thử |
| `.env.example` | Đạt | Có mọi biến mà `config/env.ts` cần khai báo. `.env` cục bộ thiếu 7 biến: 5 biến có giá trị mặc định, `DOMAIN` và `POSTGRES_PASSWORD` chỉ dùng cho production |
| README | Đạt | Có các bước chạy cục bộ và liên kết tài liệu triển khai |
| Dữ liệu demo | Đạt | Đã chạy `seed-demo.mjs` 2 lần, kể cả trong container production: 1 lớp, 10 sinh viên, 50 câu, 1 đề, 10 bài đã chấm |
| Hướng dẫn 3 vai trò | **Một phần** | Có giảng viên và sinh viên kèm ảnh; **thiếu quản trị viên** |
| Mật khẩu băm, JWT hết hạn | Đạt | argon2id ở `lib/password.ts`; mặc định 8 giờ |
| Khóa tài khoản | Đạt (đã sửa) | `authenticate.ts:22` đọc lại trạng thái và vai trò ở mỗi request; có test |
| Tệp tải lên | Đạt, có lỗi hiển thị | Giới hạn loại, kích thước, chữ ký tệp ở `documents.service.ts:57-63`. Chạy thử: "Tài liệu chương 1.txt" được lưu thành chuỗi lỗi "TÃ i liá»‡u…" |
| Lộ secret trong git | Không thấy | Quét toàn lịch sử theo mẫu khóa phổ biến: 0 kết quả; chỉ có `.env.example` được commit |

## 4. Đánh giá Agent (B3)

**Chưa có kết quả đánh giá nào.** Không điền số vào Chương 4 cho tới khi chạy thật.

- `tests/agent-evaluation/cases.json` có 3 case mẫu. Bộ 20 case đúng thiết kế nằm ở `DA/agent-eval-cases.json` (6 + 4 + 3 + 4 + 3), nhưng thư mục `DA` bị git bỏ qua nên chưa có trong repo.
- `run-eval.ts` không gọi Agent. Khi có khóa, nó in "3/3 cases loaded", **đây không phải là kết quả đạt**.
- Chưa chạy với LLM thật vì chưa có trình chạy để dùng khóa. Khi viết xong, cần bạn đồng ý trước khi chạy vì tốn phí.
- Kiểm thử Agent với LLM giả: tất cả đạt, trong đó `agent-persistence.test.ts` dùng DB thật.

## 5. Sai lệch giữa báo cáo và mã (B4)

Đường dẫn tính từ `DA/report/chuong/`. Bản vá tương ứng nằm ở `docs/BAN_VA_BAO_CAO.md`.

| Vị trí | Báo cáo ghi | Mã thực tế | Mức độ | Đề xuất |
|---|---|---|---|---|
| `chuong_4.tex:104` | Có test tranh chấp khi bắt đầu làm bài, hết giờ tự nộp, giới hạn lộ đáp án, giả mạo sự kiện xác nhận | **Không test nào trong số này tồn tại** | **Sai** | Viết test, hoặc bỏ câu này (V1) |
| `chuong_3.tex:12` | Repository là nơi duy nhất gọi Prisma | 5 file ngoài repository gọi Prisma | Sai | Sửa mã, hoặc V2 |
| `chuong_3.tex:13` | Tool không truy cập trực tiếp CSDL | 2 tool đọc gọi thẳng Prisma | Sai | Như trên (V2) |
| `chuong_3.tex:82` | Mỗi API có mô tả Swagger | 36/41, thiếu nhóm Agent | Sai | Bổ sung mã, hoặc V3 |
| `chuong_3.tex:122` | Cho sửa tham số tối đa 2 lần | Sửa 1 lần, dừng ở lần sai thứ hai | Sai | Sửa mã, hoặc V4 |
| `chuong_3.tex:125` | Ngữ cảnh có các đề đã xác nhận gần đây, dựng đầu mỗi phiên | Không có đề; dựng lại ở mỗi lượt | Sai | Nên sửa mã; V5 |
| `chuong_3.tex:151`, `chuong_4.tex:162`, `chuong_2.tex:215` | Mọi lần gọi tool đều được ghi | Đúng sau khi sửa mã | Khớp | Giữ nguyên |
| `chuong_3.tex:177` | Quản trị viên quản lý tài khoản trên giao diện | Có màn `/admin/users` | Khớp | Giữ nguyên |
| `chuong_3.tex:178` | Màn đề thi, giao đề, bộ lọc câu hỏi, biểu đồ phân bố | Đã có đủ; ngân hàng câu hỏi lọc theo trạng thái, màn tạo đề lọc theo chương và độ khó | Khớp | Giữ nguyên |
| `chuong_3.tex:179` | Bảng điều hướng câu hỏi | Không có | Sai | V6 |
| `chuong_3.tex:180` | Thẻ câu hỏi nháp có nút duyệt trong chat | Duyệt ở tab Ngân hàng câu hỏi | Sai | V6 |
| `chuong_3.tex:74-75` | Trạng thái `CLOSED`, `SUBMITTED` | Có trong lược đồ nhưng luồng API không ghi | Thiếu | V7 |
| `chuong_4.tex:107` | Dữ liệu nền 40 câu đã duyệt, 2 tài liệu | Seed demo: 50 câu, 1 tài liệu; chưa có fixture đánh giá | Cũ | Tạo fixture; sửa theo dữ liệu dùng thật |
| `chuong_2.tex:155`, `:186` | Hiển thị các bước tool; dùng tốt trên điện thoại | Có dòng thời gian tool và CSS responsive | Khớp | Chưa thử trên thiết bị thật |
| `viet_tat.tex` | Có 3 từ | Thiếu LLM, JWT, SSE, ERD, BPMN, LMS, CI, VPS, CRUD | Thiếu | V8 |

**Khẳng định đã đối chiếu và đúng:** 15 bảng, 41 API và số lượng từng nhóm (Bảng API), 5 tool, 6 sự kiện SSE, giới hạn 6 vòng, 20 tin nhắn, công thức hạn nộp, chấm trùng khớp toàn bộ, thang điểm 10, ẩn đáp án tới khi đóng, kiểm tra lại trạng thái khi nhận sự kiện xác nhận, một lượt mỗi phiên, giới hạn tốc độ, 10 mô-đun nghiệp vụ, bộ demo 10 sinh viên và 50 câu.

**Có trong mã nhưng báo cáo chưa nói:** Vercel AI SDK (PI 3.3 yêu cầu nêu framework), argon2id, dung sai 3 giây khi hết giờ, tác vụ nền chốt bài mỗi 60 giây, giới hạn tốc độ đăng nhập và tự lưu, kiểm tra chữ ký tệp, giới hạn 10 MiB, kiểm tra cấu hình khi khởi động production, Content-Security-Policy và HSTS ở Nginx, kịch bản sao lưu, phục hồi và smoke test.

**Nội dung đề cương yêu cầu nhưng Chương 2 đến 4 chưa có:** danh sách API gồm phương thức, đường dẫn, quyền (PI 2.1); system prompt và schema tool (PI 2.2); sơ đồ triển khai (PI 2.3); phân tích lỗi Agent (PI 4.1).

### 5.1 Các ô cần điền

| Vị trí | Giá trị hoặc nguồn |
|---|---|
| `chuong_4.tex:21` Node.js | 22 (Dockerfile, CI); máy phát triển 22.23.4 |
| `chuong_4.tex:23` Prisma | 6.19.3 |
| `chuong_4.tex:25` Angular | 20.3.36 |
| `chuong_4.tex:29` LLM | Vercel AI SDK 7.1.4, API tương thích OpenAI. Mã mặc định `gpt-4o-mini`; **ghi mô hình thực dùng khi đánh giá** |
| `chuong_4.tex:33` VPS | Chưa có; lấy từ máy chủ thật |
| `chuong_4.tex:53-67` mức hoàn thành | Theo mục 3 của tài liệu này; gợi ý ở V9 |
| `chuong_4.tex:104` kết quả test | 56/56 test đạt, chạy cục bộ ngày 21/12/2026; cập nhật lại sau khi commit và CI chạy xong; chưa đo độ bao phủ |
| `chuong_4.tex:118-148` | Chưa có số; cần trình chạy 20 case |
| `chuong_4.tex:154` dùng thử | Bạn cung cấp, hoặc xóa mục |
| `ket_luan.tex:10-12` | Điền sau khi xong P0 và triển khai |

### 5.2 Hình

Báo cáo tham chiếu 11 hình và **thiếu cả 11**. Ngoài ra có lỗi ở lệnh `\chenhinh`: `\IfFileExists` không tìm trong `\graphicspath`. Đã thử: đặt ảnh vào `tai_nguyen/` thì vẫn hiện khung giữ chỗ. Cần áp V0 trước khi chèn hình.

| Tệp cần có | Nguồn |
|---|---|
| `bpmn_as_is.pdf`, `bpmn_to_be.pdf`, `use_case.pdf`, `erd.pdf`, `kien_truc.pdf`, `sd_tao_giao_de.pdf`, `sd_sinh_cau_hoi.pdf` | **Đã vẽ**, đúng tên tệp, trong `DA/diagram/pdf/` |
| `ui_ngan_hang_cau_hoi.png`, `ui_thong_ke.png` | Chụp lại vì giao diện đã đổi; ảnh trong `docs/guides/images/` là bản cũ |
| `ui_lam_bai.png` | `docs/guides/images/lam-bai.png` |
| `ui_tro_ly_ai.png` | Nên chụp lại với LLM thật. `docs/guides/teacher.md` ghi rõ ảnh `xac-nhan-de.png` dùng phản hồi mô phỏng |
| `trien_khai.pdf`, `sd_lam_bai.pdf`, `trang_thai.pdf`, `erd_1` đến `erd_3` | **Đã vẽ** trong `DA/diagram/pdf/` nhưng báo cáo chưa tham chiếu. `erd.pdf` có 15 bảng nên chữ nhỏ trên khổ A4; ba hình ERD tách nhóm dễ đọc hơn |

LaTeX: có `main.tex`, không thiếu mục nào trong `.bib`, chỉ còn vài cảnh báo tràn lề nhỏ (lớn nhất 15 pt).

## 6. Việc ưu tiên

Công sức: **Nhỏ** là sửa trong 1–2 file; **Vừa** là vài file kèm test; **Lớn** là tính năng mới nhiều file.

| Ưu tiên | Việc | PI | Công sức |
|---|---|---|---|
| Xong | Sửa `search_question_bank` cho câu không có chương; thêm chọn chương vào form câu hỏi | 3.2, 3.4 | – |
| Xong | Lưu `ToolCallLog` ngay sau mỗi lần gọi tool, kèm test lỗi giữa chừng | 3.2 | – |
| **P0** | Thêm ngày giờ, múi giờ và đề đã xác nhận vào ngữ cảnh; viết lại system prompt cho 5 tool | 3.3, 4.1 | Nhỏ |
| **P0** | Viết trình chạy 20 case có fixture riêng, đo 4 chỉ tiêu, rồi chạy với LLM thật | 4.1 | Lớn |
| Xong | Màn quản lý tài khoản cho quản trị viên | 3.1 | – |
| Xong | Màn đề thi và giao đề cho giảng viên, có xem trước và xác nhận lại đề đang chờ | 3.1 | – |
| **P0** | Triển khai VPS có HTTPS, chạy `scripts/smoke.sh`, lưu bằng chứng | 4.2 | Lớn |
| P1 | Test cho làm bài, kết quả, Agent qua HTTP, câu hỏi, tài liệu | 3.1, 3.2 | Vừa |
| Xong | Kiểm tra đúng số lượng và loại câu ở `generate_questions`; lưu `documentId` | 3.2 | – |
| P1 | Swagger cho 5 API Agent | 2.1, 3.1 | Nhỏ |
| P1 | Thẻ xác nhận hiển thị tên đề, câu hỏi, lớp, giờ mở và đóng | 3.3 | Vừa |
| Xong | Điểm từng sinh viên và biểu đồ phân bố điểm | 3.1 | – |
| P1 | Hướng dẫn quản trị viên có ảnh | 4.2 | Nhỏ |
| P1 | Áp V0, chép 7 sơ đồ từ `DA/diagram/pdf/`, chụp 4 ảnh màn hình; sửa các mục sai ở phần 5 | 2.3, báo cáo | Nhỏ |
| P2 | Sửa lỗi tên tệp tiếng Việt khi tải lên | 3.1 | Nhỏ |
| P2 | Thêm màn đổi mật khẩu (chặn token của tài khoản bị khóa: xong) | 3.1 | Nhỏ |
| P2 | Đưa truy vấn Prisma về repository; bỏ bản chép luật đáp án | 2.3 | Vừa |
| P2 | Đặt thời gian chờ LLM; cho sửa tham số đúng 2 lần | 3.3 | Nhỏ |
| P2 | Kiểm tra bản giao thuộc đúng lớp trong `getClassResults` (`results.service.ts:40-56`) | 3.2 | Nhỏ |
| P2 | Dọn trang tổng quan (ngày ghi cứng, "SẮP RA MẮT") | 3.1 | Nhỏ |

Nên bổ sung ngày giờ, đề đã xác nhận và system prompt **trước** khi chạy đánh giá 20 câu, vì chúng ảnh hưởng trực tiếp tới tỷ lệ đạt.
