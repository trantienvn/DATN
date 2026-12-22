# Hướng dẫn dành cho giảng viên

Đăng nhập bằng tài khoản **Giảng viên**. Nếu thanh bên đang ẩn, nhấn nút ☰ ở góc trên bên trái. Ví dụ dưới đây dùng lớp **Số học cơ bản** trong [bộ dữ liệu trình diễn](../operations/deploy.md#demo). Ảnh chụp từ ứng dụng chạy cục bộ; phản hồi của mô hình trong phần xác nhận được mô phỏng, còn thao tác tạo và giao đề dùng API thật.

## 1. Tạo lớp và chia sẻ mã

1. Chọn **Lớp học → ＋ Tạo lớp**. Nhập tên dễ phân biệt, chẳng hạn *Số học nâng cao*, rồi chọn **Tạo lớp**.
2. Chọn **Sao chép mã tham gia** và gửi mã 8 ký tự cho sinh viên của lớp. Nếu đã đóng hộp thoại, mở lại lớp và chọn **Sao chép** bên cạnh mã.
3. Chọn **Mở lớp học → Chương → Thêm chương**, nhập tên và chọn **Lưu chương**. Kiểm tra danh sách ở thẻ **Sinh viên** trước khi giao đề.

![Hộp thoại tạo lớp với ô tên lớp và nút Tạo lớp](images/tao-lop.png)

## 2. Soạn và duyệt câu hỏi

1. Mở lớp, chọn **Ngân hàng câu hỏi → Thêm câu hỏi**. Nhập nội dung, chọn loại, độ khó và chương.
2. Với **Một đáp án**, đánh dấu một phương án đúng. Với **Nhiều đáp án**, đánh dấu tất cả phương án đúng. Với **Đúng / Sai**, chọn một trong hai. Dùng **Thêm đáp án** nếu cần, tối đa 6 phương án cho câu chọn lựa.
3. Chọn **Lưu câu hỏi**. Câu tự soạn mặc định được duyệt. Để kiểm tra câu do AI tạo, lọc **Nháp**, chọn **Sửa**, kiểm tra cả nội dung lẫn đáp án, rồi lưu nếu có thay đổi.
4. Chọn **Duyệt** cho từng câu đạt yêu cầu. Lọc **Đã duyệt** để kiểm tra các câu có thể dùng trong đề. Không thể xóa câu đã có trong đề hoặc sửa câu thuộc đề đã giao.

![Ngân hàng câu hỏi, bộ lọc trạng thái và các thao tác trên từng câu](images/cau-hoi.png)

## 3. Tải tài liệu

Chọn **Tài liệu → Tải tài liệu**, rồi chọn một tệp PDF có lớp văn bản, DOCX hoặc TXT, tối đa 10 MiB theo cấu hình mặc định. Khi tên tệp và số ký tự xuất hiện, hệ thống đã trích xuất được văn bản. Nếu PDF chỉ chứa ảnh quét, hãy nhận dạng chữ hoặc chuyển sang văn bản trước khi tải lại.

![Tệp on-tap-so-hoc.txt đã được trích xuất trong thẻ Tài liệu](images/tai-lieu.png)

## 4. Làm việc với Trợ lý AI

1. Chọn **Trợ lý AI → + Mới**. Mỗi phiên có lịch sử riêng. Nêu rõ tên lớp, chương, tệp và số câu cần tạo.
2. Thử yêu cầu: “Từ tệp on-tap-so-hoc.txt của lớp Số học cơ bản, tạo 3 câu đúng/sai mức dễ về tính chia hết.” Chọn **Gửi**. Không đưa dữ liệu cá nhân hoặc tài liệu chưa được phép chia sẻ vào yêu cầu.
3. Theo dõi câu trả lời và trạng thái từng thao tác. **Dừng** ngắt phản hồi, không hoàn tác dữ liệu đã lưu. Kiểm tra **Xem nhật ký tool** và ngân hàng câu hỏi trước khi gửi lại để tránh tạo trùng.
4. Quay lại lớp, lọc **Nháp** và duyệt như mục 2. Nếu chỉ muốn tìm câu có sẵn, yêu cầu “Tìm 5 câu đã duyệt về phép nhân trong lớp Số học cơ bản.”

![Phiên trò chuyện và yêu cầu tìm câu hỏi trước khi gửi](images/tro-ly.png)

## 5. Xác nhận đề và giao đề

Đây là **hai lần xác nhận riêng**. Xác nhận đề chưa cho phép sinh viên vào thi.

1. Trong phiên đang mở, yêu cầu “Tạo đề Ôn tập phép nhân cho lớp Số học cơ bản, 5 câu đã duyệt, 15 phút.” Chờ phản hồi kết thúc. Đối chiếu mã đề, số câu và nội dung đã chọn. Nếu chưa rõ, yêu cầu trợ lý liệt kê lại thông tin trước khi xác nhận.
2. Chọn **Xác nhận đề**. Chờ trạng thái **Đã xác nhận đề**. Giữ lại mã đề để phân biệt các đề cùng tên.

![Thẻ xác nhận đề thi với mã đề, số câu và nút Xác nhận đề](images/xac-nhan-de.png)

3. Yêu cầu giao đúng mã đề cho lớp, ghi rõ ngày, giờ mở, giờ đóng và múi giờ Việt Nam (UTC+7). Khoảng thời gian mở phải ít nhất bằng thời lượng thi và giờ đóng phải ở tương lai.
4. Kiểm tra thông tin giao đề trong cuộc trò chuyện. Nếu sai lớp hoặc giờ, **không xác nhận**. Khi đã đúng, chọn **Xác nhận giao đề** và chờ **Đã xác nhận giao đề**. Sinh viên chỉ bắt đầu được trong khung giờ đã định.

![Thẻ xác nhận giao đề sau khi đề thi đã được xác nhận](images/xac-nhan-giao.png)

### Làm trực tiếp, không dùng trợ lý

Mở lớp, chọn thẻ **Đề thi và giao đề**. Tại đây có thể tạo đề từ các câu đã duyệt, sửa, xem trước, xác nhận đề, rồi giao đề và xác nhận bản giao. Đề và bản giao do trợ lý tạo mà chưa xác nhận cũng nằm ở thẻ này, nên vẫn xác nhận được khi đã đóng hoặc tải lại trang trò chuyện.

## 6. Xem kết quả

Mở **Lớp học → Số học cơ bản → Kết quả**, chọn **Kiểm tra số học**. Đối chiếu số bài đã nộp với sĩ số, điểm trung bình, thấp nhất, cao nhất và tỉ lệ trả lời sai từng câu. Bên dưới có biểu đồ phân bố điểm và điểm của từng sinh viên. Bộ mẫu có 10/10 bài đã nộp, điểm trung bình 6,4/10. Dấu “–” nghĩa là chưa có điểm để tính, không phải điểm 0.

![Thống kê bài Kiểm tra số học và các câu có tỉ lệ sai cao nhất](images/thong-ke.png)

Cũng có thể hỏi trợ lý: “Tóm tắt kết quả bài giao gần nhất của lớp Số học cơ bản và gợi ý nội dung cần ôn.” Nếu đã giao thêm bài, hãy nêu mã giao đề cần xem. Đối chiếu số liệu với thẻ **Kết quả** trước khi công bố.

## Danh sách ảnh

[Tạo lớp](images/tao-lop.png) · [Ngân hàng câu hỏi](images/cau-hoi.png) · [Tài liệu](images/tai-lieu.png) · [Trợ lý AI](images/tro-ly.png) · [Xác nhận đề](images/xac-nhan-de.png) · [Xác nhận giao đề](images/xac-nhan-giao.png) · [Thống kê](images/thong-ke.png)
