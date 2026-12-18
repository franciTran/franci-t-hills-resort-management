// Complete factual data tables derived 100% from codebase & database audit

export const ABBREVIATIONS = [
  ["AI", "Artificial Intelligence", "Trí tuệ nhân tạo"],
  ["API", "Application Programming Interface", "Giao diện lập trình ứng dụng"],
  ["BOM", "Byte Order Mark", "Dấu thứ tự byte (chuẩn UTF-8 Excel)"],
  ["CORS", "Cross-Origin Resource Sharing", "Chia sẻ tài nguyên khác nguồn"],
  ["CSDL", "Database", "Cơ sở dữ liệu"],
  ["CSS", "Cascading Style Sheets", "Bảng định kiểu xếp tầng"],
  ["CSV", "Comma-Separated Values", "Tệp dữ liệu phân tách bằng dấu phẩy"],
  ["DDL", "Data Definition Language", "Ngôn ngữ định nghĩa dữ liệu"],
  ["ERD", "Entity-Relationship Diagram", "Sơ đồ thực thể – mối quan hệ"],
  ["FK", "Foreign Key", "Khóa ngoại"],
  ["HTML", "HyperText Markup Language", "Ngôn ngữ đánh dấu siêu văn bản"],
  ["HTTP", "Hypertext Transfer Protocol", "Giao thức truyền tải siêu văn bản"],
  ["JSON", "JavaScript Object Notation", "Định dạng trao đổi dữ liệu JSON"],
  ["JWT", "JSON Web Token", "Mã thông báo xác thực web JSON"],
  ["KTV", "Wellness / Spa Therapist", "Kỹ thuật viên trị liệu Wellness và Spa"],
  ["LLM", "Large Language Model", "Mô hình ngôn ngữ lớn"],
  ["PDF", "Portable Document Format", "Định dạng tài liệu di động"],
  ["PIN", "Personal Identification Number", "Mã số định danh cá nhân (6 chữ số)"],
  ["PK", "Primary Key", "Khóa chính"],
  ["REST", "Representational State Transfer", "Kiến trúc chuyển đổi trạng thái biểu diễn"],
  ["SHA-256", "Secure Hash Algorithm 256-bit", "Thuật toán băm mật mã an toàn 256-bit"],
  ["SMTP", "Simple Mail Transfer Protocol", "Giao thức truyền tải thư điện tử đơn giản"],
  ["SPA", "Single-Page Application", "Ứng dụng web trang đơn"],
  ["SQL", "Structured Query Language", "Ngôn ngữ truy vấn có cấu trúc"],
  ["UI/UX", "User Interface / User Experience", "Giao diện và trải nghiệm người dùng"],
  ["URL", "Uniform Resource Locator", "Địa chỉ định vị tài nguyên thống nhất"],
  ["VAT", "Value Added Tax", "Thuế giá trị gia tăng (8%)"],
];

export const TECH_STACK_ROWS = [
  ["React & React DOM", "19.2.8", "Thư viện xây dựng giao diện SPA theo thành phần (Component-based)"],
  ["React Router DOM", "7.18.2", "Định tuyến phía máy khách cho 3 phân khu Public, /account/* và /admin/*"],
  ["Vite", "8.2.2", "Công cụ biên dịch, máy chủ phát triển cục bộ (host: true) và proxy /api"],
  ["Tailwind CSS", "4.3.3", "Khung định kiểu tiện ích và thiết kế đáp ứng Desktop – Mobile"],
  ["Node.js & Express", "Express ^5.3.0", "Môi trường thực thi và khung xây dựng RESTful API phía máy chủ"],
  ["MySQL & mysql2", "mysql2 ^3.24.6", "Hệ quản trị CSDL quan hệ MySQL 8.0 (InnoDB, utf8mb4) và kết nối Pool"],
  ["Bcrypt & JWT", "bcrypt ^6.0.0; jwt ^9.0.3", "Băm mật khẩu (cost 12) và xác thực phiên bằng Cookie HttpOnly"],
  ["Nodemailer", "^10.6.3", "Gửi email khôi phục mật khẩu và phản hồi yêu cầu liên hệ qua SMTP"],
  ["Google Gemini REST API", "v1beta (HTTP fetch)", "Mô hình ngôn ngữ cho AI Concierge Cáo Fini (mặc định gemini-3.5-flash-lite)"],
  ["Oxlint & node:test", "oxlint 1.79.0; Node built-in", "Kiểm tra tĩnh mã nguồn và chạy kiểm thử đơn vị, kiểm thử tích hợp"],
];

