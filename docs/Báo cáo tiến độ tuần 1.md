# Báo cáo tiến độ tuần 1

Dec 5, 2026 · @Trần Tiến

Tuần 1 (phân tích nghiệp vụ và yêu cầu hệ thống) đã hoàn thành ngày 05/12/2026 với 5 sản phẩm: khảo sát 3 giảng viên, 2 sơ đồ quy trình, 5 tác vụ Agent, 26 yêu cầu và 7 quy tắc nghiệp vụ.

## 1. Mục tiêu

Đề tài: Hệ thống quản lý lớp học và đánh giá trực tuyến có AI Agent trợ lý giảng viên. Tuần 1 đáp ứng PI 1.1 (khảo sát nghiệp vụ), PI 1.2 (xác định tác vụ giao cho Agent) và PI 1.3 (yêu cầu hệ thống).

## 2. Công việc đã thực hiện

| Công việc | Kết quả |
| --- | --- |
| Khảo sát nghiệp vụ | 3 giảng viên: 1 phỏng vấn trực tiếp, 2 phản hồi Google Form (05/12/2026) |
| Mô hình quy trình | 2 sơ đồ: as-is 7 bước; to-be 9 bước với 2 cổng xác nhận của giảng viên |
| Tác vụ giao cho Agent | 5 tools: `search_question_bank`, `generate_questions`, `create_exam`, `assign_exam`, `get_class_results`; 4 tác vụ không giao cho Agent |
| Yêu cầu hệ thống | 18 yêu cầu chức năng (FR-01 đến FR-18), 8 yêu cầu phi chức năng (NFR-01 đến NFR-08) |
| Quy tắc nghiệp vụ | 7 quy tắc cho Agent (BR-01 đến BR-07) |

Chi tiết nằm trong [tài liệu phân tích tuần 1](Tuần%201%20–%20Phân%20tích%20nghiệp%20vụ%20và%20yêu%20cầu%20hệ%20thống.md).

Hai sơ đồ BPMN 2.0 XML được lưu trong các file [`quy-trinh-as-is.bpmn`](quy-trinh-as-is.bpmn) và [`quy-trinh-thi-ai-agent.bpmn`](quy-trinh-thi-ai-agent.bpmn). Cần kiểm tra render trên `demo.bpmn.io` trước khi xuất bản in.

## 3. Kết quả khảo sát chính

- Ra đề 20 câu mất từ 10 phút đến 2 giờ. Khó nhất là nghĩ phương án nhiễu, phân bổ ma trận chương, trộn mã đề và kiểm tra độ chính xác của câu hỏi do AI sinh.
- 2/3 giảng viên đã có chấm bài và thống kê tự động (Azota, Quizizz, LMS của trường); 1/3 chấm thủ công.
- 3/3 lo ngại độ chính xác của AI hoặc mất thêm thời gian sửa đề, và chỉ sẵn sàng dùng khi có bước kiểm duyệt.

## 4. Vấn đề và điều chỉnh

- Chấm bài và thống kê không phải điểm khác biệt của hệ thống; giá trị chính của Agent nằm ở ra đề và giao đề.
- Bước duyệt của giảng viên (BR-02, BR-03) trở thành yêu cầu bắt buộc và sẽ được đưa vào bản demo.
- Cần bổ sung dữ liệu phỏng vấn của giảng viên thứ nhất (học phần giảng dạy, số sinh viên mỗi lớp) và phân nhóm quy trình as-is theo thực tế từng giảng viên.

## 5. Kế hoạch tuần 2

1. Sơ đồ use case và đặc tả ít nhất 4 use case.
2. Mô hình dữ liệu (ERD) ít nhất 12 bảng.
3. Danh sách ít nhất 20 API.
4. Bản nháp Chương 1 của báo cáo.
