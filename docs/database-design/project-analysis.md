# Rà soát toàn dự án FRANCI.T Hills Golf & Resort

Ngày rà soát: 2026-11-10. Nguồn: `src/App.jsx`, toàn bộ `src/pages/`, `src/admin/components/`, `src/components/`, `src/context/`, `src/hooks/`, `src/utils/`, `src/data/`, `backend/server.js`, `backend/config/db.js`, các test Golf. Không xem `dist/` hoặc `node_modules/` là nguồn nghiệp vụ.

Phạm vi trình bày: **17 nhóm luồng** thuộc Public, Customer, Admin; [ma trận truy vết](database-coverage-matrix.md) tách thành **43 chức năng/luồng**, gồm cả Backend health check và UI dùng chung.

## Hiện trạng kỹ thuật

- Frontend React/Vite có ba khu: Public, Customer, Admin. React Router định tuyến; các form và dashboard phần lớn dùng state hoặc dữ liệu mảng tại frontend.
- Backend Express hiện chỉ có trang gốc và `/api/health` kiểm tra MySQL. Chưa có API nghiệp vụ, xác thực server, lưu booking, thanh toán hay quản trị.
- Customer đăng ký bằng localStorage và giữ đăng nhập qua sessionStorage; Admin dùng tài khoản demo trong context. Đây không phải cơ chế lưu trữ hoặc bảo mật sản xuất. Mô hình `accounts/roles/profiles` là đích triển khai, không khẳng định backend đã dùng.
- `golfData.js`: sáu sân, quy tắc 1–8 người, ba add-on; cấu hình giá/tee time chưa có. `wellnessData.js`: danh mục liệu trình và giá **minh họa**. `Rooms.jsx`, `Reserve.jsx`, `CustomerHotel.jsx` chứa dữ liệu phòng lặp. Các danh mục này cần nguồn quản lý thống nhất khi có backend, nhưng DDL không seed giá/lịch/slot.
- `useScrollReveal`, Reveal, Navbar/Footer, ngôn ngữ và các trang thông tin chỉ tạo UI/chuyển động; chúng không đòi bảng giao dịch. Tuỳ chọn ngôn ngữ hoặc thông báo theo tài khoản có bảng `account_preferences`.

## Các luồng đã thể hiện trong code và đích dữ liệu

| Khu/module | Luồng UI hiện có | Hiện trạng lưu | Đích CSDL |
|---|---|---|---|
| Public trang chủ, Rooms | Khám phá phòng, kiểm tra ngày/người/phòng, mở Reserve | Danh mục/phần lớn giá hardcode, lựa chọn trong state/route | `room_types`, `room_rates`, `rooms`, `room_blocks`, `stay_bookings`, `stay_booking_rooms` |
| Public Golf, Course Guide | Sáu sân, thông tin/course layout/gallery nếu có, chọn sân để đặt | `golfData.js`; không có tee time thật | `golf_courses`, `golf_course_holes`, `golf_course_gallery`, `golf_facilities`, `tee_times`, `golf_rates` |
| Public Wellness | Danh mục trải nghiệm, liên kết đặt | `wellnessData.js` | `wellness_services`, `wellness_rates` |
| Public Reserve | Stay/Golf/Wellness, contact, ghi chú, quay lại sau login | State router; thông báo xác nhận trên UI không phải bản ghi | Ba bảng booking, bảng nối, `booking_contacts`, `booking_status_events` |
| Public Inquire | Form liên hệ theo chủ đề/ngày | State, không gửi API | `inquiries` |
| Customer Auth/Profile/Settings | Đăng ký, đăng nhập, đổi profile, ngôn ngữ/cài đặt | Local/sessionStorage | `accounts`, `customer_profiles`, `account_preferences`, `roles` |
| Customer dashboard/reservations | Tổng quan, lịch sử đặt, trạng thái | Demo/không kết nối | Tổng hợp từ booking, hóa đơn, điểm, thông báo; không tạo bảng dashboard |
| Customer Hotel/Golf/Wellness | Xem danh mục, gửi yêu cầu dịch vụ | UI/form; chưa có API | Danh mục + booking tương ứng |
| Customer Dining/Experiences | Chọn khu bàn, ẩm thực, sailing/tasting và gửi yêu cầu | Mảng trong page, state | `dining_areas`, `dining_tables`, `dining_bookings`, `leisure_experiences`, `leisure_bookings` |
| Customer Golf Academy | Chọn chương trình, trình độ, hình thức, số học viên, lịch | Mảng trong page, state | `academy_programs`, `academy_requests` |
| Customer Membership/Points/Offers | Hạng, quyền lợi, điểm, ưu đãi | Demo/UI | `membership_tiers`, `memberships`, `membership_benefits`, `tier_benefits`, `point_transactions`, `offers`, `offer_redemptions` |
| Customer Help | Gửi yêu cầu hỗ trợ, nội dung phản hồi | State | `support_tickets`, `support_messages` |
| Admin Reservations/Hotel | Xem/cập nhật booking, phòng và tình trạng phòng | Demo trong page; cập nhật state | Booking, `rooms`, `room_blocks`, `booking_status_events`, `audit_events` |
| Admin Golf/Wellness/Dining | Xem lịch, nguồn lực, trạng thái, nhân sự | Demo trong page; Admin Golf còn East/West trái sáu sân public | Sáu sân chuẩn, booking, tee time khi cấu hình, báo cáo sân, wellness room/therapist, bàn/server |
| Admin Customers/Access/Profile | Khách, nhân viên/quản trị, phân quyền | Demo | `accounts`, `roles`, `account_roles`, hai loại profile, `audit_events` |
| Admin Finance/Inventory/Analytics | Doanh thu, chi phí, tồn kho, báo cáo | Demo/derived | `invoices`, `invoice_lines`, `payments`, `expenses`, `inventory_*`; analytics là truy vấn tổng hợp |
| Admin Settings/notifications | Thuộc tính khu nghỉ, vận hành, cảnh báo, truy cập | State | `property_settings`, `system_settings`, `notifications`, `account_preferences` |

