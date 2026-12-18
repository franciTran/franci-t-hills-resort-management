import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";

const servicePairs = [
  ["Lưu trú / Stay", "Lưu trú", "Stay"],
  ["Ẩm thực / Dining", "Ẩm thực", "Dining"],
  ["Trải nghiệm / Experience", "Trải nghiệm", "Experience"],
  ["Học viện Golf / Golf Academy", "Học viện Golf", "Golf Academy"],
];

function localizeNotificationTitle(title = "", vi = true) {
  const parts = title.split(" / ");
  if (parts.length === 2) {
    return (vi ? parts[0] : parts[1]).trim();
  }
  return title;
}

function localizeNotificationBody(body = "", vi = true) {
  let normalized = body;
  for (const [pair, viLabel, enLabel] of servicePairs) {
    if (normalized.includes(pair)) {
      normalized = normalized.replaceAll(pair, vi ? viLabel : enLabel);
    }
  }
  const splitIndex = normalized.search(/ \/ (?=[A-Z])/);
  if (splitIndex !== -1 && !normalized.includes("://")) {
    const viPart = normalized.slice(0, splitIndex).trim();
    const enPart = normalized.slice(splitIndex + 3).trim();
    return vi ? viPart : enPart;
  }
  return normalized;
}

function getNotificationMeta(title = "") {
  const lower = title.toLowerCase();
  if (lower.includes("hủy") || lower.includes("cancel")) {
    return {
      icon: "event_busy",
      tone: "bg-[#F6ECEA] text-[#8A4038] border-[#8A4038]/20",
    };
  }
  if (lower.includes("xác nhận") || lower.includes("confirm")) {
    return {
      icon: "event_available",
      tone: "bg-[#E5ECE2] text-[#1B2B21] border-[#1B2B21]/15",
    };
  }
  if (lower.includes("phản hồi") || lower.includes("reply") || lower.includes("inquiry")) {
    return {
      icon: "mail",
      tone: "bg-[#F3ECE0] text-[#806637] border-[#A18456]/30",
    };
  }
  return {
    icon: "notifications",
    tone: "bg-[#EFECE4] text-[#1B2B21] border-[#1B2B21]/15",
  };
}

