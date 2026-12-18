import {
  body,
  bullet,
  chapterTitle,
  figurePlaceholder,
  h1,
  h2,
  h3,
  makeTable,
  run,
  sourceNote,
  tableCaption,
} from "../styles.mjs";
import {
  AI_TABLES_SPEC_ROWS,
  CORE_AUTH_STAY_SPEC_ROWS,
  CORE_FINANCE_SPEC_ROWS,
  DB_DOMAIN_SUMMARY_ROWS,
  FUNCTIONAL_REQ_ROWS,
  NON_FUNCTIONAL_REQ_ROWS,
} from "../data-tables.mjs";

const UC_SPEC_HEADERS = ["Thuộc tính đặc tả", "Nội dung chi tiết theo nghiệp vụ thực tế"];
const UC_SPEC_WIDTHS = [26, 74];

const UC_01_ROWS = [
  ["Mã và tên ca sử dụng", "UC-01: Đặt phòng lưu trú, nhận phòng và giải phóng buồng phòng tự động"],
  ["Tác nhân tham gia", "Khách vãng lai / Thành viên (khởi tạo); Lễ tân / Quản trị viên (xác nhận, gán phòng, check-in, check-out); Tiến trình nền Housekeeping (tự động)."],
  ["Tiền điều kiện", "Hạng phòng (room_types) đang mở bán; tồn tại ít nhất một phòng vật lý (rooms) thuộc hạng phòng đó không giao cắt lịch với các đơn trạng thái confirmed/checked_in và không ở trạng thái maintenance."],
  ["Luồng sự kiện chính", "1. Khách chọn ngày nhận phòng, ngày trả phòng, số lượng khách trên HeroBookingBar hoặc trang /reserve.\n2. Hệ thống truy vấn GET /api/catalog/stay/availability tính số phòng trống thực tế theo khoảng ngày.\n3. Khách gửi biểu mẫu đặt phòng qua POST /api/bookings/stay; Backend kiểm tra xung đột trong giao dịch và lưu đơn với trạng thái pending.\n4. Quản trị viên xem đơn tại /admin/stay, xác nhận đơn (confirmed), gán phòng vật lý cụ thể và chuyển sang checked_in khi khách đến.\n5. Khi khách trả phòng (checked_out), Backend tự động đặt housekeeping_status = 'cleaning' và housekeeping_ready_at = NOW() + 45 phút.\n6. Tiến trình nền chạy định kỳ mỗi 15 giây gọi releaseDueRooms() (backend/housekeeping.js) chuyển phòng về housekeeping_status = 'ready' khi đến hạn."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu hạng phòng đã hết phòng trống trong khoảng ngày chọn, hệ thống trả mã 409 Conflict kèm thông báo chi tiết.\n- Nhân viên buồng phòng có thể xác nhận hoàn tất dọn phòng sớm hơn 45 phút qua API quản trị /admin/stay."],
  ["Hậu điều kiện", "Đơn lưu trú được lưu trong bookings kèm room_id; trạng thái phòng được đồng bộ tức thời để ngăn đặt trùng và sẵn sàng xuất hóa đơn khi checked_out."],
];

const UC_02_ROWS = [
  ["Mã và tên ca sử dụng", "UC-02: Đặt giờ phát bóng sân Golf và điều hành vòng chơi"],
  ["Tác nhân tham gia", "Khách hàng (đặt lịch); Nhân viên vận hành Golf (golf_operations) và Quản trị viên (điều hành vòng chơi)."],
  ["Tiền điều kiện", "Sân Golf (golf_courses) đang hoạt động; khung giờ phát bóng (tee time) còn đủ sức chứa (1 đến 8 người chơi/lượt) và không vi phạm lịch bảo trì sân."],
  ["Luồng sự kiện chính", "1. Khách chọn sân, ngày chơi, số hố (9 hoặc 18 hố), giờ phát bóng và số lượng người chơi (1–8) tại /golf hoặc /reserve.\n2. Hệ thống tính thời lượng vòng chơi mặc định: 120 phút (≤ 9 hố) hoặc 240 phút (> 9 hố) và kiểm tra sức chứa khung giờ.\n3. Backend lưu đơn vào golf_bookings kèm danh sách phụ kiện thuê (nếu có) và tự động phân công nhân viên thuộc bộ phận golf_operations.\n4. Vào ngày chơi, nhân viên thực hiện vòng đời điều hành trên bảng golf_rounds theo trình tự: check_in → start → complete.\n5. Khi vòng chơi đạt trạng thái complete, đơn đủ điều kiện xuất hóa đơn tại phân hệ Tài chính."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu khách không đến sau giờ phát bóng tối thiểu 30 phút, nhân viên có thể đánh dấu trạng thái no_show kèm lý do bắt buộc.\n- Nếu khách yêu cầu thuê bộ gậy hoặc xe điện vượt quá tồn kho hiện tại, hệ thống hoàn tác giao dịch và trả mã lỗi 409."],
  ["Hậu điều kiện", "Lịch phát bóng, nhật ký vòng chơi (golf_rounds) và phân công nhân sự (golf_course_assignments) được lưu nhất quán."],
];

const UC_03_ROWS = [
  ["Mã và tên ca sử dụng", "UC-03: Đặt buổi học Học viện Golf và điều phối huấn luyện viên tự động"],
  ["Tác nhân tham gia", "Khách hàng (đặt lịch học); Huấn luyện viên Golf / Quản trị viên (theo dõi lịch giảng dạy)."],
  ["Tiền điều kiện", "Chương trình đào tạo (academy_programs) đang hoạt động; khung giờ nằm trong giờ vận hành 07:00–20:00."],
  ["Luồng sự kiện chính", "1. Khách chọn chương trình đào tạo (ví dụ: Putting, Short Game, Full Swing), ngày học và khung giờ mong muốn.\n2. Hệ thống ghi nhận đơn vào bảng academy_bookings.\n3. Khi tham số resort_settings.academy_auto_schedule = 1, mô-đun academyAutoScheduling.js quét danh sách huấn luyện viên khả dụng (academy_instructors).\n4. Thuật toán loại trừ các huấn luyện viên có lịch trùng giờ hoặc có tổng thời lượng giảng dạy trong ngày vượt quá 480 phút (8 giờ).\n5. Hệ thống chọn huấn luyện viên có tổng phút giảng dạy trong ngày thấp nhất (cân bằng tải) và ghi bản ghi phân công vào academy_session_assignments."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu không có huấn luyện viên nào thỏa điều kiện trong khung giờ yêu cầu, đơn vẫn được lưu để quản trị viên điều phối thủ công hoặc đề xuất giờ học thay thế cho khách."],
  ["Hậu điều kiện", "Buổi học được gán huấn luyện viên tối ưu mà không xảy ra trùng lịch hay quá tải giờ dạy."],
];

const UC_04_ROWS = [
  ["Mã và tên ca sử dụng", "UC-04: Đặt dịch vụ Chăm sóc sức khỏe, Ẩm thực, Trải nghiệm và khấu trừ tồn kho"],
  ["Tác nhân tham gia", "Khách hàng (đặt dịch vụ); Kỹ thuật viên Spa, nhân viên nhà hàng (resort_staff), nhân viên du thuyền và thủ kho."],
  ["Tiền điều kiện", "Dịch vụ thuộc danh mục đang mở bán; khung giờ và sức chứa hợp lệ; vật tư tiêu hao/thiết bị đi kèm còn đủ tồn kho tại inventory_stocks."],
  ["Luồng sự kiện chính", "1. Đối với Chăm sóc sức khỏe (/wellness): khách chọn liệu trình (wellness_services), ngày giờ; hệ thống kiểm tra kỹ thuật viên trống lịch và tạo đơn wellness_bookings.\n2. Đối với Ẩm thực (/dining): khách chọn không gian (Main Dining Room, Garden Terrace...) theo khung giờ khởi điểm 17:00–20:00 (bước nhảy 30 phút, thời lượng cố định 120 phút); hệ thống kiểm tra giới hạn tối đa 4 bàn phục vụ song song trên mỗi nhân viên resort_staff.\n3. Đối với Trải nghiệm & Du thuyền (/leisure): khách chọn chuyến Sunset Sailing theo khung giờ cụ thể trên bảng sailing_daily_slots và số hành khách (passenger_count).\n4. Trong cùng giao dịch tạo/xác nhận đơn, hàm deductBookingInventory() tự động trừ tồn kho cho cả vật tư khách chọn thêm (booking_inventory_items) lẫn vật tư định mức theo dịch vụ từ kho có số dư lớn nhất và ghi nhật ký inventory_movements."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu tồn kho tại các điểm lưu trữ không đủ đáp ứng số lượng yêu cầu, giao dịch lập tức rollback và trả mã lỗi 409 kèm tên mã hàng thiếu."],
  ["Hậu điều kiện", "Đặt chỗ đa dịch vụ và biến động kho vật tư được đồng bộ chặt chẽ theo thời gian thực."],
];

const UC_05_ROWS = [
  ["Mã và tên ca sử dụng", "UC-05: Phát hành hóa đơn, ưu đãi 5%, thanh toán, tích điểm và xuất phiếu Folio"],
  ["Tác nhân tham gia", "Quản trị viên / Kế toán khu nghỉ dưỡng (thao tác tại /admin/finance)."],
  ["Tiền điều kiện", "Đặt chỗ đã ở trạng thái đủ điều kiện xuất hóa đơn (confirmed, checked_out đối với lưu trú hoặc completed đối với vòng Golf) và chưa từng được xuất hóa đơn trước đó."],
  ["Luồng sự kiện chính", "1. Kế toán chọn đặt chỗ trong khối Phát hành hóa đơn; hệ thống tự nạp giá niêm yết (đơn vị USD) và kiểm tra điều kiện ưu đãi từ visitRewards.js.\n2. Nếu lần lưu trú/trải nghiệm liền trước của khách có tổng thanh toán USD thành công đạt từ 500,00 USD trở lên, hệ thống tự động áp dụng giảm giá 5% (tính theo số nguyên cent).\n3. Hệ thống tính Phí phục vụ 5% trên giá sau giảm và Thuế GTGT (VAT) 8% trên tổng (giá sau giảm + phí phục vụ), lưu hóa đơn vào bảng invoices (trạng thái issued).\n4. Kế toán chọn hóa đơn cần thu tại khối Ghi nhận thanh toán, nhập số tiền nhận và mã biên nhận, gửi POST /api/admin/billing/payments.\n5. Trong cùng transaction MySQL, hệ thống ghi bảng payments, cập nhật trạng thái paid của hóa đơn và gọi loyaltyEngine.js cộng điểm thưởng (tính theo hàm floor) đồng thời tự động nâng hạng thành viên nếu đạt ngưỡng.\n6. Tại khối In & xuất hóa đơn (AdminInvoiceExport.jsx), nhân viên chọn hóa đơn để in phiếu Folio A4 có đóng mộc tròn đỏ SVG (qua iframe ẩn), tải biên lai .txt hoặc xuất toàn bộ sổ hóa đơn lịch sử ra file .csv chuẩn UTF-8 BOM (GET /api/admin/billing/invoices-ledger)."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu số tiền thanh toán nhỏ hơn tổng hóa đơn, trạng thái giữ mức thanh toán một phần và hiển thị rõ số dư còn phải thu.\n- Dữ liệu xuất CSV được lọc ký tự đầu nguy hiểm (=, +, -, @) để chống lỗi thực thi công thức (CSV Formula Injection) khi mở bằng Excel hoặc Google Sheets."],
  ["Hậu điều kiện", "Hóa đơn, thanh toán, điểm thành viên và hạng thẻ được ghi nhận chính xác tuyệt đối không sai số dấu phẩy động."],
];

const UC_06_ROWS = [
  ["Mã và tên ca sử dụng", "UC-06: Tương tác Trợ lý ảo AI Concierge và chuyển tiếp nhân viên hỗ trợ"],
  ["Tác nhân tham gia", "Khách vãng lai hoặc Thành viên (qua widget Cáo Fini trên Desktop/Mobile); Nhân viên trực tổng đài (tại /admin/ai)."],
  ["Tiền điều kiện", "Người dùng mở hộp thoại Cáo Fini; phiên làm việc không vượt giới hạn tần suất (12 yêu cầu/phút/IP hoặc 6 yêu cầu/phút/tài khoản)."],
  ["Luồng sự kiện chính", "1. Khách nhập câu hỏi (tối đa 3.000 ký tự) và gửi tới POST /api/ai/chat; giao diện hiển thị ngay tin nhắn (optimistic UI) và hiệu ứng đang soạn tối thiểu 550 ms.\n2. Backend xác định danh tính (JWT nếu đã đăng nhập, hoặc băm SHA-256 cookie franci_ai_guest nếu là khách ẩn danh), lưu tin nhắn vào ai_messages và tải ngữ cảnh tri thức từ ai_knowledge.\n3. Backend gửi ngữ cảnh cùng khai báo 3 công cụ chỉ đọc (check_room_availability, check_golf_tee_times, get_my_reservations) tới Google Gemini REST API v1beta (nhiệt độ 0,35, timeout 20 giây).\n4. Nếu mô hình yêu cầu gọi công cụ, aiBusinessTools.js truy vấn trực tiếp MySQL và trả dữ liệu thực về cho Gemini tổng hợp câu trả lời song ngữ.\n5. Backend lưu phản hồi của AI vào ai_messages và trả về giao diện khách hàng."],
  ["Luồng thay thế / Ngoại lệ", "- Nếu thiếu GEMINI_API_KEY, quá thời gian chờ 20 giây hoặc API gặp lỗi, hệ thống kích hoạt cơ chế dự phòng (fallback): trả lời xin lỗi song ngữ lịch sự, chuyển hội thoại sang status = 'needs_staff' và tạo thông báo cho quản trị viên.\n- Nhân viên vào /admin/ai xem lịch sử hội thoại, tiếp nhận (takeover) và trả lời trực tiếp cho khách."],
  ["Hậu điều kiện", "Toàn bộ lịch sử hội thoại, kết quả tra cứu và trạng thái tiếp nhận của nhân viên được lưu bền vững trong 4 bảng ai_*."],
];

const GOLF_ACADEMY_SPEC_ROWS = [
  ["golf_courses", "id (PK), slug (UNIQUE), name, holes_count, par_total, length_yards, green_fee_usd, is_active", "Danh mục sân Golf và bảng giá lượt chơi chuẩn."],
  ["golf_bookings", "id (PK), user_id (FK -> users), course_id (FK -> golf_courses), play_date, tee_time, holes, players_count (1..8), status, total_price_usd", "Lưu đơn đặt giờ phát bóng sân Golf và thông tin số người chơi."],
  ["golf_rounds", "id (PK), golf_booking_id (FK -> golf_bookings), round_status (scheduled/checked_in/in_progress/completed/no_show), duration_minutes (120/240), no_show_reason, started_at, completed_at", "Theo dõi tiến độ vòng chơi thực tế và điều kiện xuất hóa đơn."],
  ["golf_course_assignments", "id (PK), golf_booking_id (FK), staff_id (FK -> users), assigned_role, created_at", "Phân công nhân sự bộ phận golf_operations phụ trách lượt chơi."],
  ["academy_programs", "id (PK), slug (UNIQUE), title, category, duration_minutes, price_usd, max_students, is_active", "Danh mục chương trình huấn luyện tại Học viện Golf."],
  ["academy_instructors", "id (PK), user_id (FK -> users), full_name, specialty, max_daily_minutes (480), is_active", "Hồ sơ huấn luyện viên và hạn mức thời lượng dạy trong ngày."],
  ["academy_bookings", "id (PK), user_id (FK -> users), program_id (FK -> academy_programs), session_date, start_time, end_time, student_count, status", "Đơn đăng ký buổi học Học viện Golf của khách hàng."],
  ["academy_session_assignments", "id (PK), academy_booking_id (FK -> academy_bookings), instructor_id (FK -> academy_instructors), assigned_mode (auto/manual), assigned_at", "Lưu kết quả điều phối huấn luyện viên tự động hoặc thủ công."],
];

const SERVICE_INVENTORY_SPEC_ROWS = [
  ["wellness_services", "id (PK), slug (UNIQUE), name, category, duration_minutes, price_usd, requires_therapist, is_active", "Danh mục liệu trình Spa, Yoga và chăm sóc sức khỏe."],
  ["wellness_bookings", "id (PK), user_id (FK), service_id (FK -> wellness_services), therapist_id (FK -> users), appointment_date, start_time, end_time, status", "Đơn đặt lịch chăm sóc sức khỏe gắn với kỹ thuật viên thực hiện."],
  ["dining_venues", "id (PK), slug (UNIQUE), name, venue_type (indoor/outdoor/private), capacity, price_per_guest_usd, is_active", "Danh mục nhà hàng và không gian ẩm thực khu nghỉ dưỡng."],
  ["dining_bookings", "id (PK), user_id (FK), venue_id (FK -> dining_venues), dining_date, start_time (17:00–20:00), duration_minutes (120), guests_count, server_staff_id (FK), status", "Đơn đặt bàn ẩm thực ràng buộc giới hạn tối đa 4 bàn song song/nhân viên."],
  ["leisure_experiences", "id (PK), slug (UNIQUE), name, category, duration_minutes, price_usd, capacity, is_active", "Danh mục trải nghiệm giải trí và du thuyền (Sunset Sailing...)."],
  ["sailing_daily_slots", "id (PK), experience_id (FK -> leisure_experiences), slot_date, departure_time, capacity, booked_count, status [Tạo bởi migrateSailingSlots.js]", "Quản lý sức chứa theo từng chuyến khởi hành trong ngày của du thuyền."],
  ["leisure_bookings", "id (PK), user_id (FK), experience_id (FK), sailing_slot_id (FK -> sailing_daily_slots), passenger_count, booking_date, status", "Đơn đặt trải nghiệm giải trí; có 2 cột bổ sung qua migration JS."],
  ["inventory_items & inventory_stocks", "item_id (PK), sku (UNIQUE), name, unit, service_type; stock_id (PK), item_id (FK), location_id (FK), quantity_on_hand", "Danh mục vật tư/thiết bị cho thuê và số dư tồn kho theo vị trí lưu trữ."],
  ["inventory_movements & booking_inventory_items", "movement_id (PK), item_id (FK), location_id (FK), delta_qty, reason, ref_booking_type, ref_booking_id; booking_item_id (PK), item_id (FK), quantity", "Nhật ký nhập/xuất kho tự động khi đặt dịch vụ và chi tiết vật tư khách chọn thêm."],
];

export function buildChapter3() {
  return [
    ...chapterTitle(3, "GIỚI THIỆU TỔNG QUAN VẤN ĐỀ NGHIÊN CỨU", true),

    // ============================================================
    // 3.1 TỔNG QUAN NGHIỆP VỤ
    // ============================================================
    h1("3.1", "TỔNG QUAN NGHIỆP VỤ KHU NGHỈ DƯỠNG FRANCI.T HILLS GOLF & RESORT"),
    body("FRANCI.T Hills Golf & Resort là mô hình khu nghỉ dưỡng phức hợp kết hợp sân Golf cao cấp hướng tới trải nghiệm nghỉ dưỡng tiêu chuẩn cao, nơi khách hàng không chỉ đặt phòng lưu trú đơn thuần mà còn sử dụng chuỗi dịch vụ khép kín trong suốt kỳ nghỉ. Khác với các khách sạn đô thị quy mô nhỏ chỉ xoay quanh nghiệp vụ lễ tân và buồng phòng, khu nghỉ dưỡng phức hợp đòi hỏi sự phối hợp liên bộ phận chặt chẽ giữa sáu mảng dịch vụ cốt lõi và bốn phân hệ hỗ trợ hậu cần."),
    body("Qua khảo sát nghiệp vụ và chuẩn hóa mô hình vận hành thực tế trong đề tài, hệ sinh thái dịch vụ tại FRANCI.T Hills Golf & Resort được tổ chức thành sáu nhóm dịch vụ hướng tới khách hàng như sau:"),
    bullet("-", "Lưu trú nghỉ dưỡng (Stay):", " quản lý 9 hạng phòng (bảng room_types) tương ứng 22 phòng vật lý (bảng rooms) với các phân khúc từ Deluxe, Garden Terrace, Fairway đến biệt thự cao cấp. Mỗi phòng vật lý có chu kỳ trạng thái từ sẵn sàng, đã xác nhận, đang lưu trú, đang dọn buồng (45 phút sau khi trả phòng) đến bảo trì."),
    bullet("-", "Sân Golf (Golf Operations):", " quản lý danh mục sân chơi, khung giờ phát bóng (tee time) từ 1 đến 8 người chơi mỗi lượt, thời lượng chuẩn 120 phút (≤ 9 hố) hoặc 240 phút (> 9 hố), điều hành vòng chơi thực tế (check-in, bắt đầu, hoàn tất, vắng mặt sau 30 phút) và phân công nhân sự vận hành sân."),
    bullet("-", "Học viện Golf (Golf Academy):", " cung cấp các chương trình huấn luyện cá nhân và nhóm nhỏ (Putting, Short Game, Full Swing...) kèm cơ chế tự động điều phối huấn luyện viên trống lịch trong khung giờ 07:00–20:00, bảo đảm không vượt hạn mức 480 phút giảng dạy mỗi ngày."),
    bullet("-", "Chăm sóc sức khỏe và Spa (Wellness):", " tổ chức các liệu trình trị liệu, yoga và phục hồi thể chất gắn liền với lịch làm việc của từng kỹ thuật viên (KTV) và vật tư tiêu hao chuyên dụng."),
    bullet("-", "Ẩm thực (Dining):", " quản lý đặt bàn tại các không gian ẩm thực trong nhà, sân hiên vườn và phòng riêng theo các khung giờ khởi điểm 17:00–20:00 (bước nhảy 30 phút, thời lượng 120 phút), giới hạn tối đa 4 bàn phục vụ song song trên mỗi nhân viên phục vụ (resort_staff) nhằm bảo đảm chất lượng dịch vụ."),
    bullet("-", "Trải nghiệm giải trí và Du thuyền (Leisure & Sailing):", " quản lý các hoạt động trải nghiệm theo suất khởi hành cụ thể trong ngày (như Sunset Sailing) thông qua bảng sailing_daily_slots kiểm soát chặt số lượng hành khách trên mỗi chuyến."),
    body("Bên dưới sáu mảng dịch vụ bề mặt là bốn phân hệ hỗ trợ xuyên suốt gồm: Quản trị tồn kho vật tư đa vị trí (tự động khấu trừ khi xác nhận dịch vụ), Tài chính – Hóa đơn – Chi phí (tính giá theo đơn vị cent, ưu đãi 5% cho lượt kế tiếp, phí phục vụ 5%, VAT 8%, xuất phiếu Folio A4 đóng mộc và sổ tổng hợp CSV), Chương trình Thành viên thân thiết (tích điểm tự động và nâng hạng theo chi tiêu) và Trợ lý ảo AI Concierge (\"Cáo Fini\") hỗ trợ khách hàng 24/7 kết hợp chuyển tiếp nhân viên khi cần."),

    // ============================================================
    // 3.2 PHÂN TÍCH YÊU CẦU HỆ THỐNG
    // ============================================================
    h1("3.2", "PHÂN TÍCH YÊU CẦU HỆ THỐNG"),

    h2("3.2.1", "Yêu cầu chức năng và đặc tả ca sử dụng"),
    body("Dựa trên mô hình tổ chức vận hành nêu tại mục 3.1, hệ thống phân tách người dùng thành ba nhóm tác nhân chính: Khách vãng lai (chưa đăng nhập), Thành viên đã đăng ký tài khoản (khách hàng đăng nhập vào Cổng khách hàng /account/*) và Khối Quản trị – Nhân viên vận hành (đăng nhập vào Hệ thống quản trị /admin/* với phân quyền theo vai trò RBAC). Toàn bộ nhóm yêu cầu chức năng được tổng hợp trong Bảng 3.1."),

    tableCaption("Bảng 3.1", "Phân rã nhóm yêu cầu chức năng theo ba nhóm tác nhân"),
    makeTable(
      ["Nhóm tác nhân", "Phân hệ chức năng chính", "Chi tiết nghiệp vụ được hệ thống hỗ trợ"],
      FUNCTIONAL_REQ_ROWS,
      [20, 26, 54],
      22
    ),
    sourceNote("Nguồn: Tổng hợp từ phân tích yêu cầu và mã nguồn dự án FRANCI.T Hills Golf & Resort."),

    body("Để trực quan hóa mối quan hệ giữa các tác nhân và các nhóm chức năng trọng yếu của toàn khu nghỉ dưỡng, sơ đồ ca sử dụng tổng quát được trình bày ở Hình 3.1. Sơ đồ phân định rõ ranh giới truy cập: Khách vãng lai chỉ tiếp cận khu vực công khai, tra cứu danh mục, gửi yêu cầu đặt chỗ cơ bản và trò chuyện ẩn danh với Cáo Fini; Thành viên kế thừa toàn bộ quyền của khách vãng lai đồng thời mở rộng quản lý hồ sơ, lịch đặt, hóa đơn, điểm thưởng và thông báo cá nhân; trong khi Nhân viên vận hành và Quản trị viên thực hiện điều hành sáu mảng dịch vụ, tài chính, kho hàng, nhân sự và giám sát AI."),
    ...figurePlaceholder(
      "Hình 3.1",
      "Sơ đồ ca sử dụng tổng quát hệ thống quản lý khu nghỉ dưỡng FRANCI.T Hills Golf & Resort",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-1-usecase-tong-quat.mmd: Sơ đồ Use Case tổng quát toàn hệ thống gồm 3 nhóm tác nhân chính (Khách vãng lai, Thành viên, Nhân viên/Quản trị viên) và 10 cụm chức năng cốt lõi"
    ),
    body("Đi sâu vào trải nghiệm phía khách hàng, Hình 3.2 chi tiết hóa các ca sử dụng tại Website công khai và Cổng thành viên (/account/*). Điểm nhấn của sơ đồ này là tính liên thông giữa luồng đặt sáu dịch vụ trên giao diện đặt chỗ hợp nhất (/reserve), luồng tra cứu thông tin trực tuyến qua trợ lý AI Concierge (gọi công cụ kiểm tra phòng trống, giờ phát bóng và đơn đặt cá nhân) và luồng tự phục vụ hậu đặt chỗ (xem lịch trình, theo dõi điểm Loyalty, cài đặt nhận thông báo gắn với chuông thông báo góc trên bên phải)."),
    ...figurePlaceholder(
      "Hình 3.2",
      "Sơ đồ ca sử dụng phân khu Khách hàng và Trợ lý AI Concierge",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-2-usecase-khach-hang.mmd: Sơ đồ Use Case chi tiết cho Khách vãng lai và Thành viên (Đặt 6 dịch vụ, Đăng ký/Đăng nhập JWT, Quản lý hồ sơ/Thông báo/Loyalty, Hỏi đáp AI Concierge)"
    ),
    body("Ở phía vận hành nội bộ, Hình 3.3 mô hình hóa phân quyền giữa Quản trị viên hệ thống (Administrator) và Nhân viên vận hành theo bộ phận (Lễ tân, Buồng phòng, Vận hành Golf, Huấn luyện viên, Kỹ thuật viên Spa, Phục vụ Ẩm thực, Kế toán). Mọi thao tác quản trị đều đi qua hàng rào xác thực phiên JWT riêng biệt và cơ chế khóa mã PIN (4–6 chữ số) cho các thao tác nhạy cảm như phát hành hóa đơn, duyệt chi phí hoặc điều chỉnh quyền nhân sự."),
    ...figurePlaceholder(
      "Hình 3.3",
      "Sơ đồ ca sử dụng phân khu Quản trị viên và Nhân viên vận hành",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-3-usecase-quan-tri.mmd: Sơ đồ Use Case chi tiết cho Quản trị viên và Nhân viên bộ phận (Điều hành 6 mảng dịch vụ, Tài chính – Hóa đơn – In Folio, Kho hàng, Nhân sự – Ca làm việc, Giám sát AI Concierge, Cài đặt)"
    ),

    body("Nhằm làm rõ tiền điều kiện, luồng sự kiện chính, luồng ngoại lệ và hậu điều kiện của các nghiệp vụ phức tạp nhất trong khu nghỉ dưỡng, sáu ca sử dụng tiêu biểu (UC-01 đến UC-06) được đặc tả chi tiết từ Bảng 3.2 đến Bảng 3.7."),

    tableCaption("Bảng 3.2", "Đặc tả ca sử dụng UC-01: Đặt phòng lưu trú, nhận phòng và giải phóng buồng phòng tự động"),
    makeTable(UC_SPEC_HEADERS, UC_01_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo mô-đun lưu trú và backend/housekeeping.js."),

    tableCaption("Bảng 3.3", "Đặc tả ca sử dụng UC-02: Đặt giờ phát bóng sân Golf và điều hành vòng chơi"),
    makeTable(UC_SPEC_HEADERS, UC_02_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo mô-đun vận hành Golf trong backend/."),

    tableCaption("Bảng 3.4", "Đặc tả ca sử dụng UC-03: Đặt buổi học Học viện Golf và điều phối huấn luyện viên tự động"),
    makeTable(UC_SPEC_HEADERS, UC_03_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo backend/academyAutoScheduling.js."),

    tableCaption("Bảng 3.5", "Đặc tả ca sử dụng UC-04: Đặt dịch vụ Chăm sóc sức khỏe, Ẩm thực, Trải nghiệm và khấu trừ tồn kho"),
    makeTable(UC_SPEC_HEADERS, UC_04_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo các mô-đun dịch vụ và tồn kho trong backend/."),

    tableCaption("Bảng 3.6", "Đặc tả ca sử dụng UC-05: Phát hành hóa đơn, ưu đãi 5%, thanh toán, tích điểm và xuất phiếu Folio"),
    makeTable(UC_SPEC_HEADERS, UC_05_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo backend/visitRewards.js, backend/loyaltyEngine.js và src/admin/AdminInvoiceExport.jsx."),

    tableCaption("Bảng 3.7", "Đặc tả ca sử dụng UC-06: Tương tác Trợ lý ảo AI Concierge và chuyển tiếp nhân viên hỗ trợ"),
    makeTable(UC_SPEC_HEADERS, UC_06_ROWS, UC_SPEC_WIDTHS, 22),
    sourceNote("Nguồn: Đặc tả theo backend/aiConcierge.js và backend/aiBusinessTools.js."),

    h2("3.2.2", "Yêu cầu phi chức năng"),
    body("Bên cạnh các yêu cầu chức năng nghiệp vụ, hệ thống quản lý khu nghỉ dưỡng cần đáp ứng các tiêu chuẩn phi chức năng về bảo mật, tính toàn vẹn dữ liệu giao dịch, khả năng đáp ứng trên thiết bị di động, đa ngôn ngữ và độ tin cậy khi tích hợp dịch vụ AI bên ngoài. Các yêu cầu phi chức năng được xác lập cụ thể trong Bảng 3.8."),

    tableCaption("Bảng 3.8", "Yêu cầu phi chức năng của hệ thống"),
    makeTable(
      ["Nhóm yêu cầu", "Tiêu chí kỹ thuật cần đạt", "Giải pháp áp dụng thực tế trong hệ thống"],
      NON_FUNCTIONAL_REQ_ROWS,
      [20, 34, 46],
      22
    ),
    sourceNote("Nguồn: Tổng hợp yêu cầu kỹ thuật của đồ án."),

    // ============================================================
    // 3.3 THIẾT KẾ KIẾN TRÚC VÀ HÀNH VI HỆ THỐNG
    // ============================================================
    h1("3.3", "THIẾT KẾ KIẾN TRÚC VÀ HÀNH VI HỆ THỐNG"),

    h2("3.3.1", "Kiến trúc tổng thể ba tầng của hệ thống"),
    body("Hệ thống được thiết kế theo mô hình kiến trúc ứng dụng Web ba tầng tách biệt rõ rệt gồm Tầng Trình diễn (Client SPA), Tầng Xử lý Nghiệp vụ (RESTful API Server) và Tầng Lưu trữ Dữ liệu (MySQL Relational Database), kết nối thêm một dịch vụ ngoài là Google Gemini REST API cho phân hệ Trợ lý ảo. Kiến trúc tổng thể được minh họa ở Hình 3.4."),
    ...figurePlaceholder(
      "Hình 3.4",
      "Sơ đồ kiến trúc tổng thể ba tầng của hệ thống FRANCI.T Hills Golf & Resort",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-4-kien-truc-tong-the.mmd: Sơ đồ kiến trúc 3 tầng gồm Frontend (React 19 + Vite + Tailwind v4 trên Desktop/Mobile), Backend (Node.js + Express 5 + JWT/Bcrypt/Nodemailer + AI Concierge), MySQL 8 (73 bảng) và Google Gemini REST API v1beta"
    ),
    body("Việc tách rời ba tầng mang lại ba lợi ích kỹ thuật trực tiếp cho đề tài:"),
    bullet("-", "Tầng Trình diễn (Frontend SPA):", " sử dụng React 19, React Router DOM 7 và Tailwind CSS 4, phục vụ đồng thời ba phân khu (Public Website, /account/* và /admin/*) từ một cơ sở mã thống nhất nhưng tách biệt hoàn toàn ngữ cảnh xác thực (AuthContext cho khách hàng và AdminAuthContext cho quản trị viên). Trong môi trường phát triển, Vite chạy proxy chuyển tiếp các lời gọi /api về Backend cổng 5000 giúp thiết bị di động truy cập qua mạng LAN không gặp xung đột nguồn gốc chéo (CORS)."),
    bullet("-", "Tầng Xử lý Nghiệp vụ (Backend API):", " xây dựng trên Node.js và Express 5, tổ chức theo mô-đun hóa nghiệp vụ (mỗi mảng dịch vụ, tài chính, tồn kho, AI Concierge nằm trong tệp xử lý chuyên biệt). Tầng này chịu trách nhiệm kiểm tra đầu vào, xác thực JWT/PIN, quản trị giao dịch MySQL (BEGIN/COMMIT/ROLLBACK), vận hành tiến trình nền dọn phòng 15 giây và làm cầu nối bảo mật với Google Gemini API để khóa API không bao giờ lộ ra trình duyệt."),
    bullet("-", "Tầng Dữ liệu (MySQL 8.0+ InnoDB):", " lưu trữ tập trung 73 bảng trong cơ sở dữ liệu francit_hills với bộ mã utf8mb4, bảo đảm ràng buộc khóa ngoại, khóa duy nhất và tính toàn vẹn ACID cho các thao tác đặt chỗ, trừ kho, xuất hóa đơn và ghi nhận thanh toán."),

    h2("3.3.2", "Luồng tương tác nghiệp vụ đặt chỗ, xuất hóa đơn và tích điểm"),
    body("Một trong những luồng nghiệp vụ có mức độ liên kết dữ liệu cao nhất trong toàn hệ thống là chuỗi từ lúc khách hàng đặt dịch vụ đến khi hoàn tất thanh toán và được nâng hạng thành viên tự động. Hình 3.5 mô tả trình tự trao đổi thông điệp giữa Khách hàng, Frontend, Backend API, Công cụ Tính giá/Ưu đãi/Loyalty và CSDL MySQL."),
    ...figurePlaceholder(
      "Hình 3.5",
      "Sơ đồ tuần tự luồng đặt chỗ, phát hành hóa đơn, thanh toán và tích điểm thành viên",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-5-tuan-tu-dat-cho-thanh-toan.mmd: Sequence Diagram trình bày chi tiết chu trình đặt dịch vụ -> kiểm tra trống & trừ kho -> xác nhận/hoàn tất -> xuất hóa đơn (ưu đãi 5%, phí 5%, VAT 8%) -> ghi nhận thanh toán -> cộng điểm & nâng hạng Loyalty trong transaction"
    ),
    body("Diễn biến luồng tuần tự ở Hình 3.5 trải qua ba giai đoạn chính: (1) Giai đoạn đặt chỗ và giữ tài nguyên, trong đó Backend kiểm tra sức chứa, tạo bản ghi đặt chỗ và gọi deductBookingInventory() trong cùng giao dịch để bảo đảm không bán vượt công suất phòng hoặc kho vật tư; (2) Giai đoạn phát hành hóa đơn, trong đó Backend nạp bảng giá niêm yết, truy vấn lịch sử thanh toán kỳ trước qua visitRewards.js để xác định điều kiện ưu đãi 5%, tính phí phục vụ 5% và thuế VAT 8% theo số nguyên cent rồi lưu bảng invoices; và (3) Giai đoạn thanh toán và tích điểm, trong đó khi kế toán ghi nhận biên lai thanh toán, Backend cập nhật payments, đổi trạng thái hóa đơn và kích hoạt loyaltyEngine.js để tính điểm thưởng mới theo phép chia nguyên floor và tự động nâng hạng thẻ nếu tổng điểm tích lũy vượt ngưỡng."),

    h2("3.3.3", "Kiến trúc và luồng xử lý phân hệ Trợ lý ảo AI Concierge"),
    body("Phân hệ Trợ lý ảo AI Concierge (tên hiển thị \"Cáo Fini\") được thiết kế theo mô hình trung gian phía máy chủ (Server-side Orchestration) kết hợp gọi công cụ chỉ đọc (Read-only Function Calling) một vòng. Hình 3.6 trình bày tuần tự xử lý chi tiết một phiên hội thoại giữa người dùng, Widget AiConcierge.jsx, máy chủ Backend, CSDL MySQL và Google Gemini API."),
    ...figurePlaceholder(
      "Hình 3.6",
      "Sơ đồ tuần tự luồng xử lý của Trợ lý ảo AI Concierge (Cáo Fini)",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-6-tuan-tu-ai-concierge.mmd: Sequence Diagram thể hiện luồng gửi tin nhắn -> kiểm tra rate-limit & cookie ẩn danh SHA-256 -> tải tri thức ai_knowledge -> gọi Gemini v1beta -> thực thi 1 vòng công cụ aiBusinessTools.js -> trả lời hoặc kích hoạt fallback needs_staff"
    ),
    body("Cơ chế bảo vệ và kiểm soát rủi ro trong Hình 3.6 thể hiện rõ ở bốn điểm: (1) Giới hạn tần suất hai tầng (12 yêu cầu/phút/IP và 6 yêu cầu/phút/tài khoản, riêng gửi thông tin liên hệ tối đa 3 yêu cầu/phút) nhằm chống lạm dụng hạn mức API; (2) Bảo mật danh tính khách vãng lai bằng cookie franci_ai_guest được băm SHA-256 trước khi lưu trường guest_hash; (3) Ba công cụ nghiệp vụ trong backend/aiBusinessTools.js (check_room_availability, check_golf_tee_times, get_my_reservations) chỉ có quyền đọc dữ liệu (SELECT), tuyệt đối không tự ý ghi đơn hay thu tiền khi chưa có xác nhận chính thức; và (4) Khi mất kết nối API, quá thời gian 20 giây hoặc thiếu khóa GEMINI_API_KEY, hệ thống tự động chuyển sang chế độ dự phòng (fallback), đổi trạng thái hội thoại sang needs_staff và phát thông báo để nhân viên tại /admin/ai tiếp nhận hỗ trợ kịp thời."),

    h2("3.3.4", "Mô hình chuyển đổi trạng thái đặt chỗ và phòng lưu trú"),
    body("Để ngăn chặn các lỗi nghiệp vụ như xuất hóa đơn cho đơn đã hủy, cho thuê phòng khi chưa dọn xong hoặc đánh dấu vắng mặt trước giờ phát bóng, hệ thống quy định chặt chẽ các trạng thái hợp lệ cho đơn đặt chỗ và phòng vật lý. Hình 3.7 mô tả đồng thời hai máy trạng thái: vòng đời đơn đặt chỗ (từ pending đến completed/checked_out hoặc cancelled/no_show) và vòng đời buồng phòng vật lý gắn với đồng hồ đếm ngược dọn phòng 45 phút."),
    ...figurePlaceholder(
      "Hình 3.7",
      "Sơ đồ trạng thái vòng đời đặt chỗ và trạng thái buồng phòng lưu trú",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-7-trang-thai-dat-cho-phong.mmd: State Diagram biểu diễn chuyển đổi trạng thái đơn đặt phòng/Golf (pending -> confirmed -> checked_in/in_progress -> checked_out/completed | cancelled | no_show) và trạng thái buồng phòng (ready -> occupied -> cleaning [45 phút] -> ready | maintenance)"
    ),
    body("Nhờ áp đặt máy trạng thái ở tầng Backend, các quy tắc nghiệp vụ quan trọng được thực thi nhất quán: đơn lưu trú chỉ được chuyển sang checked_out sau khi đã checked_in; khi chuyển sang checked_out, phòng tương ứng tự động khóa khỏi danh sách sẵn sàng trong 45 phút (housekeeping_status = 'cleaning') và tự động giải phóng về ready bởi tiến trình housekeeping.js mà không phụ thuộc hoàn toàn vào thao tác thủ công của lễ tân; riêng với sân Golf, trạng thái no_show chỉ được phép kích hoạt khi thời điểm hiện tại vượt quá giờ phát bóng tối thiểu 30 phút và có ghi nhận lý do."),

    // ============================================================
    // 3.4 THIẾT KẾ CƠ SỞ DỮ LIỆU
    // ============================================================
    h1("3.4", "THIẾT KẾ CƠ SỞ DỮ LIỆU"),

    h2("3.4.1", "Tổng quan 73 bảng cơ sở dữ liệu và tiến hóa qua migration"),
    body("Qua quá trình truy soát đối chiếu toàn diện giữa tệp khởi tạo lược đồ docs/database-design/database.sql (71 bảng) và 20 tệp cập nhật lược đồ (backend/migrate*.js) cùng các mô-đun khởi tạo tự động trong Backend, cơ sở dữ liệu francit_hills đang vận hành thực tế gồm đúng 73 bảng trên hệ quản trị MySQL 8.0+ (engine InnoDB, bảng mã utf8mb4). Đáng chú ý, quá trình truy soát mã nguồn phát hiện hai bảng tồn tại và được khởi tạo thuần túy ở tầng mã nguồn JavaScript mà chưa có trong tệp database.sql ban đầu là: bảng sailing_daily_slots (do backend/migrateSailingSlots.js tạo cùng hai cột bổ sung sailing_slot_id và passenger_count trên bảng leisure_bookings) và bảng inquiry_replies (do backend/adminGuestRelations.js khởi tạo khi vận hành trả lời yêu cầu khách hàng)."),
    body("Hình 3.8 trình bày sơ đồ thực thể – mối quan hệ (ERD) tổng quát thể hiện các thực thể trung tâm và quan hệ khóa ngoại liên kết bảy phân hệ nghiệp vụ trong cơ sở dữ liệu francit_hills."),
    ...figurePlaceholder(
      "Hình 3.8",
      "Sơ đồ thực thể – mối quan hệ (ERD) tổng quát cơ sở dữ liệu francit_hills",
      "KHUNG CHÈN SƠ ĐỒ - RENDER TỪ FILE docs/report-preparation/diagrams/hinh-3-8-erd-tong-quat.mmd: Sơ đồ ERD tổng quát các thực thể cốt lõi (users, room_types, rooms, bookings, golf_courses, golf_bookings, golf_rounds, academy_*, wellness_*, dining_*, leisure_bookings, sailing_daily_slots, inventory_*, invoices, payments, loyalty_*, ai_conversations, ai_messages, ai_guest_contacts, ai_knowledge) cùng khóa chính/khóa ngoại"
    ),
    body("Để thuận tiện cho việc theo dõi cấu trúc quy mô lớn gồm 73 bảng, Bảng 3.9 phân nhóm toàn bộ lược đồ theo bảy miền nghiệp vụ kèm vai trò và nguồn tệp định nghĩa tương ứng. Danh mục đầy đủ toàn bộ 73 bảng được trình bày chi tiết tại Phụ lục A (Bảng A.1)."),

    tableCaption("Bảng 3.9", "Tổng hợp 73 bảng cơ sở dữ liệu theo bảy nhóm nghiệp vụ"),
    makeTable(
      ["STT", "Nhóm nghiệp vụ", "Số bảng", "Các bảng tiêu biểu và nguồn tệp định nghĩa"],
      DB_DOMAIN_SUMMARY_ROWS,
      [8, 26, 12, 54],
      22
    ),
    sourceNote("Nguồn: Truy soát đối chiếu docs/database-design/database.sql và 20 tệp backend/migrate*.js."),

    h2("3.4.2", "Đặc tả chi tiết các bảng nghiệp vụ cốt lõi"),
    body("Dưới đây là đặc tả cấu trúc cột, khóa chính (PK), khóa ngoại (FK), ràng buộc duy nhất (UNIQUE) và vai trò nghiệp vụ của các bảng trọng yếu thuộc các phân hệ chính. Trước hết, Bảng 3.10 mô tả nhóm bảng Tài khoản, Nhân sự, Xác thực và Lưu trú — nền tảng quản lý định danh và tài nguyên buồng phòng."),

    tableCaption("Bảng 3.10", "Đặc tả bảng phân hệ Tài khoản, Nhân sự, Xác thực và Lưu trú"),
    makeTable(
      ["Tên bảng", "Các cột chính và ràng buộc khóa", "Vai trò nghiệp vụ"],
      CORE_AUTH_STAY_SPEC_ROWS,
      [22, 46, 32],
      22
    ),
    sourceNote("Nguồn: Truy soát từ database.sql và backend/migrateStaff*.js, backend/housekeeping.js."),

    body("Tiếp theo, phân hệ Sân Golf và Học viện Golf đòi hỏi cấu trúc lưu trữ tách biệt giữa danh mục sân/chương trình, đơn đặt lịch, vòng chơi thực tế và phân công nhân sự nhằm tránh trùng lịch và hỗ trợ điều phối tự động. Các bảng tiêu biểu được đặc tả trong Bảng 3.11."),

    tableCaption("Bảng 3.11", "Đặc tả bảng phân hệ Sân Golf và Học viện Golf"),
    makeTable(
      ["Tên bảng", "Các cột chính và ràng buộc khóa", "Vai trò nghiệp vụ"],
      GOLF_ACADEMY_SPEC_ROWS,
      [22, 46, 32],
      22
    ),
    sourceNote("Nguồn: Truy soát từ database.sql, backend/migrateGolf*.js và backend/academyAutoScheduling.js."),

    body("Đối với các dịch vụ bổ trợ gồm Chăm sóc sức khỏe, Ẩm thực, Trải nghiệm du thuyền và Quản trị kho vật tư, lược đồ dữ liệu được chuẩn hóa để gắn kết trực tiếp từng đơn đặt dịch vụ với nhân sự phụ trách, suất khởi hành du thuyền và biến động số dư tồn kho. Chi tiết được trình bày tại Bảng 3.12."),

    tableCaption("Bảng 3.12", "Đặc tả bảng phân hệ Chăm sóc sức khỏe, Ẩm thực, Du thuyền và Kho hàng"),
    makeTable(
      ["Tên bảng", "Các cột chính và ràng buộc khóa", "Vai trò nghiệp vụ"],
      SERVICE_INVENTORY_SPEC_ROWS,
      [22, 46, 32],
      22
    ),
    sourceNote("Nguồn: Truy soát từ database.sql, backend/migrateSailingSlots.js và mô-đun quản trị kho."),

    body("Phân hệ Tài chính, Hóa đơn và Thành viên thân thiết yêu cầu độ chính xác tuyệt đối về số liệu tiền tệ, lịch sử thanh toán và biến động điểm thưởng. Bảng 3.13 đặc tả các bảng dữ liệu chính chịu trách nhiệm hạch toán và lưu vết kiểm toán tài chính."),

    tableCaption("Bảng 3.13", "Đặc tả bảng phân hệ Tài chính, Hóa đơn và Thành viên thân thiết"),
    makeTable(
      ["Tên bảng", "Các cột chính và ràng buộc khóa", "Vai trò nghiệp vụ"],
      CORE_FINANCE_SPEC_ROWS,
      [22, 46, 32],
      22
    ),
    sourceNote("Nguồn: Truy soát từ database.sql, backend/visitRewards.js và backend/loyaltyEngine.js."),

    h2("3.4.3", "Đặc tả cơ sở dữ liệu phân hệ AI Concierge, Thông báo và Nhật ký hệ thống"),
    body("Phân hệ Trợ lý ảo AI Concierge được xây dựng với 4 bảng chuyên biệt khởi tạo qua tệp backend/migrateAiConcierge.js nhằm tách bạch phiên hội thoại, nội dung tin nhắn, thông tin liên hệ của khách ẩn danh và cơ sở tri thức khu nghỉ dưỡng. Cấu trúc 4 bảng này được đặc tả chi tiết trong Bảng 3.14."),

    tableCaption("Bảng 3.14", "Đặc tả 4 bảng cơ sở dữ liệu phân hệ AI Concierge"),
    makeTable(
      ["Tên bảng", "Các cột chính và ràng buộc khóa", "Vai trò nghiệp vụ"],
      AI_TABLES_SPEC_ROWS,
      [22, 46, 32],
      22
    ),
    sourceNote("Nguồn: Truy soát trực tiếp từ backend/migrateAiConcierge.js."),

    body("Song hành với phân hệ AI là nhóm bảng thông báo, chăm sóc khách hàng và nhật ký hệ thống gồm: notifications (lưu thông báo cá nhân gắn trực tiếp với chuông thông báo trên thanh điều hướng và tùy chọn bật/tắt trong /account/settings), guest_inquiries và inquiry_replies (lưu yêu cầu liên hệ từ trang /contact và chuỗi phản hồi của nhân viên), activity_logs (ghi vết toàn bộ thao tác quan trọng của quản trị viên phục vụ truy xuất trách nhiệm) và resort_settings (lưu cấu hình vận hành động như bật/tắt tự động phân công huấn luyện viên academy_auto_schedule mà không cần biên dịch lại mã nguồn)."),
  ];
}