## Ranh giới và khoảng trống

- Trang Privacy, Terms, Careers, Sustainability và Footer là nội dung tĩnh hiện tại. Không tạo CMS, tuyển dụng hay bảng RAG khi chưa có quy trình quản trị nội dung/ứng tuyển. Nếu CMS là yêu cầu vận hành, phải xác nhận rồi thiết kế.
- `AdminGolf.jsx` còn dữ liệu East/West và trạng thái demo; chỉ sáu ID trong `golfData.js` là danh mục sân được xác định. Không chép East/West vào CSDL.
- Giá trong UI, phòng demo, người dùng demo, lịch demo, các mốc doanh thu đều không phải dữ liệu vận hành xác nhận. DDL chỉ định nghĩa chỗ lưu, không `INSERT` hoặc tạo tee time.
- Gửi form hiện chưa lưu thật. Bảng nêu trong tài liệu là **thiết kế đích**, không khẳng định chức năng đã hoạt động với database.
- `/admin/profile` hiện nằm ngoài `ProtectedAdminRoute` trong `src/App.jsx`. Khi triển khai backend, API đọc/sửa hồ sơ quản trị vẫn phải kiểm tra quyền tại server; cần chỉnh route ở một nhiệm vụ source code riêng.
- Dữ liệu trên màn hình có thể lệch nhau: tên phòng/giá giữa Public, Reserve, Customer và Admin; Wellness giá demo; trạng thái Admin và thiết kế đề xuất. Cần một nguồn danh mục và quy tắc nghiệp vụ trước triển khai API.

## Kiểm tra ngược

- Mỗi bảng trong SQL có ít nhất một chức năng ở [ma trận](database-coverage-matrix.md). Các danh mục, tài nguyên, yêu cầu, giao dịch, lịch sử và cấu hình đều có vai trò riêng.
- Các phép tìm kiếm, lọc, KPI, biểu đồ, animation, điều hướng và lựa chọn chưa gửi là dữ liệu dẫn xuất/tạm; không tạo bảng tương ứng.
- Lưu yêu cầu và xác nhận phải là hai trạng thái khác nhau. Booking được tạo khi khách gửi yêu cầu; tee time, phòng, therapist, bàn hoặc instructor chỉ gán khi nguồn lực được kiểm tra. Giá chỉ xác nhận khi chính sách giá thật được cấu hình; invoice/payment không sinh từ số demo.
- Quy tắc chống trùng nguồn lực, kiểm soát slot, tính tổng hóa đơn, quyền cập nhật và đồng bộ customer/booking cần transaction/backend. CHECK/FK một hàng không thể thay thế.
