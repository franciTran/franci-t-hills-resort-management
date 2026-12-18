import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminDataTable from "../admin/components/AdminDataTable";
import AdminInvoiceExport from "../admin/components/AdminInvoiceExport";
import { useLanguage } from "../context/LanguageContext";
import useCatalog from "../hooks/useCatalog";

export default function AdminFinance() {
  const vi = useLanguage().language === "vi";
  const [expense, setExpense] = useState({ department: "", description: "", amount: "", currency: "", incurredOn: "" });
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const reservations = useCatalog("reservations", "/api/admin/data");
  const invoices = useCatalog("list/invoices", "/api/admin/data");
  const [invoice, setInvoice] = useState({ booking: "", amount: "", currency: "", serviceChargePercent: "5", taxPercent: "8" });
  const [quoteNote, setQuoteNote] = useState("");
  const [quoteSupplies, setQuoteSupplies] = useState([]);
  const [payment, setPayment] = useState({ invoiceId: "", amount: "", reference: "" });
  const [exportInvoiceId, setExportInvoiceId] = useState("");
  const [billingMessage, setBillingMessage] = useState("");
  const change = (key) => (event) => setExpense({ ...expense, [key]: event.target.value });
  const selectInvoiceBooking = async (value) => {
    setInvoice((prev) => ({ ...prev, booking: value }));
    setQuoteNote("");
    setQuoteSupplies([]);
    if (!value) return;
    const [type, bookingId] = value.split(":");
    try {
      const response = await fetch(`/api/admin/billing/quote?type=${encodeURIComponent(type)}&bookingId=${encodeURIComponent(bookingId)}`, { credentials: "same-origin" });
      if (!response.ok) return;
      const quote = await response.json();
      if (quote.amount != null) {
        setInvoice((prev) => ({ ...prev, booking: value, amount: quote.amount, currency: quote.currency || prev.currency }));
        setQuoteNote(quote.breakdown || "");
        setQuoteSupplies(Array.isArray(quote.supplies) ? quote.supplies : []);
      }
    } catch { /* ignore quote errors */ }
  };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/operations/expenses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(expense) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save expense.");
      setExpense({ department: "", description: "", amount: "", currency: "", incurredOn: "" });
      setRevision((value) => value + 1);
      setMessage(vi ? "Đã ghi nhận chi phí chờ duyệt." : "Expense recorded as pending.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const input = "mt-1.5 w-full border border-[#1B2B21]/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A18456]";
  const submitBilling = (kind, body, reset) => async (event) => {
    event.preventDefault(); setBusy(true); setBillingMessage("");
    try {
      const response = await fetch(`/api/admin/billing/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save.");
      reset(); invoices.reload(); setRevision((value) => value + 1);
        setBillingMessage(kind === "payments" ? `${result.loyalty?.applied ? `${vi ? "Đã ghi nhận thanh toán; điểm cộng" : "Payment recorded; points earned"}: ${result.loyalty.pointsEarned}.` : (vi ? "Đã ghi nhận thanh toán. Chương trình tích điểm chưa cấu hình cho tiền tệ này." : "Payment recorded. No loyalty rule is configured for this currency.")}${result.visitReward?.qualifiedNext ? (vi ? " Lần đến này đã đạt mốc 500 USD; khách đủ điều kiện giảm 5% ở lần đến kế tiếp." : " This visit reached 500 USD; the guest qualifies for 5% off the next visit.") : ""}` : (vi ? `Đã xuất hóa đơn: giá dịch vụ ${result.grossAmount} ${result.currency}, giảm ${result.discountPercent}% (${result.discountAmount}), phí DV ${result.serviceChargePercent}% (${result.serviceChargeAmount}), VAT ${result.taxPercent}% (${result.taxAmount}), tổng thanh toán ${result.totalAmount} ${result.currency}.` : `Invoice issued: charge ${result.grossAmount} ${result.currency}, discount ${result.discountPercent}% (${result.discountAmount}), service fee ${result.serviceChargePercent}% (${result.serviceChargeAmount}), VAT ${result.taxPercent}% (${result.taxAmount}), payable ${result.totalAmount} ${result.currency}.`));
      if (kind === "payments" && body.invoiceId) setExportInvoiceId(String(body.invoiceId));
    } catch (error) { setBillingMessage(error.message); }
    finally { setBusy(false); }
  };
  const invoiced = new Set(invoices.items.map((entry) => `${entry.bookingType}:${entry.bookingId}`));
  const billableBookings = reservations.items.filter((entry) =>
    (entry.status === "confirmed" || (["stay", "golf", "academy"].includes(entry.type) && entry.status === "completed"))
    && !invoiced.has(`${entry.type}:${entry.id}`)
  );
  const unpaidInvoices = invoices.items.filter((entry) => entry.status === "issued" && Number(entry.amount) > Number(entry.paidAmount));
  const selectUnpaidInvoice = (invoiceId) => {
    if (!invoiceId) {
      setPayment({ invoiceId: "", amount: "", reference: "" });
      return;
    }
    const target = unpaidInvoices.find((entry) => String(entry.id) === String(invoiceId));
    if (!target) {
      setPayment({ invoiceId, amount: "", reference: "" });
      return;
    }
    const remaining = Math.max(0, (Math.round(Number(target.amount) * 100) - Math.round(Number(target.paidAmount) * 100)) / 100).toFixed(2);
    const stamp = new Date().toISOString().slice(11, 19).replaceAll(":", "");
    setPayment({ invoiceId, amount: remaining, reference: `REC-${target.id}-${stamp}` });
  };
  return <AdminLayout title="Finance" subtitle="Invoices, payments and expenses saved in the database.">
    <div className="space-y-6">
      <p className="border border-[#A18456]/30 bg-[#EAE5D9] p-5 text-xs text-[#555B54]">{vi ? "Đặt chỗ đã xác nhận, lưu trú đã trả phòng và lượt Golf đã hoàn tất có thể xuất hóa đơn. Hệ thống tự gợi ý giá dịch vụ từ bảng giá, cộng Phí dịch vụ (5%) và Thuế VAT (8%) sau ưu đãi. Khi tổng tiền đã trả của một lần đến đạt 500 USD, lần đến kế tiếp được giảm 5% một lần; điểm và hạng thành viên tự động cập nhật khi ghi thanh toán." : "Confirmed bookings, completed stays and completed Golf rounds can be invoiced. Charges auto-quote from catalog rates, with Service Charge (5%) and VAT (8%) applied after discounts. Visits reaching 500 USD earn 5% off the next visit; loyalty points and tiers update upon payment."}</p>
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={submitBilling("invoices", { type: invoice.booking.split(":")[0], bookingId: Number(invoice.booking.split(":")[1]), amount: invoice.amount, currency: invoice.currency.toUpperCase(), serviceChargePercent: invoice.serviceChargePercent, taxPercent: invoice.taxPercent }, () => { setInvoice({ booking: "", amount: "", currency: "", serviceChargePercent: "5", taxPercent: "8" }); setQuoteNote(""); setQuoteSupplies([]); })} className="flex flex-col justify-between border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><div><h2 className="font-display text-2xl">{vi ? "Phát hành hóa đơn" : "Issue invoice"}</h2><label className="mt-4 block text-xs">{vi ? "Đặt chỗ có thể xuất hóa đơn" : "Billable booking"}<select required value={invoice.booking} onChange={(event) => selectInvoiceBooking(event.target.value)} className={input}><option value="">{vi ? "Chọn đặt chỗ" : "Select booking"}</option>{billableBookings.map((entry) => <option key={`${entry.type}:${entry.id}`} value={`${entry.type}:${entry.id}`}>{entry.type} #{entry.id} · {entry.guest} · {entry.service} · {entry.status === "completed" ? (entry.type === "golf" ? (vi ? "Hoàn tất" : "Completed") : (vi ? "Đã trả phòng" : "Checked out")) : (vi ? "Đã xác nhận" : "Confirmed")}</option>)}</select></label>{quoteNote && <p className="mt-2 text-[11px] text-[#806637]">{vi ? "Gợi ý giá:" : "Auto-quote:"} {quoteNote}</p>}{quoteSupplies.length > 0 && <p className="mt-2 border border-[#A18456]/30 bg-[#F3F0E8] px-3 py-2 text-[11px] text-[#555B54]">{vi ? "Vật phẩm đã xuất kho khi xác nhận:" : "Supplies issued from inventory on confirmation:"} {quoteSupplies.join(", ")}. {vi ? "Kho chưa có giá bán cho các vật phẩm này, nên gợi ý giá chưa cộng tiền vật phẩm." : "Inventory has no selling prices for these items, so the quote excludes their price."}</p>}<div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs">{vi ? "Giá dịch vụ trước thuế" : "Service charge"}<input required type="number" min="0.01" step="0.01" value={invoice.amount} onChange={(event) => setInvoice({ ...invoice, amount: event.target.value })} className={input} /></label><label className="text-xs">{vi ? "Tiền tệ" : "Currency"}<input required maxLength={3} value={invoice.currency} onChange={(event) => setInvoice({ ...invoice, currency: event.target.value })} className={input} /></label><label className="text-xs">{vi ? "Phí dịch vụ (%)" : "Service charge (%)"}<input required type="number" min="0" max="25" step="0.01" value={invoice.serviceChargePercent} onChange={(event) => setInvoice({ ...invoice, serviceChargePercent: event.target.value })} className={input} /></label><label className="text-xs">{vi ? "Thuế VAT (%)" : "VAT (%)"}<input required type="number" min="0" max="25" step="0.01" value={invoice.taxPercent} onChange={(event) => setInvoice({ ...invoice, taxPercent: event.target.value })} className={input} /></label></div>{Number(invoice.amount) > 0 && (() => { const base = Number(invoice.amount); const svc = Math.round(base * Number(invoice.serviceChargePercent || 0)) / 100; const vat = Math.round((base + svc) * Number(invoice.taxPercent || 0)) / 100; const est = (base + svc + vat).toFixed(2); return <p className="mt-3 border border-[#1B2B21]/10 bg-[#F3F0E8]/70 px-3 py-2 text-xs text-[#1B2B21]">{vi ? "Tổng dự kiến (gồm phí DV & VAT, trước giảm giá):" : "Estimated total (incl. service fee & VAT, before discount):"} <strong>{est} {invoice.currency.toUpperCase()}</strong></p>; })()}</div><button disabled={busy || !billableBookings.length} className="mt-4 self-start bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white disabled:opacity-50">{vi ? "Xuất hóa đơn" : "Issue invoice"}</button></form>
        <form onSubmit={submitBilling("payments", { invoiceId: Number(payment.invoiceId), amount: payment.amount, reference: payment.reference }, () => setPayment({ invoiceId: "", amount: "", reference: "" }))} className="flex flex-col justify-between border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><div><h2 className="font-display text-2xl">{vi ? "Ghi nhận thanh toán" : "Record payment"}</h2><p className="mt-1 text-xs text-[#777B73]">{vi ? "Chọn hóa đơn chưa tất toán để hệ thống tự điền số dư còn lại và mã biên nhận." : "Select an unpaid invoice to auto-fill remaining balance and receipt reference."}</p><label className="mt-4 block text-xs">{vi ? "Hóa đơn còn phải thu" : "Unpaid invoice"}<select required value={payment.invoiceId} onChange={(event) => selectUnpaidInvoice(event.target.value)} className={input}><option value="">{vi ? "Chọn hóa đơn" : "Select invoice"}</option>{unpaidInvoices.map((entry) => <option key={entry.id} value={entry.id}>#{entry.id} · {entry.customer} · {Number(entry.amount) - Number(entry.paidAmount)} {entry.currency} {vi ? "còn lại" : "remaining"}</option>)}</select></label><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs">{vi ? "Số tiền đã nhận" : "Amount received"}<input required type="number" min="0.01" step="0.01" value={payment.amount} onChange={(event) => setPayment({ ...payment, amount: event.target.value })} className={input} /></label><label className="text-xs">{vi ? "Mã biên nhận / tham chiếu" : "Verified receipt reference"}<input required maxLength={150} value={payment.reference} onChange={(event) => setPayment({ ...payment, reference: event.target.value })} className={input} /></label></div></div><button disabled={busy || !unpaidInvoices.length} className="mt-4 self-start bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white disabled:opacity-50">{vi ? "Ghi thanh toán" : "Record payment"}</button></form>
        <form onSubmit={submit} className="flex flex-col justify-between border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><div><h2 className="font-display text-2xl">{vi ? "Ghi nhận chi phí" : "Record expense"}</h2><p className="mt-1 text-xs text-[#777B73]">{vi ? "Chi phí mới ở trạng thái chờ duyệt. Số tiền và tiền tệ do người quản lý nhập." : "New expenses are pending. The manager enters the amount and currency."}</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{[["department", vi ? "Bộ phận" : "Department", "text"], ["description", vi ? "Nội dung" : "Description", "text"], ["amount", vi ? "Số tiền" : "Amount", "number"], ["currency", vi ? "Tiền tệ (VD: VND)" : "Currency (e.g. USD)", "text"], ["incurredOn", vi ? "Ngày phát sinh" : "Incurred on", "date"]].map(([key, label, type]) => <label key={key} className={`text-xs text-[#555B54] ${key === "description" ? "sm:col-span-2" : ""}`}>{label}<input className={input} type={type} required value={expense[key]} onChange={change(key)} maxLength={key === "description" ? 255 : key === "currency" ? 3 : 80} min={type === "number" ? "0" : undefined} step={type === "number" ? "0.01" : undefined} /></label>)}</div>{message && <p role="status" className="mt-3 text-sm text-[#6B5636]">{message}</p>}</div><button disabled={busy} className="mt-4 self-start bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white transition hover:bg-[#324438] disabled:opacity-50">{vi ? "Lưu chi phí" : "Save expense"}</button></form>
        <AdminInvoiceExport invoices={invoices.items} reservations={reservations.items} selectedId={exportInvoiceId} onSelectId={setExportInvoiceId} vi={vi} inputClass={input} />
      </div>
      {billingMessage && <p role="status" className="border border-[#A18456]/30 bg-[#FBFAF6] p-4 text-sm">{billingMessage}</p>}
      <p className="text-xs text-[#555B54]">{vi ? "Mỗi đặt chỗ chỉ phát hành một hóa đơn. Nếu không thấy lịch vừa hoàn tất trong danh sách trên, hãy đối chiếu loại và mã đặt chỗ trong bảng Hóa đơn phía dưới; hóa đơn đã phát hành vẫn được lưu dù chưa ghi nhận thanh toán." : "Each booking can have one invoice. If a completed booking is missing from the selector, check its type and booking ID in the invoice table below. Issued invoices remain saved even before payment."}</p>
      <AdminDataTable key={`invoices-${revision}`} resource="invoices" title="Invoices" actionLabel={vi ? "In phiếu" : "Print"} rowAction={(row) => Number(row.paidAmount) > 0 ? <button type="button" onClick={() => { setExportInvoiceId(String(row.id)); document.getElementById("invoice-export-panel")?.scrollIntoView({ behavior: "smooth", block: "center" }); }} className="inline-flex items-center gap-1 whitespace-nowrap border border-[#1B2B21]/20 bg-white px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-[#1B2B21] transition hover:border-[#A18456]"><span aria-hidden="true" className="material-symbols-outlined text-[14px]">print</span>{vi ? "In lại" : "Reprint"}</button> : <span className="text-[10px] text-[#9A9E96]">{vi ? "Chưa thu" : "Unpaid"}</span>} columns={[["ID","id"],["Customer","customer"],["Booking type","bookingType"],["Booking ID","bookingId"],["Before discount","grossAmount"],["Discount","discountAmount"],["Service fee","serviceChargeAmount"],["VAT","taxAmount"],["Payable","amount"],["Currency","currency"],["Status","status"],["Issued","issuedAt"]]} />
      <AdminDataTable key={`payments-${revision}`} resource="payments" title="Payments" columns={[["ID","id"],["Invoice","invoiceId"],["Amount","amount"],["Currency","currency"],["Status","status"],["Paid","paidAt"]]} />
      <AdminDataTable key={revision} resource="expenses" title="Expenses" columns={[["Department","department"],["Description","description"],["Amount","amount"],["Currency","currency"],["Status","status"],["Date","incurredOn"]]} />
    </div>
  </AdminLayout>;
}
