import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Document, Packer } from "docx";
import {
  DOCUMENT_STYLES,
  emptyFooter,
  emptyHeader,
  NumberFormat,
  pageNumberFooter,
  sectionProps,
} from "./styles.mjs";
import {
  buildCoverSection,
  buildFrontMatterSection,
  buildMainContentSection,
} from "./chapters.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(__dirname, "output");
const outputFile = path.join(outputDir, "Bao_cao_Do_an_co_so_2_Tran_Quoc_Hung_236429.docx");

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });

  const doc = new Document({
    creator: "Trần Quốc Hưng (MSSV: 236429)",
    title: "Báo cáo Đồ án cơ sở 2 — Xây dựng hệ thống quản lý dịch vụ khu nghỉ dưỡng FRANCI.T Hills Golf & Resort",
    description: "Báo cáo Đồ án cơ sở 2 tuân thủ Quyết định 309/QĐ-ĐHNCT ngày 08/12/2016 của Trường Đại học Nam Cần Thơ.",
    features: {
      updateFields: true,
    },
    styles: DOCUMENT_STYLES,
    sections: [
      // Section 1: Trang bìa chính & Trang phụ bìa (Không đánh số trang)
      {
        properties: sectionProps(null),
        headers: { default: emptyHeader() },
        footers: { default: emptyFooter() },
        children: buildCoverSection(),
      },
      // Section 2: Lời cảm tạ -> Danh mục từ viết tắt (Số La-mã thường: i, ii, iii...)
      {
        properties: sectionProps(NumberFormat.LOWER_ROMAN),
        headers: { default: emptyHeader() },
        footers: { default: pageNumberFooter() },
        children: buildFrontMatterSection(),
      },
      // Section 3: Chương 1 -> Phụ lục (Số Á-rập: 1, 2, 3...)
      {
        properties: sectionProps(NumberFormat.DECIMAL),
        headers: { default: emptyHeader() },
        footers: { default: pageNumberFooter() },
        children: buildMainContentSection(),
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputFile, buffer);

  console.log(`Generated: ${outputFile}`);
  console.log(`File size: ${(buffer.length / 1024).toFixed(2)} KB`);
}

main().catch((error) => {
  console.error("Failed to generate report:", error);
  process.exit(1);
});
