import {
  body,
  bullet,
  chapterTitle,
  h1,
  h2,
  h3,
  makeTable,
  sourceNote,
  tableCaption,
} from "../styles.mjs";
import { TECH_STACK_ROWS } from "../data-tables.mjs";

const COMPARE_MANUAL_DIGITAL_ROWS = [
  ["Tiếp nhận đặt phòng và dịch vụ", "Ghi sổ hoặc nhập bảng tính rời rạc, dễ trùng phòng vật lý và sai số lượng khách.", "Kiểm tra trống tức thời theo ngày thực tế; khóa dòng SELECT ... FOR UPDATE chống đặt trùng tuyệt đối."],
  ["Điều phối dọn phòng (Housekeeping)", "Lễ tân phải gọi bộ đàm kiểm tra buồng phòng thủ công sau khi khách trả phòng.", "Tự động chuyển trạng thái cleaning 45 phút sau check-out; tác vụ nền 15 giây tự mở lại phòng khi hết giờ."],
  ["Xếp lịch Sân Golf và Học viện Golf", "Khó kiểm soát giới hạn người/tee-time và trùng lịch ca làm việc của giảng viên.", "Kiểm soát chặt 1–8 người/tee-time, tạo slot hàng loạt và tự động phân bổ giảng viên ít tải nhất (07:00–20:00)."],
  ["Quản lý Spa, Ẩm thực và Du thuyền", "Dễ trùng phòng trị liệu, bàn ăn hoặc vượt sức chứa hành khách mỗi chuyến tàu.", "Ràng buộc trùng phòng Spa, khóa bàn 120 phút (tối đa 4 bàn/phục vụ) và kiểm soát chỗ ngồi sailing_daily_slots."],
  ["Hóa đơn, thuế phí và tích điểm", "Tính tay giảm giá, phí dịch vụ, VAT và cộng điểm dễ sai lệch giữa các bộ phận.", "Tự báo giá từ bảng giá hiệu lực, áp dụng ưu đãi lần đến 5% (mốc 500 USD), phí DV 5%, VAT 8%, tự cộng điểm và in Folio đóng mộc."],
  ["Tư vấn khách hàng ngoài giờ", "Khách vãng lai và thành viên phải chờ nhân viên trực điện thoại phản hồi.", "Trợ lý ảo AI Concierge (Cáo Fini) trả lời 24/7 dựa trên 3 công cụ truy vấn CSDL chỉ-đọc và tự chuyển nhân viên khi cần."],
];

