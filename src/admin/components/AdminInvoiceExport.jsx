import { useState } from "react";

const BOOKING_LABELS = {
  stay: { vi: "Lưu trú khách sạn", en: "Hotel Stay" },
  golf: { vi: "Sân Golf", en: "Golf Course" },
  wellness: { vi: "Chăm sóc sức khỏe & Spa", en: "Wellness & Spa" },
  dining: { vi: "Ẩm thực nhà hàng", en: "Fine Dining" },
  leisure: { vi: "Trải nghiệm giải trí", en: "Leisure Experience" },
  academy: { vi: "Học viện Golf", en: "Golf Academy" },
  membership: { vi: "Thẻ thành viên", en: "Membership" },
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function money(value) {
  const num = Number(value || 0);
  return Number.isFinite(num) ? num.toFixed(2) : "0.00";
}

function invoiceCode(id) {
  return `INV-${String(id).padStart(6, "0")}`;
}

function formatDateTime(value, vi) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(vi ? "vi-VN" : "en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function csvCell(value) {
  const raw = String(value ?? "");
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function triggerDownload(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminInvoiceExport({
  invoices = [],
  reservations = [],
  selectedId = "",
  onSelectId,
  vi = true,
  inputClass = "",
}) {
  const [exportingAll, setExportingAll] = useState(false);

  const effectiveId = selectedId || (invoices[0] ? String(invoices[0].id) : "");
  const selected = invoices.find((item) => String(item.id) === String(effectiveId)) || null;

  const describeInvoice = (inv) => {
    const matchedBooking = reservations.find(
      (entry) => entry.type === inv.bookingType && String(entry.id) === String(inv.bookingId)
    );
    const categoryLabel = BOOKING_LABELS[inv.bookingType]?.[vi ? "vi" : "en"] || inv.bookingType;
    const serviceDetail = matchedBooking?.service || `${categoryLabel} #${inv.bookingId}`;
    const total = Number(inv.amount || 0);
    const paid = Number(inv.paidAmount || 0);
    const remaining = Math.max(0, Math.round((total - paid) * 100) / 100);
    const isPaidFull = paid >= total && total > 0;
    const paymentStatus = isPaidFull
      ? vi ? "Đã thanh toán đủ" : "Paid in full"
      : paid > 0
        ? vi ? "Thanh toán một phần" : "Partially paid"
        : vi ? "Chờ thanh toán" : "Unpaid (Issued)";

    return {
      code: invoiceCode(inv.id),
      categoryLabel,
      serviceDetail,
      remaining: remaining.toFixed(2),
      isPaidFull,
      paymentStatus,
      issuedFormatted: formatDateTime(inv.issuedAt, vi),
      sealDate: formatShortDate(inv.issuedAt),
    };
  };

  const handlePrint = () => {
    if (!selected) return;
    const info = describeInvoice(selected);
    const cur = escapeHtml(selected.currency || "USD");
    const origin = window.location.origin;
    const sealStatusText = info.isPaidFull
      ? (vi ? "ĐÃ THANH TOÁN" : "PAID IN FULL")
      : (vi ? "ĐÃ XÁC NHẬN" : "OFFICIAL FOLIO");

    const html = `<!DOCTYPE html>
<html lang="${vi ? "vi" : "en"}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(info.code)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 210mm;
      min-height: 297mm;
      margin: 0;
      padding: 0;
      background: #FAF8F3;
      color: #1B2B21;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .page-shell {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      padding: 11mm;
      display: flex;
      flex-direction: column;
    }
    .outer-frame {
      position: relative;
      flex: 1;
      border: 1.2px solid #C8B286;
      padding: 4px;
      display: flex;
      flex-direction: column;
      background: #FCFBF8;
    }
    .inner-frame {
      position: relative;
      flex: 1;
      border: 0.75px solid rgba(200, 178, 134, 0.55);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      top: 54%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 310px;
      height: 310px;
      object-fit: contain;
      opacity: 0.045;
      pointer-events: none;
      z-index: 0;
    }
    /* LUXURY FOREST MASTHEAD */
    .masthead {
      position: relative;
      z-index: 1;
      background: linear-gradient(135deg, #132219 0%, #1B2B21 58%, #253A2C 100%);
      color: #F8F6F0;
      padding: 26px 34px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .gold-rule {
      height: 3px;
      background: linear-gradient(90deg, #9A7D4A 0%, #E7D1A1 50%, #9A7D4A 100%);
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-crest {
      width: 58px;
      height: 58px;
      object-fit: contain;
    }
    .brand-name {
      font-family: "Playfair Display", Georgia, serif;
      font-size: 27px;
      font-weight: 400;
      letter-spacing: 0.01em;
      line-height: 1.1;
      margin: 0;
      color: #F8F6F0;
    }
    .brand-tagline {
      margin-top: 5px;
      font-size: 9px;
      font-weight: 500;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #D8C192;
    }
    .folio-head {
      text-align: right;
    }
    .folio-eyebrow {
      font-size: 9px;
      letter-spacing: 0.26em;
      text-transform: uppercase;
      color: #C9B283;
    }
    .folio-title {
      font-family: "Playfair Display", Georgia, serif;
      font-size: 23px;
      font-weight: 400;
      letter-spacing: 0.03em;
      margin: 3px 0 6px;
      color: #FFFFFF;
    }
    .folio-pills {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .folio-code {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.12em;
      color: #F3E5C3;
      border: 1px solid rgba(216, 193, 146, 0.45);
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
    }
    .status-badge {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 3.5px 11px;
      border-radius: 999px;
      background: ${info.isPaidFull ? "#DDF0E2" : "#F5E9CE"};
      color: ${info.isPaidFull ? "#163B24" : "#6E4F1D"};
    }
    /* BODY CONTENT */
    .content {
      position: relative;
      z-index: 1;
      padding: 28px 34px 26px;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .guest-card {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 22px;
      background: #F5F2E9;
      border: 1px solid #E5DEC9;
      border-left: 3.5px solid #B59862;
      border-radius: 10px;
      padding: 18px 22px;
    }
    .meta-item + .meta-item {
      margin-top: 12px;
    }
    .meta-label {
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #7A7E74;
    }
    .meta-value {
      margin-top: 3px;
      font-size: 14px;
      font-weight: 600;
      color: #1B2B21;
    }
    .meta-value.serif {
      font-family: "Playfair Display", Georgia, serif;
      font-size: 17px;
      font-weight: 600;
    }
    /* FOLIO TABLE */
    .section-caption {
      margin-top: 26px;
      margin-bottom: 8px;
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #937847;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    thead tr {
      background: #EFECE2;
      border-top: 1px solid #D5CCB8;
      border-bottom: 1px solid #D5CCB8;
    }
    th {
      text-align: left;
      padding: 10px 12px;
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #5C6259;
    }
    th.num, td.num {
      text-align: right;
    }
    tbody td {
      padding: 13px 12px;
      border-bottom: 1px solid #EAE5D9;
      color: #1B2B21;
    }
    .item-title {
      font-weight: 600;
      font-size: 13.5px;
    }
    .item-sub {
      font-size: 11px;
      color: #737870;
      margin-top: 2px;
    }
    /* TOTALS SUMMARY */
    .totals-wrap {
      margin-top: 20px;
      display: flex;
      justify-content: flex-end;
    }
    .totals-card {
      width: 325px;
      border: 1px solid #E3DCCB;
      border-radius: 12px;
      overflow: hidden;
      background: #F9F7F2;
    }
    .totals-inner {
      padding: 12px 16px;
    }
    .t-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      font-size: 12.5px;
      color: #4A5149;
    }
    .t-grand {
      background: #1B2B21;
      color: #F8F6F0;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .t-grand-label {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #D8C192;
    }
    .t-grand-val {
      font-family: "Playfair Display", Georgia, serif;
      font-size: 19px;
      font-weight: 600;
      color: #FFFFFF;
    }
    .t-balance {
      border-top: 1px dashed #D8D0BE;
      margin-top: 4px;
      padding-top: 8px;
      font-weight: 700;
      color: ${info.isPaidFull ? "#1E5631" : "#8C3B2B"};
    }
    /* BOTTOM SEAL & GUEST ACKNOWLEDGMENT */
    .attestation {
      margin-top: auto;
      padding-top: 28px;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 32px;
    }
    .guest-ack {
      max-width: 270px;
    }
    .ack-note {
      font-size: 11px;
      line-height: 1.55;
      color: #676D64;
      margin: 0 0 38px;
    }
    .ack-line {
      border-top: 1px solid #C8C1B0;
      padding-top: 6px;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #5C6259;
    }
    .seal-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding-right: 10px;
    }
    .official-seal {
      width: 142px;
      height: 142px;
      transform: rotate(-7deg);
      filter: drop-shadow(0 2px 4px rgba(145, 34, 28, 0.12));
    }
    .seal-caption {
      margin-top: 4px;
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #8A7248;
    }
    .page-footer {
      position: relative;
      z-index: 1;
      border-top: 1px solid #E7E1D3;
      background: #F5F2E9;
      padding: 11px 34px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      color: #6F746C;
    }
    .footer-italic {
      font-family: "Playfair Display", Georgia, serif;
      font-style: italic;
      font-size: 11.5px;
      color: #1B2B21;
    }
  </style>
</head>
<body>
  <div class="page-shell">
    <div class="outer-frame">
      <div class="inner-frame">
        <img class="watermark" src="${origin}/brand/francit-mark-forest.png" alt="" />

        <header class="masthead">
          <div class="brand-group">
            <img class="brand-crest" src="${origin}/brand/francit-mark-ivory.png" alt="" />
            <div>
              <h1 class="brand-name">Franci.T Hills</h1>
              <div class="brand-tagline">Golf &amp; Resort · Six-Star Sanctuary</div>
            </div>
          </div>

          <div class="folio-head">
            <div class="folio-eyebrow">Guest Folio &amp; Official Receipt</div>
            <div class="folio-title">${vi ? "Hóa Đơn Dịch Vụ" : "Official Invoice"}</div>
            <div class="folio-pills">
              <span class="folio-code">${escapeHtml(info.code)}</span>
              <span class="status-badge">${escapeHtml(info.paymentStatus)}</span>
            </div>
          </div>
        </header>
        <div class="gold-rule"></div>

        <div class="content">
          <div class="guest-card">
            <div>
              <div class="meta-item">
                <div class="meta-label">${vi ? "Quý khách / Guest Name" : "Guest Name"}</div>
                <div class="meta-value serif">${escapeHtml(selected.customer)}</div>
              </div>
              <div class="meta-item">
                <div class="meta-label">${vi ? "Hạng mục dịch vụ" : "Service Category"}</div>
                <div class="meta-value">${escapeHtml(info.categoryLabel)} · #${escapeHtml(selected.bookingId)}</div>
              </div>
            </div>
            <div>
              <div class="meta-item">
                <div class="meta-label">${vi ? "Thời gian phát hành" : "Date & Time Issued"}</div>
                <div class="meta-value">${escapeHtml(info.issuedFormatted)}</div>
              </div>
              <div class="meta-item">
                <div class="meta-label">${vi ? "Đơn vị tiền tệ" : "Billing Currency"}</div>
                <div class="meta-value">${cur}</div>
              </div>
            </div>
          </div>

          <div class="section-caption">${vi ? "Chi tiết các khoản thanh toán · Folio Breakdown" : "Itemized Folio Breakdown"}</div>
          <table>
            <thead>
              <tr>
                <th>${vi ? "Diễn giải dịch vụ" : "Service Description"}</th>
                <th class="num">${vi ? "Mức áp dụng" : "Rate"}</th>
                <th class="num">${vi ? "Thành tiền" : "Amount"} (${cur})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div class="item-title">${escapeHtml(info.serviceDetail)}</div>
                  <div class="item-sub">${escapeHtml(info.categoryLabel)} · ${vi ? "Mã đặt chỗ" : "Booking Ref"} #${escapeHtml(selected.bookingId)}</div>
                </td>
                <td class="num">${vi ? "Giá niêm yết" : "Standard"}</td>
                <td class="num">${money(selected.grossAmount)}</td>
              </tr>
              ${Number(selected.discountAmount) > 0 ? `
              <tr>
                <td>
                  <div class="item-title">${vi ? "Ưu đãi đặc quyền thành viên / lần đến" : "Member & Visit Privilege Discount"}</div>
                  <div class="item-sub">${vi ? "Khấu trừ trực tiếp trước thuế & phí" : "Applied prior to service charge & VAT"}</div>
                </td>
                <td class="num">-${escapeHtml(selected.discountPercent)}%</td>
                <td class="num">-${money(selected.discountAmount)}</td>
              </tr>` : ""}
              <tr>
                <td>
                  <div class="item-title">${vi ? "Phí phục vụ tiêu chuẩn khu nghỉ dưỡng" : "Resort Service Charge"}</div>
                </td>
                <td class="num">${escapeHtml(selected.serviceChargePercent)}%</td>
                <td class="num">${money(selected.serviceChargeAmount)}</td>
              </tr>
              <tr>
                <td>
                  <div class="item-title">${vi ? "Thuế giá trị gia tăng (VAT)" : "Value Added Tax (VAT)"}</div>
                </td>
                <td class="num">${escapeHtml(selected.taxPercent)}%</td>
                <td class="num">${money(selected.taxAmount)}</td>
              </tr>
            </tbody>
          </table>

          <div class="totals-wrap">
            <div class="totals-card">
              <div class="t-grand">
                <span class="t-grand-label">${vi ? "Tổng thanh toán" : "Total Payable"}</span>
                <span class="t-grand-val">${money(selected.amount)} ${cur}</span>
              </div>
              <div class="totals-inner">
                <div class="t-row">
                  <span>${vi ? "Đã ghi nhận thanh toán" : "Amount Received"}</span>
                  <strong>${money(selected.paidAmount)} ${cur}</strong>
                </div>
                <div class="t-row t-balance">
                  <span>${vi ? "Số dư còn phải thu" : "Balance Due"}</span>
                  <span>${escapeHtml(info.remaining)} ${cur}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="attestation">
            <div class="guest-ack">
              <p class="ack-note">
                ${vi
                  ? "Chứng từ này được phát hành tự động từ hệ thống quản trị tài chính Franci.T Hills Golf & Resort và có giá trị xác nhận thanh toán chính thức."
                  : "This official folio is generated by the Franci.T Hills Golf & Resort financial system and serves as verified proof of billing."}
              </p>
              <div class="ack-line">
                <span>${vi ? "Khách hàng" : "Guest"}: <strong>${escapeHtml(selected.customer)}</strong></span>
                <span>${vi ? "(Chữ ký nếu lưu bản cứng)" : "(Guest signature)"}</span>
              </div>
            </div>

            <!-- OFFICIAL CIRCULAR RESORT SEAL (NO SIGNATURE REQUIRED) -->
            <div class="seal-block">
              <svg class="official-seal" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <path id="topArc" d="M 27,100 A 73,73 0 1,1 173,100" />
                  <path id="botArc" d="M 173,100 A 73,73 0 1,1 27,100" />
                </defs>
                <!-- Outer & Inner Crimson Stamp Rings -->
                <circle cx="100" cy="100" r="92" fill="rgba(155, 35, 29, 0.03)" stroke="#9B231D" stroke-width="4.2" />
                <circle cx="100" cy="100" r="85" fill="none" stroke="#9B231D" stroke-width="1.3" stroke-dasharray="3 2" />
                <circle cx="100" cy="100" r="57" fill="none" stroke="#9B231D" stroke-width="1.8" />

                <!-- Circular Engraved Text -->
                <text fill="#9B231D" font-size="11.2" font-weight="700" letter-spacing="2.1">
                  <textPath href="#topArc" startOffset="50%" text-anchor="middle">
                    FRANCI.T HILLS GOLF &amp; RESORT
                  </textPath>
                </text>
                <text fill="#9B231D" font-size="10.2" font-weight="700" letter-spacing="2.3">
                  <textPath href="#botArc" startOffset="50%" text-anchor="middle">
                    ★ OFFICIAL RESORT SEAL ★
                  </textPath>
                </text>

                <!-- Center Monogram & Verified Banner -->
                <text x="100" y="82" text-anchor="middle" fill="#9B231D" font-family="Playfair Display, Georgia, serif" font-size="26" font-weight="700">F</text>
                <rect x="34" y="91" width="132" height="22" rx="3" fill="#FCFBF8" stroke="#9B231D" stroke-width="1.8" />
                <text x="100" y="106" text-anchor="middle" fill="#9B231D" font-size="10.5" font-weight="700" letter-spacing="1.4">
                  ${escapeHtml(sealStatusText)}
                </text>
                <text x="100" y="129" text-anchor="middle" fill="#9B231D" font-size="9.5" font-weight="600" letter-spacing="1">
                  ${escapeHtml(info.sealDate)}
                </text>
              </svg>
              <div class="seal-caption">${vi ? "Mộc xác nhận Franci.T Hills" : "Authenticated Resort Seal"}</div>
            </div>
          </div>
        </div>

        <footer class="page-footer">
          <span class="footer-italic">${vi ? "Trân trọng cảm ơn quý khách đã nghỉ dưỡng tại Franci.T Hills." : "With warm regards from Franci.T Hills Golf & Resort."}</span>
          <span>Franci.T Hills · Estate &amp; Championship Links · ${escapeHtml(info.code)}</span>
        </footer>
      </div>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (win && doc) {
      doc.open();
      doc.write(html);
      doc.close();

      const waitImages = Array.from(doc.images || []).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            })
      );
      const waitFonts = doc.fonts?.ready ? doc.fonts.ready.catch(() => {}) : Promise.resolve();
      const timeout = new Promise((resolve) => window.setTimeout(resolve, 800));

      Promise.race([Promise.all([...waitImages, waitFonts]), timeout]).then(() => {
        window.setTimeout(() => {
          win.focus();
          win.print();
          window.setTimeout(() => {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
          }, 2000);
        }, 80);
      });
    }
  };

  const handleExportTxt = () => {
    if (!selected) return;
    const info = describeInvoice(selected);
    const cur = selected.currency || "USD";
    const line = "============================================================";
    const thin = "------------------------------------------------------------";

    const lines = [
      line,
      "               FRANCI.T HILLS GOLF & RESORT",
      vi ? "                    HÓA ĐƠN DỊCH VỤ" : "                    OFFICIAL INVOICE",
      line,
      `${vi ? "Mã hóa đơn     " : "Invoice No.    "}: ${info.code}`,
      `${vi ? "Ngày phát hành " : "Issued At      "}: ${info.issuedFormatted}`,
      `${vi ? "Khách hàng     " : "Guest          "}: ${selected.customer}`,
      `${vi ? "Hạng mục       " : "Category       "}: ${info.categoryLabel} (#${selected.bookingId})`,
      `${vi ? "Chi tiết       " : "Service        "}: ${info.serviceDetail}`,
      `${vi ? "Trạng thái     " : "Status         "}: ${info.paymentStatus}`,
      thin,
      `${vi ? "Giá dịch vụ trước giảm" : "Gross Service Charge  "}: ${money(selected.grossAmount)} ${cur}`,
      `${vi ? "Giảm giá ưu đãi       " : "Privilege Discount    "}: -${money(selected.discountAmount)} ${cur} (${selected.discountPercent}%)`,
      `${vi ? "Phí dịch vụ           " : "Service Charge        "}: ${money(selected.serviceChargeAmount)} ${cur} (${selected.serviceChargePercent}%)`,
      `${vi ? "Thuế VAT              " : "VAT                   "}: ${money(selected.taxAmount)} ${cur} (${selected.taxPercent}%)`,
      thin,
      `${vi ? "TỔNG THANH TOÁN       " : "TOTAL PAYABLE         "}: ${money(selected.amount)} ${cur}`,
      `${vi ? "Đã thanh toán         " : "Amount Paid           "}: ${money(selected.paidAmount)} ${cur}`,
      `${vi ? "Còn phải thu          " : "Balance Due           "}: ${info.remaining} ${cur}`,
      line,
      vi
        ? "[ĐÃ ĐÓNG MỘC XÁC NHẬN FRANCI.T HILLS GOLF & RESORT]"
        : "[AUTHENTICATED BY FRANCI.T HILLS OFFICIAL RESORT SEAL]",
      "",
    ];

    triggerDownload(`FranciT-${info.code}.txt`, "text/plain;charset=utf-8", lines.join("\r\n"));
  };

  const handleExportAllHistoricalExcel = async () => {
    if (exportingAll) return;
    setExportingAll(true);
    let ledgerList = invoices;

    try {
      const response = await fetch("/api/admin/billing/invoices-ledger", { credentials: "same-origin" });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          ledgerList = data.items;
        }
      }
    } catch {
      /* fallback to loaded invoices list */
    } finally {
      setExportingAll(false);
    }

    if (!ledgerList.length) return;

    const nowText = formatDateTime(new Date().toISOString(), vi);
    const titleBanner = [
      [vi ? "FRANCI.T HILLS GOLF & RESORT — BÁO CÁO TỔNG HỢP LỊCH SỬ HÓA ĐƠN" : "FRANCI.T HILLS GOLF & RESORT — HISTORICAL INVOICE LEDGER"],
      [
        vi ? `Thời điểm xuất báo cáo: ${nowText}` : `Exported at: ${nowText}`,
        vi ? `Tổng số hóa đơn: ${ledgerList.length}` : `Total invoices: ${ledgerList.length}`,
      ],
      [],
    ];

    const headers = vi
      ? [
          "Mã hóa đơn",
          "Khách hàng",
          "Email",
          "Hạng mục",
          "Chi tiết dịch vụ",
          "Mã đặt chỗ",
          "Giá trước giảm",
          "Giảm giá (%)",
          "Tiền giảm",
          "Phí dịch vụ (%)",
          "Tiền phí DV",
          "VAT (%)",
          "Tiền VAT",
          "Tổng phải thu",
          "Đã thu",
          "Còn phải thu",
          "Tiền tệ",
          "Mã biên nhận",
          "Trạng thái",
          "Ngày phát hành",
        ]
      : [
          "Invoice Code",
          "Customer",
          "Email",
          "Category",
          "Service Detail",
          "Booking ID",
          "Gross Amount",
          "Discount (%)",
          "Discount Amount",
          "Service Charge (%)",
          "Service Charge Amount",
          "VAT (%)",
          "VAT Amount",
          "Total Payable",
          "Paid Amount",
          "Balance Due",
          "Currency",
          "Receipt References",
          "Payment Status",
          "Issued At",
        ];

    const totalsByCurrency = new Map();
    const dataRows = ledgerList.map((inv) => {
      const info = describeInvoice(inv);
      const cur = inv.currency || "USD";
      const bucket = totalsByCurrency.get(cur) || {
        gross: 0,
        discount: 0,
        serviceFee: 0,
        vat: 0,
        payable: 0,
        paid: 0,
        remaining: 0,
        count: 0,
      };
      bucket.gross += Number(inv.grossAmount || 0);
      bucket.discount += Number(inv.discountAmount || 0);
      bucket.serviceFee += Number(inv.serviceChargeAmount || 0);
      bucket.vat += Number(inv.taxAmount || 0);
      bucket.payable += Number(inv.amount || 0);
      bucket.paid += Number(inv.paidAmount || 0);
      bucket.remaining += Number(info.remaining || 0);
      bucket.count += 1;
      totalsByCurrency.set(cur, bucket);

      return [
        info.code,
        inv.customer,
        inv.customerEmail || "—",
        info.categoryLabel,
        info.serviceDetail,
        inv.bookingId,
        money(inv.grossAmount),
        inv.discountPercent,
        money(inv.discountAmount),
        inv.serviceChargePercent,
        money(inv.serviceChargeAmount),
        inv.taxPercent,
        money(inv.taxAmount),
        money(inv.amount),
        money(inv.paidAmount),
        info.remaining,
        cur,
        inv.receiptRefs || "—",
        info.paymentStatus,
        info.issuedFormatted,
      ];
    });

    const summaryRows = [[]];
    for (const [cur, sum] of totalsByCurrency.entries()) {
      summaryRows.push([
        vi ? `TỔNG CỘNG (${cur})` : `GRAND TOTAL (${cur})`,
        vi ? `${sum.count} hóa đơn` : `${sum.count} invoices`,
        "",
        "",
        "",
        "",
        money(sum.gross),
        "",
        money(sum.discount),
        "",
        money(sum.serviceFee),
        "",
        money(sum.vat),
        money(sum.payable),
        money(sum.paid),
        money(sum.remaining),
        cur,
        "",
        "",
        "",
      ]);
    }

    const allLines = [
      ...titleBanner.map((row) => row.map(csvCell).join(",")),
      headers.map(csvCell).join(","),
      ...dataRows.map((row) => row.map(csvCell).join(",")),
      ...summaryRows.map((row) => row.map(csvCell).join(",")),
    ];

    const todayStamp = new Date().toISOString().slice(0, 10);
    triggerDownload(
      `FranciT-TongHopHoaDon-${todayStamp}.csv`,
      "text/csv;charset=utf-8",
      `\uFEFF${allLines.join("\r\n")}`
    );
  };

  const selectedInfo = selected ? describeInvoice(selected) : null;

  return (
    <section className="flex flex-col justify-between border border-[#1B2B21]/10 bg-[#FBFAF6] p-5">
      <div>
        <h2 className="font-display text-2xl">
          {vi ? "In & xuất hóa đơn" : "Print & export invoice"}
        </h2>
        <p className="mt-1 text-xs text-[#777B73]">
          {vi
            ? "In phiếu Folio có đóng mộc khu nghỉ dưỡng, xuất biên lai .txt hoặc trích xuất sổ tổng hợp toàn bộ hóa đơn ra Excel / Google Sheets."
            : "Print official stamped Folio, download .txt receipt, or export the complete historical invoice ledger to Excel / Google Sheets."}
        </p>

        <label className="mt-4 block text-xs">
          {vi ? "Hóa đơn cần in phiếu hoặc xuất .txt" : "Invoice to print or export .txt"}
          <select
            value={effectiveId}
            onChange={(event) => onSelectId(event.target.value)}
            disabled={!invoices.length}
            className={inputClass}
          >
            {!invoices.length && (
              <option value="">
                {vi ? "Chưa có hóa đơn nào" : "No invoices available"}
              </option>
            )}
            {invoices.map((entry) => {
              const info = describeInvoice(entry);
              return (
                <option key={entry.id} value={entry.id}>
                  {info.code} · {entry.customer} · {info.serviceDetail} · {money(entry.amount)} {entry.currency} ({info.paymentStatus})
                </option>
              );
            })}
          </select>
        </label>

        {selected && selectedInfo && (
          <div className="mt-3 grid grid-cols-2 gap-2 border border-[#1B2B21]/10 bg-[#F3F0E8]/75 px-3.5 py-2.5 text-xs sm:grid-cols-4">
            <div className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wider text-[#777B73]">
                {vi ? "Khách hàng" : "Guest"}
              </span>
              <strong className="block truncate font-medium text-[#1B2B21]">{selected.customer}</strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#777B73]">
                {vi ? "Tổng thanh toán" : "Payable"}
              </span>
              <strong className="font-medium text-[#1B2B21]">
                {money(selected.amount)} {selected.currency}
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#777B73]">
                {vi ? "Đã thu / Còn lại" : "Paid / Due"}
              </span>
              <strong className="font-medium text-[#1B2B21]">
                {money(selected.paidAmount)} / {selectedInfo.remaining}
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#777B73]">
                {vi ? "Trạng thái" : "Status"}
              </span>
              <strong className="font-medium text-[#806637]">{selectedInfo.paymentStatus}</strong>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={!selected}
          onClick={handlePrint}
          className="inline-flex items-center gap-2 bg-[#1B2B21] px-4 py-3 text-xs uppercase tracking-widest text-white transition hover:bg-[#304735] disabled:opacity-50"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">print</span>
          {vi ? "In hóa đơn" : "Print invoice"}
        </button>

        <button
          type="button"
          disabled={!selected}
          onClick={handleExportTxt}
          className="inline-flex items-center gap-1.5 border border-[#1B2B21]/20 bg-white px-4 py-3 text-xs uppercase tracking-wider text-[#1B2B21] transition hover:border-[#A18456] disabled:opacity-50"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">description</span>
          {vi ? "Xuất .txt" : "Export .txt"}
        </button>

        <button
          type="button"
          disabled={!invoices.length || exportingAll}
          onClick={handleExportAllHistoricalExcel}
          className="inline-flex items-center gap-1.5 border border-[#A18456]/45 bg-[#F5F0E4] px-4 py-3 text-xs font-medium uppercase tracking-wider text-[#1B2B21] transition hover:border-[#1B2B21] hover:bg-[#EDE5D2] disabled:opacity-50"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#8C7041]">table_view</span>
          {exportingAll
            ? (vi ? "Đang xuất sổ…" : "Exporting…")
            : (vi ? "Xuất tổng hợp Excel / Sheets" : "Export full Excel / Sheets")}
        </button>
      </div>
    </section>
  );
}
