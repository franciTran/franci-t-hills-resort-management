import { AlignmentType, LineRuleType, PageBreak, Paragraph } from "docx";
import {
  autoListOfFigures,
  autoListOfTables,
  autoTableOfContents,
  body,
  LINE_1_0,
  LINE_1_2,
  majorSectionTitle,
  makeTable,
  run,
  sourceNote,
} from "./styles.mjs";
import { ABBREVIATIONS } from "./data-tables.mjs";
import { buildChapters1And2 } from "./sections/ch1-ch2.mjs";
import { buildChapter3 } from "./sections/ch3.mjs";
import { buildChapters4And5 } from "./sections/ch4-ch5.mjs";

// ============================================================
// SECTION 1: TRANG BÌA CHÍNH & TRANG PHỤ BÌA (NO PAGE NUMBER)
// ============================================================
export function buildCoverSection() {
  const centerLine = (text, size, opts = {}) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: opts.before ?? 0, after: opts.after ?? 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
      children: [run(text, { size, bold: opts.bold ?? true, italics: opts.italics ?? false })],
    });

  return [
    // --- TRANG BÌA CHÍNH (Mẫu 2.1 QĐ 309) ---
    centerLine("TRƯỜNG ĐẠI HỌC NAM CẦN THƠ", 28, { before: 120, after: 80 }),
    centerLine("KHOA KỸ THUẬT – CÔNG NGHỆ", 28, { after: 720 }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 720, line: LINE_1_0, lineRule: LineRuleType.AUTO },
      children: [run("[CHÈN LOGO TRƯỜNG ĐẠI HỌC NAM CẦN THƠ (DNC)]", { size: 24, italics: true, color: "555555" })],
    }),
    centerLine("TRẦN QUỐC HƯNG", 28, { before: 120, after: 720 }),
    centerLine("XÂY DỰNG HỆ THỐNG QUẢN LÝ DỊCH VỤ", 40, { before: 120, after: 100 }),
    centerLine("KHU NGHỈ DƯỠNG FRANCI.T HILLS GOLF & RESORT", 40, { after: 960 }),
    centerLine("ĐỒ ÁN CƠ SỞ 2", 28, { before: 120, after: 120 }),
    centerLine("Ngành: Công nghệ thông tin", 28, { after: 100 }),
    centerLine("Mã số ngành: 7480201", 28, { after: 1500 }),
    centerLine("12-2026", 26, { bold: true }),

    // --- NGẮT TRANG SANG TRANG PHỤ BÌA (Mẫu 2.2 QĐ 309) ---
    new Paragraph({ children: [new PageBreak()] }),
    centerLine("TRƯỜNG ĐẠI HỌC NAM CẦN THƠ", 28, { before: 120, after: 80 }),
    centerLine("KHOA KỸ THUẬT – CÔNG NGHỆ", 28, { after: 640 }),
    centerLine("TRẦN QUỐC HƯNG", 28, { before: 120, after: 80 }),
    centerLine("MSSV: 236429", 28, { after: 640 }),
    centerLine("XÂY DỰNG HỆ THỐNG QUẢN LÝ DỊCH VỤ", 40, { before: 120, after: 100 }),
    centerLine("KHU NGHỈ DƯỠNG FRANCI.T HILLS GOLF & RESORT", 40, { after: 720 }),
    centerLine("ĐỒ ÁN CƠ SỞ 2", 28, { before: 120, after: 100 }),
    centerLine("NGÀNH: CÔNG NGHỆ THÔNG TIN", 28, { after: 100 }),
    centerLine("Mã số ngành: 7480201", 28, { after: 680 }),
    centerLine("CÁN BỘ HƯỚNG DẪN", 26, { before: 120, after: 80 }),
    centerLine("[Điền Học hàm/học vị + Họ tên Cán bộ hướng dẫn]", 26, { after: 900 }),
    centerLine("12-2026", 26, { bold: true }),
  ];
}

