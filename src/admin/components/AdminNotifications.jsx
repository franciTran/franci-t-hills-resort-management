import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";

function useAdminNotifications() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/notifications", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Notifications unavailable.");
      setItems(await response.json());
      setStatus("ready");
    } catch { setStatus("error"); }
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(reload, 0);
    const timer = window.setInterval(reload, 15_000);
    window.addEventListener("francit:notifications-changed", reload);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); window.removeEventListener("francit:notifications-changed", reload); };
  }, [reload]);
  const markRead = async (id) => {
    const response = await fetch(`/api/admin/notifications/${id}/read`, { method: "PATCH", credentials: "same-origin" });
    if (!response.ok) throw new Error("Could not mark notification as read.");
    await reload();
    window.dispatchEvent(new Event("francit:notifications-changed"));
  };
  return { items, status, reload, markRead };
}

function formatAdminTitle(title = "", vi = true, ui) {
  const parts = title.split(" / ");
  if (parts.length === 2) return (vi ? parts[0] : parts[1]).trim();
  return ui(title);
}

function formatAdminBody(body = "", vi = true) {
  const splitIndex = body.search(/ \/ (?=[A-Z])/);
  if (splitIndex !== -1 && !body.includes("://")) {
    return (vi ? body.slice(0, splitIndex) : body.slice(splitIndex + 3)).trim();
  }
  if (!vi) return body;
  return body
    .replace(" has activated their staff account.", " đã kích hoạt tài khoản nhân viên.")
    .replace(" is awaiting account activation.", " đang chờ kích hoạt tài khoản.")
    .replace(" has a renewed invitation awaiting account activation.", " có lời mời mới và đang chờ kích hoạt tài khoản.");
}

function getAdminNotificationMeta(title = "") {
  const lower = title.toLowerCase();
  if (lower.includes("đặt chỗ") || lower.includes("reservation")) {
    return { icon: "calendar_month", tone: "bg-[#E5ECE2] text-[#1B2B21] border-[#1B2B21]/15", to: "/admin/reservations" };
  }
  if (lower.includes("liên hệ") || lower.includes("inquiry")) {
    return { icon: "mail", tone: "bg-[#F3ECE0] text-[#806637] border-[#A18456]/30", to: "/admin/customers" };
  }
  if (lower.includes("hỗ trợ") || lower.includes("support")) {
    return { icon: "support_agent", tone: "bg-[#F3ECE0] text-[#806637] border-[#A18456]/30", to: "/admin/customers" };
  }
  if (lower.includes("staff") || lower.includes("invitation") || lower.includes("nhân viên")) {
    return { icon: "badge", tone: "bg-[#EFECE4] text-[#1B2B21] border-[#1B2B21]/15", to: "/admin/staff" };
  }
  return { icon: "notifications", tone: "bg-[#EFECE4] text-[#1B2B21] border-[#1B2B21]/15", to: "/admin/reservations" };
}

