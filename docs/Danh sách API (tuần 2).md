# Danh sách API (tuần 2)

41 API REST cho 10 module, đáp ứng FR-01 đến FR-18. Quyền: **GV** = giảng viên, **SV** = sinh viên, **QT** = quản trị viên.

## Quy ước chung

- Tiền tố `/api/v1`, dữ liệu JSON, xác thực bằng `Authorization: Bearer <JWT>` (trừ đăng nhập).
- Mọi API đều kiểm tra quyền ở server; GV chỉ thao tác trên lớp và đề của chính mình (BR-04).
- Mã lỗi: 400 và 422 (dữ liệu sai), 401 (chưa đăng nhập), 403 (không đủ quyền), 404 (không tìm thấy), 409 (trùng hoặc sai trạng thái).
- Danh sách có phân trang `page`, `limit`; mỗi API có mô tả Swagger.

## 1. Xác thực (FR-01, FR-02)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-01 | POST | `/auth/login` | Công khai | Đăng nhập, trả JWT |
| API-02 | POST | `/auth/logout` | Mọi vai trò | Đăng xuất |
| API-03 | GET | `/auth/me` | Mọi vai trò | Thông tin người dùng hiện tại |
| API-04 | PATCH | `/auth/password` | Mọi vai trò | Đổi mật khẩu |

## 2. Người dùng (FR-03)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-05 | GET | `/users` | QT | Danh sách tài khoản, lọc theo vai trò |
| API-06 | POST | `/users` | QT | Tạo tài khoản |
| API-07 | PATCH | `/users/:id` | QT | Sửa thông tin, khóa hoặc mở tài khoản |

## 3. Lớp học (FR-04, FR-05)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-08 | POST | `/classrooms` | GV | Tạo lớp, sinh `joinCode` |
| API-09 | GET | `/classrooms` | GV, SV | GV: lớp của mình; SV: lớp đã tham gia |
| API-10 | GET | `/classrooms/:id` | GV, SV (thành viên) | Chi tiết lớp |
| API-11 | POST | `/classrooms/join` | SV | Tham gia lớp bằng `joinCode` |
| API-12 | GET | `/classrooms/:id/students` | GV (chủ lớp) | Danh sách sinh viên trong lớp |
| API-13 | GET | `/classrooms/:id/chapters` | GV | Danh sách chương |
| API-14 | POST | `/classrooms/:id/chapters` | GV (chủ lớp) | Tạo chương |

## 4. Tài liệu (FR-08)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-15 | POST | `/classrooms/:id/documents` | GV (chủ lớp) | Tải tài liệu (multipart), trích văn bản |
| API-16 | GET | `/classrooms/:id/documents` | GV (chủ lớp) | Danh sách tài liệu |

## 5. Ngân hàng câu hỏi (FR-06, FR-07)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-17 | POST | `/questions` | GV | Tạo câu hỏi 3 loại cùng các đáp án |
| API-18 | GET | `/questions` | GV | Tìm theo `classroomId`, `chapterId`, `type`, `difficulty`, `status` |
| API-19 | GET | `/questions/:id` | GV | Chi tiết câu hỏi |
| API-20 | PATCH | `/questions/:id` | GV | Sửa câu hỏi và đáp án |
| API-21 | DELETE | `/questions/:id` | GV | Xóa; từ chối (409) nếu đã nằm trong đề đã giao |
| API-22 | POST | `/questions/:id/approve` | GV | Duyệt câu hỏi nháp thành `APPROVED` (BR-03) |

## 6. Đề thi (FR-09)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-23 | POST | `/exams` | GV | Tạo đề từ danh sách câu hỏi đã duyệt (BR-01) |
| API-24 | GET | `/exams` | GV | Danh sách đề, lọc theo `classroomId` |
| API-25 | GET | `/exams/:id` | GV | Chi tiết đề |
| API-26 | PATCH | `/exams/:id` | GV | Sửa tên, thời lượng, câu hỏi (khi chưa giao) |
| API-27 | POST | `/exams/:id/confirm` | GV | Xác nhận đề, chuyển `CONFIRMED` (BR-02) |

## 7. Giao đề (FR-10)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-28 | POST | `/assignments` | GV | Tạo bản giao đề (`examId`, `classroomId`, `openAt`, `closeAt`), trạng thái `PENDING_CONFIRM` |
| API-29 | POST | `/assignments/:id/confirm` | GV | Xác nhận giao đề, chuyển `ACTIVE` (BR-02) |
| API-30 | GET | `/assignments` | GV, SV | GV: theo lớp; SV: đề được giao đang mở |

## 8. Làm bài và chấm điểm (FR-11, FR-12)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-31 | POST | `/assignments/:id/start` | SV | Bắt đầu làm bài, server đặt `deadlineAt` |
| API-32 | PUT | `/submissions/:id/answers` | SV | Tự lưu đáp án |
| API-33 | POST | `/submissions/:id/submit` | SV | Nộp bài, tự chấm trắc nghiệm; tự gọi khi hết giờ |
| API-34 | GET | `/submissions/:id` | SV (của mình), GV (lớp mình) | Kết quả chi tiết từng câu |

## 9. Kết quả và thống kê (FR-13, FR-14)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-35 | GET | `/assignments/:id/results` | GV | Điểm từng sinh viên của một lần giao |
| API-36 | GET | `/assignments/:id/statistics` | GV | Điểm trung bình, phân bố điểm, câu sai nhiều |

## 10. AI Agent (FR-15 đến FR-18)

| Mã | Phương thức | Đường dẫn | Quyền | Mô tả |
| --- | --- | --- | --- | --- |
| API-37 | POST | `/agent/sessions` | GV | Tạo phiên chat |
| API-38 | GET | `/agent/sessions` | GV | Danh sách phiên của mình |
| API-39 | GET | `/agent/sessions/:id/messages` | GV | Lịch sử tin nhắn của phiên |
| API-40 | POST | `/agent/sessions/:id/messages` | GV | Gửi lệnh; trả luồng (SSE) gồm văn bản, bước và tool đã gọi |
| API-41 | GET | `/agent/tool-logs` | GV (của mình), QT | Nhật ký gọi tool (BR-07) |

## Ánh xạ 5 tools của Agent sang dịch vụ

Tool gọi các service nội bộ, không gọi Prisma trực tiếp và không đi qua HTTP. Cùng một service phục vụ cả API và tool, nên cùng quy tắc quyền.

| Tool | Dịch vụ tương ứng | Ghi chú |
| --- | --- | --- |
| `search_question_bank` | Tìm câu hỏi (API-18) | Chỉ trả câu `APPROVED` |
| `generate_questions` | Tạo câu hỏi nháp từ tài liệu (API-17) | Luôn lưu `DRAFT`, nguồn `AI` |
| `create_exam` | Tạo đề (API-23) | Dừng ở `PENDING_CONFIRM`, chờ GV (BR-02) |
| `assign_exam` | Giao đề (API-28) | Dừng ở `PENDING_CONFIRM`, chờ GV (BR-02) |
| `get_class_results` | Thống kê (API-36) | Chỉ đọc |

Bước xác nhận (API-27, API-29) do giảng viên bấm trên giao diện, Agent không có tool gọi hai API này.
