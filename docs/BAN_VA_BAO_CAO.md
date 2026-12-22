# Bản vá đề xuất cho báo cáo

**Mới áp dụng V0**, các bản vá khác thì chưa. Đường dẫn tính từ `DA/report/chuong/`. Căn cứ: `docs/KIEM_CHUNG_MA_NGUON.md`, commit `2c5c8a4` cộng các thay đổi chưa commit ngày 21/12/2026.

Phần lớn bản vá mô tả **mã hiện tại**. Nếu bạn sửa mã trước (cột "Hoặc sửa mã"), hãy giữ câu gốc và bỏ bản vá đó. Câu chữ chỉ là gợi ý; sinh viên tự chỉnh theo văn phong của mình.

| Bản vá | Nội dung | Áp dụng ngay? | Hoặc sửa mã |
|---|---|---|---|
| V0 | Lệnh chèn hình | **Đã áp dụng** 21/12/2026 | – |
| V1 | Mô tả kiểm thử | Có, vì hiện đang sai sự thật | Viết thêm test |
| V2 | Repository và Prisma | Tùy | Chuyển truy vấn về repository |
| V3 | Swagger | Tùy | Bổ sung 5 API Agent (việc nhỏ, nên làm) |
| V4 | Số lần sửa tham số | Tùy | Cho sửa đúng 2 lần (việc nhỏ) |
| V5 | Ảnh chụp ngữ cảnh | Không nên | Thêm đề đã xác nhận vào ngữ cảnh (nên làm) |
| V6 | Thiết kế giao diện | Chỉ dòng 179, 180 | Dòng 177, 178 đã đúng vì màn hình đã làm |
| V7 | Trạng thái | Có | – |
| V8 | Từ viết tắt | Có | – |
| V9 | Ô cần điền ở Chương 4 | Một phần | – |
| V10 | Framework và băm mật khẩu | Có | – |

Câu "mọi lần gọi tool đều được ghi nhật ký" (`chuong_3.tex:151`, `chuong_4.tex:162`) đã đúng sau khi sửa mã, giữ nguyên.

## V0. Lệnh chèn hình: `chuong_2.tex:6`, `chuong_3.tex:5`, `chuong_4.tex:5`

`\IfFileExists` không tìm trong `\graphicspath`, nên hình đặt ở `tai_nguyen/` không bao giờ hiện. Đã thử nghiệm: kiểm tra với tiền tố `tai_nguyen/` thì tìm thấy.

Trước (giống nhau ở cả ba tệp):

```latex
\providecommand{\chenhinh}[2]{\IfFileExists{#1}{\includegraphics[width=0.95\textwidth]{#1}}{\fbox{\parbox{0.9\textwidth}{\centering Chèn hình: #2}}}}
```

Sau:

```latex
\providecommand{\chenhinh}[2]{\IfFileExists{tai_nguyen/#1}{\includegraphics[width=0.95\textwidth,height=0.8\textheight,keepaspectratio]{tai_nguyen/#1}}{\fbox{\parbox{0.9\textwidth}{\centering Chèn hình: #2}}}}
```

Cách này dành cho việc biên dịch từ `main.tex`. Đặt mọi hình vào `DA/report/tai_nguyen/`.

## V1. Mô tả kiểm thử: `chuong_4.tex:104`

Trước:

```latex
Kiểm thử gồm ba lớp: kiểm thử đơn vị (hàm chấm điểm, luật đáp án theo loại câu, trình sinh mã tham gia), kiểm thử tích hợp cho API (phân quyền, trạng thái, tình huống tranh chấp khi hai yêu cầu bắt đầu làm bài cùng lúc, hết giờ tự nộp, giới hạn lộ đáp án) và kiểm thử luồng Agent với LLM giả để lặp lại được (luồng đầy đủ, giả mạo sự kiện xác nhận, giới hạn số vòng và số lần thử lại). Toàn bộ chạy trong CI trên mỗi lần đẩy mã. Kết quả: [điền: số kiểm thử, tỷ lệ đạt, độ bao phủ nếu có].
```

Sau (đúng với bộ test hiện có):