// ============================================================
// SECTION 2: FRONT MATTER (LOWER ROMAN i, ii, iii...)
// ============================================================
export function buildFrontMatterSection() {
  const signBlock = () => [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 320, after: 60, line: LINE_1_2, lineRule: LineRuleType.AUTO },
      children: [run("Cần Thơ, ngày ..... tháng 12 năm 2026", { italics: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 640, line: LINE_1_2, lineRule: LineRuleType.AUTO },
      children: [run("Người thực hiện          ", { bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
      children: [run("Trần Quốc Hưng         ", { bold: true })],
    }),
  ];

  return [
    // --- LỜI CẢM TẠ (trang i) ---
    majorSectionTitle("LỜI CẢM TẠ", false, true),
    body(
      "Lời đầu tiên, em xin gửi lời cảm ơn chân thành đến Ban Giám hiệu Trường Đại học Nam Cần Thơ cùng quý Thầy, Cô Khoa Kỹ thuật – Công nghệ đã tận tình giảng dạy, truyền đạt kiến thức nền tảng và tạo môi trường học tập thuận lợi trong suốt thời gian em theo học chuyên ngành Công nghệ thông tin."
    ),
    body(
      "Em xin bày tỏ lòng biết ơn sâu sắc đến [Điền Học hàm/học vị + Họ tên Cán bộ hướng dẫn], người đã trực tiếp định hướng đề tài, theo sát quá trình phân tích thiết kế, chỉ dẫn chi tiết cách tổ chức hệ thống và đóng góp nhiều ý kiến quý báu giúp em hoàn thiện Đồ án cơ sở 2 này."
    ),
    body(
      "Em cũng xin gửi lời cảm ơn đến gia đình và bạn bè đã luôn động viên, hỗ trợ và chia sẻ kinh nghiệm kiểm thử thực tế trên nhiều thiết bị để hệ thống đạt được độ hoàn thiện cao nhất. Dù đã nỗ lực hết mình, báo cáo và sản phẩm khó tránh khỏi những thiếu sót nhất định; em rất mong nhận được ý kiến đóng góp của quý Thầy, Cô để tiếp tục hoàn thiện đề tài trong thời gian tới."
    ),
    ...signBlock(),

    // --- TRANG CAM KẾT (Mẫu 2.5 QĐ 309) ---
    majorSectionTitle("TRANG CAM KẾT", true, true),
    body(
      "Tôi xin cam kết Đồ án cơ sở 2 với đề tài “Xây dựng hệ thống quản lý dịch vụ khu nghỉ dưỡng FRANCI.T Hills Golf & Resort” là công trình nghiên cứu và phát triển do chính bản thân tôi thực hiện dưới sự hướng dẫn của Cán bộ hướng dẫn."
    ),
    body(
      "Toàn bộ số liệu, thiết kế cơ sở dữ liệu, mã nguồn chương trình và kết quả kiểm thử trình bày trong báo cáo đều trung thực, phản ánh đúng hệ thống đã xây dựng và chưa từng được công bố trong bất kỳ công trình nào khác. Mọi tài liệu, thư viện và nguồn tham khảo sử dụng trong bài đều được trích dẫn đầy đủ và rõ ràng theo quy định của Trường Đại học Nam Cần Thơ."
    ),
    ...signBlock(),

    // --- MỤC LỤC TỰ ĐỘNG (WPS Office & Microsoft Word) ---
    majorSectionTitle("MỤC LỤC", true, false),
    autoTableOfContents(),
    sourceNote(
      "Hướng dẫn cập nhật số trang tự động: Khi mở tệp bằng WPS Office hoặc Microsoft Word (hoặc sau khi chèn xong 23 hình ảnh), nhấn Ctrl + A rồi phím F9 (hoặc nhấp chuột phải vào vùng Mục lục chọn Update Field → Update entire table) để tự động điền số trang cho Mục lục, Danh sách bảng và Danh sách hình."
    ),

    // --- DANH SÁCH BẢNG TỰ ĐỘNG ---
    majorSectionTitle("DANH SÁCH BẢNG", true, true),
    autoListOfTables(),
    sourceNote("Ghi chú: Danh sách bảng tự động tổng hợp 24 bảng (Bảng 1.1 đến Bảng B.1); bấm chuột phải → Update Field để cập nhật số trang mới nhất."),

    // --- DANH SÁCH HÌNH TỰ ĐỘNG ---
    majorSectionTitle("DANH SÁCH HÌNH", true, true),
    autoListOfFigures(),
    sourceNote("Ghi chú: Danh sách hình tự động tổng hợp 23 hình (8 sơ đồ Chương 3 và 15 ảnh Desktop – Mobile Chương 4); bấm chuột phải → Update Field sau khi chèn ảnh."),

    // --- DANH MỤC TỪ VIẾT TẮT ---
    majorSectionTitle("DANH MỤC TỪ VIẾT TẮT", true, true),
    makeTable(["Từ viết tắt", "Nguyên nghĩa tiếng Anh", "Nghĩa tiếng Việt"], ABBREVIATIONS, [16, 40, 44], 22),
  ];
}

// ============================================================
// SECTION 3: MAIN CONTENT (ARABIC 1, 2, 3...)
// ============================================================
export function buildMainContentSection() {
  return [
    ...buildChapters1And2(),
    ...buildChapter3(),
    ...buildChapters4And5(),
  ];
}
