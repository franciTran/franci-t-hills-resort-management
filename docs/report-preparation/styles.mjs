import {
  AlignmentType,
  BorderStyle,
  Footer,
  Header,
  HeadingLevel,
  LineRuleType,
  NumberFormat,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableOfContents,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";

export const FONT = "Times New Roman";

// QĐ 309/QĐ-ĐHNCT (08/12/2016) exact dimensions in twips (1 cm = 567 twips)
export const PAGE_A4 = {
  size: {
    width: 11906, // 21,0 cm
    height: 16838, // 29,7 cm
  },
  margin: {
    left: 1984, // 3,5 cm
    right: 1134, // 2,0 cm
    top: 1417, // 2,5 cm
    bottom: 1417, // 2,5 cm
    header: 567, // 1,0 cm
    footer: 567, // 1,0 cm
  },
};

export const INDENT_1CM = 567; // 1,0 cm
export const CONTENT_WIDTH_DXA = 8788; // 11906 - 1984 - 1134 twips (15,5 cm usable width on A4)
export const LINE_1_2 = 288; // 1,2 line spacing (240 * 1.2)
export const LINE_1_0 = 240; // 1,0 line spacing
export const SPACE_6PT = 120; // 6 pt

export const DOCUMENT_STYLES = {
  default: {
    document: {
      run: {
        font: FONT,
        size: 26, // 13 pt Times New Roman
        color: "000000",
      },
    },
  },
  paragraphStyles: [
    {
      id: "Heading1",
      name: "Heading 1",
      basedOn: "Normal",
      next: "Normal",
      quickFormat: true,
      run: { font: FONT, size: 28, bold: true, color: "000000" },
      paragraph: {
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 180, line: LINE_1_2, lineRule: LineRuleType.AUTO },
        outlineLevel: 0,
      },
    },
    {
      id: "Heading2",
      name: "Heading 2",
      basedOn: "Normal",
      next: "Normal",
      quickFormat: true,
      run: { font: FONT, size: 26, bold: true, color: "000000" },
      paragraph: {
        alignment: AlignmentType.LEFT,
        indent: { left: 0 },
        spacing: { before: 180, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
        outlineLevel: 1,
      },
    },
    {
      id: "Heading3",
      name: "Heading 3",
      basedOn: "Normal",
      next: "Normal",
      quickFormat: true,
      run: { font: FONT, size: 26, bold: true, color: "000000" },
      paragraph: {
        alignment: AlignmentType.LEFT,
        indent: { left: INDENT_1CM },
        spacing: { before: 140, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
        outlineLevel: 2,
      },
    },
    {
      id: "TOC1",
      name: "toc 1",
      basedOn: "Normal",
      next: "Normal",
      run: { font: FONT, size: 26, bold: true, color: "000000" },
      paragraph: { spacing: { before: 60, after: 20, line: LINE_1_0, lineRule: LineRuleType.AUTO } },
    },
    {
      id: "TOC2",
      name: "toc 2",
      basedOn: "Normal",
      next: "Normal",
      run: { font: FONT, size: 26, bold: false, color: "000000" },
      paragraph: { indent: { left: 280 }, spacing: { before: 30, after: 10, line: LINE_1_0, lineRule: LineRuleType.AUTO } },
    },
    {
      id: "TOC3",
      name: "toc 3",
      basedOn: "Normal",
      next: "Normal",
      run: { font: FONT, size: 26, bold: false, color: "000000" },
      paragraph: { indent: { left: INDENT_1CM }, spacing: { before: 20, after: 10, line: LINE_1_0, lineRule: LineRuleType.AUTO } },
    },
    {
      id: "TableCaption",
      name: "Table Caption",
      basedOn: "Normal",
      next: "Normal",
      run: { font: FONT, size: 26, bold: false, color: "000000" },
      paragraph: {
        alignment: AlignmentType.LEFT,
        spacing: { before: 140, after: 60, line: LINE_1_0, lineRule: LineRuleType.AUTO },
        keepNext: true,
      },
    },
    {
      id: "FigureCaption",
      name: "Figure Caption",
      basedOn: "Normal",
      next: "Normal",
      run: { font: FONT, size: 26, bold: false, color: "000000" },
      paragraph: {
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 140, line: LINE_1_0, lineRule: LineRuleType.AUTO },
      },
    },
  ],
};

export function run(text, opts = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? 26, // 13 pt default
    bold: opts.bold ?? false,
    italics: opts.italics ?? false,
    color: opts.color ?? "000000",
    underline: opts.underline,
    break: opts.break,
  });
}