export const FUNCTIONAL_REQ_ROWS = [
  [
    "Khách vãng lai",
    "Khám phá thông tin & tra cứu",
    "Xem trang chủ, phòng nghỉ, sân Golf, Wellness (/, /rooms, /golf, /wellness); kiểm tra phòng trống & giờ phát bóng trống thực tế.",
  ],
  [
    "Khách vãng lai",
    "Liên hệ & Trợ lý AI Cáo Fini",
    "Gửi yêu cầu liên hệ (/inquire); trò chuyện ẩn danh với AI Concierge Cáo Fini, để lại SĐT gọi lại có đồng ý; đăng ký và khôi phục mật khẩu.",
  ],
  [
    "Thành viên (/account/*)",
    "Đặt 6 nhóm dịch vụ hợp nhất",
    "Đặt phòng lưu trú (chọn phòng ưu tiên), Sân Golf & phụ kiện, Học viện Golf, Wellness & Spa, Ẩm thực chọn bàn và Du thuyền hoàng hôn/Trải nghiệm.",
  ],
  [
    "Thành viên (/account/*)",
    "Hồ sơ, Loyalty & Thông báo",
    "Theo dõi lịch đặt chỗ, hạng thẻ thành viên, điểm thưởng, ưu đãi 5% lần đến kế tiếp; nhận thông báo chuông; cập nhật hồ sơ, đổi mật khẩu và phiếu hỗ trợ.",
  ],
  [
    "Quản trị & Nhân sự (/admin/*)",
    "Bảo mật & Vận hành dịch vụ",
    "Đăng nhập 2 lớp JWT + PIN 6 số (tự khóa khi rời trang); xác nhận/hủy/đặt hộ; nhận-trả phòng & dọn phòng 45 phút; điều hành Golf, Học viện, Spa, Ẩm thực, Du thuyền.",
  ],
  [
    "Quản trị & Nhân sự (/admin/*)",
    "Tài chính, Kho, Nhân sự & AI",
    "Quản lý nhân sự, ca làm việc, kho vật phẩm; phát hành hóa đơn (giảm 5%, phí DV 5%, VAT 8%), thu tiền, in Folio A4 đóng mộc, xuất .txt/.csv; giám sát AI & duyệt tri thức.",
  ],
];

export const NON_FUNCTIONAL_REQ_ROWS = [
  [
    "Bảo mật & Phân quyền",
    "Cô lập phiên Khách – Quản trị, chống tấn công XSS/CSRF/dò mật khẩu và bảo vệ thao tác nhạy cảm.",
    "Tách 2 cookie HttpOnly (franci_customer, franci_admin); Bcrypt cost 12; session_version; cổng PIN 6 số khóa 15 phút sau 5 lần sai.",
  ],
  [
    "Toàn vẹn giao dịch",
    "Tuyệt đối không đặt trùng phòng, vượt sức chứa chuyến tàu/sân Golf hoặc sai lệch tiền tệ.",
    "Dùng MySQL Transaction kết hợp khóa dòng SELECT ... FOR UPDATE; tính tiền hóa đơn bằng số nguyên cent và ràng buộc CHECK mức CSDL.",
  ],
  [
    "Đáp ứng đa thiết bị",
    "Hiển thị sang trọng, thao tác thuận tiện trên cả máy tính (Desktop) và điện thoại (Mobile < 768 px).",
    "Tailwind CSS v4 responsive; menu Mobile Drawer; khung chat AI neo visualViewport chống đẩy bàn phím iOS; ô nhập liệu tối thiểu 16 px.",
  ],
  [
    "Đa ngôn ngữ",
    "Chuyển đổi mượt mà giữa Tiếng Việt và Tiếng Anh trên toàn bộ Website, Cổng thành viên và Quản trị.",
    "LanguageContext kết hợp từ điển src/i18n/uiTranslations.js (682 mục dịch) và các cột song ngữ name_vi trong CSDL.",
  ],
  [
    "Tin cậy & Dự phòng AI",
    "Kiểm soát chi phí gọi API Gemini và bảo đảm khách hàng luôn được hỗ trợ khi AI gặp sự cố.",
    "Giới hạn tần suất (12 req/phút/IP, 6 req/phút/tài khoản); timeout 20 giây; tự động chuyển trạng thái needs_staff báo cho nhân viên.",
  ],
];

