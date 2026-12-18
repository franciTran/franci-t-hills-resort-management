# Tài khoản nhân viên và khôi phục mật khẩu

## Quên mật khẩu Admin và khách hàng

Hai trang `/admin/login` và `/login` có liên kết **Forgot your password?**. Người dùng nhập email, hệ thống gửi liên kết đặt lại dùng một lần, hết hạn sau 30 phút. API luôn trả cùng thông báo cho email có hoặc không có tài khoản. Token chỉ lưu dưới dạng SHA-256 trong `account_password_resets`; mật khẩu mới lưu bằng bcrypt. Khi đặt lại thành công, `session_version` tăng để phiên đăng nhập cũ không còn hợp lệ.

Để **gửi email thật**, điền các biến sau trong `backend/.env` trên máy triển khai (không đưa mật khẩu SMTP vào repository hoặc chat):

```dotenv
SMTP_HOST=mail.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASSWORD=your-smtp-secret
SMTP_FROM="FRANCI.T HILLS <verified-sender@example.com>"
PUBLIC_APP_ORIGIN=http://localhost:5173
```

Với cổng 465, dùng `SMTP_SECURE=true`; với cổng 587, dùng `false` để yêu cầu STARTTLS. `SMTP_FROM` phải là địa chỉ người gửi được nhà cung cấp mail cho phép. `PUBLIC_APP_ORIGIN` phải là địa chỉ frontend thực tế, không lấy từ request của người dùng. Khởi động lại backend sau khi cấu hình. Khi chưa đủ cấu hình, API báo chưa thể gửi mail; hệ thống không hiện token trên web.

Trong lúc chưa có SMTP, chủ dự án có thể khôi phục Admin **trực tiếp trên máy có quyền truy cập CSDL** bằng:

```powershell
cd "D:\FRANCI-T-HILLS\FRANCI-T-HILLS-GOLF-AND-RESORT"
powershell -File .\backend\reset-admin-password.ps1
```

Lệnh yêu cầu nhập mật khẩu mới ở ô ẩn, kiểm tra đúng `francit_hills` và tài khoản có role Admin; không tạo lại tài khoản và không in mật khẩu. Đây là công cụ khôi phục cục bộ, không phải API công khai.

## Quản lý nhân viên Spa và Golf Academy

Admin vào `/admin/staff`, chọn nhóm nhân viên resort chung, vận hành Golf, therapist hoặc giảng viên Golf rồi nhập tên và email thật. Với nhóm resort chung, Admin nhập thêm chức danh thực tế. Hệ thống tạo tài khoản tắt và một lời mời dùng một lần, hết hạn 24 giờ. Admin sao chép liên kết và chuyển riêng cho nhân viên; ứng dụng chưa tự gửi lời mời qua email. Nhân viên tự đặt mật khẩu tại `/staff/activate`. Chỉ nhân viên đã kích hoạt mới có trạng thái active. Các vai trò này không có quyền vào khu Admin.
Admin cũng có thể nhập ca làm việc thực tế trên cùng trang. Một yêu cầu Spa chỉ được xác nhận trong Admin Reservations khi có phòng trị liệu đang hoạt động và therapist đã kích hoạt có ca bao phủ trọn thời lượng liệu trình; hai nguồn lực phải không trùng lịch đã xác nhận. Không thể đóng ca có lịch đã xác nhận. Cổng đăng nhập nhân viên vẫn chưa có.

Admin vào `/admin/academy` để điền thời lượng buổi học đã được xác nhận cho từng chương trình và ca làm thực tế của giảng viên đã kích hoạt. Admin Reservations chỉ xác nhận yêu cầu Academy khi ca bao phủ toàn bộ buổi học và giảng viên không có lịch đã xác nhận trùng giờ. Hệ thống không tự tạo thời lượng, ca làm, giảng viên hay giá mới. Không thể đóng ca đang có buổi học đã xác nhận.

Danh bạ Staff hiển thị ca hiện tại/ca tiếp theo của bốn nhóm và suy ra “đang phục vụ khách” từ buổi Spa hoặc Academy **đã xác nhận, gắn đúng nhân viên và đang diễn ra**. Nhân viên resort chung và Golf Operations có ca làm trong `staff_shifts`; booking sân và các dịch vụ khác hiện chưa gán nhân viên cụ thể nên giao diện không khẳng định họ đang phục vụ một khách nào. Admin chưa có lịch ca được cấu hình sẽ hiện rõ là chưa theo dõi lịch.

Các migration bổ sung cột/bảng cho database đang dùng gồm `backend/migrateAccountRecovery.js`, `backend/migrateTherapistAvailability.js`, `backend/migrateAcademyScheduling.js` và `backend/migrateStaffShifts.js`; **không chạy lại toàn bộ** `docs/database-design/database.sql` trên database vận hành.
