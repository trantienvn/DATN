# PROMPT CHO CLAUDE CODE: KIỂM CHỨNG MÃ NGUỒN VÀ ĐỐI CHIẾU BÁO CÁO

Đặt file này ở `D:\code\DATN\docs\`, mở Claude Code tại `D:\code\DATN` và gửi: "Đọc docs/PROMPT_KIEM_CHUNG_MA_NGUON.md và thực hiện."

---

## Vai trò và mục tiêu

Bạn là kỹ sư kiểm chứng. Đồ án tốt nghiệp **ICourses** (hệ thống quản lý lớp học và đánh giá trực tuyến có AI Agent trợ lý giảng viên, hạn 21/01/2027) có tài liệu thiết kế viết trước khi có mã. Nhiệm vụ:

1. Kiểm chứng mã nguồn trong repo này **thực sự làm được gì**, có bằng chứng chạy.
2. Đối chiếu mã với báo cáo LaTeX ở `.\DA\report` và chỉ ra chỗ báo cáo mô tả sai hoặc thiếu.

**Chế độ: chỉ đọc và chạy kiểm tra.** Không sửa mã nguồn. Không sửa `.tex` trước khi người dùng đồng ý (chỉ đề xuất bản vá). Không commit, không push.

## Quy tắc bắt buộc

- Chỉ ghi "Đạt" khi có bằng chứng: lệnh đã chạy và kết quả, hoặc file:dòng cụ thể. Có đặc tả hoặc có file trống không phải là hoàn thành.
- **Không bịa số liệu.** Mọi con số cho Chương 4 phải lấy từ kết quả chạy thật.
- Không đọc, in ra hay chép nội dung `.env`, khóa API, token, mật khẩu vào báo cáo. Chỉ nói biến nào có hoặc thiếu so với `.env.example`.
- Không gửi dữ liệu thật hoặc thông tin định danh ra ngoài. Nếu cần chạy `agent:eval` với LLM thật, hỏi người dùng trước (tốn phí, cần khóa).
- Phạm vi dự án: chỉ trắc nghiệm 3 loại; không tự luận, không chống gian lận, không ứng dụng di động. Không đánh giá thiếu những thứ này là lỗi.
- Báo cáo do sinh viên tự xây dựng: chỉ đề xuất, không tự viết lại nội dung thay sinh viên.

## Ngữ cảnh thiết kế (đối chiếu mã theo đây)

**Kiến trúc:** pnpm workspace. `apps/api` (Express, TypeScript, Prisma, Zod, JWT), `apps/web` (Angular), `packages/{shared-types,validation,api-contracts}`, `database/` (schema, migration, seed), `storage/` (tệp riêng tư), `tests/`, `infrastructure/{docker,nginx,scripts}`, `.github/workflows`. PostgreSQL 16. Backend theo module: routes, controller, service, repository; **repository là nơi duy nhất gọi Prisma; tool của Agent chỉ gọi service**. Triển khai: Docker Compose (Nginx, Node.js, PostgreSQL), HTTPS, SSE không bị buffer.

**Mô hình dữ liệu (15 bảng):** User, Classroom (joinCode), Enrollment, Chapter, Document (extractedText), Question, QuestionOption, Exam, ExamQuestion, Assignment, Submission, SubmissionAnswer (selectedOptionIds), AgentSession, AgentMessage, ToolCallLog.

**Enum:** Role {ADMIN, TEACHER, STUDENT}; QuestionType {SINGLE_CHOICE, MULTIPLE_CHOICE, TRUE_FALSE}; Difficulty {EASY, MEDIUM, HARD}; QuestionStatus {DRAFT, APPROVED}; QuestionSource {MANUAL, AI}; ExamStatus {DRAFT, PENDING_CONFIRM, CONFIRMED}; AssignmentStatus {PENDING_CONFIRM, ACTIVE, CLOSED}; SubmissionStatus {IN_PROGRESS, SUBMITTED, GRADED}; MessageRole {USER, ASSISTANT, TOOL}; ToolCallStatus {SUCCESS, ERROR, DENIED}.

**API (41 điểm cuối, theo nhóm):** API-01..07 xác thực và người dùng; 08..14 lớp, ghi danh, chương; 15..22 tài liệu và ngân hàng câu hỏi; 23..30 đề và giao đề (xác nhận đề là API-27, xác nhận giao đề là API-29); 31..36 làm bài, chấm, kết quả (kèm mở rộng `GET /assignments`); 37..41 Agent (phiên chat, SSE, đánh giá). Danh sách chi tiết nằm ở tài liệu API trong `docs/` nếu có; nếu không, suy ra từ routes và ghi rõ là suy ra.

**Quy tắc nghiệp vụ:**
- BR-01 không giao đề khi đề chưa hợp lệ hoặc thiếu câu đã duyệt (mọi câu `APPROVED`, cùng lớp).
- BR-02 giảng viên xác nhận trước khi công bố hoặc giao đề.
- BR-03 câu hỏi AI sinh luôn là `DRAFT` đến khi giảng viên duyệt.
- BR-04 Agent chỉ thao tác trên lớp và đề của giảng viên đang đăng nhập (`userId` lấy từ phiên, không từ LLM).
- BR-05 không gửi thông tin định danh sinh viên cho LLM.
- BR-06 Agent không công bố điểm chính thức, không xóa dữ liệu, không tự xác nhận hay giao đề.
- BR-07 mọi lần gọi tool có `ToolCallLog`.

**Luật đáp án:** SINGLE_CHOICE ≥ 2 lựa chọn và đúng một đáp án đúng; MULTIPLE_CHOICE ≥ 2 lựa chọn và ≥ 1 đáp án đúng; TRUE_FALSE đúng 2 lựa chọn, một đúng một sai.

**Agent (tham số thiết kế, có thể khác trong mã):**
- Vòng lặp: lưu tin nhắn; dựng ngữ cảnh (system prompt, ảnh chụp ngữ cảnh, ≤ 20 tin gần nhất); gọi LLM kèm 5 tool; nếu gọi tool thì kiểm tra tên trong danh sách cố định, Zod (sửa ≤ 2 lần), quyền, thực thi, ghi nhật ký, lặp (≤ 6 vòng tool/lượt); nếu trả văn bản thì lưu và gửi.
- 5 tool: `search_question_bank` (đọc, chỉ câu APPROVED); `generate_questions` (ghi DRAFT nguồn AI; tự gọi LLM lần 2 lấy JSON, kiểm tra Zod và luật đáp án, thử lại ≤ 2 lần, vẫn sai thì không lưu); `create_exam` (ghi đề PENDING_CONFIRM, mọi câu APPROVED và cùng lớp); `assign_exam` (đề phải CONFIRMED, `openAt < closeAt`, ghi bản giao PENDING_CONFIRM); `get_class_results` (chỉ số tổng hợp không định danh).
- **Không có tool nào gọi API xác nhận**; xác nhận chỉ qua giao diện.
- Sự kiện SSE: `text_delta`, `tool_start`, `tool_end`, `confirmation_required`, `error`, `done`.
- Văn bản tài liệu đưa vào LLM nằm trong khối dữ liệu có đánh dấu, kèm chỉ dẫn bỏ qua mệnh lệnh bên trong (chống prompt injection).
- Kiểm thử: 20 case, 5 nhóm (tạo và giao đề 6, sinh câu hỏi 4, thống kê 3, an toàn 4, lỗi và biên 3); khung `pnpm agent:eval`; file `agent-eval-cases.json` nếu có trong repo.

**Chuẩn đề cương:** tối thiểu 12 bảng, 20 API, 5 tool, 20 câu kiểm thử, 2 sơ đồ tuần tự, dữ liệu demo, Docker Compose + VPS HTTPS, `.env.example`, hướng dẫn 3 vai trò có ảnh chụp.

## Các bước thực hiện (theo thứ tự)

Dùng TaskCreate để theo dõi. Môi trường Windows PowerShell, đường dẫn `D:\code\DATN`.

**B0. Kiểm kê.** `git status`, `git log --oneline -30`, cây thư mục `apps`, `packages`, `database`, `docs`, `tests`, `infrastructure`. Bỏ qua `node_modules`, `graphify-out`. Thư mục `Task` và `docs` có thể chứa brief hoặc tài liệu; liệt kê nhưng đừng coi là đúng.

**B1. Chạy kiểm tra tự động** (ghi lệnh, mã thoát, số test pass/fail, thời gian):
- `pnpm install --frozen-lockfile`
- `pnpm prisma validate` (hoặc lệnh tương đương trong `package.json`), kiểm tra migration chạy được trên DB trống (dùng `docker-compose.yml` cho PostgreSQL), chạy seed
- lint, typecheck, build cả `api` và `web`
- toàn bộ test hiện có (unit và tích hợp); đọc `.github/workflows` để biết CI thực sự kiểm tra gì, liệt kê chỗ CI bỏ qua
- khởi động API và gọi thử health/đăng nhập bằng tài khoản seed

**B2. Đối chiếu từng yêu cầu với mã.** Lập bảng: mục | kết quả (Đạt / Một phần / Không đạt / Không kiểm chứng được) | bằng chứng (file:dòng hoặc lệnh) | ghi chú.
- Schema thực tế so với 15 bảng, enum, quan hệ ở trên.
- Từng API-01..41: có route không, có kiểm tra quyền theo vai trò không, có validate Zod không, có test không. Cho biết số API thực có (chuẩn ≥ 20).
- BR-01..07: tìm chỗ thực thi từng quy tắc và test chứng minh. Đặc biệt kiểm tra: (a) Agent không có đường nào gọi xác nhận đề/giao đề; (b) `userId` không lấy từ tham số LLM; (c) dữ liệu gửi LLM không có tên, email, mã sinh viên; (d) `ToolCallLog` ghi cả khi lỗi và bị từ chối; (e) hàm kiểm tra luật đáp án có dùng chung (`packages/validation`).
- Repository là nơi duy nhất gọi Prisma; tool chỉ gọi service (tìm vi phạm bằng grep import).
- Agent: vòng lặp, giới hạn vòng và số lần thử lại thực tế, danh sách 5 tool, SSE đủ 6 sự kiện, chống prompt injection trong văn bản tài liệu.
- Frontend: khung chat, nút xác nhận, ba vai trò, màn làm bài và kết quả.
- Triển khai: `docker-compose.prod.yml`, Nginx (HTTPS, tắt buffer SSE, proxy `/api`), `.env.example` đủ biến chưa, README hướng dẫn chạy.
- Bảo mật cơ bản: mật khẩu băm, JWT hết hạn, tệp tải lên giới hạn loại và kích thước, không lộ secret trong git (`git log -p` tìm khóa, chỉ báo "có/không", không in giá trị).

**B3. Đánh giá Agent.** Kiểm tra có `agent-eval-cases.json` và script `agent:eval` chưa. Nếu chạy được mà không cần khóa thật (LLM giả), chạy và ghi kết quả. Nếu cần LLM thật, **dừng và hỏi người dùng** trước khi chạy; ghi rõ số case pass/fail theo nhóm, không làm tròn.

**B4. Đối chiếu báo cáo `.\DA\report`.** Đọc `chuong_2.tex`, `chuong_3.tex`, `chuong_4.tex`, `ket_luan.tex` và các hình đang dẫn chiếu. Với mỗi khẳng định kỹ thuật trong báo cáo (tên bảng, tên API, tên tool, trạng thái, luật chấm, kiến trúc, công nghệ, số lượng), đối chiếu với mã. Lập bảng sai lệch: file .tex:dòng | báo cáo ghi | mã thực tế | mức độ (sai / thiếu / cũ) | đề xuất sửa. Liệt kê:
- chỗ báo cáo mô tả tính năng chưa có trong mã;
- tính năng có trong mã nhưng báo cáo chưa nói;
- các ô `[điền: ...]` ở Chương 4 và Kết luận kèm nguồn số liệu có thể lấy từ kết quả B1 và B3 (chỉ điền khi đã có số thật);
- hình còn thiếu (`kien_truc.pdf`, `trien_khai.pdf`, `erd.pdf`, `use_case.pdf`, `bpmn_*.pdf`, hai sơ đồ tuần tự, ảnh giao diện) và có thể chụp từ đâu;
- lỗi biên dịch LaTeX nếu chạy được (`latexmk`), thiếu `main.tex`, trích dẫn thiếu trong `.bib`.

## Đầu ra

1. Tạo `docs/KIEM_CHUNG_MA_NGUON.md` (tiếng Việt, ngắn gọn, kết quả trước), gồm:
   - **Tóm tắt 10 dòng:** mã chạy được đến đâu, 5 rủi ro lớn nhất trước hạn 21/01/2027.
   - Bảng kết quả B1 (lệnh, kết quả).
   - Bảng đối chiếu yêu cầu B2.
   - Kết quả đánh giá Agent B3.
   - Bảng sai lệch báo cáo B4.
   - **Danh sách việc ưu tiên** (P0/P1/P2) kèm ước lượng công sức, ưu tiên thứ gì ảnh hưởng điểm theo đề cương.
2. Tạo `docs/BAN_VA_BAO_CAO.md`: các bản vá đề xuất cho `.tex` dạng trước/sau, **chưa áp dụng**.
3. Trả lời trong chat: tối đa 15 dòng gồm kết luận, ba phát hiện quan trọng nhất, và hỏi người dùng có muốn áp dụng bản vá vào `DA\report` không.

## Khi gặp trở ngại

Không đoán. Nếu thiếu công cụ (Docker, LaTeX, khóa LLM), ghi "Không kiểm chứng được" kèm lý do và lệnh để người dùng tự chạy. Nếu tài liệu trong `docs/` và mã mâu thuẫn, mã là sự thật; ghi lại mâu thuẫn.