export function emptyHeader() {
  return new Header({ children: [new Paragraph({ children: [] })] });
}

export function emptyFooter() {
  return new Footer({ children: [new Paragraph({ children: [] })] });
}

export function pageNumberFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0, line: LINE_1_0, lineRule: LineRuleType.AUTO },
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT,
            size: 26, // 13 pt centered per QĐ 309 section 1.2.4.4
          }),
        ],
      }),
    ],
  });
}

export function sectionProps(numberingType = null) {
  const props = {
    page: {
      size: PAGE_A4.size,
      margin: PAGE_A4.margin,
    },
  };
  if (numberingType) {
    props.page.pageNumbers = {
      start: 1,
      formatType: numberingType,
    };
  }
  return props;
}

export { NumberFormat };

// Chapter header: single Heading 1 paragraph with soft line break -> renders on 2 centered lines (14 pt bold)
// AND creates ONE clean Heading 1 entry in Word / WPS Office Automatic TOC & Outline!
export function chapterTitle(number, title, pageBreak = true) {
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore: pageBreak,
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180, line: LINE_1_2, lineRule: LineRuleType.AUTO },
      keepNext: true,
      children: [
        run(`CHƯƠNG ${number}`, { size: 28, bold: true }),
        new TextRun({ text: " ", size: 28, bold: true, font: FONT }),
        new TextRun({ break: 1, text: title.toUpperCase(), size: 28, bold: true, font: FONT }),
      ],
    }),
  ];
}

// Standalone front/back matter title (14 pt, bold, uppercase, centered)
// Pass includeInToc = true to assign Heading 1 (appears in Word/WPS Automatic TOC)
export function majorSectionTitle(title, pageBreak = true, includeInToc = true) {
  return new Paragraph({
    heading: includeInToc ? HeadingLevel.HEADING_1 : undefined,
    pageBreakBefore: pageBreak,
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 180, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(title.toUpperCase(), { size: 28, bold: true })],
  });
}

// Sub-appendix title (NOT included in TOC per QĐ 309 section 2.6: "Riêng phần phụ lục thì không trình bày chi tiết")
export function appendixSubTitle(title, pageBreak = false) {
  return new Paragraph({
    pageBreakBefore: pageBreak,
    alignment: AlignmentType.LEFT,
    spacing: { before: 160, after: 100, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(title.toUpperCase(), { size: 26, bold: true })],
  });
}

// Native Word / WPS Office Automatic Table of Contents (levels 1–3: Chương, Mục cấp 1, Mục cấp 2)
export function autoTableOfContents() {
  return new TableOfContents("MỤC LỤC", {
    hyperlink: true,
    headingStyleRange: "1-3",
    stylesWithLevels: [
      { styleName: "Heading 1", level: 1 },
      { styleName: "Heading 2", level: 2 },
      { styleName: "Heading 3", level: 3 },
    ],
  });
}

// Native Word / WPS Office Automatic List of Tables (reads TableCaption style)
export function autoListOfTables() {
  return new TableOfContents("DANH SÁCH BẢNG", {
    hyperlink: true,
    stylesWithLevels: [{ styleName: "TableCaption", level: 1 }],
  });
}

// Native Word / WPS Office Automatic List of Figures (reads FigureCaption style)
export function autoListOfFigures() {
  return new TableOfContents("DANH SÁCH HÌNH", {
    hyperlink: true,
    stylesWithLevels: [{ styleName: "FigureCaption", level: 1 }],
  });
}

