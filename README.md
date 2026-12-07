# F-Scholarship — Nền tảng Ôn tập ĐGNL & Học bổng Trường THPT FPT Cần Thơ

Nền tảng ôn tập trực tuyến hai môn **Toán** và **Ngữ Văn** dành cho học sinh THCS chuẩn bị tham gia kì thi **Đánh giá năng lực (ĐGNL) đầu vào** và **Kì thi Học bổng** của **Trường THPT FPT Cần Thơ**.

## Tính năng chính

### Phân hệ Học sinh (Student)
- **Đăng nhập linh hoạt**: Hỗ trợ Email/Mật khẩu và đăng nhập Google (Firebase Auth).
- **Hoàn thiện hồ sơ & Pháp lý**: Thu thập Họ tên, Lớp, Trường THCS, ảnh đại diện (Cloudinary) và xác nhận Điều khoản sử dụng & Cam kết bảo mật.
- **Luyện tập kèm AI Tutor**: Luyện câu hỏi theo môn và dạng/chủ đề, chấm tức thì, xem lời giải chi tiết và trao đổi trực tiếp với AI Tutor gợi ý từng bước.
- **Luyện đề thi thử**: Đề bấm giờ chuẩn cấu trúc ĐGNL và Học bổng, tự động chấm điểm và giải thích từng câu.
- **Theo dõi dạng bài còn kém**: Biểu đồ thống kê tỷ lệ làm sai theo từng chuyên đề và nút luyện nhanh ngay với AI Tutor.

### Phân hệ Quản trị (Admin)
- **Theo dõi & Đánh giá điểm yếu toàn hệ thống**: Biểu đồ tỷ lệ làm sai theo dạng bài, danh sách câu hỏi sai nhiều nhất, bật cờ **Đẩy mạnh ôn tập** để ưu tiên hiển thị cho toàn bộ học sinh.
- **Quản lý Dạng / Chủ đề & Ngân hàng câu hỏi**: Thêm/sửa/xóa chuyên đề và câu hỏi, tải ảnh minh họa qua Cloudinary, cấu hình gợi ý sư phạm cho AI Tutor.
- **Quản lý Đề ôn tập**: Tạo/chỉnh sửa đề thi, chọn câu hỏi từ ngân hàng, cấu hình thời gian, xuất bản hoặc lưu nháp.
- **Quản lý Người dùng**: Tìm kiếm theo tên/lớp/trường/email, theo dõi tiến độ, phân quyền Admin/Student và khóa/mở khóa tài khoản.

## Cài đặt & Chạy dự án

1. Cài đặt thư viện:
   ```bash
   npm install
   ```

2. Sao chép tệp cấu hình môi trường:
   ```bash
   cp .env.example .env
   ```
   Điền các biến môi trường của **Firebase**, **Cloudinary** (Unsigned Upload Preset) và **Gemini API Key** (tùy chọn cho AI Tutor trực tuyến).

   > Lưu ý: Nếu chưa điền `.env`, ứng dụng tự động vận hành ở **Chế độ trải nghiệm nhanh** với dữ liệu mẫu lưu cục bộ để bạn dùng thử ngay cả hai vai trò Học sinh và Admin.

3. Khởi chạy môi trường phát triển:
   ```bash
   npm run dev
   ```

4. Triển khai Firestore Security Rules lên Firebase:
   ```bash
   firebase deploy --only firestore:rules
   ```