export const DB_DOMAIN_SUMMARY_ROWS = [
  ["1", "Tài khoản, Xác thực và Nhân sự", { text: "10", right: true }, "accounts, roles, account_roles, customer_profiles, staff_profiles, admin_pin_security, admin_gate_sessions, staff_invitations, account_password_resets, account_preferences"],
  ["2", "Danh mục dịch vụ, Bảng giá, Lịch và Kho", { text: "24", right: true }, "room_types, rooms, room_blocks, room_rates, golf_courses, tee_times, golf_addons, golf_facilities, golf_course_holes, golf_course_gallery, golf_condition_reports, golf_rates, wellness_services, wellness_rooms, wellness_activities, wellness_rates, dining_areas, dining_tables, leisure_experiences, sailing_daily_slots, academy_programs, inventory_locations, inventory_items, inventory_movements"],
  ["3", "Đặt chỗ, Vận hành và Ca làm việc", { text: "14", right: true }, "stay_bookings, stay_booking_rooms, golf_bookings, golf_booking_players, golf_booking_addons, wellness_bookings, dining_bookings, leisure_bookings, academy_requests, booking_contacts, booking_inventory_items, therapist_availability, instructor_availability, staff_shifts"],
  ["4", "Tài chính, Hóa đơn, Thành viên và Ưu đãi", { text: "12", right: true }, "membership_tiers, memberships, membership_benefits, tier_benefits, point_transactions, resort_visits, offers, offer_redemptions, invoices, invoice_lines, payments, expenses"],
  ["5", "Thông báo, Liên hệ và Hỗ trợ khách hàng", { text: "5", right: true }, "notifications, inquiries, inquiry_replies, support_tickets, support_messages"],
  ["6", "Trợ lý ảo AI Concierge (Cáo Fini)", { text: "4", right: true }, "ai_conversations, ai_messages, ai_guest_contacts, ai_knowledge"],
  ["7", "Cấu hình hệ thống và Kiểm toán", { text: "4", right: true }, "property_settings, system_settings, booking_status_events, audit_events"],
  [{ text: "Tổng", bold: true }, { text: "Toàn bộ cơ sở dữ liệu francit_hills", bold: true }, { text: "73", right: true, bold: true }, "71 bảng khởi tạo trong database.sql + 2 bảng bổ sung qua JS (sailing_daily_slots, inquiry_replies)"],
];

export const CORE_AUTH_STAY_SPEC_ROWS = [
  ["accounts", "id (PK), email (UQ), password_hash, display_name, status (active/disabled), session_version", "Lưu danh tính chung; tăng session_version vô hiệu hóa phiên cũ khi đổi mật khẩu."],
  ["admin_pin_security & admin_gate_sessions", "account_id (PK/FK), pin_hash, failed_attempts, locked_until; id (UUID PK), is_unlocked, expires_at", "Bảo vệ lớp thứ 2 bằng mã PIN 6 số cho quản trị viên, khóa 15 phút sau 5 lần sai."],
  ["rooms", "id (PK), room_type_id (FK), room_number (UQ), status, housekeeping_status (ready/cleaning/inspection), housekeeping_ready_at", "Quản lý phòng vật lý và mốc tự động hoàn tất dọn phòng sau 45 phút kể từ lúc trả phòng."],
  ["stay_bookings & stay_booking_rooms", "id (PK), customer_id (FK), arrival_date, departure_date, status; booking_id, room_type_id, room_id, preferred_room_id, checked_in_at, checked_out_at", "Khóa ngoại tổ hợp (room_id, room_type_id) và (preferred_room_id, room_type_id) đảm bảo đúng hạng phòng."],
];

export const CORE_FINANCE_SPEC_ROWS = [
  ["resort_visits", "id (PK), customer_id (FK), starts_on, ends_on, stay_booking_id (UQ), day_on, discount_source_visit_id (UQ self-FK)", "Gom chi tiêu theo từng lần đến; khi lần đến trước đạt 500 USD thì lần đến kế tiếp hưởng giảm 5%."],
  ["invoices", "id (PK), customer_id, visit_id, 7 khóa ngoại đặt chỗ độc quyền (UQ), gross_amount, discount_percent/amount, service_charge_percent/amount, tax_percent/amount, total_amount, status", "Ràng buộc CHECK đảm bảo đúng 1 dịch vụ/hóa đơn và total = gross - discount + service_charge + tax."],
  ["invoice_lines", "id (PK), invoice_id (FK), description, quantity, unit_amount, amount", "Lưu chi tiết từng dòng giá dịch vụ, dòng giảm giá âm, dòng phí phục vụ 5% và thuế VAT 8%."],
  ["payments & point_transactions", "payments(id, invoice_id, amount, currency, status, provider_reference UQ, paid_at); point_transactions(membership_id, points_delta, invoice_id)", "Chống thanh toán vượt số dư và chống trùng mã biên nhận; tự động cộng điểm và nâng hạng thành viên."],
];

export const AI_TABLES_SPEC_ROWS = [
  ["ai_conversations", "id (PK), customer_id (FK NULL), guest_hash (CHAR 64 NULL), status (open/needs_staff/resolved), created_at, updated_at", "Ràng buộc XOR: mỗi hội thoại thuộc hoặc khách đăng nhập hoặc mã băm SHA-256 khách vãng lai."],
  ["ai_messages", "id (PK), conversation_id (FK), sender (customer/assistant/admin), content (TEXT), created_at", "Lưu toàn bộ luồng trao đổi giữa khách, AI Cáo Fini và nhân viên resort theo thứ tự thời gian."],
  ["ai_guest_contacts", "conversation_id (PK/FK), guest_name, phone, service_type (stay/golf/other), consented_at", "Lưu riêng thông tin gọi lại của khách chưa đăng nhập sau khi có đồng ý rõ ràng (không lộ vào lịch sử chat)."],
  ["ai_knowledge", "id (PK), title, body, source_label, language (vi/en), status (draft/approved/archived), created_at, updated_at", "Kho tri thức resort; chỉ bản ghi ở trạng thái approved (có nguồn xác thực) mới được nạp cho AI."],
];