export default function CustomerNotifications() {
  const { language } = useCustomerLanguage();
  const vi = language === "vi";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState([]);
  const [error, setError] = useState(false);

  const reload = async () => {
    try {
      const response = await fetch("/api/customer/notifications", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Notifications unavailable");
      setItems(await response.json());
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    const initial = window.setTimeout(reload, 0);
    const interval = window.setInterval(reload, 30000);
    const refresh = () => { if (!document.hidden) reload(); };
    const handleOpen = () => {
      setOpen(true);
      reload();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("francit:customer-notifications-changed", reload);
    window.addEventListener("francit:open-customer-notifications", handleOpen);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("francit:customer-notifications-changed", reload);
      window.removeEventListener("francit:open-customer-notifications", handleOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const showTimer = window.setTimeout(() => setMounted(true), 0);
      const animTimer = window.setTimeout(() => setVisible(true), 20);
      return () => {
        window.clearTimeout(showTimer);
        window.clearTimeout(animTimer);
      };
    }
    const hideTimer = window.setTimeout(() => setVisible(false), 0);
    const unmountTimer = window.setTimeout(() => setMounted(false), 300);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!mounted) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mounted]);

  const markRead = async (id) => {
    const response = await fetch(`/api/customer/notifications/${id}/read`, { method: "PATCH", credentials: "same-origin" });
    if (response.ok) {
      await reload();
      window.dispatchEvent(new Event("francit:customer-notifications-changed"));
    }
  };

  const unread = items.filter((item) => !item.readAt).length;
  const visibleItems = filter === "unread" ? items.filter((item) => !item.readAt) : items;

  const drawer = mounted
    ? createPortal(
      <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={vi ? "Hộp thư thông báo" : "Notification inbox"}>
        <div
          className={`fixed inset-0 bg-[#1B2B21]/30 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            visible ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />

        <aside
          className={`relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-[#1B2B21]/15 bg-[#FBFAF6] shadow-[-20px_0_60px_rgba(27,43,33,0.16)] transition-transform duration-300 ease-out ${
            visible ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Header */}
          <div className="border-b border-[#1B2B21]/10 bg-[#F8F6F0] px-6 pb-3.5 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] uppercase tracking-[0.26em] text-[#A18456]">
                  Franci.T Hills / {vi ? "Hộp thư đến" : "Inbox"}
                </p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <h2 className="font-display text-3xl leading-none text-[#1B2B21]">
                    {vi ? "Thông báo" : "Notifications"}
                  </h2>
                  {unread > 0 && (
                    <span className="rounded-full bg-[#1B2B21] px-2.5 py-0.5 text-[10px] tracking-wide text-[#FBFAF6]">
                      {unread} {vi ? "mới" : "new"}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={vi ? "Đóng" : "Close"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2B21]/15 bg-[#FBFAF6] text-[#777B73] transition hover:border-[#A18456] hover:text-[#1B2B21]"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Filter tabs */}
            <div className="mt-4 flex items-center gap-5 border-t border-[#1B2B21]/10 pt-3">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`border-b-2 pb-1 text-xs font-medium transition ${
                  filter === "all"
                    ? "border-[#1B2B21] text-[#1B2B21]"
                    : "border-transparent text-[#777B73] hover:text-[#1B2B21]"
                }`}
              >
                {vi ? `Tất cả (${items.length})` : `All (${items.length})`}
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`border-b-2 pb-1 text-xs font-medium transition ${
                  filter === "unread"
                    ? "border-[#A18456] text-[#1B2B21]"
                    : "border-transparent text-[#777B73] hover:text-[#1B2B21]"
                }`}
              >
                {vi ? `Chưa đọc (${unread})` : `Unread (${unread})`}
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 divide-y divide-[#1B2B21]/10 overflow-y-auto">
            {error ? (
              <div role="alert" className="flex h-full flex-col items-center justify-center px-8 text-center">
                <span className="material-symbols-outlined text-4xl text-[#8A4038]/75">error_outline</span>
                <p className="mt-3 font-display text-xl text-[#1B2B21]">
                  {vi ? "Không tải được thông báo" : "Could not load notifications"}
                </p>
                <button
                  type="button"
                  onClick={reload}
                  className="mt-4 border border-[#1B2B21]/20 px-4 py-2 text-[11px] uppercase tracking-widest text-[#1B2B21] transition hover:border-[#A18456]"
                >
                  {vi ? "Thử lại" : "Retry"}
                </button>
              </div>
            ) : !visibleItems.length ? (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#A18456]/30 bg-[#F3F0E8] text-[#806637]">
                  <span className="material-symbols-outlined text-2xl">
                    {filter === "unread" ? "mark_email_read" : "notifications_paused"}
                  </span>
                </span>
                <p className="mt-4 font-display text-2xl text-[#1B2B21]">
                  {filter === "unread"
                    ? (vi ? "Bạn đã đọc hết thông báo" : "You're all caught up")
                    : (vi ? "Hộp thư chưa có thông báo" : "No notifications yet")}
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-5 text-[#777B73]">
                  {filter === "unread"
                    ? (vi ? "Các cập nhật mới về đặt chỗ và phản hồi sẽ hiển thị tại đây." : "New booking updates and replies will appear here.")
                    : (vi ? "Mọi xác nhận đặt chỗ và phản hồi từ resort sẽ gửi về đây." : "Booking confirmations and resort replies will arrive here.")}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const isUnread = !item.readAt;
                const meta = getNotificationMeta(item.title);
                const displayTitle = localizeNotificationTitle(item.title, vi);
                const displayBody = localizeNotificationBody(item.body, vi);
                return (
                  <article
                    key={item.id}
                    className={`relative px-6 py-5 transition ${
                      isUnread
                        ? "border-l-[3px] border-l-[#A18456] bg-[#F3F0E8]/75"
                        : "bg-[#FBFAF6] hover:bg-[#F8F6F0]/70"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${meta.tone}`}>
                        <span className="material-symbols-outlined text-[19px]">{meta.icon}</span>
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className={`text-sm leading-snug ${isUnread ? "font-semibold text-[#1B2B21]" : "font-medium text-[#1B2B21]/85"}`}>
                            {displayTitle}
                          </h3>
                          {isUnread && (
                            <span
                              title={vi ? "Chưa đọc" : "Unread"}
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A18456]"
                            />
                          )}
                        </div>

                        <p className={`mt-2 whitespace-pre-wrap text-[13px] leading-6 ${isUnread ? "text-[#3B443D]" : "text-[#777B73]"}`}>
                          {displayBody}
                        </p>

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2B21]/10 pt-3">
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#777B73]">
                            <span className="material-symbols-outlined text-[14px]">schedule</span>
                            {new Date(item.createdAt).toLocaleString(vi ? "vi-VN" : "en-US")}
                          </span>

                          <div className="flex items-center gap-3 text-xs">
                            <Link
                              to="/account/reservations"
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 font-medium text-[#806637] transition hover:text-[#1B2B21]"
                            >
                              {vi ? "Xem đặt chỗ" : "View bookings"}
                              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                            </Link>
                            {isUnread && (
                              <button
                                type="button"
                                onClick={() => markRead(item.id)}
                                className="border border-[#1B2B21]/20 bg-[#FBFAF6] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#1B2B21] transition hover:border-[#A18456] hover:bg-[#1B2B21] hover:text-[#FBFAF6]"
                              >
                                {vi ? "Đã đọc" : "Mark read"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-[#1B2B21]/10 bg-[#F8F6F0] px-6 py-3.5 text-xs">
            <Link
              to="/account/reservations"
              onClick={() => setOpen(false)}
              className="text-[11px] uppercase tracking-[0.16em] text-[#806637] transition hover:text-[#1B2B21]"
            >
              {vi ? "Quản lý đặt chỗ →" : "Manage bookings →"}
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] uppercase tracking-[0.16em] text-[#777B73] transition hover:text-[#1B2B21]"
            >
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
        aria-label={vi ? "Thông báo" : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          reload();
        }}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          open
            ? "border-[#A18456] bg-[#1B2B21] text-[#FBFAF6]"
            : "border-[#1B2B21]/15 bg-[#FBFAF6] text-[#1B2B21] hover:border-[#A18456]"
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
