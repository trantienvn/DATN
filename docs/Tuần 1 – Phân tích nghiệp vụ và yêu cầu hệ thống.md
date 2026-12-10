# Tuần 1: Phân tích nghiệp vụ và yêu cầu hệ thống

Đề tài: Hệ thống quản lý lớp học và đánh giá trực tuyến có AI Agent trợ lý giảng viên. Sinh viên: Trần Văn Tiến. Kết quả theo PI 1.1, 1.2, 1.3.

## 1. Khảo sát nghiệp vụ (PI 1.1)

Khảo sát ngày 05/12/2026: 1 buổi phỏng vấn trực tiếp và 2 phản hồi Google Form, tổng cộng 3 giảng viên.

**Bộ câu hỏi phỏng vấn**

1. Thầy/cô tạo lớp và quản lý danh sách sinh viên bằng công cụ gì?
2. Ngân hàng câu hỏi hiện lưu ở đâu (Word, Excel, giấy)? Bao nhiêu câu, tổ chức theo chương như thế nào?
3. Soạn một đề trắc nghiệm 20 câu mất bao lâu? Khó nhất ở bước nào?
4. Đề được giao và tổ chức thi bằng cách nào (giấy, Google Forms, LMS)?
5. Chấm bài và tổng hợp điểm mất bao lâu cho một lớp?
6. Thống kê kết quả (điểm trung bình, phân bố, câu sai nhiều) làm thủ công hay có công cụ?
7. Thầy/cô có sẵn sàng dùng trợ lý AI ra đề, giao đề và thống kê không? Lo ngại điều gì?

**Bảng ghi kết quả**

| Nguồn | Công cụ quản lý lớp | Ngân hàng câu hỏi | Thời gian ra đề 20 câu | Giao đề và tổ chức thi | Chấm và thống kê | Quan điểm về AI |
| --- | --- | --- | --- | --- | --- | --- |
| GV1 | Nhập thủ công, cập nhật thông tin tốn thời gian | Word, chia 2 phần cơ bản và nâng cao | 10–15 phút; sinh đề bằng AI khoảng 1 phút, phần lớn thời gian còn lại là sửa đề cho đúng ý | Google Forms | Chấm thủ công; thống kê khó vì nhiều loại đề | Lo kết quả không như ý, mất thêm thời gian hơn bình thường |
| GV2 | Excel hoặc Google Sheets | Excel | Khoảng 30 phút; khó nhất là kiểm tra độ chính xác của đề AI, phân bổ ma trận chương, trộn mã đề | Nền tảng thi khác (Azota, Quizizz) | Hệ thống tự chấm, có kết quả ngay; tự động thống kê | Sẵn sàng dùng; sợ số liệu chưa chính xác |
| GV3 | Excel hoặc Google Sheets, LMS của trường | Word, Excel, giấy; khoảng 200 câu, chia theo chương và mức độ khó | 1–2 giờ; khó nhất là nghĩ phương án nhiễu, phân bổ ma trận chương, trộn mã đề | LMS của trường | Hệ thống tự chấm, có kết quả ngay; tự động thống kê | Sẵn sàng nếu có bước kiểm duyệt; lo độ chính xác chuyên môn, bảo mật đề thi, gian lận |

**Nhận xét từ 3 phản hồi**

- Ra đề 20 câu mất từ 10 phút đến 2 giờ. Khó nhất là nghĩ phương án nhiễu, phân bổ ma trận chương, trộn mã đề và kiểm tra độ chính xác của câu hỏi do AI sinh. Điều này hỗ trợ `generate_questions` và `search_question_bank`.
- 2/3 giảng viên đã có chấm bài và thống kê tự động (Azota, Quizizz, LMS của trường). Chấm và thống kê là chức năng nền; điểm khác biệt của Agent nằm ở ra đề và giao đề.
- 3/3 lo ngại độ chính xác của AI hoặc mất thêm thời gian sửa đề. Giảng viên chỉ sẵn sàng dùng nếu có bước kiểm duyệt, khớp với BR-02 và BR-03.
- 1/3 nêu rủi ro bảo mật đề thi và gian lận, khớp với NFR-03.
- Cần bổ sung: học phần giảng dạy của GV1 còn trống; mục "số sinh viên trung bình mỗi lớp = 1" có vẻ nhập sai.