export const API_GROUPS_ROWS = [
  ["/api/customer", "customerAuth.js, customerServices.js", "Công khai / requireCustomer", "Đăng ký, đăng nhập, hồ sơ, đổi mật khẩu, thông báo, điểm thưởng, thẻ thành viên, phiếu hỗ trợ, kiểm tra phòng/bàn/spa."],
  ["/api/catalog & /api/golf", "catalog.js, sailingSchedule.js, server.js", "Công khai", "Danh mục phòng, golf, tee-time còn chỗ, wellness, ẩm thực, giải trí, học viện, chuyến du thuyền, vật phẩm kho và ưu đãi."],
  ["/api/customer/reservations", "reservations.js", "requireCustomer", "Tạo yêu cầu đặt chỗ cho 6 nhóm dịch vụ và truy xuất lịch sử đặt chỗ hợp nhất kèm trạng thái vòng đời."],
  ["/api/inquiries, /api/staff, /api/password-reset", "inquiries.js, staffActivation.js, passwordReset.js", "Công khai / Token SHA-256", "Tiếp nhận liên hệ khách, kích hoạt tài khoản nhân sự qua lời mời 24 giờ, yêu cầu và xác nhận đặt lại mật khẩu."],
  ["/api/admin & /api/admin/data/*", "adminAuth.js, adminData.js, adminBookingOperations.js, adminGolfRounds.js, adminStayOccupancy.js", "requireAdminSession / requireAdmin (PIN)", "Đăng nhập, cài đặt/mở khóa/khóa PIN 6 số; xác nhận/hủy/đặt hộ; check-in/out phòng; vận hành lượt golf; bảng tổng hợp & phân tích."],
  ["/api/admin/staff, /academy, /catalog, /sailing, /operations, /relations, /loyalty", "adminStaff.js, adminAcademy.js, adminCatalog.js, sailingSchedule.js, adminOperations.js, adminGuestRelations.js, adminLoyalty.js", "requireAdmin", "Quản lý nhân sự và ca làm việc; chương trình học viện; CRUD danh mục & bảng giá; lịch du thuyền; xuất nhập kho; trả lời liên hệ/hỗ trợ; thẻ & ưu đãi."],
  ["/api/admin/billing", "adminBilling.js", "requireAdmin", "Gợi ý giá tự động (/quote), xuất hóa đơn kèm thuế phí (/invoices), ghi nhận thanh toán (/payments), xuất toàn bộ sổ hóa đơn lịch sử (/invoices-ledger)."],
  ["/api/ai & /api/admin/ai", "aiConcierge.js, aiBusinessTools.js", "Cookie khách / requireAdmin", "Hội thoại AI Cáo Fini, gọi 3 công cụ nghiệp vụ chỉ-đọc, thu thập liên hệ khách vãng lai, chuyển tiếp nhân viên, quản trị hội thoại & duyệt tri thức."],
];

export const AI_TOOLS_ROWS = [
  ["check_room_availability", "roomTypeCode, arrival, departure", "Kiểm tra số lượng và mã phòng vật lý còn trống theo hạng phòng và khoảng ngày (loại trừ phòng bảo trì, bị khóa, đã đặt hoặc đang có khách)."],
  ["check_golf_tee_times", "courseId, date, players (1–8)", "Truy vấn các khung giờ phát bóng mở trong tương lai còn đủ sức chứa cho số người chơi yêu cầu."],
  ["get_my_reservations", "(Không nhận tham số định danh khách)", "Chỉ dùng customerId từ phiên đăng nhập phía máy chủ để trả về tối đa 12 đặt chỗ gần nhất của chính khách hàng đó."],
];

export const FRONTEND_ZONES_ROWS = [
  ["Phân khu Công khai & Xác thực", "15 tuyến đường (/, /rooms, /golf, /golf/:courseSlug, /wellness, /inquire, /reserve, 4 trang pháp lý, 4 trang auth)", "Navbar trượt Drawer trên mobile, HeroBookingBar popover lịch & khách tự lật hướng, tìm kiếm đa danh mục."],
  ["Cổng Thành viên (/account/*)", "14 tuyến đường bảo vệ bởi ProtectedCustomerRoute", "CustomerLayout kính mờ, CustomerSidebar trượt ngang trên mobile (<768px), thông báo chuông, đặt 6 nhóm dịch vụ và theo dõi điểm thưởng."],
  ["Hệ thống Quản trị (/admin/* & /staff/activate)", "17 tuyến đường quản trị bảo vệ 2 lớp Login + PIN bởi ProtectedAdminRoute", "AdminLayout + AdminSidebar tối màu hỗ trợ mobile drawer, tự khóa PIN khi rời trang, bố cục Tài chính 4 ô 2×2 kèm in Folio đóng mộc & xuất Excel."],
  ["Trợ lý AI Concierge (Cáo Fini)", "Widget nổi toàn cục (AiConcierge.jsx) & trang giám sát (/admin/ai)", "Bong bóng kéo thả lưu vị trí, thích ứng bàn phím ảo iOS (visualViewport), hiệu ứng gửi lạc quan và trạng thái Fini soạn tin."],
];

