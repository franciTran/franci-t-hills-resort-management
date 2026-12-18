import {
  appendixSubTitle,
  body,
  bullet,
  chapterTitle,
  figurePlaceholder,
  formulaLine,
  h1,
  h2,
  h3,
  majorSectionTitle,
  makeTable,
  refItem,
  run,
  sourceNote,
  tableCaption,
} from "../styles.mjs";
import {
  AI_TOOLS_ROWS,
  ALL_73_TABLES_MATRIX,
  API_GROUPS_ROWS,
  APPENDIX_API_ROWS,
  FRONTEND_ZONES_ROWS,
  INTEGRATION_TEST_ROWS,
  UNIT_TEST_ROWS,
} from "../data-tables.mjs";

const OBJECTIVE_COMPARE_ROWS = [
  ["MT-01", "Phân tích và thiết kế CSDL thống nhất cho toàn khu nghỉ dưỡng", "Hoàn chỉnh 100%: 73 bảng MySQL 8 InnoDB (71 bảng trong database.sql + 2 bảng từ migration JS), có ràng buộc khóa ngoại và giao dịch ACID."],
  ["MT-02", "Xây dựng Backend RESTful API đa phân hệ kèm bảo mật JWT/Bcrypt/PIN", "Hoàn chỉnh 100%: Express 5 với 12 nhóm API, phân quyền RBAC theo vai trò, khóa PIN quản trị, tự động dọn phòng 45 phút và khấu trừ tồn kho."],
  ["MT-03", "Xây dựng giao diện Web 3 phân khu hỗ trợ máy tính và thiết bị di động", "Hoàn chỉnh 100%: React 19 + Tailwind CSS 4 gồm 43 trang, song ngữ Việt–Anh (682 dòng từ điển), tối ưu hiển thị Desktop và Mobile Responsive."],
  ["MT-04", "Xây dựng mô-đun Tài chính, ưu đãi 5%, Loyalty và xuất hóa đơn Folio", "Hoàn chỉnh 100%: Hạch toán theo số nguyên cent, tự động giảm 5% khi kỳ trước ≥ 500,00 USD, phí 5%, VAT 8%, in phiếu A4 có mộc tròn SVG, xuất .txt và .csv."],
  ["MT-05", "Tích hợp Trợ lý ảo AI Concierge kết nối dữ liệu thực và chuyển tiếp nhân viên", "Hoàn chỉnh 100%: Tích hợp Google Gemini REST v1beta với 3 công cụ chỉ đọc, giới hạn tần suất, dự phòng lỗi needs_staff và trang giám sát /admin/ai."],
  ["MT-06", "Kiểm thử và xác minh độ tin cậy của hệ thống", "Hoàn chỉnh một phần: 7/7 ca kiểm thử đơn vị Frontend đạt 100% (265,37 ms); 3 bộ kiểm thử tích hợp Backend đã xây dựng đầy đủ nhưng chưa thực thi trực tiếp trong phiên báo cáo để bảo vệ CSDL vận hành."],
];