function NotificationList({ items, status, markRead, reload, language, ui, filter = "all", onNavigate }) {
  const vi = language === "vi";
  if (status === "loading") {
    return <p className="p-6 text-xs text-[#777B73]">{vi ? "Đang tải thông báo…" : "Loading notifications…"}</p>;
  }
  if (status === "error") {
    return (
      <div role="alert" className="flex flex-col items-center px-8 py-12 text-center">
        <span className="material-symbols-outlined text-4xl text-[#8A4038]/75">error_outline</span>
        <p className="mt-3 font-display text-xl text-[#1B2B21]">{vi ? "Không tải được thông báo" : "Could not load notifications"}</p>
        {reload && (
          <button type="button" onClick={reload} className="mt-4 border border-[#1B2B21]/20 px-4 py-2 text-[11px] uppercase tracking-widest text-[#1B2B21] transition hover:border-[#A18456]">
            {vi ? "Thử lại" : "Retry"}
          </button>
        )}
      </div>
    );
  }
  const visibleItems = filter === "unread" ? items.filter((item) => !item.readAt) : items;
  if (!visibleItems.length) {
    return (
      <div className="flex flex-col items-center px-8 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#A18456]/30 bg-[#F3F0E8] text-[#806637]">
          <span className="material-symbols-outlined text-2xl">{filter === "unread" ? "mark_email_read" : "notifications_paused"}</span>
        </span>
        <p className="mt-4 font-display text-2xl text-[#1B2B21]">
          {filter === "unread" ? (vi ? "Bạn đã đọc hết thông báo" : "You're all caught up") : (vi ? "Chưa có thông báo" : "No notifications yet")}
        </p>
        <p className="mt-1.5 max-w-xs text-xs leading-5 text-[#777B73]">
          {vi ? "Đặt chỗ mới, liên hệ và yêu cầu hỗ trợ sẽ hiển thị tại đây." : "New reservations, inquiries, and support updates will arrive here."}
        </p>
      </div>
    );
  }
  return (
    <div className="divide-y divide-[#1B2B21]/10">
      {visibleItems.map((item) => {
        const isUnread = !item.readAt;
        const meta = getAdminNotificationMeta(item.title);
        return (
          <article key={item.id} className={`relative px-6 py-5 transition ${isUnread ? "border-l-[3px] border-l-[#A18456] bg-[#F3F0E8]/75" : "bg-[#FBFAF6] hover:bg-[#F8F6F0]/70"}`}>
            <div className="flex items-start gap-4">
              <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${meta.tone}`}>
                <span className="material-symbols-outlined text-[19px]">{meta.icon}</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`text-sm leading-snug ${isUnread ? "font-semibold text-[#1B2B21]" : "font-medium text-[#1B2B21]/85"}`}>
                    {formatAdminTitle(item.title, vi, ui)}
                  </h3>
                  {isUnread && <span title={vi ? "Chưa đọc" : "Unread"} className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A18456]" />}
                </div>
                <p className={`mt-2 whitespace-pre-wrap text-[13px] leading-6 ${isUnread ? "text-[#3B443D]" : "text-[#777B73]"}`}>
                  {formatAdminBody(item.body, vi)}
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2B21]/10 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#777B73]">
                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                    {new Date(item.createdAt).toLocaleString(vi ? "vi-VN" : "en-US")}
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <Link to={meta.to} onClick={onNavigate} className="inline-flex items-center gap-1 font-medium text-[#806637] transition hover:text-[#1B2B21]">
                      {vi ? "Xem chi tiết" : "Open"}
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                    {isUnread && (
                      <button type="button" onClick={() => markRead(item.id)} className="border border-[#1B2B21]/20 bg-[#FBFAF6] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#1B2B21] transition hover:border-[#A18456] hover:bg-[#1B2B21] hover:text-[#FBFAF6]">
                        {vi ? "Đã đọc" : "Mark read"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function AdminNotificationsPanel() {
  const { language, ui } = useLanguage();
  const notifications = useAdminNotifications();
  return (
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
      <h2 className="border-b border-[#1B2B21]/10 p-5 font-display text-2xl">{ui("Notifications")}</h2>
      <NotificationList {...notifications} language={language} ui={ui} />
    </section>
  );
}

export default function AdminNotifications() {
  const { language, ui } = useLanguage();
  const vi = language === "vi";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [filter, setFilter] = useState("all");
  const notifications = useAdminNotifications();
  const unread = notifications.items.filter((item) => !item.readAt).length;

  useEffect(() => {
    if (open) {
      const showTimer = window.setTimeout(() => setMounted(true), 0);
      const animTimer = window.setTimeout(() => setVisible(true), 20);
      return () => { window.clearTimeout(showTimer); window.clearTimeout(animTimer); };
    }
    const hideTimer = window.setTimeout(() => setVisible(false), 0);
    const unmountTimer = window.setTimeout(() => setMounted(false), 300);
    return () => { window.clearTimeout(hideTimer); window.clearTimeout(unmountTimer); };
  }, [open]);

  useEffect(() => {
    if (!mounted) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mounted]);

  const drawer = mounted
    ? createPortal(
      <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={ui("Notifications")}>
        <div className={`fixed inset-0 bg-[#1B2B21]/30 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${visible ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <aside className={`relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-[#1B2B21]/15 bg-[#FBFAF6] shadow-[-20px_0_60px_rgba(27,43,33,0.16)] transition-transform duration-300 ease-out ${visible ? "translate-x-0" : "translate-x-full"}`}>
          <div className="border-b border-[#1B2B21]/10 bg-[#F8F6F0] px-6 pb-3.5 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] uppercase tracking-[0.26em] text-[#A18456]">
                  Franci.T Hills / {vi ? "Quản trị" : "Admin"}
                </p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <h2 className="font-display text-3xl leading-none text-[#1B2B21]">{ui("Notifications")}</h2>
                  {unread > 0 && (
                    <span className="rounded-full bg-[#1B2B21] px-2.5 py-0.5 text-[10px] tracking-wide text-[#FBFAF6]">
                      {unread} {vi ? "mới" : "new"}
                    </span>
                  )}
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={vi ? "Đóng" : "Close"} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2B21]/15 bg-[#FBFAF6] text-[#777B73] transition hover:border-[#A18456] hover:text-[#1B2B21]">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            <div className="mt-4 flex items-center gap-5 border-t border-[#1B2B21]/10 pt-3">
              <button type="button" onClick={() => setFilter("all")} className={`border-b-2 pb-1 text-xs font-medium transition ${filter === "all" ? "border-[#1B2B21] text-[#1B2B21]" : "border-transparent text-[#777B73] hover:text-[#1B2B21]"}`}>
                {vi ? `Tất cả (${notifications.items.length})` : `All (${notifications.items.length})`}
              </button>
              <button type="button" onClick={() => setFilter("unread")} className={`border-b-2 pb-1 text-xs font-medium transition ${filter === "unread" ? "border-[#A18456] text-[#1B2B21]" : "border-transparent text-[#777B73] hover:text-[#1B2B21]"}`}>
                {vi ? `Chưa đọc (${unread})` : `Unread (${unread})`}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <NotificationList {...notifications} language={language} ui={ui} filter={filter} onNavigate={() => setOpen(false)} />
          </div>

          <div className="flex items-center justify-between border-t border-[#1B2B21]/10 bg-[#F8F6F0] px-6 py-3.5 text-xs">
            <Link to="/admin/reservations" onClick={() => setOpen(false)} className="text-[11px] uppercase tracking-[0.16em] text-[#806637] transition hover:text-[#1B2B21]">
              {vi ? "Quản lý đặt chỗ →" : "Reservations →"}
            </Link>
            <button type="button" onClick={() => setOpen(false)} className="text-[11px] uppercase tracking-[0.16em] text-[#777B73] transition hover:text-[#1B2B21]">
              {vi ? "Đóng" : "Close"}
            </button>
          </div>
        </aside>
      </div>,
      document.body
    )
    : null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={ui("Notifications")}
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); notifications.reload(); }}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          open ? "border-[#A18456] bg-[#1B2B21] text-[#FBFAF6]" : "border-[#1B2B21]/15 bg-[#FBFAF6] text-[#1B2B21] hover:border-[#A18456]"
        }`}
      >
        <span className="material-symbols-outlined text-[19px]">
          {unread > 0 ? "notifications_active" : "notifications_none"}
        </span>
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[#F8F6F0] bg-[#A18456] px-1 text-[9px] font-medium text-white shadow-sm">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {drawer}
    </div>
  );
}