export const UNIT_TEST_ROWS = [
  ["tests/golfCourse.test.mjs", { text: "2", right: true }, "Kiểm tra ánh xạ slug sân golf hợp lệ và trả về null với đường dẫn không tồn tại", "Đạt (2/2)"],
  ["tests/golfReservation.test.mjs", { text: "3", right: true }, "Kiểm tra hợp lệ sân golf, giới hạn 1–8 người chơi và lọc trùng mã dịch vụ đi kèm", "Đạt (3/3)"],
  ["tests/golfTeeTimes.test.mjs", { text: "2", right: true }, "Kiểm tra ẩn lịch chưa cấu hình và chỉ trả về các khung giờ phát bóng hợp lệ", "Đạt (2/2)"],
  [{ text: "Tổng cộng", bold: true }, { text: "7", right: true, bold: true }, "Chạy thực tế bằng lệnh node --test (tổng thời gian 265,37 ms, không tác động CSDL)", { text: "Đạt 7/7", bold: true }],
];

export const INTEGRATION_TEST_ROWS = [
  ["backend/tests/adminOnBehalf.test.mjs", { text: "1 bộ", right: true }, "Kiểm thử API đặt hộ khách (stay/golf), bắt buộc đồng ý khách hàng, xác minh hội thoại, kiểm tra trùng phòng/tee-time (409) và ghi nhật ký kiểm toán", "Chưa chạy trong phiên (CSDL tạm)"],
  ["backend/tests/aiConcierge.test.mjs", { text: "1 bộ", right: true }, "Kiểm thử cô lập phiên khách vãng lai/thành viên (404), 3 công cụ chỉ-đọc, mô phỏng vòng gọi Gemini Function Calling, thu thập SĐT an toàn, handoff và duyệt tri thức", "Chưa chạy trong phiên (CSDL tạm)"],
  ["backend/tests/customerAuth.test.mjs", { text: "1 bộ (1.115 dòng)", right: true }, "Kiểm thử toàn trình: đăng ký/đăng nhập/khôi phục mật khẩu, PIN quản trị 6 số, đủ 6 quy trình đặt chỗ – xác nhận – vận hành – trừ kho, hóa đơn/thuế/ưu đãi 5%/loyalty", "Chưa chạy trong phiên (CSDL tạm)"],
];