export function buildChapters1And2() {
  return [
    // ========================================================
    // CHƯƠNG 1: GIỚI THIỆU
    // ========================================================
    ...chapterTitle(1, "GIỚI THIỆU", false),

    h1("1.1", "Đặt vấn đề nghiên cứu"),
    body(
      "Sự phát triển mạnh mẽ của phân khúc du lịch nghỉ dưỡng cao cấp kết hợp thể thao giải trí đang đặt ra yêu cầu ngày càng khắt khe đối với công tác quản trị vận hành. Khác với các khách sạn lưu trú đơn thuần, một khu nghỉ dưỡng phức hợp tiêu chuẩn quốc tế phải điều hành đồng bộ nhiều phân hệ dịch vụ độc lập nhưng có mối liên hệ chặt chẽ với nhau: lưu trú khách sạn, sân golf vô địch, học viện đào tạo golf, trung tâm chăm sóc sức khỏe và trị liệu (Wellness và Spa), hệ thống nhà hàng ẩm thực đa không gian và các hành trình trải nghiệm giải trí như du thuyền ngắm hoàng hôn."
    ),
    body(
      "Trên thực tế, khi quy mô tài nguyên vật lý mở rộng (gồm hàng chục phòng nghỉ chia theo nhiều hạng, nhiều sân golf với hàng trăm khung giờ phát bóng mỗi tuần, các phòng trị liệu chuyên biệt, bàn ăn theo khu vực, lịch khởi hành du thuyền cùng đội ngũ kỹ thuật viên, giảng viên và nhân viên phục vụ làm việc theo ca), phương thức quản lý rời rạc bằng sổ sách, bảng tính hoặc phần mềm đơn lẻ bộc lộ nhiều hạn chế nghiêm trọng. Dữ liệu đặt chỗ phân mảnh dẫn đến nguy cơ đặt trùng tài nguyên vật lý, bỏ sót yêu cầu vật phẩm đi kèm trong kho, chậm trễ cập nhật trạng thái dọn phòng sau khi khách trả phòng, sai sót khi tổng hợp hóa đơn gộp nhiều dịch vụ và không thể tự động hóa chính sách tích điểm cũng như ưu đãi khách hàng thân thiết."
    ),
    body(
      "Song song với bài toán vận hành nội bộ, thói quen của khách hàng nghỉ dưỡng hiện đại đã dịch chuyển mạnh sang nền tảng trực tuyến đa thiết bị (máy tính và điện thoại di động). Khách hàng mong muốn tự tra cứu lịch trống theo thời gian thực, chủ động chọn hạng phòng, chọn bàn ăn hoặc khung giờ phát bóng, theo dõi minh bạch tiến trình xác nhận, xem hạng thẻ thành viên và đặc biệt là được giải đáp nhanh chóng bằng ngôn ngữ tự nhiên bất kể ngày đêm thông qua trợ lý ảo thông minh."
    ),
    body(
      "Để thấy rõ sự khác biệt về hiệu quả vận hành, Bảng 1.1 đối chiếu những điểm nghẽn của phương thức quản lý thủ công rời rạc với giải pháp tin học hóa toàn diện được thiết kế trong hệ thống FRANCI.T Hills Golf & Resort."
    ),
    tableCaption("Bảng 1.1", "So sánh quy trình quản lý thủ công và hệ thống số hóa FRANCI.T Hills"),
    makeTable(
      ["Khía cạnh nghiệp vụ", "Phương thức quản lý thủ công / rời rạc", "Giải pháp của hệ thống FRANCI.T Hills Golf & Resort"],
      COMPARE_MANUAL_DIGITAL_ROWS,
      [22, 36, 42],
      22
    ),
    sourceNote("Nguồn: Tổng hợp phân tích bài toán thực tiễn của tác giả, 2026."),

    body(
      "Xuất phát từ các yêu cầu cấp thiết về tính toàn vẹn dữ liệu, khả năng tự động hóa vận hành và nâng cao trải nghiệm khách hàng trên cả máy tính lẫn thiết bị di động, đề tài “Xây dựng hệ thống quản lý dịch vụ khu nghỉ dưỡng FRANCI.T Hills Golf & Resort” được lựa chọn thực hiện trong khuôn khổ Đồ án cơ sở 2."
    ),

    h1("1.2", "Mục tiêu nghiên cứu"),
    h2("1.2.1", "Mục tiêu chung"),
    body(
      "Nghiên cứu, thiết kế và xây dựng hoàn chỉnh hệ thống web quản lý dịch vụ khu nghỉ dưỡng phức hợp FRANCI.T Hills Golf & Resort dựa trên kiến trúc ba tầng hiện đại (React 19, Node.js/Express 5 và MySQL 8.0), hợp nhất website giới thiệu công khai, cổng dịch vụ thành viên, phân hệ quản trị vận hành – tài chính – kho – nhân sự và trợ lý ảo hội thoại AI Concierge (Cáo Fini) nhằm đảm bảo vận hành chính xác, bảo mật cao và tương thích mượt mà trên cả máy tính và điện thoại di động."
    ),

    h2("1.2.2", "Mục tiêu cụ thể"),
    bullet("-", "Chuẩn hóa mô hình dữ liệu quan hệ quy mô toàn khu nghỉ dưỡng: ", "Thiết kế và kiểm chứng lược đồ cơ sở dữ liệu (CSDL) MySQL 8.0 gồm 73 bảng bao phủ trọn vẹn 7 phân vùng nghiệp vụ, kết hợp khóa ngoại tổ hợp, ràng buộc kiểm tra (CHECK) và 20 tập lệnh di trú lũy đẳng đảm bảo tính toàn vẹn dữ liệu ở mức CSDL."),
    bullet("-", "Xây dựng tầng dịch vụ RESTful API bảo mật và chống xung đột đồng thời: ", "Phân tách hai cơ chế xác thực bằng Cookie HttpOnly (JWT kèm session_version cho khách hàng; đăng nhập hai lớp kèm cổng mã PIN 6 chữ số và tự khóa phiên cho quản trị viên). Toàn bộ nghiệp vụ đặt chỗ, xác nhận, trừ kho, xuất hóa đơn và ghi nhận thanh toán đều vận hành trong giao dịch MySQL với khóa mức dòng SELECT ... FOR UPDATE."),
    bullet("-", "Tự động hóa chuỗi nghiệp vụ đặc thù của khu nghỉ dưỡng: ", "Cài đặt tự động đếm ngược dọn phòng 45 phút sau trả phòng (tác vụ nền 15 giây), tự động xếp lịch giảng viên Học viện Golf trong khung 07:00–20:00, tự động trừ tồn kho vật phẩm đi kèm khi xác nhận đặt chỗ, tự động tính ưu đãi lần đến 5% (đạt mốc 500 USD), phí phục vụ 5%, thuế VAT 8% và nâng hạng thành viên khi ghi nhận thanh toán."),
    bullet("-", "Tích hợp phân hệ trợ lý ảo AI Concierge (Cáo Fini) an toàn và trung thực: ", "Kết nối trực tiếp Google Gemini REST API kết hợp 3 công cụ truy vấn nghiệp vụ chỉ-đọc (Function Calling), kho tri thức qua phê duyệt (draft → approved → archived), bảo vệ quyền riêng tư khách vãng lai bằng băm SHA-256 và tự động chuyển tiếp nhân viên hỗ trợ khi AI không khả dụng."),
    bullet("-", "Hoàn thiện giao diện người dùng đáp ứng đa thiết bị và nghiệp vụ chứng từ: ", "Xây dựng 3 phân khu giao diện song ngữ Việt – Anh trên máy tính và di động (ngăn kéo trượt Drawer, bộ chọn lịch/khách tùy biến, tối ưu bàn phím ảo iOS cho khung chat AI), đồng thời tích hợp chức năng in phiếu hóa đơn Folio chuẩn A4 có đóng mộc tròn khu nghỉ dưỡng, xuất biên lai .txt và xuất sổ tổng hợp toàn bộ lịch sử hóa đơn ra Excel/Google Sheets."),
    bullet("-", "Đảm bảo chất lượng bằng kiểm thử tự động: ", "Xây dựng và thực thi bộ kiểm thử đơn vị phía giao diện cùng bộ kiểm thử tích hợp máy chủ trên CSDL MySQL cô lập."),

    h1("1.3", "Phạm vi nghiên cứu"),
    h2("1.3.1", "Không gian"),
    body(
      "Đề tài tập trung mô hình hóa toàn bộ hoạt động kinh doanh và vận hành của khu nghỉ dưỡng phức hợp giả lập FRANCI.T Hills Golf & Resort, bao quát 6 khối dịch vụ trực tiếp (Lưu trú khách sạn, Sân Golf, Học viện Golf, Chăm sóc sức khỏe và Spa, Ẩm thực nhà hàng, Trải nghiệm giải trí – Du thuyền) cùng các khối hậu cần hỗ trợ (Nhân sự và ca làm việc, Kho vật phẩm, Tài chính – Hóa đơn – Chi phí, Chương trình thành viên – Ưu đãi, Chăm sóc khách hàng và Trợ lý AI Concierge)."
    ),

    h2("1.3.2", "Thời gian"),
    body(
      "Đề tài được triển khai theo lộ trình Đồ án cơ sở 2 ngành Công nghệ thông tin tại Trường Đại học Nam Cần Thơ, bao gồm giai đoạn khảo sát nghiệp vụ, thiết kế CSDL, lập trình Backend và Frontend, hiệu chỉnh giao diện di động, kiểm thử và hoàn thiện báo cáo vào tháng 12 năm 2026."
    ),

    h2("1.3.3", "Đối tượng nghiên cứu"),
    body(
      "Đối tượng nghiên cứu chính gồm: (1) Quy trình nghiệp vụ và mô hình dữ liệu quản lý khu nghỉ dưỡng đa dịch vụ; (2) Kiến trúc xây dựng ứng dụng web trang đơn đáp ứng đa thiết bị bằng React 19, Tailwind CSS v4 và Vite 8; (3) Kiến trúc máy chủ RESTful API bảo mật và xử lý giao dịch đồng thời trên Node.js, Express 5 và MySQL 8.0; và (4) Kỹ thuật tích hợp mô hình ngôn ngữ lớn (Google Gemini) với cơ chế gọi công cụ chỉ-đọc và chuyển tiếp nhân viên."
    ),

    h2("1.3.4", "Bố cục báo cáo"),
    body(
      "Ngoài phần mở đầu, tài liệu tham khảo và phụ lục, nội dung chính của báo cáo được tổ chức thành 5 chương: Chương 1 trình bày bối cảnh, mục tiêu và phạm vi nghiên cứu; Chương 2 hệ thống hóa cơ sở lý luận công nghệ và phương pháp nghiên cứu; Chương 3 phân tích yêu cầu, trình bày 8 sơ đồ kiến trúc – nghiệp vụ và thiết kế chi tiết 73 bảng CSDL; Chương 4 báo cáo kết quả cài đặt Backend, AI Concierge, giao diện Desktop/Mobile và kết quả kiểm thử; Chương 5 tổng kết đối chiếu mục tiêu, nêu hạn chế và đề xuất hướng phát triển."
    ),

    // ========================================================
    // CHƯƠNG 2: CƠ SỞ LÝ LUẬN VÀ PHƯƠNG PHÁP NGHIÊN CỨU
    // ========================================================
    ...chapterTitle(2, "CƠ SỞ LÝ LUẬN VÀ PHƯƠNG PHÁP NGHIÊN CỨU", true),

    h1("2.1", "Cơ sở lý luận"),
    h2("2.1.1", "Kiến trúc ứng dụng web hiện đại và thư viện React"),
    body(
      "Trong phát triển ứng dụng web hiện đại, mô hình ứng dụng trang đơn (SPA – Single-Page Application) giải quyết triệt để độ trễ tải lại toàn trang của kiến trúc đa trang cổ điển. Trình duyệt chỉ tải tệp khung HTML và gói mã JavaScript một lần, sau đó mọi thao tác điều hướng và cập nhật dữ liệu đều diễn ra cục bộ thông qua trao đổi JSON bất đồng bộ với máy chủ API. Cách tiếp cận này đặc biệt phù hợp cho hệ thống quản trị khu nghỉ dưỡng có nhiều màn hình nghiệp vụ liên thông và cần phản hồi tức thì."
    ),
    body(
      "React (Meta Open Source, 2025) là thư viện xây dựng giao diện dựa trên tư duy thành phần (Component-based Architecture) và luồng dữ liệu một chiều. Thay vì thao tác trực tiếp lên cây DOM thật vốn tốn chi phí kết xuất, React duy trì cây DOM ảo (Virtual DOM) và thuật toán đối soát (Reconciliation) để chỉ cập nhật những nút thay đổi tối thiểu. Phiên bản React 19 được sử dụng trong đề tài kết hợp đầy đủ các hàm móc nối (Hooks) như useState, useEffect, useRef, createPortal (cho phép hiển thị ngăn kéo di động, lịch chọn ngày và hộp thoại thông báo trực tiếp dưới thẻ body mà không bị cắt bởi thuộc tính overflow-hidden) và Context API để chia sẻ trạng thái xác thực cũng như ngôn ngữ toàn ứng dụng."
    ),
    body(
      "Đi kèm với React là React Router DOM phiên bản 7 phục vụ định tuyến khai báo phía máy khách và bảo vệ tuyến đường theo vai trò (ProtectedCustomerRoute, ProtectedAdminRoute), cùng Tailwind CSS phiên bản 4 (Tailwind Labs, 2025). Tailwind CSS v4 giới thiệu cơ chế cấu hình trực tiếp trong CSS thông qua chỉ thị @theme và phân tầng @layer base / @layer utilities, giúp kiểm soát chặt chẽ độ ưu tiên kiểu dáng, xây dựng hệ thống biến thiết kế nhất quán (màu sắc, kiểu chữ, bóng đổ kính mờ) và đáp ứng linh hoạt giữa màn hình máy tính và điện thoại di động tại điểm ngắt 768 px (md:)."
    ),

    h2("2.1.2", "Nền tảng Node.js, Express và chuẩn giao tiếp RESTful API"),
    body(
      "Node.js là môi trường thực thi JavaScript phía máy chủ xây dựng trên động cơ V8 của Google, vận hành theo mô hình vòng lặp sự kiện đơn luồng (Single-threaded Event Loop) và vào/ra bất đồng bộ không chặn (Non-blocking I/O) (OpenJS Foundation, 2025). Nhờ cơ chế này, một tiến trình máy chủ Node.js có thể xử lý hiệu quả nhiều yêu cầu truy vấn CSDL, gửi email và gọi API mô hình AI song song mà không tốn chi phí tạo luồng hệ điều hành cho từng kết nối."
    ),
    body(
      "Express phiên bản 5 (Express, 2025) mở rộng Node.js bằng kiến trúc đường ống hàm trung gian (Middleware Pipeline) và bộ định tuyến phân cấp (express.Router). Mỗi yêu cầu HTTP đi qua tuần tự các lớp: xử lý CORS, phân tích thân JSON, kiểm tra cookie xác thực, kiểm tra giới hạn tần suất (rate limiting), thực thi logic nghiệp vụ và trả mã trạng thái thống nhất. Việc tổ chức API tuân thủ nguyên tắc REST (Fielding, 2000): tài nguyên được định danh rõ ràng bằng danh từ số nhiều (/api/catalog/rooms, /api/customer/reservations, /api/admin/billing/invoices), sử dụng đúng phương thức ngữ nghĩa (GET đọc, POST tạo mới hoặc kích hoạt thao tác trạng thái, PATCH cập nhật một phần, PUT thay thế cấu hình) và phản hồi đúng mã trạng thái chuẩn (200, 201, 202, 400, 401, 404, 409 cho xung đột trùng lịch/số dư, 423 cho cổng PIN đang khóa, 429 cho vượt tần suất)."
    ),

    h2("2.1.3", "Hệ quản trị cơ sở dữ liệu quan hệ MySQL và giao dịch dữ liệu"),
    body(
      "Đối với bài toán đặt dịch vụ và quản trị tài chính của khu nghỉ dưỡng, tính nhất quán tuyệt đối của dữ liệu là yêu cầu sống còn. MySQL 8.0 với bộ máy lưu trữ InnoDB (MySQL Documentation, 2025) đáp ứng đầy đủ 4 thuộc tính ACID của giao dịch quan hệ: Tính nguyên tử (Atomicity — toàn bộ bước tạo đặt chỗ, lưu liên hệ và ghi nhật ký trạng thái cùng thành công hoặc cùng hoàn tác), Tính nhất quán (Consistency — thỏa mãn mọi khóa ngoại, ràng buộc CHECK và tổng tiền hóa đơn), Tính cô lập (Isolation — ngăn hai yêu cầu đồng thời đặt cùng một phòng hoặc cùng một suất du thuyền) và Tính bền vững (Durability)."
    ),
    body(
      "Một kỹ thuật cốt lõi được áp dụng xuyên suốt hệ thống là khóa đọc ghi mức dòng (SELECT ... FOR UPDATE) bên trong giao dịch tường minh kết hợp nhóm kết nối (Connection Pool của mysql2/promise). Ngoài ra, MySQL 8.0.16 trở lên thực thi nghiêm ngặt ràng buộc CHECK (ví dụ ràng buộc tổng hóa đơn total_amount = gross_amount - discount_amount + service_charge_amount + tax_amount hay ràng buộc XOR đảm bảo mỗi hóa đơn chỉ gắn với duy nhất 1 loại đặt chỗ) và khóa ngoại tổ hợp (Composite Foreign Key) như (room_id, room_type_id) → rooms(id, room_type_id), giúp đẩy các quy tắc toàn vẹn xuống tận tầng CSDL thay vì chỉ kiểm tra ở tầng ứng dụng."
    ),

    h2("2.1.4", "Bảo mật xác thực bằng JWT, Bcrypt và bảo vệ phiên"),
    body(
      "An toàn thông tin trong hệ thống quản lý khu nghỉ dưỡng đòi hỏi bảo vệ chặt chẽ thông tin cá nhân khách hàng, dữ liệu doanh thu và quyền thao tác quản trị. Theo khuyến nghị của OWASP (2024), đề tài triển khai đồng bộ nhiều lớp phòng vệ:"
    ),
    bullet("-", "Băm mật khẩu một chiều bằng Bcrypt: ", "Mật khẩu người dùng và mã PIN quản trị không bao giờ được lưu dạng văn bản thuần mà được băm bằng thuật toán Bcrypt với chuỗi muối ngẫu nhiên (salt) và hệ số chi phí (cost factor) bằng 12, làm chậm đáng kể các cuộc tấn công dò vét (brute-force)."),
    bullet("-", "Xác thực phiên bằng JWT (RFC 7519) trong Cookie HttpOnly: ", "Theo Jones et al. (2015), JWT gồm 3 phần Header, Payload và Signature ký bằng khóa bí mật JWT_SECRET. Thay vì lưu JWT trong localStorage dễ bị đánh cắp qua lỗi XSS, máy chủ đặt JWT vào Cookie có thuộc tính HttpOnly, SameSite=Lax, Path=/api (và Secure ở môi trường production), tách riêng hai tên cookie franci_customer và franci_admin."),
    bullet("-", "Thu hồi phiên tức thời bằng session_version và Xác thực 2 lớp PIN: ", "Bảng accounts lưu trường session_version; mỗi khi đổi hoặc đặt lại mật khẩu, trường này tăng lên 1 khiến mọi JWT cũ lập tức mất hiệu lực. Phía quản trị bổ sung lớp cổng mã PIN 6 chữ số (admin_pin_security và admin_gate_sessions), tự khóa 15 phút sau 5 lần nhập sai và tự khóa phiên khi quản trị viên rời trang /admin/*."),
    bullet("-", "Phòng chống SQL Injection, XSS và CSV Formula Injection: ", "Mọi truy vấn SQL đều dùng câu lệnh tham số hóa (Prepared Statements với dấu ?); dữ liệu động chèn vào phiếu in HTML đều được mã hóa thực thể HTML (escapeHtml); dữ liệu xuất tệp Excel/CSV được kiểm tra chặn ký tự đầu dòng (=, +, -, @) nhằm phòng ngừa tấn công CSV Injection."),

    h2("2.1.5", "Trợ lý ảo hội thoại AI Concierge và cơ chế gọi công cụ nghiệp vụ"),
    body(
      "Các mô hình ngôn ngữ lớn (LLM) như dòng Google Gemini có khả năng hiểu ngữ cảnh tự nhiên và giao tiếp đa ngôn ngữ linh hoạt, mở ra khả năng xây dựng trợ lý ảo phục vụ khách hàng 24/7 trong ngành dịch vụ lưu trú. Tuy vậy, ứng dụng LLM trực tiếp vào hệ thống nghiệp vụ đối mặt với ba thách thức lớn: (1) Hiện tượng ảo giác thông tin (hallucination) khiến AI tự bịa giá phòng hoặc số phòng trống; (2) Nguy cơ rò rỉ dữ liệu giữa các khách hàng nếu không kiểm soát danh tính phía máy chủ; và (3) Gián đoạn dịch vụ khi kết nối mạng hoặc hạn mức API gặp sự cố."
    ),
    body(
      "Để giải quyết triệt để ba thách thức trên, kiến trúc AI Concierge trong đề tài kết hợp ba trụ cột kỹ thuật theo hướng dẫn của Google AI for Developers (2025): Thứ nhất là neo ngữ cảnh bằng dữ liệu tin cậy (Grounding) từ danh mục dịch vụ thực tế và kho tri thức nội bộ chỉ gồm các bài viết đã được quản trị viên phê duyệt (status = approved). Thứ hai là cơ chế gọi công cụ có cấu trúc (Function Calling / Tool Calling) giới hạn nghiêm ngặt ở quyền chỉ-đọc (read-only), trong đó danh tính khách hàng (customerId) luôn lấy từ phiên xác thực phía máy chủ thay vì tin tham số từ mô hình. Thứ ba là mô hình phối hợp con người trong vòng lặp (Human-in-the-loop): AI không tự thực hiện đặt chỗ hay thanh toán, mà thu thập thông tin liên hệ có sự đồng ý (consent) hoặc tự động chuyển trạng thái hội thoại sang needs_staff để nhân viên lễ tân tiếp nhận trực tiếp."
    ),

    h1("2.2", "Phương pháp nghiên cứu"),
    h2("2.2.1", "Quy trình phân tích và thiết kế hệ thống"),
    body(
      "Quá trình xây dựng hệ thống tuân theo quy trình phát triển phần mềm lặp và tăng trưởng gồm 5 bước: (1) Khảo sát và mô hình hóa nghiệp vụ thực tế của 6 nhóm dịch vụ khu nghỉ dưỡng; (2) Phân tích yêu cầu theo tác nhân, xây dựng bộ 8 sơ đồ chuẩn (Use Case tổng quát và phân rã, Kiến trúc 3 tầng, Tuần tự đặt chỗ – tài chính, Tuần tự AI Concierge, Trạng thái vòng đời, ERD tổng quát); (3) Thiết kế CSDL quan hệ chuẩn hóa trên MySQL 8.0 kèm các tập lệnh di trú lũy đẳng; (4) Hiện thực hóa song song tầng REST API và tầng giao diện SPA đáp ứng Desktop – Mobile; và (5) Kiểm thử tĩnh, kiểm thử đơn vị, kiểm thử tích hợp và nghiệm thu trực quan trên trình duyệt máy tính lẫn điện thoại thực tế."
    ),

    h2("2.2.2", "Công cụ phát triển và môi trường triển khai"),
    body(
      "Toàn bộ công nghệ, thư viện và phiên bản thực tế sử dụng trong đề tài (được đối chiếu trực tiếp từ package.json, backend/package.json và môi trường biên dịch của dự án) được tổng hợp chi tiết tại Bảng 2.1."
    ),
    tableCaption("Bảng 2.1", "Công nghệ, thư viện và công cụ sử dụng trong đề tài"),
    makeTable(["Công nghệ / Thư viện", "Phiên bản", "Vai trò trong hệ thống"], TECH_STACK_ROWS, [28, 22, 50]),
    sourceNote("Nguồn: Tổng hợp từ cấu hình mã nguồn dự án FRANCI.T Hills Golf & Resort, 2026."),

    h3("2.2.2.1", "Môi trường phát triển cục bộ và kiểm thử trên thiết bị di động"),
    body(
      "Trong quá trình phát triển, tập lệnh scripts/dev.mjs khởi chạy đồng thời máy chủ API Express tại cổng 5000 và máy chủ phát triển Vite tại cổng 5173 với cấu hình host: true. Nhờ cơ chế proxy đường dẫn /api về http://127.0.0.1:5000 trong vite.config.js, cả máy tính lẫn điện thoại di động truy cập qua địa chỉ mạng nội bộ (LAN) đều gửi yêu cầu API cùng nguồn gốc (same-origin), đảm bảo cookie HttpOnly hoạt động chính xác mà không phát sinh lỗi CORS."
    ),

    h2("2.2.3", "Phương pháp kiểm thử phần mềm"),
    body(
      "Hệ thống áp dụng chiến lược kiểm thử ba lớp kết hợp: (1) Kiểm tra tĩnh mã nguồn tự động bằng Oxlint (104 quy tắc kiểm tra cú pháp, biến dư thừa và quy tắc React Hooks); (2) Kiểm thử đơn vị (Unit Testing) bằng mô-đun node:test và node:assert/strict tích hợp sẵn của Node.js nhằm kiểm chứng logic thuần không phụ thuộc CSDL; và (3) Kiểm thử tích hợp đầu-cuối (Integration Testing) tạo CSDL MySQL tạm từ tệp database.sql, chạy máy chủ Express trên cổng động và gọi trực tiếp các tuyến API thực tế (bao gồm mô phỏng phản hồi Google Gemini API trong aiConcierge.test.mjs)."
    ),
  ];
}