// Heading Level 1 (Mục cấp 1: 1.1 TÊN MỤC -> Heading 2 in Word Outline)
export function h1(code, title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { before: 180, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(`${code} ${title.toUpperCase()}`, { size: 26, bold: true })],
  });
}

// Heading Level 2 (Mục cấp 2: 1.1.1 Tên mục -> Heading 3 in Word Outline, indent 1,0 cm)
export function h2(code, title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    alignment: AlignmentType.LEFT,
    indent: { left: INDENT_1CM },
    spacing: { before: 140, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(`${code} ${title}`, { size: 26, bold: true })],
  });
}

// Heading Level 3 (Mục cấp 3: 1.1.1.1 Tên mục — excluded from TOC per QĐ 309 max level 2 in TOC)
export function h3(code, title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: { left: INDENT_1CM },
    spacing: { before: SPACE_6PT, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(`${code} ${title}`, { size: 26, bold: true })],
  });
}

// Body paragraph: 13 pt, justified, firstLine 1,0 cm, line 1,2, before 6 pt, after 0 pt
export function body(textOrRuns, opts = {}) {
  const children = Array.isArray(textOrRuns)
    ? textOrRuns.map((item) => (typeof item === "string" ? run(item) : item))
    : [run(textOrRuns)];
  return new Paragraph({
    alignment: opts.alignment ?? AlignmentType.JUSTIFIED,
    indent: opts.noIndent ? undefined : { firstLine: INDENT_1CM },
    spacing: {
      before: opts.before ?? SPACE_6PT,
      after: opts.after ?? 0,
      line: opts.line ?? LINE_1_2,
      lineRule: LineRuleType.AUTO,
    },
    children,
  });
}

// Formula line centered with right-aligned equation number per QĐ 309 section 1.2.5
export function formulaLine(formulaText, eqNumber) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 100, after: 80, line: LINE_1_0, lineRule: LineRuleType.AUTO },
    tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
    children: [
      run(formulaText, { size: 26, italics: true }),
      run(`\t(${eqNumber})`, { size: 26 }),
    ],
  });
}

// Bullet/dash item per QĐ 309 section 1.2.4.3 (indent 1,0 cm)
export function bullet(prefix, leadBold, restText) {
  const children = [];
  if (prefix) children.push(run(`${prefix} `));
  if (leadBold) children.push(run(leadBold, { bold: true }));
  if (restText) children.push(run(restText));
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: INDENT_1CM },
    spacing: { before: SPACE_6PT, after: 0, line: LINE_1_2, lineRule: LineRuleType.AUTO },
    children,
  });
}

// Table title ABOVE table, left-aligned, sentence case, 13 pt, single spacing
export function tableCaption(code, title) {
  return new Paragraph({
    style: "TableCaption",
    alignment: AlignmentType.LEFT,
    spacing: { before: 140, after: 60, line: LINE_1_0, lineRule: LineRuleType.AUTO },
    keepNext: true,
    children: [run(`${code} `, { bold: true }), run(title)],
  });
}

// Source note BELOW table/figure: centered, italic, 11 pt, single spacing
export function sourceNote(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 60, after: 100, line: LINE_1_0, lineRule: LineRuleType.AUTO },
    children: [run(text, { size: 22, italics: true })],
  });
}

// Figure Placeholder (in line with text, centered, NO box border per QĐ 309) + caption below centered 13 pt
export function figurePlaceholder(code, caption, instructionText) {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80, line: LINE_1_0, lineRule: LineRuleType.AUTO },
      keepNext: true,
      children: [run(`[${instructionText}]`, { size: 24, italics: true, color: "444444" })],
    }),
    new Paragraph({
      style: "FigureCaption",
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 140, line: LINE_1_0, lineRule: LineRuleType.AUTO },
      children: [run(`${code} `, { bold: true }), run(caption)],
    }),
  ];
}

