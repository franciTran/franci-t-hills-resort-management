import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";

function CustomerSettings() {
  const { customer, logout } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const navigate = useNavigate();

  const isVI = language === "vi";
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifStatus, setNotifStatus] = useState("loading");
  const [notifBusy, setNotifBusy] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/customer/notifications", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Notifications unavailable");
      setNotifications(await response.json());
      setNotifStatus("ready");
    } catch {
      setNotifStatus("error");
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(loadNotifications, 0);
    window.addEventListener("francit:customer-notifications-changed", loadNotifications);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("francit:customer-notifications-changed", loadNotifications);
    };
  }, [loadNotifications]);

  const unreadCount = notifications.filter((item) => !item.readAt).length;

  const markAllNotificationsRead = async () => {
    setNotifBusy(true);
    try {
      const response = await fetch("/api/customer/notifications/read-all", { method: "PATCH", credentials: "same-origin" });
      if (response.ok) {
        await loadNotifications();
        window.dispatchEvent(new Event("francit:customer-notifications-changed"));
      }
    } finally {
      setNotifBusy(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setSavingPassword(true); setPasswordMessage("");
    try {
      const response = await fetch("/api/customer/password", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ currentPassword, newPassword }) });
      if (!response.ok) throw new Error((await response.json()).message);
      setCurrentPassword(""); setNewPassword("");
      setPasswordMessage(isVI ? "Đã đổi mật khẩu." : "Password changed.");
    } catch (error) { setPasswordMessage(error.message || (isVI ? "Không đổi được mật khẩu." : "Could not change password.")); }
    finally { setSavingPassword(false); }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <CustomerLayout
      title="Account Settings"
      subtitle="Manage your account preferences and security."
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* ACCOUNT INFORMATION */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-6 py-5">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#9A8060]">
              {isVI ? "Tài khoản" : "Account"}
            </p>

            <h2 className="mt-1 font-display text-xl">
              {isVI ? "Thông tin tài khoản" : "Account Information"}
            </h2>
          </div>

          <div className="space-y-5 p-6">
            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] text-[#8A8C84]">
                {isVI ? "Tên khách hàng" : "Customer name"}
              </p>
              <p className="mt-1 text-sm">
                {customer?.name || (isVI ? "Không có dữ liệu" : "Not available")}
              </p>
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] text-[#8A8C84]">
                {isVI ? "Địa chỉ email" : "Email address"}
              </p>
              <p className="mt-1 text-sm">
                {customer?.email || (isVI ? "Không có dữ liệu" : "Not available")}
              </p>
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] text-[#8A8C84]">
                {isVI ? "Mã khách hàng" : "Customer ID"}
              </p>
              <p className="mt-1 text-sm">
                {customer?.id || (isVI ? "Không có dữ liệu" : "Not available")}
              </p>
            </div>
          </div>
        </section>

        {/* PREFERENCES */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-6 py-5">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#9A8060]">
              {isVI ? "Tùy chọn" : "Preferences"}
            </p>

            <h2 className="mt-1 font-display text-xl">
              {isVI ? "Tùy chọn tài khoản" : "Account Preferences"}
            </h2>
          </div>

          <div className="flex items-start gap-4 p-6">
            <span className="material-symbols-outlined text-2xl text-[#9A8060]">
              notifications
            </span>

            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-[#1B2B21]">
                  {isVI ? "Thông báo" : "Notifications"}
                </h3>
                {notifStatus === "ready" && (
                  <span className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${
                    unreadCount > 0 ? "bg-[#A18456] text-white" : "bg-[#E5ECE2] text-[#1B2B21]"
                  }`}>
                    {unreadCount > 0
                      ? (isVI ? `${unreadCount} chưa đọc` : `${unreadCount} unread`)
                      : (isVI ? "Đã đọc hết" : "All read")}
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs leading-5 text-[#777B73]">
                {notifStatus === "error"
                  ? (isVI ? "Không tải được trạng thái thông báo." : "Could not load notification status.")
                  : notifStatus === "loading"
                    ? (isVI ? "Đang đồng bộ với hộp thư chuông…" : "Syncing with notification inbox…")
                    : (isVI
                      ? `Đã kết nối với hộp thư chuông trên thanh tiêu đề (${notifications.length} thông báo, ${unreadCount} chưa đọc).`
                      : `Connected to the top-right notification bell (${notifications.length} total, ${unreadCount} unread).`)}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("francit:open-customer-notifications"))}
                  className="bg-[#1B2B21] px-4 py-2 text-[10px] uppercase tracking-widest text-white transition hover:bg-[#304735]"
                >
                  {isVI ? "Mở hộp thư thông báo" : "Open notification inbox"}
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={notifBusy}
                    onClick={markAllNotificationsRead}
                    className="border border-[#1B2B21]/20 px-4 py-2 text-[10px] uppercase tracking-widest text-[#1B2B21] transition hover:border-[#A18456] disabled:opacity-50"
                  >
                    {notifBusy
                      ? (isVI ? "Đang cập nhật…" : "Updating…")
                      : (isVI ? "Đánh dấu tất cả đã đọc" : "Mark all as read")}
                  </button>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={changePassword} className="border-t border-[#1B2B21]/10 flex items-start gap-4 p-6">
            <span className="material-symbols-outlined text-2xl text-[#9A8060]">
              lock
            </span>

            <div>
              <h3 className="text-sm">
                {isVI ? "Mật khẩu và bảo mật" : "Password & Security"}
              </h3>

              <p className="mt-1 text-xs leading-5 text-[#777B73]">
                {isVI
                  ? "Nhập mật khẩu hiện tại và mật khẩu mới để cập nhật tài khoản."
                  : "Enter your current and new passwords to update your account."}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input aria-label={isVI ? "Mật khẩu hiện tại" : "Current password"} placeholder={isVI ? "Mật khẩu hiện tại" : "Current password"} type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-white px-3 py-2 text-sm" />
                <input aria-label={isVI ? "Mật khẩu mới" : "New password"} placeholder={isVI ? "Mật khẩu mới (12+ ký tự)" : "New password (12+ characters)"} type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-white px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={savingPassword} className="mt-3 bg-[#1B2B21] px-4 py-2 text-[10px] uppercase tracking-widest text-white">{isVI ? "Đổi mật khẩu" : "Change password"}</button>
              {passwordMessage && <p role="status" className="mt-2 text-xs">{passwordMessage}</p>}
            </div>
          </form>
        </section>

        {/* SIGN OUT */}
        <section className="flex flex-col justify-between gap-5 border border-red-900/10 bg-[#FBFAF6] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg text-[#1B2B21]">
              {isVI ? "Đăng xuất" : "Sign Out"}
            </h2>

            <p className="mt-1 text-xs leading-5 text-[#777B73]">
              {isVI
                ? "Đăng xuất khỏi tài khoản Franci.T trên thiết bị này."
                : "Sign out of your Franci.T customer account on this device."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 border border-red-900/20 px-5 py-3 text-[10px] uppercase tracking-[0.15em] text-red-800 transition hover:bg-red-50"
          >
            <span className="material-symbols-outlined text-lg">
              logout
            </span>
            {isVI ? "Đăng xuất" : "Sign Out"}
          </button>
        </section>

        <p className="text-[10px] leading-5 text-[#8A8C84]">
          {isVI
            ? "Thông tin tài khoản, mật khẩu và trạng thái thông báo được đồng bộ trực tiếp với hệ thống."
            : "Account details, password, and notification status are synced directly with the resort system."}
        </p>
      </div>
    </CustomerLayout>
  );
}

export default CustomerSettings;