// Full 73-Table Database Matrix for Appendix A
export const ALL_73_TABLES_MATRIX = [
  ["1", "accounts", "Tài khoản & Nhân sự", "id (PK), email (UQ), password_hash, display_name, status, session_version", "database.sql; migrateAccountRecovery.js"],
  ["2", "roles", "Tài khoản & Nhân sự", "id (PK), code (UQ), name", "database.sql"],
  ["3", "account_roles", "Tài khoản & Nhân sự", "(account_id, role_id) (PK, FK → accounts, roles)", "database.sql"],
  ["4", "customer_profiles", "Tài khoản & Nhân sự", "account_id (PK/FK), phone, date_of_birth, city, address, preferences", "database.sql; migrateCustomerProfileDetails.js"],
  ["5", "staff_profiles", "Tài khoản & Nhân sự", "account_id (PK/FK), job_title, academy_auto_schedule", "database.sql; migrateAcademyAutoScheduling.js"],
  ["6", "admin_pin_security", "Tài khoản & Nhân sự", "account_id (PK/FK), pin_hash, failed_attempts, locked_until", "database.sql; migrateAdminPin.js"],
  ["7", "admin_gate_sessions", "Tài khoản & Nhân sự", "id (UUID PK), account_id (FK), is_unlocked, expires_at", "database.sql; migrateAdminPin.js"],
  ["8", "staff_invitations", "Tài khoản & Nhân sự", "id (PK), account_id (UQ/FK), token_hash (UQ), expires_at, accepted_at", "database.sql; migrateAccountRecovery.js"],
  ["9", "account_password_resets", "Tài khoản & Nhân sự", "id (PK), account_id (FK), kind (admin/customer), token_hash (UQ), used_at", "database.sql; migrateAccountRecovery.js"],
  ["10", "account_preferences", "Tài khoản & Nhân sự", "account_id (PK/FK), language_code, email_notifications, dashboard_notifications", "database.sql"],
  ["11", "room_types", "Danh mục & Kho", "id (PK), code (UQ), name, name_vi, capacity, area_name, size_square_meters", "database.sql; seedServiceCatalogs.js"],
  ["12", "rooms", "Danh mục & Kho", "id (PK), room_type_id (FK), room_number (UQ), status, housekeeping_status, housekeeping_ready_at", "database.sql; migrateHousekeepingTimer.js"],
  ["13", "room_blocks", "Danh mục & Kho", "id (PK), room_id (FK), starts_on, ends_on, reason, created_by (FK)", "database.sql"],
  ["14", "room_rates", "Danh mục & Kho", "id (PK), room_type_id (FK), starts_on, ends_on, amount, currency", "database.sql; priceStayWellness.js"],
  ["15", "golf_courses", "Danh mục & Kho", "id (PK), name, name_vi, holes, par, yardage, is_night_golf, round_minutes", "database.sql; migrateGolfRounds.js"],
  ["16", "tee_times", "Danh mục & Kho", "id (PK), course_id (FK), starts_at, capacity, status (open/closed)", "database.sql"],
  ["17", "golf_addons", "Danh mục & Kho", "id (PK), name, name_vi, price_amount, price_currency, pricing_unit", "database.sql; priceGolfCatalog.js"],
  ["18", "golf_facilities", "Danh mục & Kho", "id (PK), course_id (FK NULL), name, description, is_active", "database.sql"],
  ["19", "golf_course_holes", "Danh mục & Kho", "(course_id, hole_number) (PK, FK → golf_courses), par, yardage", "database.sql"],
  ["20", "golf_course_gallery", "Danh mục & Kho", "id (PK), course_id (FK), image_url, alt_text, sort_order", "database.sql"],
  ["21", "golf_condition_reports", "Danh mục & Kho", "id (PK), facility_id (FK), reported_at, condition_label, reported_by (FK)", "database.sql"],
  ["22", "golf_rates", "Danh mục & Kho", "id (PK), course_id (FK), starts_on, ends_on, amount, currency", "database.sql; priceGolfCatalog.js"],
  ["23", "wellness_services", "Danh mục & Kho", "id (PK), name (UQ), name_vi, category, duration_minutes, is_active", "database.sql; seedServiceCatalogs.js"],
  ["24", "wellness_rooms", "Danh mục & Kho", "id (PK), room_code (UQ), name, service_category, is_active", "database.sql; migrateWellnessStructure.js"],
  ["25", "wellness_activities", "Danh mục & Kho", "id (PK), service_id (IDX), name, name_vi, duration_minutes, is_active", "database.sql; migrateWellnessStructure.js"],
  ["26", "wellness_rates", "Danh mục & Kho", "id (PK), service_id (FK), starts_on, ends_on, amount, currency", "database.sql; priceStayWellness.js"],
  ["27", "dining_areas", "Danh mục & Kho", "id (PK), name (UQ), name_vi, min/max_party_size, price_amount, pricing_unit", "database.sql; migrateDiningPricing.js"],
  ["28", "dining_tables", "Danh mục & Kho", "id (PK), area_id (FK), table_code (UQ), seats, status", "database.sql"],
  ["29", "leisure_experiences", "Danh mục & Kho", "id (PK), code (UQ), name, name_vi, duration_minutes, price_amount, pricing_unit", "database.sql; priceExperiencesAcademy.js"],
  ["30", "sailing_daily_slots", "Danh mục & Kho", "id (PK), experience_id (FK), starts_on, ends_on, departs_at, returns_at, capacity", "migrateSailingSlots.js (chỉ trong JS)"],
  ["31", "academy_programs", "Danh mục & Kho", "id (PK), name, name_vi, duration_minutes, price_amount, pricing_unit", "database.sql; migrateAcademyScheduling.js"],
  ["32", "inventory_locations", "Danh mục & Kho", "id (PK), name (UQ), department", "database.sql"],
  ["33", "inventory_items", "Danh mục & Kho", "id (PK), sku (UQ), name, category, unit, minimum_quantity", "database.sql"],
  ["34", "inventory_movements", "Danh mục & Kho", "id (PK), item_id (FK), location_id (FK), quantity_delta, reason, actor_id (FK)", "database.sql"],
  ["35", "stay_bookings", "Đặt chỗ & Vận hành", "id (PK), customer_id (FK), arrival_date, departure_date, status, notes", "database.sql"],
  ["36", "stay_booking_rooms", "Đặt chỗ & Vận hành", "id (PK), booking_id, room_type_id, room_id, preferred_room_id, checked_in/out_at", "database.sql; migrateStayOccupancy.js; migrateStayRoomPreference.js"],
  ["37", "golf_bookings", "Đặt chỗ & Vận hành", "id (PK), customer_id, course_id, tee_time_id, player_count, status, assigned_staff_id, started/completed_at", "database.sql; migrateGolfRounds.js; migrateGolfOperations.js"],
  ["38", "golf_booking_players", "Đặt chỗ & Vận hành", "id (PK), booking_id (FK), player_name, customer_id (FK NULL)", "database.sql"],
  ["39", "golf_booking_addons", "Đặt chỗ & Vận hành", "(booking_id, addon_id) (PK, FK → golf_bookings, golf_addons), quantity", "database.sql"],
  ["40", "wellness_bookings", "Đặt chỗ & Vận hành", "id (PK), customer_id, service_id, activity_id, wellness_room_id, therapist_id, status", "database.sql; migrateWellnessStructure.js"],
  ["41", "dining_bookings", "Đặt chỗ & Vận hành", "id (PK), customer_id, area_id, table_id, preferred_at, party_size, assigned_server_id", "database.sql"],
  ["42", "leisure_bookings", "Đặt chỗ & Vận hành", "id (PK), customer_id, experience_id, preferred_at, sailing_slot_id (FK), passenger_count", "database.sql; migrateSailingSlots.js"],
  ["43", "academy_requests", "Đặt chỗ & Vận hành", "id (PK), customer_id, program_id, instructor_id, confirmed_at, scheduled_end_at, status", "database.sql; migrateAcademyScheduling.js; migrateAcademyOperations.js"],
  ["44", "booking_contacts", "Đặt chỗ & Vận hành", "id (PK), 6 khóa ngoại đặt chỗ độc quyền (UQ), first_name, last_name, email, phone", "database.sql"],
  ["45", "booking_inventory_items", "Đặt chỗ & Vận hành", "id (PK), item_id (FK CASCADE), quantity, 5 cột *_booking_id (IDX)", "database.sql"],
  ["46", "therapist_availability", "Đặt chỗ & Vận hành", "id (PK), therapist_id (FK), starts_at, ends_at, status (open/closed)", "database.sql; migrateTherapistAvailability.js"],
  ["47", "instructor_availability", "Đặt chỗ & Vận hành", "id (PK), instructor_id (FK), starts_at, ends_at, status (open/closed)", "database.sql; migrateAcademyScheduling.js"],
  ["48", "staff_shifts", "Đặt chỗ & Vận hành", "id (PK), staff_id (FK), starts_at, ends_at, status (open/closed)", "database.sql; migrateStaffShifts.js"],
  ["49", "membership_tiers", "Tài chính & Thành viên", "id (PK), code (UQ), name, description", "database.sql"],
  ["50", "memberships", "Tài chính & Thành viên", "id (PK), customer_id (FK), tier_id (FK), starts_on, ends_on", "database.sql"],
  ["51", "membership_benefits", "Tài chính & Thành viên", "id (PK), code (UQ), name, description", "database.sql"],
  ["52", "tier_benefits", "Tài chính & Thành viên", "(tier_id, benefit_id) (PK, FK → membership_tiers, membership_benefits)", "database.sql"],
  ["53", "point_transactions", "Tài chính & Thành viên", "id (PK), membership_id (FK), points_delta, reason, invoice_id (FK NULL)", "database.sql"],
  ["54", "resort_visits", "Tài chính & Thành viên", "id (PK), customer_id (FK), starts_on, ends_on, stay_booking_id (UQ), discount_source_visit_id", "database.sql; migrateVisitRewards.js"],
  ["55", "offers", "Tài chính & Thành viên", "id (PK), code (UQ), title, category, starts_at, ends_at, status", "database.sql"],
  ["56", "offer_redemptions", "Tài chính & Thành viên", "id (PK), offer_id (FK), customer_id (FK), invoice_id (FK NULL), redeemed_at", "database.sql"],
  ["57", "invoices", "Tài chính & Thành viên", "id (PK), customer_id, visit_id, 7 khóa ngoại độc quyền, gross, discount, service_charge, tax, total_amount", "database.sql; migrateSignedInDiscount.js; migrateInvoiceTaxes.js; migrateVisitRewards.js"],
  ["58", "invoice_lines", "Tài chính & Thành viên", "id (PK), invoice_id (FK), description, quantity, unit_amount, amount", "database.sql; migrateInvoiceTaxes.js"],
  ["59", "payments", "Tài chính & Thành viên", "id (PK), invoice_id (FK), amount, currency, status, provider_reference (UQ), paid_at", "database.sql"],
  ["60", "expenses", "Tài chính & Thành viên", "id (PK), department, description, amount, currency, status, incurred_on", "database.sql"],
  ["61", "notifications", "Thông báo & Hỗ trợ", "id (PK), recipient_id (FK), title, body, created_at, read_at", "database.sql"],
  ["62", "inquiries", "Thông báo & Hỗ trợ", "id (PK), customer_id (FK NULL), first/last_name, email, inquiry_type, message, status", "database.sql"],
  ["63", "inquiry_replies", "Thông báo & Hỗ trợ", "id (PK), inquiry_id (IDX), author_account_id, body, email_sent, created_at", "adminGuestRelations.js (DDL runtime)"],
  ["64", "support_tickets", "Thông báo & Hỗ trợ", "id (PK), customer_id (FK), category, subject, status, assigned_staff_id (FK)", "database.sql"],
  ["65", "support_messages", "Thông báo & Hỗ trợ", "id (PK), ticket_id (FK), author_account_id (FK), body, created_at", "database.sql"],
  ["66", "ai_conversations", "AI Concierge", "id (PK), customer_id (FK NULL), guest_hash (CHAR 64 NULL), status", "database.sql; migrateAiConcierge.js"],
  ["67", "ai_messages", "AI Concierge", "id (PK), conversation_id (FK), sender (customer/assistant/admin), content", "database.sql; migrateAiConcierge.js"],
  ["68", "ai_guest_contacts", "AI Concierge", "conversation_id (PK/FK), guest_name, phone, service_type, consented_at", "database.sql; migrateAiConcierge.js"],
  ["69", "ai_knowledge", "AI Concierge", "id (PK), title, body, source_label, language (vi/en), status", "database.sql; migrateAiConcierge.js"],
  ["70", "property_settings", "Cấu hình & Kiểm toán", "id (TINYINT PK = 1), property_name, contact_email/phone, timezone, currency, check_in/out_time", "database.sql"],
  ["71", "system_settings", "Cấu hình & Kiểm toán", "setting_key (PK), setting_value (JSON), updated_by (FK), updated_at", "database.sql; migrateVisitRewards.js"],
  ["72", "booking_status_events", "Cấu hình & Kiểm toán", "id (PK), 6 khóa ngoại đặt chỗ độc quyền, old_status, new_status, actor_id, reason", "database.sql"],
  ["73", "audit_events", "Cấu hình & Kiểm toán", "id (PK), actor_id (FK), action, entity_type, entity_id, details (JSON), occurred_at", "database.sql"],
];