// Styled academic table (11-12 pt cells, fixed DXA widths for WPS Office & Word, multi-line split, keep short tables whole)
export function makeTable(headers, rows, colWidthsPct = null, fontSize = 24) {
  const colCount = headers.length;
  for (let r = 0; r < rows.length; r++) {
    if (rows[r].length !== colCount) {
      throw new Error(
        `makeTable column mismatch at row ${r}: expected ${colCount} columns (${headers.join(" | ")}), got ${rows[r].length}`
      );
    }
  }

  const pcts = colWidthsPct && colWidthsPct.length === colCount
    ? colWidthsPct
    : Array(colCount).fill(100 / colCount);
  const pctSum = pcts.reduce((a, b) => a + b, 0);
  const colWidthsDxa = pcts.map((p, idx) =>
    idx === pcts.length - 1 ? 0 : Math.round((p / pctSum) * CONTENT_WIDTH_DXA)
  );
  const usedWidth = colWidthsDxa.slice(0, -1).reduce((a, b) => a + b, 0);
  colWidthsDxa[colWidthsDxa.length - 1] = CONTENT_WIDTH_DXA - usedWidth;

  const borders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: "333333" },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: "333333" },
    left: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
    right: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
  };

  const cellMargins = { top: 70, bottom: 70, left: 100, right: 100 };
  const keepTableTogether = rows.length <= 8;

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    keepNext: keepTableTogether,
    children: headers.map((header, idx) =>
      new TableCell({
        width: { size: colWidthsDxa[idx], type: WidthType.DXA },
        shading: { type: ShadingType.SOLID, color: "EAE6DC" },
        verticalAlign: VerticalAlign.CENTER,
        margins: cellMargins,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 0, line: LINE_1_0, lineRule: LineRuleType.AUTO },
            children: [run(header, { size: fontSize, bold: true })],
          }),
        ],
      })
    ),
  });

  const dataRows = rows.map(
    (row, rowIdx) =>
      new TableRow({
        cantSplit: true,
        keepNext: keepTableTogether && rowIdx < rows.length - 1,
        children: row.map((cell, idx) => {
          const isNumericRight = typeof cell === "object" && cell !== null && cell.right;
          const text = typeof cell === "object" && cell !== null ? cell.text : String(cell ?? "");
          const isBold = typeof cell === "object" && cell !== null && cell.bold;
          const lines = text.split("\n").filter((l, i, arr) => l !== "" || arr.length === 1);
          return new TableCell({
            width: { size: colWidthsDxa[idx], type: WidthType.DXA },
            verticalAlign: VerticalAlign.TOP,
            margins: cellMargins,
            children: lines.map(
              (lineText, lineIdx) =>
                new Paragraph({
                  alignment: isNumericRight ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  spacing: {
                    before: lineIdx === 0 ? 0 : 40,
                    after: 0,
                    line: LINE_1_0,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [run(lineText, { size: fontSize, bold: isBold })],
                })
            ),
          });
        }),
      })
  );

  return new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: colWidthsDxa,
    borders,
    rows: [headerRow, ...dataRows],
  });
}

// Dot-leader entry for List of Tables / List of Figures
export function leaderLine(label, pageText, opts = {}) {
  return new Paragraph({
    indent: { left: opts.indent ?? 0 },
    spacing: { before: opts.before ?? 40, after: 0, line: LINE_1_0, lineRule: LineRuleType.AUTO },
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: TabStopPosition.MAX,
        leader: "dot",
      },
    ],
    children: [
      run(label, { bold: opts.bold ?? false, size: 26 }),
      run(`\t${pageText}`, { bold: opts.bold ?? false, size: 26 }),
    ],
  });
}

// Reference entry: hanging indent 1,0 cm, line spacing 1,0 per QĐ 309 section 1.2.2 & 1.2.7
export function refItem(parts) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: INDENT_1CM, hanging: INDENT_1CM },
    spacing: { before: 60, after: 0, line: LINE_1_0, lineRule: LineRuleType.AUTO },
    children: parts.map((p) => (typeof p === "string" ? run(p) : p)),
  });
}
