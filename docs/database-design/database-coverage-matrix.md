# Ma trận truy vết chức năng → dữ liệu

Trạng thái **UI** = có giao diện/luồng trong source nhưng chưa lưu API; **Thiết kế** = bảng đích; **Tĩnh/dẫn xuất** = không cần bảng. Chi tiết nguồn và khác biệt demo xem [project-analysis.md](project-analysis.md).

| Module | Chức năng | Dữ liệu cần lưu / truy xuất / cập nhật | Bảng liên quan | Trạng thái |
|---|---|---|---|---|
| Public Home | Hero, nội dung, điều hướng | Không có giao dịch; ảnh/text trong source | — | Tĩnh; CMS cần xác nhận |
| Public Home | Chọn ngày, số khách, kiểm tra phòng | Truy vấn loại/phòng/block/giá; draft chỉ ở route đến khi gửi | `room_types`, `rooms`, `room_blocks`, `room_rates` | UI; chưa có availability API |
| Public Rooms | Danh mục chín loại, ảnh, mô tả, capacity, khu | Đọc danh mục và giá tham khảo mỗi đêm | `room_types`, `room_rates` | API/CSDL; 9 giá đề xuất USD |
| Public Golf | Danh mục sáu sân | Đọc tên, loại, số hố, mô tả, ảnh và giá tham khảo theo kỳ | `golf_courses`, `golf_rates` | 6 giá đề xuất USD đã cấu hình từ 16/11/2026; chưa có Tee Time |
| Public Course Guide | Overview, information, layout, facilities, gallery | Đọc chi tiết sân/hố/ảnh/tiện ích nếu được cấu hình | `golf_courses`, `golf_course_holes`, `golf_course_gallery`, `golf_facilities` | UI; dữ liệu chưa đủ giữ NULL/không có dòng |
| Public Golf | Book this course | Chuyển course ID, draft tạm | `golf_courses`; `golf_bookings` chỉ khi gửi | UI |
| Public Wellness | Giới thiệu Spa, Yoga và trải nghiệm | Đọc giá tham khảo từ danh mục dịch vụ | `wellness_services`, `wellness_rates`, `leisure_experiences` | API/CSDL; 5 giá Wellness và 2 giá trải nghiệm đề xuất USD |
| Public Reserve Stay | Gửi hạng phòng, mã phòng mong muốn (nếu chọn một phòng), ngày, số khách, số phòng, notes/contact | Kiểm tra phòng theo ngày; tạo booking + từng phòng và mã mong muốn + snapshot liên hệ; đọc/cập nhật status | `room_types`, `rooms`, `room_blocks`, `stay_bookings`, `stay_booking_rooms`, `booking_contacts`, `booking_status_events` | API/CSDL; chỉ giữ chỗ khi Admin xác nhận |
| Public Reserve Golf | Gửi sân, ngày/giờ, 1–8 người, add-on/contact | Tạo yêu cầu, add-on; tee time NULL đến khi xác nhận | `golf_bookings`, `golf_booking_addons`, `golf_addons`, `booking_contacts`, `tee_times`, `booking_status_events` | UI → Thiết kế |
| Public Reserve Wellness | Gửi liệu trình, ngày/giờ, contact | Tạo yêu cầu; cập nhật lịch xác nhận | `wellness_bookings`, `booking_contacts`, `booking_status_events` | UI → Thiết kế |
| Public Reserve | Preview/login quay lại | Draft ở state/navigation; chưa cần lưu khi chưa submit | — | UI tạm; draft bền vững cần xác nhận |
| Public Inquire | Gửi liên hệ theo chủ đề | Tạo inquiry, trạng thái xử lý | `inquiries` | UI → Thiết kế |
| Public thông tin | Privacy/Terms/Careers/Sustainability | Nội dung tĩnh trong component | — | Tĩnh; CMS/tuyển dụng cần xác nhận |
| Customer Auth | Đăng ký/đăng nhập/đăng xuất | Account, hash, quyền, profile; auth token theo backend chọn | `accounts`, `roles`, `account_roles`, `customer_profiles` | local/sessionStorage → Thiết kế |
| Customer Auth | Quên/đặt lại mật khẩu | Token băm một lần, hết hạn 30 phút; thay hash và tăng phiên để thu hồi phiên cũ | `accounts`, `account_password_resets`, `audit_events` | API/CSDL; cần cấu hình SMTP thật |
| Customer Profile | Xem/sửa thông tin | Đọc/cập nhật tên, email, phone | `accounts`, `customer_profiles` | UI → Thiết kế |
| Customer Settings/Language | Chọn ngôn ngữ/thông báo/chuyển động | Đọc/cập nhật preference | `account_preferences` | UI → Thiết kế |
| Customer Account | Hạng, điểm, tình trạng, quick links | Tổng hợp profile/membership/points/booking | `memberships`, `membership_tiers`, `point_transactions`, các booking | Dẫn xuất từ bảng nguồn |
| Customer Reservations | Danh sách và chi tiết đặt dịch vụ | Đọc booking/status/history/contact | Sáu bảng booking/request, `booking_status_events`, `booking_contacts` | UI → Thiết kế |
| Customer Hotel | Lọc loại phòng, xem chi tiết, đặt | Đọc loại/giá; booking khi gửi | `room_types`, `room_rates`, `stay_bookings`, `stay_booking_rooms` | API/CSDL; giá tham khảo, booking yêu cầu |
| Customer Golf | Sáu sân, add-on, yêu cầu ngày/người chơi | Đọc course/add-on, tạo booking, gán người chơi nếu thu thông tin | `golf_courses`, `golf_addons`, `golf_bookings`, `golf_booking_addons`, `golf_booking_players` | UI → Thiết kế |
| Customer Wellness | Chọn liệu trình, ngày/giờ, notes | Đọc dịch vụ/giá, tạo booking, đọc trạng thái | `wellness_services`, `wellness_rates`, `wellness_bookings` | API/CSDL; giá tham khảo, booking yêu cầu |
| Customer Dining | Khu, ngày/giờ, party, dịp, notes | Đọc khu/bàn; tạo yêu cầu; cập nhật bàn/server | `dining_areas`, `dining_tables`, `dining_bookings`, `booking_status_events` | UI → Thiết kế |
| Customer Experiences | Sailing/tasting, ngày/giờ, notes | Đọc danh mục/giá; tạo booking; đọc status | `leisure_experiences`, `leisure_bookings`, `booking_status_events` | API/CSDL; giá tham khảo, booking yêu cầu |
| Customer Golf Academy | Program, level, format, participants, date/time, notes | Đọc chương trình/giá/thời lượng khi được cấu hình; tạo yêu cầu; xem lịch sử và trạng thái | `academy_programs`, `academy_requests`, `booking_status_events` | API/CSDL; yêu cầu chờ phân giảng viên |
| Customer Membership | Hạng và quyền lợi | Đọc/cập nhật lịch sử membership, map benefit | `membership_tiers`, `memberships`, `membership_benefits`, `tier_benefits` | UI → Thiết kế |
| Customer Points | Điểm và lịch sử | Ghi sổ delta, đọc tổng/sự kiện nguồn | `point_transactions`, `memberships`, `invoices` | UI → Thiết kế; chính sách cần xác nhận |
| Customer Offers | Danh sách, áp dụng ưu đãi | Đọc offer; ghi redemption khi đủ điều kiện | `offers`, `offer_redemptions`, `invoices` | UI → Thiết kế; điều kiện cần xác nhận |
| Customer Help | Gửi ticket và trao đổi | Tạo ticket/messages, cập nhật assignee/status | `support_tickets`, `support_messages` | UI → Thiết kế |
| Admin Layout | Sidebar/header, lọc, chuyển trang | Không lưu điều hướng; thông báo đọc/chưa đọc | `notifications`, `account_preferences` | UI/dẫn xuất |
| Admin Access/Login/Profile | Đăng nhập, hồ sơ, vai trò | Account, staff profile, role; audit cập nhật | `accounts`, `roles`, `account_roles`, `staff_profiles`, `audit_events` | Demo → Thiết kế |
| Admin Access | Quên/đặt lại mật khẩu | Token băm một lần, email đúng quyền Admin, hết hạn 30 phút; thu hồi phiên cũ | `accounts`, `account_roles`, `staff_profiles`, `account_password_resets`, `audit_events` | API/CSDL; cần cấu hình SMTP thật |
| Admin Staff | Mời nhân viên resort chung, vận hành Golf, therapist hoặc giảng viên; lọc danh bạ, xem ca hiện tại và trạng thái phục vụ; bật/tắt tài khoản | Tài khoản, vai trò, chức danh, lời mời, ca thực tế; trạng thái phục vụ suy từ booking Spa/Academy đã xác nhận | `accounts`, `roles`, `account_roles`, `staff_profiles`, `staff_invitations`, `therapist_availability`, `instructor_availability`, `staff_shifts`, `wellness_bookings`, `academy_requests`, `audit_events` | API/CSDL; Golf và các nhóm khác chưa có gán nhân viên trực tiếp cho booking nên chỉ hiển thị trạng thái ca |
| Admin Dashboard | KPI và việc cần xử lý | Tổng hợp booking, doanh thu, ticket, notification | Booking, `invoices`, `payments`, `support_tickets`, `notifications` | Dẫn xuất; không tạo bảng KPI |
| Admin Reservations | Xem chi tiết và xác nhận các yêu cầu có nguồn lực phù hợp | Booking, nhân viên/phòng/slot/bàn được phân, thời điểm xác nhận, sự kiện trạng thái | Sáu bảng booking/request, `booking_status_events`, `audit_events`, `rooms`, `tee_times`, `dining_tables`, `wellness_rooms`, `therapist_availability`, `instructor_availability` | API/CSDL; Stay, Golf, Wellness, Dining và Academy có kiểm tra nguồn lực; Leisure vẫn chờ quy tắc |
| Admin Hotel | Danh sách phòng, trạng thái, phân phòng | Room/type, housekeeping, block, booking room | `rooms`, `room_types`, `room_blocks`, `stay_booking_rooms`, `audit_events` | Demo/state → Thiết kế |
| Admin Golf | Sân, tee time, booking, tình trạng sân | Course/slot, booking/player, facility/report | `golf_courses`, `tee_times`, `golf_bookings`, `golf_booking_players`, `golf_facilities`, `golf_condition_reports` | Demo East/West lệch source; đích sáu sân |
| Admin Wellness | Xác nhận lịch hẹn bằng phòng và therapist có ca làm, kiểm tra trùng thời lượng | Service, booking, room, staff, ca làm, trạng thái và lịch sử | `wellness_services`, `wellness_bookings`, `wellness_rooms`, `staff_profiles`, `therapist_availability`, `booking_status_events` | API/CSDL; cần nhập ca và phòng thật |
| Admin Golf Academy | Cấu hình thời lượng chương trình, nhập/đóng ca giảng viên, xác nhận buổi học | Thời lượng, ca có người tạo, giảng viên được phân, thời điểm kết thúc, lịch sử trạng thái | `academy_programs`, `instructor_availability`, `academy_requests`, `staff_profiles`, `staff_invitations`, `booking_status_events`, `audit_events` | API/CSDL; chỉ xác nhận khi ca bao phủ trọn buổi và không trùng lịch |
| Admin Dining | Bàn/khu, lịch, server, trạng thái | Table/area, booking, staff | `dining_tables`, `dining_areas`, `dining_bookings`, `staff_profiles` | Demo → Thiết kế |
| Admin Customers | Hồ sơ khách và hoạt động | Đọc/cập nhật account/profile, booking, membership | `accounts`, `customer_profiles`, `memberships`, các booking, `audit_events` | Demo → Thiết kế |
| Admin Finance | Hóa đơn/thu/chi/giao dịch | Invoice/line/payment và expense; tổng hợp báo cáo | `invoices`, `invoice_lines`, `payments`, `expenses` | Demo → Thiết kế |
| Admin Inventory | Danh mục, địa điểm, nhập/xuất, mức tối thiểu | Item/location/movement; số dư tính SUM | `inventory_items`, `inventory_locations`, `inventory_movements` | Demo → Thiết kế |
| Admin Analytics | Biểu đồ/KPI theo kỳ | Truy vấn booking/invoice/payment/expense/stock | Booking, `invoices`, `payments`, `expenses`, `inventory_movements` | Dẫn xuất; không bảng biểu đồ |
| Admin Settings | Property, vận hành, notification/access/appearance | Thuộc tính chung và key/value cấu hình; lịch sử đổi | `property_settings`, `system_settings`, `audit_events` | State → Thiết kế |
| Backend | Health check MySQL | Không có bản ghi nghiệp vụ | — | Hiện có; read-only |
| Shared UI | Reveal, navbar/footer, responsive, filter, search | Không cần lưu animation/viewport/query tạm | — | Không cần DB |

## Kiểm tra ngược theo nhóm bảng

- Identity: `accounts`, `roles`, `account_roles`, `customer_profiles`, `staff_profiles`, `account_preferences` → Auth, hồ sơ, quyền.
- Resort/Golf/Wellness/Dining/Leisure/Academy: danh mục + tài nguyên + yêu cầu + bảng nối → Public, Customer, Admin cùng đọc một nguồn.
- Loyalty/Finance: membership, point, offer, invoice, payment, expense → hồ sơ khách, báo cáo và lịch sử giao dịch.
- Operations: inventory, settings, inquiry, support, notification, audit, status event → vận hành và kiểm tra.
- Không có bảng “dashboard”, “biểu đồ”, “lọc” hoặc “hero animation” vì là phép tính hoặc trạng thái UI. Mọi bảng còn lại được chỉ rõ trong các hàng trên.
