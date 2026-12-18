import Translate from "../components/Translate";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import CustomerLayout from "../components/CustomerLayout";

function CustomerHelpSupport() {
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";

  const [activeFAQ, setActiveFAQ] = useState(0);
  const [category, setCategory] = useState("General Inquiry");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [ticketStatus, setTicketStatus] = useState("loading");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);

  const reloadTickets = async () => {
    try {
      const response = await fetch("/api/customer/support", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Support history unavailable.");
      setTickets(await response.json()); setTicketStatus("ready");
    } catch { setTicketStatus("error"); }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/support", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Support history unavailable."); return response.json(); })
      .then((rows) => { setTickets(rows); setTicketStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setTicketStatus("error"); });
    return () => controller.abort();
  }, []);

  const openTicket = async (id) => {
    setReplyError(""); setSelectedTicket(null);
    try {
      const response = await fetch(`/api/customer/support/${id}`, { credentials: "same-origin" });
      if (!response.ok) throw new Error((await response.json()).message);
      setSelectedTicket(await response.json());
    } catch (error) { setReplyError(error.message); }
  };

  const sendReply = async (event) => {
    event.preventDefault(); setReplyBusy(true); setReplyError("");
    try {
      const response = await fetch(`/api/customer/support/${selectedTicket.id}/messages`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: reply }) });
      if (!response.ok) throw new Error((await response.json()).message);
      setReply(""); await openTicket(selectedTicket.id); await reloadTickets();
    } catch (error) { setReplyError(error.message); }
    finally { setReplyBusy(false); }
  };

  const faqItems = [
    {
      question: isVI
        ? "Làm thế nào để quản lý đặt chỗ của tôi?"
        : "How can I manage my reservations?",
      answer: isVI
        ? "Bạn có thể truy cập mục Đặt chỗ của tôi trong Customer Dashboard để xem thông tin các yêu cầu đặt dịch vụ."
        : "Visit My Reservations in your Customer Dashboard to review your reservation information and requests.",
    },
    {
      question: isVI
        ? "Tôi có thể xem thông tin thành viên ở đâu?"
        : "Where can I view my membership information?",
      answer: isVI
        ? "Truy cập mục Thẻ thành viên để xem hạng thành viên và thông tin thẻ của bạn."
        : "Visit Membership to view your current membership tier and card information.",
    },
    {
      question: isVI
        ? "Điểm tích lũy của tôi được hiển thị ở đâu?"
        : "Where can I view my loyalty points?",
      answer: isVI
        ? "Bạn có thể xem tổng điểm hiện có tại mục Loyalty Points trong khu vực thành viên."
        : "You can view your current points balance in the Loyalty Points section.",
    },
    {
      question: isVI
        ? "Làm thế nào để thay đổi thông tin cá nhân?"
        : "How can I update my personal information?",
      answer: isVI
        ? "Truy cập Hồ sơ của tôi để xem và quản lý thông tin cá nhân."
        : "Visit My Profile to review and manage your personal information.",
    },
    {
      question: isVI
        ? "Tôi có thể liên hệ resort bằng cách nào?"
        : "How can I contact the resort?",
      answer: isVI
        ? "Bạn có thể truy cập trang Inquire trên website để gửi yêu cầu liên hệ đến resort."
        : "Visit the Inquire page on the website to submit a contact request to the resort.",
    },
  ];

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!subject.trim() || !message.trim()) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/customer/support", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ category, subject, message }),
      });
      if (!response.ok) throw new Error((await response.json()).message);
      setSubmitted(true);
      setSubject("");
      setMessage("");
      await reloadTickets();
    } catch (error) {
      setSubmitError(error.message || "Could not send your request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CustomerLayout
      title="Help & Support"
      subtitle="We're here to help with your resort experience."
    >
      <div className="space-y-8">

        {/* HERO */}
        <section className="customer-depth-hero relative overflow-hidden px-7 py-10 text-[#F3F0E8] md:px-10 md:py-14">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-5 -top-20 h-64 w-64 rounded-full border border-white/10" />

          <div className="relative z-10 max-w-2xl">
            <p className="text-[9px] uppercase tracking-[0.3em] text-[#C7AD83]">
              FRANCI.T HILLS / SUPPORT
            </p>

            <h2 className="mt-4 font-display text-3xl leading-tight md:text-4xl">
              {isVI
                ? "Chúng tôi luôn sẵn sàng hỗ trợ bạn"
                : "How can we help you?"}
            </h2>

            <p className="mt-4 max-w-xl text-xs leading-6 text-white/65">
              {isVI
                ? "Tìm câu trả lời cho những thắc mắc thường gặp hoặc gửi yêu cầu hỗ trợ liên quan đến trải nghiệm tại Franci.T Hills."
                : "Find answers to frequently asked questions or submit a request about your experience at Franci.T Hills."}
            </p>

            <Link
              to="/inquire"
              className="mt-7 inline-flex items-center gap-3 border border-[#C7AD83]/60 px-5 py-3 text-[10px] uppercase tracking-[0.15em] text-[#E5D4B4] transition hover:bg-[#C7AD83]/10"
            >
              {isVI ? "Liên hệ resort" : "Contact the resort"}
              <span className="material-symbols-outlined text-base">
                arrow_forward
              </span>
            </Link>
          </div>
        </section>

        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
          <h3 className="font-display text-2xl">{isVI ? "Yêu cầu hỗ trợ của tôi" : "My support requests"}</h3>
          <p className="mt-2 text-xs text-[#777B73]">{isVI ? "Trả lời của resort xuất hiện tại đây sau khi nhân viên xử lý." : "Resort replies appear here after a staff member responds."}</p>
          {ticketStatus === "loading" && <p role="status" className="mt-5 text-sm">{isVI ? "Đang tải..." : "Loading..."}</p>}
          {ticketStatus === "error" && <p role="alert" className="mt-5 text-sm text-[#8A4038]">{isVI ? "Không tải được lịch sử hỗ trợ." : "Could not load support history."}</p>}
          {ticketStatus === "ready" && !tickets.length && <p className="mt-5 text-sm text-[#777B73]">{isVI ? "Bạn chưa có yêu cầu nào." : "You have no support requests yet."}</p>}
          <div className="mt-4 divide-y divide-[#1B2B21]/10">{tickets.map((ticket) => <button key={ticket.id} type="button" onClick={() => openTicket(ticket.id)} className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm transition hover:text-[#806637]"><span>#{ticket.id} · {ticket.subject}</span><span className="text-xs uppercase tracking-wider">{ticket.status}</span></button>)}</div>
          {selectedTicket && <div className="mt-5 border border-[#A18456]/30 bg-[#F3F0E8]/55 p-5"><h4 className="font-display text-xl">#{selectedTicket.id} · {selectedTicket.subject}</h4><ol className="mt-5 space-y-3">{selectedTicket.messages.map((item) => <li key={item.id} className="border border-[#1B2B21]/10 bg-white p-4 text-sm"><p className="text-xs font-medium">{item.isMine ? (isVI ? "Bạn" : "You") : item.author} · {new Date(item.createdAt).toLocaleString(isVI ? "vi-VN" : "en-US")}</p><p className="mt-2 whitespace-pre-wrap leading-6">{item.body}</p></li>)}</ol><form onSubmit={sendReply} className="mt-5"><label className="block text-xs">{isVI ? "Gửi thêm nội dung" : "Add a reply"}<textarea required maxLength="10000" rows="3" value={reply} onChange={(event) => setReply(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white p-3 text-sm" /></label><button disabled={replyBusy} className="mt-3 bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white disabled:opacity-50">{isVI ? "Gửi trả lời" : "Send reply"}</button></form></div>}
          {replyError && <p role="alert" className="mt-3 text-xs text-[#8A4038]">{replyError}</p>}
        </section>

        {/* SUPPORT CATEGORIES */}
        <section>
          <div className="mb-5">
            <p className="text-[9px] uppercase tracking-[0.25em] text-[#A18456]">
              <Translate>SUPPORT CENTER</Translate>
            </p>
            <h3 className="mt-2 font-display text-2xl">
              {isVI ? "Bạn cần hỗ trợ về vấn đề gì?" : "What can we help with?"}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: "calendar_month",
                title: isVI ? "Đặt chỗ" : "Reservations",
                desc: isVI
                  ? "Thông tin và yêu cầu đặt dịch vụ."
                  : "Reservation information and requests.",
              },
              {
                icon: "hotel",
                title: isVI ? "Lưu trú" : "Accommodation",
                desc: isVI
                  ? "Các vấn đề liên quan đến phòng nghỉ."
                  : "Questions about accommodation.",
              },
              {
                icon: "workspace_premium",
                title: isVI ? "Thành viên" : "Membership",
                desc: isVI
                  ? "Hạng thành viên và điểm thưởng."
                  : "Membership tiers and loyalty points.",
              },
              {
                icon: "manage_accounts",
                title: isVI ? "Tài khoản" : "Account",
                desc: isVI
                  ? "Thông tin và cài đặt tài khoản."
                  : "Personal information and account settings.",
              },
            ].map((item) => (
              <article
                key={item.title}
                className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5 transition hover:-translate-y-1 hover:border-[#C7AD83]/60 hover:shadow-sm"
              >
                <span className="material-symbols-outlined text-2xl text-[#A18456]">
                  {item.icon}
                </span>
                <h4 className="mt-5 font-display text-lg">
                  {item.title}
                </h4>
                <p className="mt-2 text-xs leading-5 text-[#777B73]">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="grid grid-cols-1 gap-7 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <p className="text-[9px] uppercase tracking-[0.25em] text-[#A18456]">
              FAQ
            </p>
            <h3 className="mt-2 font-display text-2xl">
              {isVI ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
            </h3>

            <div className="mt-5 border-t border-[#1B2B21]/10">
              {faqItems.map((item, index) => (
                <div
                  key={item.question}
                  className="border-b border-[#1B2B21]/10"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setActiveFAQ(activeFAQ === index ? -1 : index)
                    }
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-xs font-medium leading-6">
                      {item.question}
                    </span>

                    <span className="material-symbols-outlined shrink-0 text-lg text-[#A18456]">
                      {activeFAQ === index ? "remove" : "add"}
                    </span>
                  </button>

                  {activeFAQ === index && (
                    <p className="max-w-2xl pb-5 pr-8 text-xs leading-6 text-[#777B73]">
                      {item.answer}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CONTACT PANEL */}
          <aside className="bg-[#EAE5D9] p-6 xl:col-span-5">
            <span className="material-symbols-outlined text-3xl text-[#A18456]">
              support_agent
            </span>

            <h3 className="mt-5 font-display text-2xl">
              {isVI ? "Cần hỗ trợ thêm?" : "Need more assistance?"}
            </h3>

            <p className="mt-3 text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Nếu bạn chưa tìm thấy câu trả lời, hãy gửi yêu cầu thông qua biểu mẫu hoặc truy cập trang liên hệ của chúng tôi."
                : "If you cannot find the answer, submit a request using the form or visit our inquiry page."}
            </p>

            <Link
              to="/inquire"
              className="mt-6 inline-flex items-center gap-2 border-b border-[#1B2B21] pb-2 text-xs font-medium text-[#1B2B21] transition hover:text-[#A18456]"
            >
              {isVI ? "Đi đến trang liên hệ" : "Visit inquiry page"}
              <span className="material-symbols-outlined text-sm">
                arrow_outward
              </span>
            </Link>
          </aside>
        </section>

        {/* SUPPORT REQUEST FORM */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
          <div className="mb-6">
            <p className="text-[9px] uppercase tracking-[0.25em] text-[#A18456]">
              <Translate>CUSTOMER CARE</Translate>
            </p>
            <h3 className="mt-2 font-display text-2xl">
              {isVI ? "Gửi yêu cầu hỗ trợ" : "Submit a Support Request"}
            </h3>
            <p className="mt-2 text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Điền thông tin bên dưới để gửi yêu cầu hỗ trợ."
                : "Complete the form below to send your support request."}
            </p>
          </div>

          {submitted && (
            <div className="mb-5 flex items-start gap-3 border border-[#A18456]/30 bg-[#EAE5D9] p-4">
              <span className="material-symbols-outlined text-[#8F754B]">
                info
              </span>
              <p className="text-xs leading-5 text-[#555B54]">
                {isVI
                  ? "Yêu cầu hỗ trợ đã được gửi và lưu trong hệ thống."
                  : "Your support request has been sent and saved."}
              </p>
            </div>
          )}
          {submitError && <p role="alert" className="mb-5 text-xs text-red-800">{submitError}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-[#777B73]">
                {isVI ? "Danh mục hỗ trợ" : "Support Category"}
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-xs outline-none focus:border-[#A18456]"
              >
                <option value="General Inquiry">
                  {isVI ? "Yêu cầu chung" : "General Inquiry"}
                </option>
                <option value="Reservations">
                  {isVI ? "Đặt chỗ" : "Reservations"}
                </option>
                <option value="Membership">
                  {isVI ? "Thành viên" : "Membership"}
                </option>
                <option value="Account">
                  {isVI ? "Tài khoản" : "Account"}
                </option>
                <option value="Other">
                  {isVI ? "Khác" : "Other"}
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-[#777B73]">
                {isVI ? "Tiêu đề" : "Subject"}
              </label>

              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  isVI ? "Nhập tiêu đề yêu cầu..." : "Enter request subject..."
                }
                className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-xs outline-none focus:border-[#A18456]"
              />
            </div>

            <div>
              <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-[#777B73]">
                {isVI ? "Nội dung" : "Message"}
              </label>

              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isVI
                    ? "Mô tả vấn đề bạn cần hỗ trợ..."
                    : "Describe how we can help..."
                }
                className="w-full resize-y border border-[#1B2B21]/15 bg-white px-4 py-3 text-xs leading-6 outline-none focus:border-[#A18456]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-3 bg-[#1B2B21] px-6 py-3 text-[10px] uppercase tracking-[0.15em] text-[#F3F0E8] transition hover:bg-[#2C4033]"
            >
              {isSubmitting ? (isVI ? "Đang gửi…" : "Sending…") : (isVI ? "Gửi yêu cầu" : "Send Request")}
              <span className="material-symbols-outlined text-base">
                arrow_forward
              </span>
            </button>
          </form>
        </section>

      </div>
    </CustomerLayout>
  );
}

export default CustomerHelpSupport;
