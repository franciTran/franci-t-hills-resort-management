import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminDataTable from "../admin/components/AdminDataTable";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

async function request(path, method = "GET", body) {
  const response = await fetch(path, { method, credentials: "same-origin", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function GuestRelationsSection({ kind }) {
  const { language } = useLanguage();
  const isVI = language === "vi";
  const tickets = kind === "support";
  const { items, status, reload } = useCatalog(`list/${tickets ? "support" : "inquiries"}`, "/api/admin/data");
  const [detail, setDetail] = useState(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const path = `/api/admin/relations/${tickets ? "support" : "inquiries"}`;
  const open = async (id) => {
    setMessage(""); setDetail(null);
    try { setDetail(await request(`${path}/${id}`)); }
    catch (error) { setMessage(error.message); }
  };
  const change = async (nextStatus) => {
    setBusy(true); setMessage("");
    try { await request(`${path}/${detail.id}`, "PATCH", { status: nextStatus }); await open(detail.id); reload(); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const send = async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const endpoint = tickets ? `${path}/${detail.id}/messages` : `${path}/${detail.id}/replies`;
      const result = await request(endpoint, "POST", { body: reply });
      setReply("");
      await open(detail.id);
      reload();
      if (result.emailWarning) {
        setMessage(isVI ? "Đã lưu phản hồi, nhưng chưa gửi được email (kiểm tra cấu hình SMTP)." : result.emailWarning);
      }
    }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const title = tickets ? (isVI ? "Hỗ trợ khách hàng" : "Support tickets") : (isVI ? "Yêu cầu liên hệ" : "Public inquiries");
  return <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
    <div className="flex items-end justify-between gap-4"><h2 className="font-display text-2xl">{title}</h2><span className="text-xs text-[#777B73]">{status === "ready" ? items.length : "—"}</span></div>
    {status === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]">{isVI ? "Không tải được dữ liệu." : "Could not load records."}</p>}
    {status === "ready" && !items.length && <p className="mt-4 text-sm text-[#777B73]">{isVI ? "Chưa có yêu cầu." : "No requests yet."}</p>}
    <div className="mt-4 divide-y divide-[#1B2B21]/10">{items.map((item) => <button key={item.id} type="button" onClick={() => open(item.id)} className="flex w-full flex-wrap items-center justify-between gap-3 py-4 text-left text-sm transition hover:text-[#806637]"><span>{tickets ? `#${item.id} · ${item.subject}` : `${item.firstName} ${item.lastName} · ${item.inquiryType}`}<small className="mt-1 block text-[#777B73]">{tickets ? `${item.guest} · ${item.category}` : item.email}</small></span><span className="text-xs uppercase tracking-wider">{item.status}</span></button>)}</div>
    {detail && <div className="mt-4 border border-[#A18456]/30 bg-[#F3F0E8]/55 p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-xl">{tickets ? `#${detail.id} · ${detail.subject}` : `${detail.firstName} ${detail.lastName}`}</h3><label className="text-xs">{isVI ? "Trạng thái" : "Status"}<select value={detail.status} disabled={busy} onChange={(event) => change(event.target.value)} className="ml-3 border border-[#1B2B21]/20 bg-white px-3 py-2">{(tickets ? [["open", "Open", "Đang mở"], ["resolved", "Resolved", "Đã xử lý"]] : [["new", "New", "Mới"], ["contacted", "Contacted", "Đã liên hệ"], ["closed", "Closed", "Đã đóng"]]).map(([value, en, vi]) => <option key={value} value={value}>{isVI ? vi : en}</option>)}</select></label></div>
      <p className="mt-2 text-xs text-[#777B73]">{detail.email} {detail.phone && `· ${detail.phone}`} {detail.inquiryType && `· ${detail.inquiryType}`} {detail.preferredDate && `· ${detail.preferredDate}`}</p>
      {tickets ? <><ol className="mt-5 space-y-3">{detail.messages.map((item) => <li key={item.id} className="border border-[#1B2B21]/10 bg-white p-4"><p className="text-xs font-medium">{item.author} · {new Date(item.createdAt).toLocaleString(isVI ? "vi-VN" : "en-US")}</p><p className="mt-2 whitespace-pre-wrap leading-6">{item.body}</p></li>)}</ol><form onSubmit={send} className="mt-5"><label className="block text-xs">{isVI ? "Trả lời khách" : "Reply to guest"}<textarea required maxLength="10000" rows="3" value={reply} onChange={(event) => setReply(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white p-3 text-sm" /></label><button disabled={busy || detail.status === "resolved"} className="mt-3 bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white disabled:opacity-50">{isVI ? "Gửi trả lời" : "Send reply"}</button>{detail.status === "resolved" && <p className="mt-2 text-xs text-[#777B73]">{isVI ? "Mở lại ticket để trả lời." : "Reopen the ticket to reply."}</p>}</form></> : <><p className="mt-4 whitespace-pre-wrap leading-6">{detail.message}</p>{Boolean(detail.replies?.length) && <ol className="mt-5 space-y-3">{detail.replies.map((item) => <li key={item.id} className="border border-[#1B2B21]/10 bg-white p-4"><p className="text-xs font-medium">{item.author} · {new Date(item.createdAt).toLocaleString(isVI ? "vi-VN" : "en-US")} · <span className="text-[#777B73]">{item.emailSent ? (isVI ? "Đã gửi email" : "Email sent") : (isVI ? "Chưa gửi email" : "Email not sent")}</span></p><p className="mt-2 whitespace-pre-wrap leading-6">{item.body}</p></li>)}</ol>}<form onSubmit={send} className="mt-5"><label className="block text-xs">{isVI ? "Phản hồi qua email tới khách" : "Reply to guest via email"}<textarea required maxLength="10000" rows="3" value={reply} onChange={(event) => setReply(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white p-3 text-sm" /></label><button disabled={busy} className="mt-3 bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white disabled:opacity-50">{isVI ? "Gửi phản hồi" : "Send reply"}</button><p className="mt-2 text-xs text-[#777B73]">{isVI ? "Hệ thống sẽ gửi email tới địa chỉ khách đã để lại và thông báo vào tài khoản nếu email đã đăng ký." : "Sends an email to the guest address and notifies their account if registered."}</p></form></>}
    </div>}
    {message && <p role="alert" className="mt-3 text-xs text-[#8A4038]">{message}</p>}
  </section>;
}

export default function AdminCustomers() {
  return <AdminLayout title="Guest Relations" subtitle="Customer accounts, inquiries and support requests from the database."><div className="space-y-6">
    <AdminDataTable resource="customers" title="Customers" columns={[["Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Membership", "membership"], ["Status", "status"]]} />
    <GuestRelationsSection kind="inquiries" />
    <GuestRelationsSection kind="support" />
  </div></AdminLayout>;
}