export const APPENDIX_API_ROWS = [
  ["POST / GET / PATCH", "/api/customer/register, /login, /me, /password, /logout", "Công khai / requireCustomer", "Quản lý vòng đời tài khoản và phiên đăng nhập thành viên."],
  ["GET", "/api/catalog/:resource, /stay/availability, /sailing/slots, /inventory-addons", "Công khai", "Truy vấn danh mục dịch vụ, tồn phòng vật lý, chuyến du thuyền và vật phẩm kho."],
  ["GET", "/api/golf/courses, /api/golf/addons, /api/golf/tee-times", "Công khai", "Truy vấn danh sách sân golf, tiện ích đi kèm và khung giờ phát bóng còn chỗ."],
  ["POST / GET", "/api/customer/reservations", "requireCustomer", "Tạo yêu cầu đặt chỗ cho 6 dịch vụ và tra cứu lịch sử đặt chỗ hợp nhất."],
  ["GET / POST / PATCH", "/api/customer/visit-reward, /notifications, /membership/benefits, /points, /support", "requireCustomer", "Ưu đãi lần đến, chuông thông báo, quyền lợi thẻ, điểm tích lũy và phiếu hỗ trợ."],
  ["POST", "/api/inquiries, /api/staff/activate, /api/password-reset/request, /confirm", "Công khai / Token", "Gửi yêu cầu liên hệ, kích hoạt tài khoản nhân sự và khôi phục mật khẩu."],
  ["POST / GET / PATCH", "/api/admin/login, /me, /pin/setup, /pin/unlock, /lock, /logout", "requireAdminSession", "Xác thực quản trị 2 lớp bằng cookie JWT và mã PIN 6 chữ số."],
  ["GET / POST / PATCH", "/api/admin/data/reservations/*, /golf/tee-times/*, /rooms/*, /dining/tables/*", "requireAdmin", "Xác nhận, hủy, đặt hộ, check-in/out phòng, vận hành golf và quản trị tài nguyên."],
  ["GET / POST / PATCH", "/api/admin/staff/*, /api/admin/academy/*, /api/admin/sailing/*", "requireAdmin", "Quản trị nhân sự, ca làm việc, học viện golf và lịch trình du thuyền."],
  ["GET / POST / PATCH", "/api/admin/catalog/*, /api/admin/operations/*, /api/admin/loyalty/*, /api/admin/relations/*", "requireAdmin", "Quản lý danh mục, bảng giá, xuất nhập kho, chi phí, thẻ thành viên, ưu đãi và phản hồi khách."],
  ["GET / POST", "/api/admin/billing/quote, /invoices, /payments, /invoices-ledger", "requireAdmin", "Báo giá tự động, phát hành hóa đơn, ghi nhận thanh toán và xuất sổ hóa đơn lịch sử."],
  ["GET / POST", "/api/ai/conversation, /api/ai/message, /api/ai/guest-contact, /api/ai/handoff", "Cookie khách", "Hội thoại AI Concierge Cáo Fini, thu thập liên hệ khách vãng lai và chuyển nhân viên."],
  ["GET / POST / PATCH", "/api/admin/ai/conversations/*, /api/admin/ai/knowledge/*", "requireAdmin", "Giám sát hội thoại AI, nhân viên phản hồi trực tiếp và duyệt kho tri thức."],
];
