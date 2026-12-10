# Use case và đặc tả (tuần 2)

12 use case, trong đó 5 use case quan trọng nhất được đặc tả chi tiết. Tác nhân: Giảng viên (GV), Sinh viên (SV), Quản trị viên (QT) và AI Agent.

## 1. Danh sách use case

| Mã | Use case | Tác nhân | Yêu cầu |
| --- | --- | --- | --- |
| UC-01 | Đăng nhập, phân quyền | GV, SV, QT | FR-01, FR-02 |
| UC-02 | Quản lý tài khoản | QT | FR-03 |
| UC-03 | Tạo lớp, tham gia lớp | GV, SV | FR-04, FR-05 |
| UC-04 | Quản lý ngân hàng câu hỏi | GV | FR-06, FR-07 |
| UC-05 | Tải tài liệu | GV | FR-08 |
| UC-06 | Tạo và chỉnh sửa đề | GV | FR-09 |
| UC-07 | Giao đề | GV | FR-10 |
| UC-08 | Làm bài và chấm tự động | SV | FR-11, FR-12 |
| UC-09 | Xem kết quả, thống kê | GV, SV | FR-13, FR-14 |
| UC-10 | Sinh câu hỏi nháp bằng Agent | GV, Agent | FR-15 đến FR-17 |
| UC-11 | Tạo đề và giao đề bằng Agent | GV, Agent | FR-15 đến FR-17 |
| UC-12 | Tra cứu thống kê bằng Agent | GV, Agent | FR-15, FR-16, FR-18 |

Quan hệ: UC-10, UC-11, UC-12 mở rộng các chức năng của UC-04, UC-06, UC-07 và UC-09 bằng ngôn ngữ tự nhiên; UC-11 có thể gọi UC-10 khi ngân hàng thiếu câu hỏi.

## 2. UC-04: Quản lý ngân hàng câu hỏi

- **Tác nhân:** Giảng viên. **API:** API-17 đến API-22.
- **Tiền điều kiện:** đã đăng nhập, là chủ của lớp.
- **Luồng chính:** (1) GV chọn lớp và chương; (2) nhập nội dung, loại câu hỏi, độ khó, các đáp án và đánh dấu đáp án đúng; (3) hệ thống kiểm tra hợp lệ rồi lưu; (4) GV duyệt câu hỏi nháp thành `APPROVED` khi cần.
- **Luồng thay thế:** (a) dữ liệu sai (một đáp án đúng với loại một đáp án, đúng/sai không đủ 2 lựa chọn): trả lỗi 422; (b) xóa câu hỏi đã nằm trong đề đã giao: từ chối (409).
- **Hậu điều kiện:** câu hỏi nằm trong ngân hàng với trạng thái và nguồn tương ứng.
- **Quy tắc:** BR-03, BR-04.

## 3. UC-08: Làm bài và chấm tự động

- **Tác nhân:** Sinh viên. **API:** API-31 đến API-34.
- **Tiền điều kiện:** SV thuộc lớp, đề ở trạng thái `ACTIVE`, thời điểm hiện tại nằm trong khoảng mở và đóng, SV chưa nộp bài.
- **Luồng chính:** (1) SV bấm bắt đầu; (2) server tạo bài làm và đặt `deadlineAt`; (3) SV chọn đáp án, hệ thống tự lưu; (4) SV nộp bài; (5) hệ thống chấm trắc nghiệm, lưu điểm; (6) SV xem kết quả.
- **Luồng thay thế:** (a) hết giờ: server tự nộp theo đáp án đã lưu; (b) mất kết nối: vào lại và tiếp tục đến hết `deadlineAt`; (c) bắt đầu ngoài khung giờ hoặc đã nộp: từ chối (409).
- **Hậu điều kiện:** bài ở trạng thái `GRADED`, có điểm và đúng/sai từng câu.
- **Quy tắc:** đồng hồ tính ở server (NFR-05).

## 4. UC-10: Sinh câu hỏi nháp bằng Agent

- **Tác nhân:** Giảng viên, AI Agent. **Tool:** `generate_questions`.
- **Tiền điều kiện:** lớp đã có tài liệu đã tải lên.
- **Luồng chính:** (1) GV ra lệnh, ví dụ "Sinh 10 câu chương 3"; (2) Agent xác định lớp, chương, số lượng, loại câu; (3) Agent gọi `generate_questions` với văn bản tài liệu (không kèm dữ liệu định danh sinh viên); (4) hệ thống lưu các câu ở trạng thái `DRAFT`, nguồn `AI`; (5) Agent hiển thị danh sách để GV sửa, duyệt hoặc xóa.
- **Luồng thay thế:** (a) chưa có tài liệu: Agent đề nghị tải tài liệu; (b) đầu ra LLM sai schema: thử lại, nếu vẫn lỗi thì báo GV và không lưu gì.
- **Hậu điều kiện:** câu hỏi nháp chưa dùng được cho đến khi GV duyệt; lần gọi tool được ghi nhật ký.
- **Quy tắc:** BR-03, BR-05, BR-07.

## 5. UC-11: Tạo đề và giao đề bằng Agent

- **Tác nhân:** Giảng viên, AI Agent. **Tool:** `search_question_bank`, `create_exam`, `assign_exam`.
- **Tiền điều kiện:** lớp có câu hỏi `APPROVED`.
- **Luồng chính:** (1) GV ra lệnh, ví dụ "Tạo đề 20 câu chương 3, giao lớp A hạn thứ Sáu"; (2) Agent gọi `search_question_bank` lấy câu đã duyệt; (3) Agent gọi `create_exam`, đề ở trạng thái `PENDING_CONFIRM`; (4) GV xem trước và bấm xác nhận đề (API-27); (5) Agent gọi `assign_exam`, bản giao ở trạng thái `PENDING_CONFIRM`; (6) GV bấm xác nhận giao đề (API-29), bản giao chuyển `ACTIVE`.
- **Luồng thay thế:** (a) không đủ câu hỏi đã duyệt: Agent báo thiếu và đề nghị sinh thêm (UC-10); (b) GV không xác nhận ở bước 4 hoặc 6: dừng, không giao đề; (c) GV không sở hữu lớp: tool bị từ chối và ghi `DENIED`.
- **Hậu điều kiện:** đề được giao cho lớp; mọi lần gọi tool có nhật ký.
- **Quy tắc:** BR-01, BR-02, BR-04, BR-06, BR-07.

## 6. UC-12: Tra cứu thống kê bằng Agent

- **Tác nhân:** Giảng viên, AI Agent. **Tool:** `get_class_results`.
- **Tiền điều kiện:** lần giao đề đã có bài nộp.
- **Luồng chính:** (1) GV hỏi, ví dụ "Tóm tắt kết quả lớp A"; (2) Agent gọi `get_class_results`; (3) Agent trình bày điểm trung bình, phân bố điểm, các câu sai nhiều.
- **Luồng thay thế:** chưa có bài nộp: Agent báo chưa có dữ liệu.
- **Hậu điều kiện:** không thay đổi dữ liệu (chỉ đọc); lần gọi được ghi nhật ký.
- **Quy tắc:** BR-04, BR-05, BR-06, BR-07.