export function buildChapters4And5() {
  return [
    // ============================================================
    // CHƯƠNG 4: KẾT QUẢ NGHIÊN CỨU
    // ============================================================
    ...chapterTitle(4, "KẾT QUẢ NGHIÊN CỨU", true),

    // 4.1 BACKEND
    h1("4.1", "CÀI ĐẶT HỆ THỐNG BACKEND VÀ CÁC MÔ-ĐUN API"),

    h2("4.1.1", "Tổ chức máy chủ Express, bảo mật xác thực và danh mục REST API"),
    body("Tầng máy chủ Backend được xây dựng trên nền tảng Node.js kết hợp framework Express phiên bản 5.3.0 (khai báo trong backend/package.json), lấy điểm khởi chạy trung tâm là tệp backend/server.js. Khi khởi động, máy chủ nạp cấu hình môi trường thông qua dotenv (18.0.9), khởi tạo vùng kết nối CSDL mysql2/promise (3.24.6) tại backend/config/db.js, bật chính sách CORS phù hợp với máy khách trình duyệt, đăng ký các tuyến đường RESTful API theo từng miền nghiệp vụ và kích hoạt tiến trình nền giải phóng buồng phòng định kỳ mỗi 15 giây."),
    body("Về cơ chế xác thực và phân quyền, hệ thống tách bạch rõ hai ngữ cảnh truy cập: (1) Khách hàng sử dụng cặp tài khoản/mật khẩu băm bằng bcrypt (6.0.0) để nhận mã thông báo JWT (jsonwebtoken 9.0.3) dùng cho nhóm tuyến /api/account/* và /api/bookings/*; (2) Quản trị viên và Nhân viên vận hành xác thực qua quy trình kích hoạt tài khoản nhân viên (kèm gửi thư điện tử qua nodemailer 10.6.3), đăng nhập nhận phiên JWT quản trị tách biệt, đồng thời xác minh bổ sung mã PIN nội bộ đối với các thao tác có rủi ro cao về tài chính và nhân sự. Toàn bộ 12 nhóm REST API chính của Backend được tổng hợp tại Bảng 4.1 (chi tiết từng endpoint xem Phụ lục B, Bảng B.1)."),

    tableCaption("Bảng 4.1", "Tổng hợp các nhóm REST API Backend đã triển khai"),
    makeTable(
      ["Tiền tố đường dẫn", "Mô-đun nguồn", "Middleware bảo vệ", "Chức năng nghiệp vụ chính"],
      API_GROUPS_ROWS,
      [20, 22, 18, 40],
      22
    ),
    sourceNote("Nguồn: Truy soát từ backend/server.js và các mô-đun nghiệp vụ trong thư mục backend/."),

    h2("4.1.2", "Cài đặt các quy tắc nghiệp vụ cốt lõi và công thức tính giá – thuế – điểm thưởng"),
    body("Điểm cốt lõi tạo nên tính chặt chẽ của tầng Backend là toàn bộ các quy tắc kiểm tra sức chứa, tránh trùng lịch, khấu trừ tồn kho và hạch toán tài chính đều được thực thi tập trung trên máy chủ thay vì tin cậy dữ liệu tính sẵn từ trình duyệt:"),

    h3("4.1.2.1", "Kiểm tra phòng trống và tiến trình giải phóng buồng phòng 45 phút"),
    body("Khi khách hàng tra cứu hoặc gửi yêu cầu đặt phòng, Backend truy vấn danh sách 22 phòng vật lý thuộc 9 hạng phòng (room_types, rooms) và loại trừ các phòng đang ở trạng thái bảo trì (maintenance), đang có đơn lưu trú giao cắt khoảng ngày [check_in, check_out) với trạng thái confirmed hoặc checked_in, hoặc đang trong chu kỳ dọn dẹp (housekeeping_status = 'cleaning'). Khi lễ tân thực hiện trả phòng (checked_out), Backend đặt housekeeping_status = 'cleaning' và housekeeping_ready_at = NOW() + INTERVAL 45 MINUTE. Mô-đun backend/housekeeping.js chạy định kỳ mỗi 15 giây gọi hàm releaseDueRooms() để tự động chuyển mọi phòng đã quá mốc housekeeping_ready_at về trạng thái sẵn sàng (ready)."),

    h3("4.1.2.2", "Điều phối tự động Học viện Golf, giới hạn Ẩm thực và khấu trừ kho"),
    body("Đối với Học viện Golf, mô-đun backend/academyAutoScheduling.js kiểm tra tham số resort_settings.academy_auto_schedule = 1; nếu bật, thuật toán lọc ra tất cả huấn luyện viên hoạt động không có buổi dạy nào chồng lấn trong khung giờ 07:00–20:00 và có tổng thời lượng dạy trong ngày sau khi cộng thêm buổi mới không vượt quá 480 phút, sau đó chọn huấn luyện viên có tổng phút đã phân công thấp nhất để cân bằng tải. Đối với Ẩm thực, mỗi lượt đặt bàn có thời lượng chuẩn 120 phút trong khung giờ bắt đầu 17:00–20:00 (bước nhảy 30 phút) và bị chặn nếu mỗi nhân viên phục vụ (resort_staff) đang phụ trách đủ 4 bàn song song. Đối với vật tư, hàm deductBookingInventory() thực hiện trong cùng giao dịch đặt chỗ sẽ tự động trừ cả vật tư khách chọn thêm (booking_inventory_items) lẫn vật tư định mức của dịch vụ từ kho có số dư cao nhất, trả mã 409 Conflict và rollback nếu không đủ hàng."),

    h3("4.1.2.3", "Công thức hạch toán hóa đơn theo số nguyên cent và tích điểm thành viên"),
    body("Nhằm loại bỏ hoàn toàn sai số làm tròn số dấu phẩy động (IEEE 754 floating-point) thường gặp trong JavaScript khi nhân phần trăm tiền tệ USD, toàn bộ phép tính giá dịch vụ, ưu đãi 5%, phí phục vụ 5% và thuế giá trị gia tăng (VAT) 8% được chuyển đổi sang đơn vị nguyên cent (1 USD = 100 cent). Cụ thể, gọi G là giá trị dịch vụ trước ưu đãi tính bằng cent (grossCents), hệ thống xác định tỷ lệ ưu đãi r từ mô-đun backend/visitRewards.js bằng 0,05 nếu tổng thanh toán USD thành công trong lần trải nghiệm liền trước của khách đạt tối thiểu 500,00 USD (50.000 cent), ngược lại r = 0:"),

    formulaLine("D = round(G × r)", "4.1"),
    formulaLine("N = G - D", "4.2"),
    formulaLine("S = round(N × 0,05)", "4.3"),
    formulaLine("V = round((N + S) × 0,08)", "4.4"),
    formulaLine("T = N + S + V", "4.5"),

    body("Trong đó: D là số tiền ưu đãi (discountCents), N là giá trị thuần sau ưu đãi (netCents), S là phí phục vụ khu nghỉ dưỡng 5%, V là thuế VAT 8% tính trên tổng giá trị thuần cộng phí phục vụ, và T là tổng số tiền khách hàng phải thanh toán (payableCents) trước khi chia 100 để hiển thị định dạng hai chữ số thập phân. Ngay khi kế toán ghi nhận thanh toán thành công, mô-đun backend/loyaltyEngine.js tính số điểm thưởng cộng thêm dựa trên chênh lệch phần nguyên (hàm floor) giữa tổng chi tiêu tích lũy trước (C_before) và sau thanh toán (C_after) chia cho hệ số quy đổi điểm (divisor):"),

    formulaLine("ΔP = floor(C_after / divisor) - floor(C_before / divisor)", "4.6"),

    body("Cách tính theo chênh lệch phần nguyên tại công thức (4.6) bảo đảm khách hàng không bị mất phần chi tiêu lẻ tích lũy qua nhiều hóa đơn nhỏ, đồng thời ngăn chặn tình trạng cộng trùng điểm khi ghi nhận thanh toán nhiều đợt cho cùng một hóa đơn. Ngay sau khi cộng ΔP, hệ thống đối chiếu bảng hạng thành viên để tự động nâng hạng thẻ trong cùng giao dịch MySQL."),

    h2("4.1.3", "Cài đặt phân hệ Trợ lý ảo AI Concierge và công cụ nghiệp vụ"),
    body("Phân hệ Trợ lý ảo AI Concierge được cài đặt tại backend/aiConcierge.js và backend/aiBusinessTools.js. Máy chủ gọi trực tiếp điểm cuối Google Gemini REST API v1beta qua hàm fetch() chuẩn của Node.js với khóa xác thực truyền qua tiêu đề x-goog-api-key (đọc từ biến môi trường GEMINI_API_KEY, tuyệt đối không lưu cứng trong mã nguồn). Tham số sinh văn bản được cố định theo hướng ổn định nghiệp vụ: mô hình mặc định GEMINI_MODEL = gemini-3.5-flash-lite, độ ngẫu nhiên temperature = 0,35, giới hạn độ dài phản hồi maxOutputTokens = 600, thời gian chờ tối đa 20 giây và độ dài tin nhắn người dùng tối đa 3.000 ký tự."),
    body("Để AI trả lời chính xác tình trạng thực tế của khu nghỉ dưỡng thay vì suy đoán, hệ thống cài đặt cơ chế gọi công cụ một vòng (single-round Function Calling) với ba hàm chỉ đọc trình bày trong Bảng 4.2. Toàn bộ các phiên hội thoại ẩn danh được nhận diện bằng cookie HTTP-only franci_ai_guest băm SHA-256 lưu vào cột guest_hash; mọi yêu cầu đều đi qua bộ giới hạn tần suất (12 yêu cầu/phút/IP, 6 yêu cầu/phút/tài khoản, 3 yêu cầu/phút cho biểu mẫu để lại liên hệ). Trường hợp thiếu khóa API, quá thời gian chờ hoặc gặp sự cố mạng, máy chủ trả lời xin lỗi song ngữ, chuyển trạng thái phiên chat sang needs_staff và gửi thông báo ngay cho trang quản trị /admin/ai."),

    tableCaption("Bảng 4.2", "Danh sách ba công cụ nghiệp vụ chỉ đọc tích hợp trong AI Concierge"),
    makeTable(
      ["Tên công cụ (Tool)", "Tham số đầu vào", "Chức năng truy vấn và giới hạn quyền truy cập"],
      AI_TOOLS_ROWS,
      [24, 26, 50],
      22
    ),
    sourceNote("Nguồn: Truy soát trực tiếp từ backend/aiBusinessTools.js."),

    // 4.2 FRONTEND
    h1("4.2", "XÂY DỰNG GIAO DIỆN WEB TRÊN MÁY TÍNH VÀ THIẾT BỊ DI ĐỘNG"),

    h2("4.2.1", "Tổ chức ba phân khu giao diện, bảo vệ tuyến đường và đa ngôn ngữ"),
    body("Tầng giao diện người dùng (Frontend) được xây dựng theo kiến trúc ứng dụng trang đơn (SPA) bằng React 19.2.8, React Router DOM 7.18.2, Vite 8.2.2 và Tailwind CSS 4.3.3. Toàn bộ 43 trang giao diện (src/pages/*), 20 thành phần dùng chung (src/components/*) và 7 thành phần quản trị chuyên biệt (src/admin/*) được quy hoạch rõ ràng thành ba phân khu chức năng như tổng hợp trong Bảng 4.3."),

    tableCaption("Bảng 4.3", "Tổng quan cấu trúc ba phân khu giao diện Frontend"),
    makeTable(
      ["Phân khu giao diện", "Tuyến đường & Cơ chế bảo vệ", "Đặc điểm kiến trúc & Đáp ứng di động"],
      FRONTEND_ZONES_ROWS,
      [22, 30, 48],
      22
    ),
    sourceNote("Nguồn: Truy soát từ src/App.jsx, src/context/* và src/pages/*."),

    body("Về mặt thẩm mỹ và trải nghiệm đa thiết bị, giao diện áp dụng bảng màu kem – xanh rừng trầm đặc trưng của khu nghỉ dưỡng cao cấp, kết hợp hệ thống song ngữ Việt – Anh được quản lý tập trung qua LanguageContext và tệp từ điển src/i18n/uiTranslations.js (682 dòng). Trên thiết bị di động (màn hình < 768 px), toàn bộ các trang đều chuyển sang bố cục dọc tinh gọn, thanh điều hướng chuyển sang ngăn kéo trượt (mobile drawer), chân trang (Footer) được nén gọn tránh kéo dài dư thừa và các ô nhập liệu giữ cỡ chữ tối thiểu 16 px để ngăn trình duyệt Safari trên iOS tự động phóng to màn hình khi chạm nhập."),

    h2("4.2.2", "Kết quả cài đặt Website công khai và luồng đặt dịch vụ trên máy tính và di động"),
    body("Khu vực Website công khai đóng vai trò giới thiệu thương hiệu FRANCI.T Hills Golf & Resort và chuyển đổi khách truy cập thành đơn đặt dịch vụ trực tuyến. Tại trang chủ (/), thành phần HeroBookingBar cho phép chọn nhanh ngày nhận phòng, ngày trả phòng, số lượng khách lớn và chuyển thẳng sang luồng kiểm tra phòng trống tại /reserve. Giao diện trang chủ trên máy tính và thiết bị di động được minh họa tương ứng ở Hình 4.1 và Hình 4.2."),

    ...figurePlaceholder(
      "Hình 4.1",
      "Giao diện trang chủ website trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route / ở chế độ máy tính (1440x900), thể hiện thanh điều hướng trên cùng, tiêu đề thương hiệu Franci.T Hills Golf & Resort, lớp sương mù chuyển tiếp và thanh đặt chỗ nhanh HeroBookingBar"
    ),
    ...figurePlaceholder(
      "Hình 4.2",
      "Giao diện trang chủ website trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình tại route / ở chế độ điện thoại (390x844), thể hiện thanh điều hướng thu gọn, bố cục dọc tối giản, chân trang gọn gàng và nút nổi mở trợ lý AI Concierge Cáo Fini"
    ),

    body("Các trang giới thiệu dịch vụ chuyên biệt như Lưu trú (/stay), Sân Golf (/golf), Học viện Golf (/academy), Chăm sóc sức khỏe (/wellness), Ẩm thực (/dining) và Trải nghiệm du thuyền (/leisure) nạp dữ liệu danh mục động từ API /api/catalog/*, đồng bộ hóa kiểu nút chọn trải nghiệm thanh mảnh trên cả máy tính lẫn điện thoại. Khi người dùng nhấn đặt dịch vụ, hệ thống dẫn tới trang đặt chỗ hợp nhất (/reserve) hỗ trợ chọn ngày giờ, số khách, vật tư thuê kèm và tính tạm giá minh bạch. Giao diện dịch vụ và đặt chỗ trên hai nền tảng được minh họa từ Hình 4.3 đến Hình 4.6."),

    ...figurePlaceholder(
      "Hình 4.3",
      "Giao diện danh mục dịch vụ Lưu trú và Sân Golf trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /stay hoặc /golf ở chế độ máy tính, thể hiện danh sách hạng phòng hoặc sân Golf kèm thông số sức chứa, mức giá USD và nút chọn đặt chỗ"
    ),
    ...figurePlaceholder(
      "Hình 4.4",
      "Giao diện danh mục dịch vụ Ẩm thực và Trải nghiệm trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình tại route /dining hoặc /stay ở chế độ điện thoại (390x844), thể hiện các thẻ dịch vụ bo góc mềm mại, hiển thị rõ số khách gợi ý, mức giá và nút chọn đồng bộ"
    ),
    ...figurePlaceholder(
      "Hình 4.5",
      "Giao diện trang đặt dịch vụ hợp nhất trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /reserve ở chế độ máy tính, thể hiện bộ chọn loại dịch vụ (Lưu trú, Golf, Học viện, Spa, Ẩm thực, Du thuyền), lịch ngày giờ và khung tóm tắt đặt chỗ"
    ),
    ...figurePlaceholder(
      "Hình 4.6",
      "Giao diện trang đặt dịch vụ hợp nhất trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình tại route /reserve ở chế độ điện thoại (390x844), thể hiện biểu mẫu đặt chỗ một cột gọn gàng, dễ thao tác bằng một tay"
    ),

    h2("4.2.3", "Kết quả cài đặt Cổng khách hàng và Trợ lý ảo AI Concierge"),
    body("Sau khi đăng nhập bằng tài khoản thành viên, khách hàng truy cập Cổng khách hàng (/account/*) để theo dõi toàn bộ lịch đặt chỗ đa dịch vụ, xem chi tiết hóa đơn, kiểm tra hạng thẻ và số điểm Loyalty tích lũy, cũng như cấu hình tùy chọn thông báo tại /account/settings. Đặc biệt, tùy chọn bật/tắt thông báo tại trang cài đặt tài khoản được đồng bộ trực tiếp với biểu tượng chuông thông báo ở góc trên bên phải thanh điều hướng, giúp khách hàng kiểm soát tức thời các nhắc lịch và phản hồi từ khu nghỉ dưỡng. Hình 4.7 và Hình 4.8 minh họa Cổng khách hàng trên máy tính và thiết bị di động."),

    ...figurePlaceholder(
      "Hình 4.7",
      "Giao diện Cổng khách hàng và cài đặt thông báo trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /account hoặc /account/settings ở chế độ máy tính, thể hiện hồ sơ thành viên, hạng điểm Loyalty, lịch đặt chỗ và công tắc thông báo đồng bộ với chuông góc trên bên phải"
    ),
    ...figurePlaceholder(
      "Hình 4.8",
      "Giao diện Cổng khách hàng trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình tại route /account ở chế độ điện thoại (390x844), thể hiện thẻ tổng quan thành viên, danh sách đặt chỗ và thanh chuyển tab gọn gàng"
    ),

    body("Song hành trên mọi trang dành cho khách hàng là Widget Trợ lý ảo AI Concierge (src/components/AiConcierge.jsx) mang biểu tượng \"Cáo Fini\". Thành phần này tích hợp nhiều cải tiến trải nghiệm thực tế: nút nổi có thể kéo thả linh hoạt quanh mép màn hình; lời chào tự động thay đổi theo buổi trong ngày theo múi giờ Việt Nam (Asia/Bangkok); hiệu ứng gửi tin nhắn tức thời (optimistic UI) đi kèm hoạt ảnh đang soạn tin tối thiểu 550 ms tạo cảm giác tương tác tự nhiên; và cơ chế neo khung chat theo sự kiện window.visualViewport trên thiết bị di động nhằm ngăn bàn phím ảo iOS đẩy lệch đoạn hội thoại lên mép trên. Giao diện Trợ lý ảo AI Concierge trên máy tính và thiết bị di động được minh họa ở Hình 4.9 và Hình 4.10."),

    ...figurePlaceholder(
      "Hình 4.9",
      "Giao diện Widget Trợ lý ảo AI Concierge (Cáo Fini) trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình mở hộp thoại AiConcierge.jsx ở góc màn hình máy tính, thể hiện lời chào Cáo Fini, câu hỏi tra cứu phòng trống/giờ Golf và phản hồi từ công cụ nghiệp vụ"
    ),
    ...figurePlaceholder(
      "Hình 4.10",
      "Giao diện Widget Trợ lý ảo AI Concierge (Cáo Fini) trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình mở hộp thoại AiConcierge.jsx trên điện thoại (390x844) khi đang nhập tin nhắn, thể hiện bố cục cố định chắc chắn theo visualViewport và nút gửi tin nhắn rõ ràng"
    ),

    h2("4.2.4", "Kết quả cài đặt Hệ thống quản trị khu nghỉ dưỡng và xuất hóa đơn Folio"),
    body("Phân khu Quản trị (/admin/*) cung cấp không gian làm việc tập trung cho Ban quản lý và các bộ phận vận hành với thanh bên (sidebar) phân tách rõ hai nhóm chức năng: Vận hành (Đặt chỗ, Khách sạn, Sân Golf, Học viện Golf, Chăm sóc sức khỏe, Ẩm thực, Trải nghiệm giải trí) và Quản lý (Khách hàng, Nhân viên, Tài chính, Thành viên & Điểm thưởng, Hội thoại AI, Phân tích, Kho hàng, Cài đặt khu nghỉ dưỡng). Bảng điều khiển tổng quan (/admin) và màn hình điều hành lưu trú – buồng phòng (/admin/stay) được minh họa ở Hình 4.11 và Hình 4.12."),

    ...figurePlaceholder(
      "Hình 4.11",
      "Giao diện Bảng điều khiển tổng quan quản trị trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /admin ở chế độ máy tính, thể hiện thanh bên trái phân nhóm Vận hành/Quản lý, các thẻ chỉ số tổng quan khu nghỉ dưỡng và hoạt động gần đây"
    ),
    ...figurePlaceholder(
      "Hình 4.12",
      "Giao diện quản lý lưu trú, gán phòng và buồng phòng trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /admin/stay ở chế độ máy tính, thể hiện sơ đồ trạng thái phòng vật lý (sẵn sàng, đang ở, đang dọn 45 phút) và danh sách đơn lưu trú"
    ),

    body("Tại phân hệ Tài chính (/admin/finance), giao diện được tổ chức cân đối theo lưới bốn khối chức năng gồm: Phát hành hóa đơn, Ghi nhận thanh toán, Ghi nhận chi phí và khối In & xuất hóa đơn (src/admin/AdminInvoiceExport.jsx) nằm trực tiếp phía dưới phần ghi nhận thanh toán, kèm bảng sổ hóa đơn chi tiết phía dưới cùng. Khối In & xuất hóa đơn cho phép kế toán: (1) In trực tiếp phiếu Folio khổ A4 thông qua iframe ẩn với bố cục tinh gọn, đầy đủ chi tiết dịch vụ, ưu đãi, phí 5%, VAT 8% và đóng mộc tròn đỏ vector (SVG) của khu nghỉ dưỡng (không chèn chữ ký tay thừa); (2) Xuất biên lai dạng văn bản thuần (.txt); và (3) Xuất toàn bộ sổ tổng hợp hóa đơn lịch sử (từ endpoint GET /api/admin/billing/invoices-ledger) sang tệp .csv chuẩn UTF-8 BOM tương thích hoàn toàn với Microsoft Excel và Google Sheets, đồng thời chèn tiền tố bảo vệ cho các ô bắt đầu bằng ký tự công thức (=, +, -, @). Màn hình Tài chính – Hóa đơn được minh họa tại Hình 4.13."),

    ...figurePlaceholder(
      "Hình 4.13",
      "Giao diện quản lý Tài chính, ghi nhận thanh toán và In – xuất hóa đơn Folio trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /admin/finance ở chế độ máy tính, thể hiện bố cục 4 khối (Phát hành hóa đơn, Ghi nhận thanh toán, Ghi nhận chi phí, In & xuất hóa đơn với 3 nút In hóa đơn / Xuất .txt / Xuất tổng hợp Excel-Sheets) và bảng danh sách hóa đơn"
    ),

    body("Phân hệ Giám sát và tiếp nhận Hội thoại AI (/admin/ai — src/pages/AdminAiConcierge.jsx) cho phép nhân viên trực tổng đài theo dõi danh sách phiên trò chuyện giữa khách hàng với Cáo Fini, lọc các phiên đang gắn cờ needs_staff, đọc toàn bộ lịch sử trao đổi, chủ động tiếp nhận trả lời trực tiếp cho khách và cập nhật kho tri thức ai_knowledge. Giao diện quản trị AI trên máy tính và giao diện quản trị đáp ứng trên thiết bị di động được minh họa tại Hình 4.14 và Hình 4.15."),

    ...figurePlaceholder(
      "Hình 4.14",
      "Giao diện quản trị và giám sát Hội thoại AI Concierge trên máy tính",
      "KHUNG CHÈN HÌNH - DESKTOP: Chụp màn hình tại route /admin/ai ở chế độ máy tính, thể hiện danh sách phiên hội thoại khách hàng, trạng thái needs_staff, khung xem chi tiết lịch sử chat và khu vực phản hồi của nhân viên"
    ),
    ...figurePlaceholder(
      "Hình 4.15",
      "Giao diện khu vực Quản trị trên thiết bị di động",
      "KHUNG CHÈN HÌNH - MOBILE: Chụp màn hình tại route /admin hoặc /admin/finance ở chế độ điện thoại (390x844), thể hiện thanh điều hướng quản trị thu gọn thành nút menu ngăn kéo và các khối chức năng xếp dọc rõ ràng"
    ),

    // 4.3 KIỂM THỬ
    h1("4.3", "KẾT QUẢ KIỂM THỬ HỆ THỐNG"),

    h2("4.3.1", "Kiểm thử đơn vị logic nghiệp vụ Frontend"),
    body("Các hàm tính toán nghiệp vụ cốt lõi phía Frontend liên quan đến định chuẩn thông số sân Golf, kiểm tra tính hợp lệ của biểu mẫu đặt sân và sinh danh sách khung giờ phát bóng (tee time) được kiểm thử tự động bằng trình chạy node --test tích hợp sẵn trong Node.js trên ba tệp tests/golfCourse.test.mjs, tests/golfReservation.test.mjs và tests/golfTeeTimes.test.mjs. Lệnh kiểm thử thực thi hoàn toàn độc lập, không tác động tới cơ sở dữ liệu thật và cho kết quả 7/7 ca kiểm thử đạt 100% (0 lỗi) trong tổng thời gian thực thi 265,37 ms. Chi tiết từng ca kiểm thử được tổng hợp trong Bảng 4.4."),

    tableCaption("Bảng 4.4", "Kết quả thực thi bộ kiểm thử đơn vị Frontend (node --test)"),
    makeTable(
      ["Tệp kiểm thử", "Số ca", "Nội dung kiểm chứng", "Kết quả thực tế"],
      UNIT_TEST_ROWS,
      [26, 10, 46, 18],
      22
    ),
    sourceNote("Nguồn: Kết quả thực thi thực tế lệnh node --test trong môi trường dự án (265,37 ms)."),

    h2("4.3.2", "Đánh giá bộ kiểm thử tích hợp Backend và kiểm thử thủ công đa nền tảng"),
    body("Ở tầng Backend, dự án đã xây dựng sẵn ba bộ kiểm thử tích hợp tự động trong thư mục backend/tests/ nhằm kiểm chứng toàn diện luồng xác thực, đặt dịch vụ, phân công nhân sự, tồn kho, tài chính và AI Concierge. Trong khuôn khổ phiên kiểm định xuất báo cáo này, nhằm tuân thủ nghiêm nguyên tắc bảo toàn dữ liệu trên cơ sở dữ liệu vận hành francit_hills (không chạy thao tác ghi/xóa trên CSDL đang dùng), ba bộ kiểm thử tích hợp Backend chỉ được rà soát tĩnh mã nguồn để xác nhận kịch bản mà chưa kích hoạt chạy trực tiếp. Trạng thái từng bộ kiểm thử được ghi nhận trung thực trong Bảng 4.5."),

    tableCaption("Bảng 4.5", "Tổng hợp kịch bản các bộ kiểm thử tích hợp Backend (rà soát tĩnh)"),
    makeTable(
      ["Tệp kiểm thử", "Quy mô", "Phạm vi nghiệp vụ kiểm chứng", "Trạng thái trong phiên"],
      INTEGRATION_TEST_ROWS,
      [24, 14, 42, 20],
      22
    ),
    sourceNote("Nguồn: Rà soát mã nguồn các tệp trong thư mục backend/tests/."),

    body("Song song với kiểm thử tự động, toàn bộ các luồng người dùng trọng yếu (đặt sáu dịch vụ, đồng bộ chuông thông báo, phát hành hóa đơn – ưu đãi 5% – thanh toán – in phiếu Folio có mộc tròn – xuất CSV, tương tác Cáo Fini trên cả trình duyệt máy tính và điện thoại qua mạng nội bộ LAN) đã được kiểm thử thủ công trực tiếp trên giao diện thực tế, bảo đảm không phát sinh lỗi vỡ bố cục hay lỗi lệch tính toán tiền tệ."),

    // ============================================================
    // CHƯƠNG 5: KẾT LUẬN VÀ KIẾN NGHỊ
    // ============================================================
    ...chapterTitle(5, "KẾT LUẬN VÀ KIẾN NGHỊ", true),

    h1("5.1", "KẾT LUẬN"),
    body("Qua quá trình khảo sát nghiệp vụ, phân tích thiết kế và cài đặt hoàn chỉnh, đề tài \"Xây dựng hệ thống quản lý dịch vụ khu nghỉ dưỡng FRANCI.T Hills Golf & Resort\" đã hoàn thành các mục tiêu trọng tâm đề ra ở Chương 1. Hệ thống hiện thực hóa thành công nền tảng quản lý tập trung toàn diện trên cả máy tính và thiết bị di động, gắn kết thông suốt sáu mảng dịch vụ nghỉ dưỡng với quản trị kho vật tư, tài chính – hóa đơn, thành viên thân thiết và trợ lý ảo AI Concierge. Bảng 5.1 đối chiếu ngắn gọn giữa các mục tiêu cụ thể ban đầu và mức độ hoàn thành thực tế của sản phẩm."),

    tableCaption("Bảng 5.1", "Đối chiếu mục tiêu nghiên cứu và kết quả đạt được của đồ án"),
    makeTable(
      ["Mã MT", "Mục tiêu cụ thể đề ra ở Chương 1", "Mức độ hoàn thành thực tế"],
      OBJECTIVE_COMPARE_ROWS,
      [10, 38, 52],
      22
    ),
    sourceNote("Nguồn: Tổng hợp đánh giá kết quả hoàn thành đồ án."),

    h1("5.2", "KIẾN NGHỊ"),
    body("Bên cạnh những kết quả đã đạt được, quá trình truy soát mã nguồn và đối chiếu hệ thống cũng chỉ ra một số hạn chế kỹ thuật cần tiếp tục hoàn thiện trong giai đoạn nâng cấp tiếp theo. Tác giả đề xuất bốn hướng kiến nghị cụ thể sau:"),
    bullet("-", "Chuẩn hóa đồng bộ lược đồ CSDL và tệp khai báo gói:", " cập nhật đầy đủ định nghĩa hai bảng sailing_daily_slots, inquiry_replies cùng hai cột sailing_slot_id, passenger_count của bảng leisure_bookings vào tệp khởi tạo chuẩn docs/database-design/database.sql để triển khai mới một bước không phụ thuộc thứ tự chạy migration rời rạc; đồng thời khai báo lại đầy đủ các gói thư viện Frontend đang sử dụng (như oxlint) vào tệp package.json gốc."),
    bullet("-", "Thiết lập môi trường CSDL kiểm thử cô lập và CI/CD:", " cấu hình cơ sở dữ liệu riêng biệt (ví dụ francit_hills_test) kết hợp GitHub Actions để tự động chạy toàn bộ cả 7 ca kiểm thử đơn vị Frontend lẫn 3 bộ kiểm thử tích hợp Backend sau mỗi lần cập nhật mã nguồn."),
    bullet("-", "Tích hợp cổng thanh toán trực tuyến và hóa đơn điện tử:", " mở rộng phân hệ Tài chính kết nối cổng thanh toán trực tuyến (VNPay, MoMo hoặc thẻ quốc tế Stripe) kèm webhook đối soát tự động nhằm cho phép khách đặt cọc trực tuyến và tự động gạch nợ hóa đơn."),
    bullet("-", "Nâng cao năng lực Trợ lý ảo AI Concierge:", " bổ sung truyền phát câu trả lời theo luồng thời gian thực (Server-Sent Events streaming) giúp giảm độ trễ cảm nhận, đồng thời kết hợp kỹ thuật tìm kiếm ngữ nghĩa (RAG) trên kho tri thức ai_knowledge để trả lời chính xác hơn các quy định và gói ưu đãi theo mùa của khu nghỉ dưỡng."),

    // ============================================================
    // TÀI LIỆU THAM KHẢO (Heading 1, QĐ 309 section 1.2.7)
    // ============================================================
    majorSectionTitle("TÀI LIỆU THAM KHẢO", true, true),

    body([run("Tiếng Việt", { bold: true })], { noIndent: true, before: 120 }),
    refItem([
      "Bộ Thông tin và Truyền thông (2023). ",
      run("Cẩm nang Chuyển đổi số (Phiên bản cập nhật)", { italics: true }),
      ". Hà Nội: Nhà xuất bản Thông tin và Truyền thông.",
    ]),
    refItem([
      "Trường Đại học Nam Cần Thơ (2016). ",
      run("Quyết định số 309/QĐ-ĐHNCT ngày 08/12/2016 về việc ban hành Quy định trình bày khóa luận tốt nghiệp đại học, luận văn thạc sĩ và luận án tiến sĩ", { italics: true }),
      ". Cần Thơ: Trường Đại học Nam Cần Thơ.",
    ]),

    body([run("Tiếng Anh", { bold: true })], { noIndent: true, before: 160 }),
    refItem([
      "Express.js (2025). ",
      run("Express 5.x API Reference and Migration Guide", { italics: true }),
      ". Truy cập ngày 10/12/2026 từ https://expressjs.com/en/5x/api.html.",
    ]),
    refItem([
      "Fielding, R. T. (2000). ",
      run("Architectural Styles and the Design of Network-based Software Architectures", { italics: true }),
      " (Doctoral dissertation). University of California, Irvine.",
    ]),
    refItem([
      "Google AI for Developers (2025). ",
      run("Gemini API Documentation: Function Calling and REST Reference (v1beta)", { italics: true }),
      ". Truy cập ngày 12/12/2026 từ https://ai.google.dev/gemini-api/docs/function-calling.",
    ]),
    refItem([
      "Jones, M., Bradley, J., & Sakimura, N. (2015). ",
      run("JSON Web Token (JWT) — RFC 7519", { italics: true }),
      ". Internet Engineering Task Force (IETF). Truy cập ngày 10/12/2026 từ https://datatracker.ietf.org/doc/html/rfc7519.",
    ]),
    refItem([
      "Meta Open Source (2025). ",
      run("React 19 Documentation", { italics: true }),
      ". Truy cập ngày 10/12/2026 từ https://react.dev/.",
    ]),
    refItem([
      "MySQL Documentation (2025). ",
      run("MySQL 8.0 Reference Manual: The InnoDB Storage Engine and Transactions", { italics: true }),
      ". Oracle Corporation. Truy cập ngày 11/12/2026 từ https://dev.mysql.com/doc/refman/8.0/en/innodb-storage-engine.html.",
    ]),
    refItem([
      "OpenJS Foundation (2025). ",
      run("Node.js Documentation: Event Loop, Timers, and Non-blocking I/O", { italics: true }),
      ". Truy cập ngày 10/12/2026 từ https://nodejs.org/en/docs.",
    ]),
    refItem([
      "OWASP Foundation (2024). ",
      run("OWASP Top Ten Web Application Security Risks & CSV Injection Prevention", { italics: true }),
      ". Truy cập ngày 11/12/2026 từ https://owasp.org/www-project-top-ten/.",
    ]),
    refItem([
      "Sommerville, I. (2016). ",
      run("Software Engineering", { italics: true }),
      " (10th ed.). Boston: Pearson Education.",
    ]),
    refItem([
      "Tailwind Labs (2025). ",
      run("Tailwind CSS v4.0 Documentation", { italics: true }),
      ". Truy cập ngày 10/12/2026 từ https://tailwindcss.com/docs.",
    ]),

    // ============================================================
    // PHỤ LỤC (Heading 1 ONLY on PHỤ LỤC per QĐ 309 section 2.6)
    // ============================================================
    majorSectionTitle("PHỤ LỤC", true, true),

    appendixSubTitle("Phụ lục A: Ma trận tổng hợp toàn bộ 73 bảng cơ sở dữ liệu francit_hills", false),
    body("Bảng A.1 tổng hợp đầy đủ 73 bảng hiện hữu trong cơ sở dữ liệu francit_hills sau khi đối chiếu tệp khởi tạo docs/database-design/database.sql với toàn bộ 20 tệp migration và các mô-đun khởi tạo tự động trong thư mục backend/."),

    tableCaption("Bảng A.1", "Danh mục đầy đủ 73 bảng cơ sở dữ liệu francit_hills"),
    makeTable(
      ["STT", "Tên bảng", "Nhóm nghiệp vụ", "Các cột chính & Khóa ngoại", "Nguồn định nghĩa / Migration"],
      ALL_73_TABLES_MATRIX,
      [6, 22, 16, 36, 20],
      20
    ),
    sourceNote("Nguồn: Truy soát toàn bộ database.sql và 20 tệp backend/migrate*.js."),

    appendixSubTitle("Phụ lục B: Danh mục các nhóm REST API Endpoint chính của hệ thống", true),
    body("Bảng B.1 liệt kê các nhóm điểm cuối REST API tiêu biểu đã cài đặt trong backend/server.js và các mô-đun nghiệp vụ tương ứng, kèm phương thức HTTP và cơ chế kiểm soát quyền truy cập."),

    tableCaption("Bảng B.1", "Danh mục các nhóm REST API Endpoint chính của hệ thống"),
    makeTable(
      ["Nhóm nghiệp vụ", "Phương thức & Đường dẫn chính", "Quyền truy cập", "Mô tả chức năng"],
      APPENDIX_API_ROWS,
      [18, 34, 18, 30],
      20
    ),
    sourceNote("Nguồn: Truy soát từ backend/server.js và các tệp định tuyến trong backend/."),
  ];
}