## 2. Quy trình as-is (hiện tại)

| Bước | Tác nhân | Hoạt động | Công cụ hiện tại |
| --- | --- | --- | --- |
| 1 | Giảng viên | Tạo lớp, nhập danh sách sinh viên | Excel, LMS |
| 2 | Giảng viên | Soạn và lưu câu hỏi theo chương | Word, Excel |
| 3 | Giảng viên | Chọn câu hỏi, ghép đề, kiểm tra độ khó | Thủ công |
| 4 | Giảng viên | Giao đề, đặt hạn nộp | Google Forms, giấy |
| 5 | Sinh viên | Làm bài | Giấy, biểu mẫu |
| 6 | Giảng viên | Chấm bài, nhập điểm | Thủ công, Excel |
| 7 | Giảng viên | Thống kê, báo cáo kết quả lớp | Excel |

&#91;embedded content: quy trình as-is · 7 bước\]

Giảng viên thực hiện 6 trong 7 bước; chỉ bước làm bài do sinh viên thực hiện.

## 3. Quy trình to-be (có AI Agent)

| Bước | Tác nhân | Hoạt động | Ghi chú |
| --- | --- | --- | --- |
| 1 | Giảng viên | Tạo lớp, sinh viên tham gia bằng mã lớp | Hệ thống |
| 2 | Giảng viên | Tải tài liệu, ra lệnh "Sinh 10 câu chương 3" | Agent gọi `generate_questions` |
| 3 | Giảng viên | Duyệt câu hỏi nháp (sửa, duyệt, xóa) | Bắt buộc duyệt |
| 4 | Giảng viên | Ra lệnh "Tạo đề 20 câu chương 3" | Agent gọi `search_question_bank`, `create_exam` |
| 5 | Giảng viên | Xác nhận đề | Điểm kiểm soát 1 |
| 6 | Giảng viên | Ra lệnh giao đề cho lớp, hạn thứ Sáu | Agent gọi `assign_exam` |
| 7 | Giảng viên | Xác nhận giao đề | Điểm kiểm soát 2 |
| 8 | Sinh viên | Làm bài trực tuyến, hệ thống tự chấm trắc nghiệm | Hệ thống |
| 9 | Giảng viên | Hỏi "Tóm tắt kết quả lớp" | Agent gọi `get_class_results` |

&#91;embedded content: quy trình to-be · 9 bước, 2 cổng xác nhận\]

Agent đảm nhận 4 bước nặng (sinh câu hỏi, tạo đề, giao đề, thống kê); giảng viên duyệt câu hỏi nháp và xác nhận hai lần trước khi đề được tạo và giao. Ở bước 4, Agent gọi `search_question_bank` rồi `create_exam`.

Ghi chú: hai sơ đồ trên đã được xuất thành file BPMN 2.0 XML riêng: `quy-trinh-as-is.bpmn` và `quy-trinh-thi-ai-agent.bpmn`. Cần mở kiểm tra trên `demo.bpmn.io` để xác nhận bố cục, chữ và đường nối trước khi xuất SVG/PDF hoặc đưa vào bản in. Nếu trường yêu cầu ký hiệu BPMN chuẩn theo mẫu riêng, đối chiếu thêm với giảng viên hướng dẫn.

## 4. Hạn chế của cách làm thủ công và lý do cần Agent

| Hạn chế | Hệ quả | Agent giải quyết |
| --- | --- | --- |
| Soạn đề và tìm câu hỏi thủ công | Mất thời gian, dễ trùng câu | Tìm và ghép đề tự động theo yêu cầu ngôn ngữ tự nhiên |
| Tạo câu hỏi từ giáo trình | Tốn công, khó mở rộng ngân hàng | Sinh câu hỏi nháp từ tài liệu |
| Chấm và tổng hợp điểm | Dễ sai sót | Tự chấm trắc nghiệm, tra cứu thống kê bằng một câu lệnh |
| Nhiều thao tác trên nhiều màn hình | Phải nhớ quy trình | Một câu lệnh thực hiện chuỗi tác vụ |