```latex
Kiểm thử gồm ba lớp: kiểm thử đơn vị (hàm chấm điểm, luật đáp án theo loại câu, trình sinh mã tham gia), kiểm thử tích hợp cho API (xác thực, phân quyền, lớp học, đề thi và giao đề) và kiểm thử Agent với LLM giả để lặp lại được (gọi tool, từ chối lớp của giảng viên khác, từ chối tool ngoài danh sách, giới hạn số vòng, thử lại khi tham số hoặc đầu ra sai lược đồ). Bộ kiểm thử chạy trong CI khi đẩy mã lên các nhánh chính và khi tạo yêu cầu hợp nhất. Kết quả: 51/51 kiểm thử đạt; chưa đo độ bao phủ mã.
```

Khi đã viết thêm test cho làm bài và sự kiện xác nhận, có thể khôi phục câu gốc và cập nhật lại số lượng.

## V2. Repository và Prisma: `chuong_3.tex:12-13`

Trước:

```latex
    \item Controller chỉ nhận và trả dữ liệu; dịch vụ giữ quy tắc nghiệp vụ và kiểm tra quyền; kho dữ liệu (repository) là nơi duy nhất gọi Prisma.
    \item Tool của Agent gọi dịch vụ nghiệp vụ, không truy cập trực tiếp cơ sở dữ liệu, nên API và Agent áp dụng cùng một bộ quy tắc phân quyền.
```

Sau:

```latex
    \item Controller chỉ nhận và trả dữ liệu; dịch vụ giữ quy tắc nghiệp vụ và kiểm tra quyền; truy cập dữ liệu của các mô-đun nghiệp vụ được đặt chủ yếu trong kho dữ liệu (repository).
    \item Các tool ghi dữ liệu và tool thống kê của Agent gọi dịch vụ nghiệp vụ dùng chung với API; hai thao tác chỉ đọc (tìm câu hỏi, đọc tài liệu) truy vấn qua lớp tích hợp của Agent sau khi đã kiểm tra quyền sở hữu lớp.
```

## V3. Swagger: `chuong_3.tex:82`

Trước:

```latex
Hệ thống có 41 API REST với tiền tố \texttt{/api/v1}, xác thực bằng JWT (Bảng~\ref{tab:api}). Mỗi API có mô tả trong Swagger.
```

Sau:

```latex
Hệ thống có 41 API REST với tiền tố \texttt{/api/v1}, xác thực bằng JWT, trừ API đăng nhập (Bảng~\ref{tab:api}). Swagger mô tả 36 API nghiệp vụ; 5 API của Agent được mô tả trong đặc tả riêng.
```

## V4. Số lần sửa tham số: `chuong_3.tex:122`

Trước: `kiểm tra tham số bằng Zod (cho sửa tối đa 2 lần)`

Sau: `kiểm tra tham số bằng Zod (dừng lượt sau hai lần liên tiếp không hợp lệ)`

## V5. Ảnh chụp ngữ cảnh: `chuong_3.tex:125`

Chỉ dùng nếu quyết định không sửa mã.

Trước:

```latex
Vì vậy đầu mỗi phiên, hệ thống đưa vào ngữ cảnh một bản tóm tắt có giới hạn của riêng giảng viên: lớp, chương, tên tài liệu (không kèm nội dung) và các đề đã xác nhận gần đây.
```

Sau:

```latex
Vì vậy ở mỗi lượt, hệ thống đưa vào ngữ cảnh một bản tóm tắt có giới hạn của riêng giảng viên: tối đa 20 lớp, mỗi lớp tối đa 20 chương và tên của 20 tài liệu gần nhất (không kèm nội dung).
```

Nếu sửa mã, vẫn nên đổi "đầu mỗi phiên" thành "ở mỗi lượt".

## V6. Thiết kế giao diện: `chuong_3.tex:179-180`

Dòng 177 và 178 giữ nguyên: màn quản lý tài khoản, đề thi, giao đề và biểu đồ phân bố điểm đã có. Hai dòng còn lại nhắc tới bảng điều hướng câu hỏi và nút duyệt câu nháp trong chat, là hai phần chưa có.

Sau, đúng với giao diện hiện tại:

```latex
    \item \textbf{Sinh viên:} danh sách lớp và tham gia lớp bằng mã; danh sách bài thi; trang làm bài có đồng hồ đếm ngược và chỉ báo tự lưu; trang kết quả.
    \item \textbf{Trợ lý AI:} danh sách phiên bên trái, khung chat bên phải; hiển thị văn bản theo luồng; dòng thời gian các bước tool; thẻ xác nhận đề và bản giao; nhật ký tool; nút dừng; lưu ý rằng nội dung AI sinh cần được giảng viên kiểm tra.
```

## V7. Trạng thái: `chuong_3.tex:74-75`

