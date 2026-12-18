import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useLanguage } from "../context/LanguageContext";

async function api(path, options) {
  const response = await fetch(`/api/ai${path}`, { credentials: "same-origin", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Không thể kết nối hệ thống.");
  return data;
}

const getBubbleSize = (width) => (width < 768 ? 56 : 82);
const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
function dailyGreeting(language) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type)?.value;
  const hour = Number(part("hour"));
  const period = hour < 11 ? "morning" : hour < 14 ? "noon" : hour < 18 ? "afternoon" : "evening";
  const text = language === "vi" ? {
    morning: "Chào buổi sáng! Fini chúc quý khách một ngày thật tươi vui và nhiều trải nghiệm đáng nhớ tại Franci.T Hills. Hôm nay Fini có thể giúp gì cho quý khách?",
    noon: "Chào buổi trưa! Fini chúc quý khách một buổi trưa thư thái và ngon miệng. Fini có thể giúp gì cho quý khách?",
    afternoon: "Chào buổi chiều! Fini chúc quý khách một buổi chiều thật dễ chịu tại resort. Quý khách cần Fini hỗ trợ điều gì?",
    evening: "Chào buổi tối! Fini chúc quý khách một buổi tối ấm áp và thư giãn. Fini có thể giúp gì cho quý khách?",
  } : {
    morning: "Good morning! Fini wishes you a lovely day and memorable moments at Franci.T Hills. How can I help you today?",
    noon: "Good afternoon! Fini wishes you a relaxing lunch. How can I help you?",
    afternoon: "Good afternoon! Fini wishes you a pleasant afternoon at the resort. How can I help?",
    evening: "Good evening! Fini wishes you a peaceful and relaxing evening. How can I help?",
  };
  return { date: `${part("year")}-${part("month")}-${part("day")}`, text: text[period] };
}

function startingPosition() {
  const size = getBubbleSize(window.innerWidth);
  const bottomOffset = window.innerWidth < 768 ? 76 : 92;
  const fallback = { x: window.innerWidth - size - 16, y: window.innerHeight - size - bottomOffset };
  try {
    const saved = JSON.parse(window.localStorage.getItem("francit-ai-bubble-position") || "null");
    if (!Number.isFinite(saved?.x) || !Number.isFinite(saved?.y)) return fallback;
    return { x: clamp(saved.x, 12, window.innerWidth - size - 12), y: clamp(saved.y, 12, window.innerHeight - size - 12) };
  } catch { return fallback; }
}