## 5. Tác vụ giao cho Agent (PI 1.2)

| STT | Tác vụ (tool) | Đầu vào | Đầu ra | Mức tự động |
| --- | --- | --- | --- | --- |
| 1 | Tìm câu hỏi (`search_question_bank`) | Chương, loại, độ khó, số lượng | Danh sách câu hỏi đã duyệt | Tự thực hiện |
| 2 | Sinh câu hỏi từ tài liệu (`generate_questions`) | Tài liệu, số lượng, loại câu | Câu hỏi nháp | Tự sinh, giảng viên duyệt mới dùng được |
| 3 | Tạo đề (`create_exam`) | Danh sách câu hỏi, tên đề, thời lượng | Đề ở trạng thái chờ xác nhận | Cần giảng viên xác nhận |
| 4 | Giao đề (`assign_exam`) | Mã đề, lớp, thời gian mở/đóng | Bản giao đề | Cần giảng viên xác nhận |
| 5 | Tra cứu thống kê lớp (`get_class_results`) | Lớp, đề | Điểm TB, phân bố, câu sai nhiều | Tự thực hiện (chỉ đọc) |

**Tác vụ không giao cho Agent:** công bố điểm chính thức; xóa dữ liệu (lớp, câu hỏi, đề, bài làm); quản lý tài khoản; thay đổi điểm bài đã nộp.

**So sánh**

| Tiêu chí | Giao diện biểu mẫu | Chatbot hỏi đáp | AI Agent |
| --- | --- | --- | --- |
| Cách dùng | Nhiều màn hình, nhiều bước | Hỏi và trả lời | Ra lệnh bằng ngôn ngữ tự nhiên |
| Thực hiện hành động | Người dùng tự làm | Không (chỉ trả lời) | Tự gọi tool thực hiện chuỗi tác vụ |
| Kiểm soát | Người dùng | Không có | Quy tắc nghiệp vụ và xác nhận |
| Truy vết | Hạn chế | Không | Ghi nhật ký toàn bộ lần gọi tool |

## 6. Yêu cầu chức năng (PI 1.3)

Ưu tiên: H = cao, M = trung bình, L = thấp.

| Mã | Mô-đun | Mô tả | Ưu tiên |
| --- | --- | --- | --- |
| FR-01 | Xác thực | Đăng nhập, đăng xuất, đổi mật khẩu | H |
| FR-02 | Xác thực | Phân quyền 3 vai trò: Quản trị viên, Giảng viên, Sinh viên | H |
| FR-03 | Người dùng | Quản trị viên tạo, sửa, khóa tài khoản | H |
| FR-04 | Lớp học | Giảng viên tạo lớp, sinh mã tham gia | H |
| FR-05 | Lớp học | Sinh viên tham gia lớp bằng mã, xem danh sách lớp | H |
| FR-06 | Ngân hàng câu hỏi | CRUD câu hỏi 3 loại: một đáp án, nhiều đáp án, đúng/sai | H |
| FR-07 | Ngân hàng câu hỏi | Trạng thái nháp/đã duyệt; duyệt, sửa câu hỏi nháp | H |
| FR-08 | Tài liệu | Tải tài liệu lên làm nguồn sinh câu hỏi | H |
| FR-09 | Đề thi | Tạo đề thủ công và chỉnh sửa đề | H |
| FR-10 | Đề thi | Giao đề cho lớp, đặt thời gian mở/đóng | H |
| FR-11 | Làm bài | Làm bài có đồng hồ tính ở server, tự lưu, tự nộp khi hết giờ | H |
| FR-12 | Chấm điểm | Chấm tự động trắc nghiệm | H |
| FR-13 | Kết quả | Sinh viên xem kết quả; giảng viên xem kết quả lớp | H |
| FR-14 | Thống kê | Điểm trung bình, phân bố điểm, câu hỏi sai nhiều | M |
| FR-15 | Agent | Khung chat, nhận lệnh ngôn ngữ tự nhiên | H |
| FR-16 | Agent | Gọi tối thiểu 5 tools, hiển thị các bước và tool đã gọi | H |
| FR-17 | Agent | Yêu cầu giảng viên xác nhận trước khi công bố hoặc giao đề | H |
| FR-18 | Agent | Lưu lịch sử phiên chat; ghi nhật ký gọi tool | M |