Trước:

```latex
    \item \textbf{Bản giao:} \texttt{PENDING\_CONFIRM}, \texttt{ACTIVE}, \texttt{CLOSED}.
    \item \textbf{Bài làm:} \texttt{IN\_PROGRESS}, \texttt{SUBMITTED}, \texttt{GRADED}; mỗi sinh viên chỉ có một bài làm cho mỗi lần giao.
```

Sau:

```latex
    \item \textbf{Bản giao:} \texttt{PENDING\_CONFIRM}, \texttt{ACTIVE}, \texttt{CLOSED}; hệ thống xác định bản giao đã đóng dựa trên thời điểm đóng khi đọc dữ liệu.
    \item \textbf{Bài làm:} \texttt{IN\_PROGRESS}, \texttt{SUBMITTED}, \texttt{GRADED}; vì chấm tự động ngay khi nộp nên bài làm chuyển thẳng sang \texttt{GRADED}. Mỗi sinh viên chỉ có một bài làm cho mỗi lần giao.
```

## V8. Từ viết tắt: `viet_tat.tex`

Thêm trước `\end{tabular}`:

```latex
BPMN & Business Process Model and Notation \\
\hline
CI & Continuous Integration \\
\hline
CRUD & Create, Read, Update, Delete \\
\hline
ERD & Entity Relationship Diagram \\
\hline
HTTPS & Hypertext Transfer Protocol Secure \\
\hline
JWT & JSON Web Token \\
\hline
LLM & Large Language Model \\
\hline
LMS & Learning Management System \\
\hline
SSE & Server-Sent Events \\
\hline
VPS & Virtual Private Server \\
\hline
```

## V9. Ô cần điền ở `chuong_4.tex`

Điền được ngay (dòng 21, 23, 25):

```latex
Ngôn ngữ, quản lý gói & TypeScript; Node.js 22; pnpm workspace \\
Backend & Express; Prisma 6.19.3; Zod; JWT \\
Frontend & Angular 20.3.36 \\
```

Dòng 29, thay tên mô hình bằng mô hình thực dùng khi đánh giá:

```latex
LLM & [điền: mô hình dùng khi đánh giá], gọi qua Vercel AI SDK tới API tương thích OpenAI \\
```

Bảng mức độ hoàn thành (dòng 53-67), theo trạng thái ngày 21/12/2026:

| Mô-đun | Trạng thái | Ghi chú |
|---|---|---|
| Xác thực, người dùng | Một phần | Có màn quản lý tài khoản; chưa có màn đổi mật khẩu |
| Lớp học, chương | Hoàn thành | |
| Tài liệu, câu hỏi | Hoàn thành | Còn lỗi hiển thị tên tệp tiếng Việt |
| Đề thi, giao đề | Hoàn thành | Thao tác được cả trên giao diện và qua trợ lý AI |
| Làm bài, chấm điểm | Hoàn thành về mã | Chưa có kiểm thử tích hợp |
| Kết quả, thống kê | Hoàn thành về mã | Có điểm từng sinh viên và biểu đồ phân bố; chưa có kiểm thử tích hợp |
| AI Agent | Một phần | Đủ 5 tool, khung chat, nhật ký; chưa đánh giá với LLM thật |
| Triển khai HTTPS | Chưa xác nhận | Đã có cấu hình; chưa có bằng chứng chạy trên VPS |

**Giữ nguyên `[điền]`** ở Bảng kết quả đánh giá Agent, Bảng chỉ tiêu (dòng 118-148), cấu hình VPS (dòng 33) và `ket_luan.tex:10-12` cho tới khi có số liệu thật.

## V10. Framework và băm mật khẩu

PI 3.3 yêu cầu Agent xây bằng một framework, nhưng Chương 2 đến 4 chưa nêu tên.

`chuong_2.tex:230`, trước:

```latex
    \item Phát triển: TypeScript, Angular, Node.js và Express, Prisma, PostgreSQL, Zod; kiểm thử bằng Vitest;
```

Sau:

```latex
    \item Phát triển: TypeScript, Angular, Node.js và Express, Prisma, PostgreSQL, Zod; Vercel AI SDK để kết nối LLM; kiểm thử bằng Vitest;
```

`chuong_2.tex:174`, trước: `Mật khẩu băm; JWT; kiểm tra quyền ở máy chủ`

Sau: `Mật khẩu băm bằng Argon2id; JWT có thời hạn; kiểm tra quyền ở máy chủ`
