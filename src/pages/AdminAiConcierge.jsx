import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import { useLanguage } from "../context/LanguageContext";

async function api(path, options) {
  const response = await fetch(`/api/admin/ai${path}`, { credentials: "same-origin", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Không thể kết nối.");
  return data;
}

const statusLabels = { open: "Đang mở", needs_staff: "Cần nhân viên", resolved: "Đã kết thúc", draft: "Bản nháp", approved: "Đã duyệt", archived: "Đã lưu trữ" };

export default function AdminAiConcierge() {
  const { language } = useLanguage();
  const vi = language === "vi";
  const [tab, setTab] = useState("conversations");
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [knowledge, setKnowledge] = useState([]);
  const [reply, setReply] = useState("");
  const [form, setForm] = useState({ title: "", body: "", sourceLabel: "", language: "vi" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = async () => {
    try {
      const [chats, notes] = await Promise.all([api("/conversations"), api("/knowledge")]);
      setConversations(chats); setKnowledge(notes); setError("");
    } catch (cause) { setError(cause.message); }
  };

  useEffect(() => { void refresh(); const timer = window.setInterval(refresh, 15000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    if (!selected) return undefined;
    let active = true;
    const load = async () => { try { const data = await api(`/conversations/${selected}`); if (active) setDetail(data); } catch (cause) { if (active) setError(cause.message); } };
    void load();
    const timer = window.setInterval(load, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selected]);

  const action = async (callback) => {
    setBusy(true); setError("");
    try { await callback(); await refresh(); if (selected) setDetail(await api(`/conversations/${selected}`)); }
    catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  };

  const sendReply = (event) => {
    event.preventDefault();
    if (!selected || !reply.trim()) return;
    void action(async () => { await api(`/conversations/${selected}/reply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: reply.trim() }) }); setReply(""); });
  };

  const addKnowledge = (event) => {
    event.preventDefault();
    void action(async () => { await api("/knowledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); setForm({ title: "", body: "", sourceLabel: "", language: "vi" }); });
  };

  const button = "border border-[#1B2B21]/20 bg-white px-3 py-2 text-[11px] font-medium uppercase tracking-[0.1em] text-[#1B2B21] hover:border-[#A18456] disabled:opacity-50";
  const input = "w-full border border-[#1B2B21]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#A18456]";

  return <AdminLayout title={vi ? "Hội thoại AI" : "AI Conversations"} subtitle={vi ? "Xem tin nhắn khách, phản hồi và duyệt tri thức resort." : "Review guest chats, reply and approve resort knowledge."}>
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2"><button type="button" className={`${button} ${tab === "conversations" ? "!bg-[#1B2B21] !text-white" : ""}`} onClick={() => setTab("conversations")}>{vi ? "Hội thoại" : "Conversations"}</button><button type="button" className={`${button} ${tab === "knowledge" ? "!bg-[#1B2B21] !text-white" : ""}`} onClick={() => setTab("knowledge")}>{vi ? "Tri thức đã duyệt" : "Knowledge"}</button></div>
      {error && <p role="alert" className="border border-[#A43D32]/30 bg-white p-3 text-sm text-[#A43D32]">{error}</p>}
      {tab === "conversations" ? <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.5fr)]">
        <section className="min-w-0 overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6]"><h2 className="border-b border-[#1B2B21]/10 p-4 font-display text-xl">{vi ? "Danh sách hội thoại" : "Conversations"}</h2><div className="max-h-[420px] overflow-y-auto md:max-h-[650px]">{conversations.length ? conversations.map((chat) => <button type="button" key={chat.id} onClick={() => setSelected(chat.id)} className={`block w-full min-w-0 border-b border-[#1B2B21]/10 p-4 text-left hover:bg-[#F3F0E8] ${selected === chat.id ? "bg-[#E8E5DB]" : ""}`}><div className="flex min-w-0 justify-between gap-2"><strong className="truncate text-sm">{chat.customerName || chat.guestName || (vi ? "Khách chưa đăng nhập" : "Guest")}</strong><span className="shrink-0 text-[10px] text-[#9A7946]">{statusLabels[chat.status]}</span></div>{chat.guestPhone && <p className="mt-1 text-xs font-medium text-[#284A34]">{chat.guestPhone} · {vi ? "Cần gọi lại" : "Callback"}</p>}<p className="mt-1 truncate text-xs text-[#777B73]">{chat.lastMessage || "—"}</p><p className="mt-1 text-[10px] text-[#777B73]">#{chat.id} · {new Date(chat.updatedAt).toLocaleString(vi ? "vi-VN" : "en-GB")}</p></button>) : <p className="p-5 text-sm text-[#777B73]">{vi ? "Chưa có hội thoại." : "No conversations yet."}</p>}</div></section>
        <section className="min-h-[320px] min-w-0 overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6] md:min-h-[400px]">{detail ? <><div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1B2B21]/10 p-4"><div><h2 className="font-display text-xl">{vi ? "Hội thoại" : "Conversation"} #{detail.conversation.id}</h2><p className="text-xs text-[#777B73]">{statusLabels[detail.conversation.status]}</p></div><div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{detail.conversation.customerId && <Link to={`/admin/reservations?customerId=${detail.conversation.customerId}&conversationId=${detail.conversation.id}`} className={button}>{vi ? "Đặt chỗ cho khách" : "Book for guest"}</Link>}<select value={detail.conversation.status} onChange={(event) => void action(() => api(`/conversations/${selected}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: event.target.value }) }))} className={input + " w-full sm:!w-auto"} aria-label={vi ? "Trạng thái hội thoại" : "Conversation status"}><option value="open">Đang mở</option><option value="needs_staff">Cần nhân viên</option><option value="resolved">Đã kết thúc</option></select></div></div>{detail.conversation.guestPhone && <div className="border-b border-[#1B2B21]/10 bg-[#EEF3EA] px-4 py-3 text-sm"><p className="font-semibold text-[#1B2B21]">{vi ? "Khách chưa đăng nhập · cần gọi lại" : "Guest callback"}</p><p className="mt-1">{detail.conversation.guestName} · <a className="font-semibold underline underline-offset-2" href={`tel:${detail.conversation.guestPhone}`}>{detail.conversation.guestPhone}</a></p><p className="mt-1 text-xs text-[#596258]">{vi ? "Nhân viên gọi xác minh nhu cầu trước khi tạo đặt chỗ. Chưa có booking được tạo từ Fini." : "Call to verify the request before creating a booking. Fini has not created one."}</p></div>}<div className="max-h-[460px] space-y-3 overflow-y-auto p-4">{detail.messages.map((message) => <div key={message.id} className={`max-w-[88%] break-words whitespace-pre-wrap rounded-2xl p-3 text-sm ${message.sender === "customer" ? "ml-auto bg-[#1B2B21] text-white" : "border border-[#1B2B21]/10 bg-white"}`}><p className={`mb-1 text-[10px] uppercase tracking-wider ${message.sender === "customer" ? "text-[#D5C9AB]" : "text-[#9A7946]"}`}>{message.sender === "customer" ? (vi ? "Khách" : "Guest") : message.sender === "admin" ? (vi ? "Nhân viên resort" : "Resort team") : "Fini · AI"}</p>{message.content}</div>)}</div><form onSubmit={sendReply} className="flex flex-wrap gap-2 border-t border-[#1B2B21]/10 p-4"><input value={reply} onChange={(event) => setReply(event.target.value)} maxLength={3000} className={input + " min-w-0 flex-1 sm:min-w-[180px]"} aria-label={vi ? "Phản hồi cho khách" : "Reply to guest"} placeholder={vi ? "Nhập phản hồi cho khách…" : "Reply to guest…"} /><button className={button} disabled={busy || !reply.trim()}>{vi ? "Gửi" : "Send"}</button></form></> : <p className="p-5 text-sm text-[#777B73]">{vi ? "Chọn một hội thoại để xem." : "Select a conversation."}</p>}</section>
      </div> : <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><section className="min-w-0 overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><h2 className="font-display text-xl">{vi ? "Thêm nội dung tri thức" : "Add knowledge"}</h2><p className="mb-4 mt-1 text-xs text-[#777B73]">{vi ? "Nội dung mới là bản nháp; chỉ khi duyệt AI mới được dùng." : "New entries remain drafts until approved."}</p><form onSubmit={addKnowledge} className="space-y-3"><label className="block text-xs">{vi ? "Tiêu đề" : "Title"}<input required maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={input} /></label><label className="block text-xs">{vi ? "Nguồn đã xác minh" : "Verified source"}<input maxLength={255} value={form.sourceLabel} onChange={(event) => setForm({ ...form, sourceLabel: event.target.value })} className={input} /></label><label className="block text-xs">{vi ? "Ngôn ngữ" : "Language"}<select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })} className={input}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><label className="block text-xs">{vi ? "Nội dung" : "Content"}<textarea required rows={7} maxLength={10000} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} className={input} /></label><button className={button} disabled={busy}>{vi ? "Lưu bản nháp" : "Save draft"}</button></form></section><section className="min-w-0 overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6]"><h2 className="border-b border-[#1B2B21]/10 p-5 font-display text-xl">{vi ? "Nguồn tri thức" : "Knowledge sources"}</h2><div className="max-h-[650px] overflow-y-auto">{knowledge.length ? knowledge.map((item) => <article key={item.id} className="border-b border-[#1B2B21]/10 p-5"><div className="flex min-w-0 justify-between gap-2"><h3 className="min-w-0 break-words font-display text-lg">{item.title}</h3><span className="shrink-0 text-[10px] uppercase text-[#9A7946]">{statusLabels[item.status]}</span></div><p className="mt-1 text-xs text-[#777B73]">{item.sourceLabel || (vi ? "Chưa ghi nguồn" : "No source noted")} · {item.language.toUpperCase()}</p><p className="mt-2 break-words whitespace-pre-wrap text-sm">{item.body}</p><div className="mt-3 flex flex-wrap gap-2">{item.status !== "approved" && <button className={button} disabled={busy} onClick={() => void action(() => api(`/knowledge/${item.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "approved" }) }))}>{vi ? "Duyệt" : "Approve"}</button>}{item.status !== "archived" && <button className={button} disabled={busy} onClick={() => void action(() => api(`/knowledge/${item.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "archived" }) }))}>{vi ? "Lưu trữ" : "Archive"}</button>}</div></article>) : <p className="p-5 text-sm text-[#777B73]">{vi ? "Chưa có nội dung tri thức." : "No knowledge entries yet."}</p>}</div></section></div>}
    </div>
  </AdminLayout>;
}