## 7. Yêu cầu phi chức năng

| Mã | Nhóm | Mô tả |
| --- | --- | --- |
| NFR-01 | Bảo mật | Mật khẩu băm (bcrypt/argon2); JWT; kiểm tra quyền ở server |
| NFR-02 | Bảo mật | API key LLM chỉ lưu ở backend (biến môi trường); HTTPS khi triển khai |
| NFR-03 | Bảo mật | Không gửi thông tin định danh sinh viên cho LLM |
| NFR-04 | Hiệu năng | API nghiệp vụ phản hồi dưới 1 giây; Agent dưới 30 giây mỗi lượt |
| NFR-05 | Tin cậy | Tự lưu bài làm; đồng hồ tính ở server; thử lại khi đầu ra LLM sai schema |
| NFR-06 | Truy vết | Ghi nhật ký tool (tool, tham số, kết quả, thời gian, người dùng) |
| NFR-07 | Dễ dùng | Giao diện tiếng Việt, hiển thị tốt trên máy tính và điện thoại |
| NFR-08 | Triển khai | Chạy bằng Docker Compose (Nginx, Node.js, PostgreSQL) |

## 8. Quy tắc nghiệp vụ cho Agent

| Mã | Quy tắc |
| --- | --- |
| BR-01 | Không giao đề khi đề chưa hợp lệ hoặc thiếu câu hỏi đã duyệt |
| BR-02 | Phải được giảng viên xác nhận trước khi công bố hoặc giao đề |
| BR-03 | Câu hỏi do AI sinh ở trạng thái nháp cho đến khi giảng viên duyệt |
| BR-04 | Agent chỉ thao tác trên lớp và đề của giảng viên đang đăng nhập |
| BR-05 | Không gửi thông tin định danh sinh viên cho LLM |
| BR-06 | Agent không công bố điểm chính thức và không xóa dữ liệu |
| BR-07 | Mọi lần gọi tool đều được ghi nhật ký |

## 9. Trạng thái chốt tuần 1 và việc chuyển sang tuần 2

### Tuần 1 đã hoàn thành

- [x] Khảo sát 3 giảng viên: 1 phỏng vấn trực tiếp và 2 phản hồi Google Form ngày 05/12/2026.
- [x] Mô tả quy trình as-is gồm 7 bước và to-be gồm 9 bước, có 2 điểm xác nhận của giảng viên.
- [x] Phân tích hạn chế của cách làm thủ công và lý do cần AI Agent.
- [x] Xác định 5 tác vụ Agent, các tác vụ không giao cho Agent và cơ chế kiểm soát.
- [x] Hoàn thành 18 yêu cầu chức năng, 8 yêu cầu phi chức năng và 7 quy tắc nghiệp vụ.
- [x] Xuất hai file BPMN 2.0 XML: `quy-trinh-as-is.bpmn` và `quy-trinh-thi-ai-agent.bpmn`.
- [x] Soạn báo cáo tiến độ tuần 1.

### Việc cần xác minh trước khi nộp

1. Bổ sung học phần giảng dạy của GV1.
2. Kiểm tra lại số sinh viên trung bình mỗi lớp của GV1, hiện đang ghi là `1`.
3. Mở và kiểm tra hai file BPMN trên `demo.bpmn.io`; sau đó xuất SVG/PDF nếu bố cục đạt yêu cầu.

### Việc chuyển sang tuần 2

1. Vẽ sơ đồ use case và đặc tả ít nhất 4 use case, trong đó có use case tương tác với Agent.
2. Thiết kế ERD tối thiểu 12 bảng.
3. Lập danh sách tối thiểu 20 API, gồm phương thức, đường dẫn, dữ liệu vào/ra và quyền truy cập.
4. Đối chiếu mã `FR`, `NFR`, `BR` với use case và API.
5. Viết bản nháp Chương 1 về AI Agent, tool calling và LLM.