export default function AiConcierge() {
  const { pathname } = useLocation();
  const { customer } = useCustomerAuth();
  const { language } = useLanguage();
  const vi = language === "vi";
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [contactRequired, setContactRequired] = useState(false);
  const [contactCaptured, setContactCaptured] = useState(false);
  const [guestContact, setGuestContact] = useState({ name: "", phone: "", consent: false });
  const [greeting, setGreeting] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(startingPosition);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    visualHeight: window.visualViewport?.height || window.innerHeight,
    offsetTop: window.visualViewport?.offsetTop || 0,
  }));
  const listRef = useRef(null);
  const dragRef = useRef(null);
  const hidden = pathname.startsWith("/admin") || pathname.startsWith("/staff/") || pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname === "/reset-password";

  useEffect(() => {
    if (!open || hidden) return undefined;
    let active = true;
    const refresh = async () => {
      try {
        const data = await api("/conversation");
        if (active) { setConversation(data.conversation); setMessages(data.messages); setAiAvailable(data.aiAvailable); setContactRequired(data.contactRequired); setContactCaptured(data.contactCaptured); setLoaded(true); setError(""); }
      } catch (cause) { if (active) { setLoaded(true); setError(cause.message); } }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [open, hidden, customer?.id]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [open, messages.length, busy]);

  const bubbleSize = getBubbleSize(viewport.width);
  useEffect(() => {
    const syncViewport = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        visualHeight: window.visualViewport?.height || window.innerHeight,
        offsetTop: window.visualViewport?.offsetTop || 0,
      });
    };
    const handleWindowResize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const nextSize = getBubbleSize(nextWidth);
      syncViewport();
      setPosition((current) => ({
        x: clamp(current.x, 12, nextWidth - nextSize - 12),
        y: clamp(current.y, 12, nextHeight - nextSize - 12),
      }));
    };
    window.addEventListener("resize", handleWindowResize);
    window.visualViewport?.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("scroll", syncViewport);
    return () => {
      window.removeEventListener("resize", handleWindowResize);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("scroll", syncViewport);
    };
  }, []);

  if (hidden) return null;

  const toggleChat = () => {
    if (!open) {
      const key = `francit-fini-greeting:${customer?.id || "guest"}`;
      const today = dailyGreeting(language);
      try {
        if (window.localStorage.getItem(key) === today.date) setGreeting(null);
        else { window.localStorage.setItem(key, today.date); setGreeting(today.text); }
      } catch { setGreeting(today.text); }
    }
    setOpen(!open);
  };

  const send = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    const tempId = `pending-${Date.now()}`;
    const startedAt = Date.now();
    setDraft("");
    setMessages((current) => [...current, { id: tempId, sender: "customer", content, pending: true }]);
    setBusy(true); setError("");
    try {
      const result = await api("/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content, conversationId: conversation?.id, language }) });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 550) {
        await new Promise((resolve) => window.setTimeout(resolve, 550 - elapsed));
      }
      setConversation(result.conversation);
      setMessages((current) => [...current.filter((item) => item.id !== tempId), ...result.messages]);
      setContactRequired(result.contactRequired);
      setContactCaptured(result.contactCaptured);
    } catch (cause) {
      setMessages((current) => current.filter((item) => item.id !== tempId));
      setDraft(content);
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  };

  const submitContact = async (event) => {
    event.preventDefault();
    if (!conversation?.id || busy || !guestContact.consent) return;
    setBusy(true); setError("");
    try {
      const result = await api("/guest-contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: conversation.id, ...guestContact }) });
      setConversation(result.conversation);
      setMessages((current) => [...current, result.message]);
      setContactRequired(false);
      setContactCaptured(true);
      setGuestContact({ name: "", phone: "", consent: false });
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  };

  const handoff = async () => {
    if (!conversation?.id || busy) return;
    setBusy(true); setError("");
    try {
      await api("/handoff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: conversation.id }) });
      setConversation((current) => ({ ...current, status: "needs_staff" }));
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  };

  const startNew = async () => {
    setBusy(true); setError("");
    try {
      const result = await api("/conversation", { method: "POST" });
      setConversation(result.conversation);
      setMessages([]);
      setContactRequired(false); setContactCaptured(false);
      setGuestContact({ name: "", phone: "", consent: false });
      setDraft("");
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  };

  const pointerDown = (event) => {
    if (event.button !== 0) return;
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: position, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved) setPosition({ x: clamp(drag.origin.x + dx, 12, viewport.width - bubbleSize - 12), y: clamp(drag.origin.y + dy, 12, viewport.height - bubbleSize - 12) });
  };

  const pointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (drag.moved) {
      const next = { x: clamp(drag.origin.x + event.clientX - drag.x, 12, viewport.width - bubbleSize - 12), y: clamp(drag.origin.y + event.clientY - drag.y, 12, viewport.height - bubbleSize - 12) };
      setPosition(next);
      window.localStorage.setItem("francit-ai-bubble-position", JSON.stringify(next));
    } else toggleChat();
  };

  const isMobile = viewport.width < 768;
  const panelWidth = isMobile ? viewport.width - 24 : Math.min(420, viewport.width - 24);
  const panelHeight = isMobile
    ? Math.min(540, Math.max(240, viewport.visualHeight - 24))
    : Math.min(620, Math.max(280, viewport.height - 104));
  const panelX = isMobile
    ? 12
    : clamp(position.x > viewport.width / 2 ? position.x + bubbleSize - panelWidth : position.x, 12, viewport.width - panelWidth - 12);
  const panelY = isMobile
    ? viewport.offsetTop + Math.max(12, viewport.visualHeight - panelHeight - 12)
    : clamp(position.y > viewport.height / 2 ? position.y - panelHeight - 14 : position.y + bubbleSize + 14, 12, viewport.height - panelHeight - 12);
  const suggestions = vi
    ? ["Khám phá các hạng phòng", "Sân Golf có gì nổi bật?", "Xem lịch đặt chỗ của tôi"]
    : ["Explore room types", "Tell me about the golf courses", "Show my reservations"];

  return <>
    {open && <section aria-label={vi ? "Trợ lý resort" : "Resort concierge"} style={{ left: panelX, top: panelY, width: panelWidth, height: panelHeight }} className="ai-concierge-panel fixed z-[46] flex flex-col overflow-hidden rounded-[28px] border border-[#D8CDAE]/70 bg-[#F9F7F1] shadow-[0_24px_70px_rgba(12,30,21,0.28),0_4px_16px_rgba(12,30,21,0.1)] md:z-[91]">
      <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-[linear-gradient(120deg,#102218_0%,#1C3527_62%,#304A35_100%)] px-5 py-4 text-[#F8F6F0]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-16 h-40 w-40 rounded-full border border-[#D6BD81]/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-3 -top-10 h-28 w-28 rounded-full border border-[#D6BD81]/15" />
        <img src="/brand/francit-ai-fox.png" alt="" className="relative h-12 w-12 shrink-0 rounded-full border border-[#D5BB7B]/60 bg-[#102017] object-cover shadow-[0_3px_12px_rgba(0,0,0,0.2)]" />
        <div className="relative min-w-0 flex-1"><h2 className="font-display text-[21px] leading-tight">{vi ? "Cáo Fini" : "Fini the Fox"}</h2><p className="mt-0.5 flex items-center gap-1.5 text-[11px] tracking-[0.02em] text-[#E4DECB]"><span className={`h-1.5 w-1.5 rounded-full ${busy ? "animate-pulse bg-[#E8D59B]" : loaded && aiAvailable ? "bg-[#A7D5A7]" : "bg-[#D6BD81]"}`} />{busy ? (vi ? "Cáo Fini đang soạn tin…" : "Fini is composing…") : !loaded ? (vi ? "Đang kết nối…" : "Connecting…") : aiAvailable ? (vi ? "Trợ lý AI · Franci.T Hills" : "AI concierge · Franci.T Hills") : (vi ? "Đội ngũ resort sẽ hỗ trợ" : "Resort team is available")}</p></div>
        <button type="button" onClick={() => setOpen(false)} aria-label={vi ? "Đóng hội thoại" : "Close chat"} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-[#F8F6F0] transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6BD81]"><span className="material-symbols-outlined text-[19px]">close</span></button>
      </header>
      <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(circle_at_85%_10%,rgba(221,211,183,0.28),transparent_45%)] px-4 py-5 text-sm leading-[1.55] sm:px-5" aria-live="polite">
        {greeting && <div className="ai-concierge-enter flex items-end gap-2.5"><img src="/brand/francit-ai-fox.png" alt="" className="mb-0.5 h-7 w-7 shrink-0 rounded-full border border-[#CDB680]/75 bg-[#102017] object-cover" /><div className="max-w-[83%] rounded-[19px] rounded-bl-[5px] border border-[#E3DED2] bg-white px-4 py-3 text-[#26382B] shadow-[0_3px_13px_rgba(26,44,30,0.06)]"><p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E7D45]">{vi ? "Cáo Fini · Lời chào hôm nay" : "Fini · Today's greeting"}</p>{greeting}</div></div>}
        {messages.length === 0 && <div className="ai-concierge-enter space-y-4">
          <div className="rounded-[22px] border border-[#D9D3C3]/75 bg-white/90 p-5 shadow-[0_8px_25px_rgba(26,44,30,0.05)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A7864F]">FRANCI.T HILLS · CONCIERGE</p>
            <h3 className="mt-3 font-display text-[27px] leading-[1.15] text-[#1B2B21]">{vi ? "Một kỳ nghỉ đáng nhớ bắt đầu từ đây." : "Your stay starts here."}</h3>
            <p className="mt-3 text-[13px] leading-relaxed text-[#5F6B60]">{vi ? "Fini có thể giúp bạn tìm hiểu phòng nghỉ, sân Golf, Spa và lịch đặt của mình." : "Fini can help with rooms, Golf, Spa and your reservations."}</p>
          </div>
          <div className="space-y-2 px-0.5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A8B6E]">{vi ? "Bắt đầu với một câu hỏi" : "Start with a question"}</p>
            {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setDraft(suggestion)} className="flex w-full items-center justify-between gap-3 rounded-[15px] border border-[#DCD8CB] bg-white/80 px-4 py-3 text-left text-[13px] text-[#263C2C] shadow-[0_2px_10px_rgba(26,44,30,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BBA775] hover:bg-white hover:shadow-[0_7px_18px_rgba(26,44,30,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B49A62]"><span>{suggestion}</span><span className="material-symbols-outlined text-[17px] text-[#B19765]">arrow_outward</span></button>)}
          </div>
        </div>}
        {messages.map((message) => <div key={message.id} className={`${message.sender === "customer" ? "ai-concierge-send justify-end" : "ai-concierge-reply justify-start"} flex items-end gap-2.5`}>
          {message.sender === "assistant" && <img src="/brand/francit-ai-fox.png" alt="" className="mb-0.5 h-7 w-7 shrink-0 rounded-full border border-[#CDB680]/75 bg-[#102017] object-cover" />}
          {message.sender === "admin" && <span aria-hidden="true" className="material-symbols-outlined mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D9E2D8] text-[17px] text-[#284A34]">support_agent</span>}
          <div className={`max-w-[83%] whitespace-pre-wrap px-4 py-3 shadow-[0_3px_13px_rgba(26,44,30,0.06)] transition-opacity duration-200 ${message.sender === "customer" ? `rounded-[19px] rounded-br-[5px] bg-[#1B3023] text-[#F8F6F0] ${message.pending ? "opacity-80" : "opacity-100"}` : "rounded-[19px] rounded-bl-[5px] border border-[#E3DED2] bg-white text-[#26382B]"}`}>
            {message.sender !== "customer" && <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E7D45]">{message.sender === "admin" ? (vi ? "Nhân viên resort" : "Resort team member") : (vi ? "Cáo Fini · AI" : "Fini the Fox · AI")}</p>}
            {message.content}
            {message.pending && <p className="mt-1 text-right text-[9px] uppercase tracking-[0.1em] text-[#D6BD81]">{vi ? "Đang gửi…" : "Sending…"}</p>}
          </div>
        </div>)}
        {!customer && contactRequired && !contactCaptured && conversation?.status !== "resolved" && <form onSubmit={submitContact} className="ai-concierge-enter rounded-[20px] border border-[#CDB680] bg-white p-4 shadow-[0_8px_22px_rgba(26,44,30,0.08)]">
          <p className="font-display text-[19px] text-[#1B2B21]">{vi ? "Để resort gọi lại cho quý khách" : "Let the resort call you"}</p>
          <p className="mt-1 text-xs text-[#596258]">{vi ? "Vui lòng cung cấp cả họ tên và số điện thoại. Nhân viên sẽ liên hệ xác nhận yêu cầu đặt chỗ." : "Please provide your name and phone number. A team member will call to confirm your request."}</p>
          <div className="mt-3 grid gap-2"><input required minLength={2} maxLength={120} autoComplete="name" value={guestContact.name} onChange={(event) => setGuestContact((current) => ({ ...current, name: event.target.value }))} placeholder={vi ? "Họ và tên" : "Full name"} aria-label={vi ? "Họ và tên" : "Full name"} className="w-full rounded-xl border border-[#DCD8CB] px-3 py-2 text-base outline-none focus:border-[#A18456] md:text-sm" /><input required type="tel" minLength={8} maxLength={30} autoComplete="tel" value={guestContact.phone} onChange={(event) => setGuestContact((current) => ({ ...current, phone: event.target.value }))} placeholder={vi ? "Số điện thoại" : "Phone number"} aria-label={vi ? "Số điện thoại" : "Phone number"} className="w-full rounded-xl border border-[#DCD8CB] px-3 py-2 text-base outline-none focus:border-[#A18456] md:text-sm" /></div>
          <label className="mt-3 flex items-start gap-2 text-[11px] text-[#596258]"><input required type="checkbox" checked={guestContact.consent} onChange={(event) => setGuestContact((current) => ({ ...current, consent: event.target.checked }))} className="mt-0.5" /><span>{vi ? "Tôi đồng ý để resort dùng thông tin này liên hệ về yêu cầu đặt chỗ." : "I agree to be contacted about this booking request."}</span></label>
          <button type="submit" disabled={busy || !guestContact.consent} className="mt-3 w-full rounded-xl bg-[#1B3023] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2C4B35] disabled:opacity-50">{vi ? "Gửi thông tin liên hệ" : "Send contact details"}</button>
        </form>}
        {busy && <div className="ai-concierge-reply flex items-end gap-2.5" role="status"><img src="/brand/francit-ai-fox.png" alt="" className="h-7 w-7 animate-pulse rounded-full border border-[#D5BB7B] bg-[#102017] object-cover shadow-[0_0_12px_rgba(213,187,123,0.45)]" /><div className="rounded-[18px] rounded-bl-[5px] border border-[#E3DED2] bg-white px-4 py-3 shadow-[0_3px_13px_rgba(26,44,30,0.06)]" aria-label={vi ? "Cáo Fini đang soạn tin" : "Fini is composing"}><p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E7D45]">{vi ? "Cáo Fini đang soạn tin…" : "Fini is composing…"}</p><div className="flex items-center gap-1.5"><span className="ai-concierge-dot" /><span className="ai-concierge-dot" /><span className="ai-concierge-dot" /></div></div></div>}
      </div>
      {(loaded && !aiAvailable || conversation?.status === "needs_staff" || conversation?.status === "resolved" || aiAvailable && conversation?.status === "open" || error) && <div className="shrink-0 border-t border-[#EAE5D9] bg-[#F5F1E7] px-5 py-2.5 text-[11px] leading-relaxed text-[#596258]">
        {loaded && !aiAvailable && <p>{vi ? "AI chưa được kết nối. Tin nhắn sẽ chuyển đến nhân viên resort." : "AI is not connected. Messages go to the resort team."}</p>}
        {conversation?.status === "needs_staff" && <p className="text-[#8A6B37]">{aiAvailable ? (vi ? "Fini vẫn trả lời; nhân viên resort cũng sẽ hỗ trợ tại đây." : "Fini keeps replying; the resort team can help here too.") : (vi ? "Nhân viên resort sẽ phản hồi tại đây." : "A resort team member will reply here.")}</p>}
        {conversation?.status === "resolved" && <button type="button" onClick={startNew} disabled={busy} className="font-semibold text-[#284A34] underline decoration-[#B49A62] underline-offset-4">{vi ? "Hội thoại đã kết thúc · Bắt đầu cuộc mới" : "Conversation closed · Start a new one"}</button>}
        {aiAvailable && conversation?.status === "open" && <button type="button" onClick={handoff} className="font-semibold text-[#284A34] underline decoration-[#B49A62] underline-offset-4">{vi ? "Nhờ nhân viên hỗ trợ" : "Ask for a team member"}</button>}
        {error && <p role="alert" className="mt-1 text-[#A43D32]">{error}</p>}
      </div>}
      <div className="shrink-0 border-t border-[#E8E3D7] bg-white/95 px-4 pb-3 pt-3 sm:px-5">
        <form onSubmit={send} className="flex items-center gap-2 rounded-[20px] border border-[#DCD8CC] bg-[#F8F7F2] p-1.5 shadow-[inset_0_1px_2px_rgba(12,30,21,0.03)] focus-within:border-[#B49A62] focus-within:shadow-[0_0_0_3px_rgba(180,154,98,0.12)]">
          <label htmlFor="ai-concierge-message" className="sr-only">{vi ? "Tin nhắn" : "Message"}</label>
          <input id="ai-concierge-message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1500} disabled={conversation?.status === "resolved"} placeholder={vi ? "Bạn muốn hỏi điều gì?" : "How can I help?"} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-[#1B2B21] outline-none placeholder:text-[#8B9289] md:text-[13px]" />
          <button type="submit" disabled={!draft.trim() || busy || conversation?.status === "resolved"} aria-label={vi ? "Gửi tin nhắn" : "Send message"} className="grid h-10 w-10 shrink-0 place-items-center rounded-[15px] bg-[#1B3023] text-white shadow-[0_3px_9px_rgba(18,44,28,0.17)] transition-all duration-200 hover:scale-105 hover:bg-[#2C4B35] active:scale-90 disabled:scale-100 disabled:opacity-40"><span className="material-symbols-outlined text-[19px]">arrow_upward</span></button>
        </form>
        <p className="mt-2 text-center text-[10px] text-[#8B9087]">{vi ? "Đặt chỗ và thanh toán cần resort xác nhận." : "Bookings and payments require resort confirmation."} <Link to="/privacy" className="underline decoration-[#B49A62] underline-offset-2 hover:text-[#263C2C]">{vi ? "Quyền riêng tư" : "Privacy"}</Link></p>
      </div>
    </section>}
    <button type="button" aria-label={vi ? "Trợ lý cáo của resort, kéo để di chuyển, bấm để mở" : "Fox concierge, drag to move, click to open"} aria-expanded={open} title={vi ? "Kéo để di chuyển · Bấm để trò chuyện" : "Drag to move · Click to chat"} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { dragRef.current = null; }} onClick={(event) => { if (event.detail === 0) toggleChat(); }} style={{ left: position.x, top: position.y, width: bubbleSize, height: bubbleSize, touchAction: "none" }} className={`ai-concierge-bubble group fixed z-[45] ${open ? "hidden md:grid" : "grid"} place-items-center rounded-full border-2 border-[#D6BD81] bg-[#102017] p-0.5 shadow-[0_9px_28px_rgba(13,29,20,0.3)] transition-[box-shadow,transform] duration-200 hover:scale-105 hover:shadow-[0_12px_34px_rgba(13,29,20,0.38)] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#B49A62] md:z-[92]`}>
      <img src="/brand/francit-ai-fox.png" alt="" draggable="false" className="h-full w-full select-none rounded-full object-cover" />
    </button>
  </>;
}
