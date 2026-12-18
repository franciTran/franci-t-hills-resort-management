import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import { AdminNotificationsPanel } from "../admin/components/AdminNotifications";
import BrandMark from "../components/BrandMark";
import { useLanguage } from "../context/LanguageContext";
import { publicContactDefaults } from "../data/publicContactDefaults";

const defaults = {
  propertyName: "Franci.T Hills Golf & Resort",
  contactEmail: "concierge@francithills.com",
  contactPhone: "+84 28 3899 6868",
  timezone: "Asia/Ho_Chi_Minh",
  currency: "USD",
  checkInTime: "14:00",
  checkOutTime: "12:00",
  reservationWindowDays: 180,
  configured: false,
  publicContact: publicContactDefaults,
};

const timezones = [
  ["Asia/Ho_Chi_Minh", "Asia/Ho_Chi_Minh (GMT+7)"],
  ["Asia/Bangkok", "Asia/Bangkok (GMT+7)"],
  ["Asia/Singapore", "Asia/Singapore (GMT+8)"],
  ["Asia/Tokyo", "Asia/Tokyo (GMT+9)"],
  ["UTC", "UTC (GMT+0)"],
];

export default function AdminSettings() {
  const { language, ui } = useLanguage();
  const vi = language === "vi";
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "notifications" ? "notifications" : "property";
  const [settings, setSettings] = useState(defaults);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/data/settings", { credentials: "same-origin", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Settings unavailable");
        return response.json();
      })
      .then((data) => {
        setSettings({ ...defaults, ...(data || {}) });
        setStatus("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setIsError(false);
    try {
      const response = await fetch("/api/admin/data/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          contactEmail: settings.contactEmail,
          contactPhone: settings.contactPhone,
          timezone: settings.timezone,
          currency: settings.currency,
          checkInTime: settings.checkInTime,
          checkOutTime: settings.checkOutTime,
          reservationWindowDays: settings.reservationWindowDays,
          publicContact: settings.publicContact,
        }),
      });
      if (!response.ok) throw new Error((await response.json()).message);
      setSettings((current) => ({ ...current, configured: true }));
      setMessage(vi ? "Đã lưu cấu hình vận hành khu nghỉ dưỡng." : "Resort operating settings saved.");
    } catch (error) {
      setIsError(true);
      setMessage(error.message || (vi ? "Không lưu được cài đặt." : "Could not save settings."));
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-2 w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-sm text-[#1B2B21] outline-none focus:border-[#A18456]";

  return (
    <AdminLayout
      title={vi ? "Cài đặt khu nghỉ dưỡng" : "Estate Settings"}
      subtitle={vi ? "Thông số vận hành, giờ nhận/trả phòng và thông báo của Franci.T Hills." : "Operating parameters, check-in/out times and notifications for Franci.T Hills."}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <nav className="flex gap-3 border-b border-[#1B2B21]/10 pb-4" aria-label={ui("Settings sections")}>
          {[
            ["property", vi ? "Khu nghỉ dưỡng" : "Resort Operations"],
            ["notifications", vi ? "Thông báo" : "Notifications"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setParams({ tab: key })}
              className={`px-5 py-3 text-[10px] uppercase tracking-[0.16em] transition ${
                tab === key
                  ? "bg-[#1B2B21] text-[#FBFAF6]"
                  : "border border-[#1B2B21]/15 bg-[#FBFAF6] text-[#1B2B21] hover:border-[#A18456]"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === "notifications" ? (
          <AdminNotificationsPanel />
        ) : (
          <form onSubmit={save} className="space-y-6">
            {/* Fixed Resort Identity Card */}
            <section className="flex flex-wrap items-center justify-between gap-4 border border-[#1B2B21]/15 bg-[#1B2B21] px-7 py-6 text-[#F3F0E8]">
              <div className="flex items-center gap-4">
                <BrandMark variant="ivory" className="h-14 w-14 shrink-0" />
                <div>
                  <p className="text-[9px] uppercase tracking-[0.26em] text-[#C7AD83]">
                    {vi ? "Định danh khu nghỉ dưỡng" : "Resort Identity"}
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-[#FBFAF6]">
                    {settings.propertyName}
                  </h2>
                </div>
              </div>
            </section>

            {status === "loading" && (
              <p className="text-sm text-[#777B73]">{vi ? "Đang tải cài đặt…" : "Loading settings…"}</p>
            )}
            {status === "error" && (
              <p role="alert" className="border border-[#8A4038]/30 bg-[#F6ECEA] p-4 text-sm text-[#8A4038]">
                {vi ? "Không tải được cài đặt khu nghỉ dưỡng." : "Could not load resort settings."}
              </p>
            )}

            {/* Section 1: Contact & Currency */}
            <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {vi ? "Tiếp đón & Thanh toán" : "Concierge & Currency"}
              </p>
              <h3 className="mt-1 font-display text-2xl text-[#1B2B21]">
                {vi ? "Liên hệ & Chuẩn vận hành" : "Contact & Operating Standards"}
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label className="text-xs text-[#555B54]">
                  {vi ? "Email Concierge" : "Concierge Email"}
                  <input
                    type="email"
                    maxLength={254}
                    value={settings.contactEmail ?? ""}
                    onChange={(event) => setSettings((current) => ({ ...current, contactEmail: event.target.value }))}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs text-[#555B54]">
                  {vi ? "Hotline Lễ tân 24/7" : "Front Desk Hotline"}
                  <input
                    type="tel"
                    maxLength={30}
                    value={settings.contactPhone ?? ""}
                    onChange={(event) => setSettings((current) => ({ ...current, contactPhone: event.target.value }))}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs text-[#555B54]">
                  {vi ? "Múi giờ vận hành" : "Operating Timezone"}
                  <select
                    required
                    value={settings.timezone || "Asia/Ho_Chi_Minh"}
                    onChange={(event) => setSettings((current) => ({ ...current, timezone: event.target.value }))}
                    className={inputClass}
                  >
                    {timezones.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#555B54]">
                  {vi ? "Tiền tệ chuẩn (ISO 4217)" : "Default Currency (ISO 4217)"}
                  <select
                    required
                    value={settings.currency || "USD"}
                    onChange={(event) => setSettings((current) => ({ ...current, currency: event.target.value }))}
                    className={inputClass}
                  >
                    <option value="USD">USD — US Dollar</option>
                    <option value="VND">VND — Vietnamese Dong</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {vi ? "Thông tin công khai" : "Public Information"}
              </p>
              <h3 className="mt-1 font-display text-2xl text-[#1B2B21]">
                {vi ? "Ba thẻ cuối trang Liên hệ" : "Contact Page Information Cards"}
              </h3>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {[
                  ["locationTitleVi", "Tên vị trí (VI)", "Location title (VI)"],
                  ["locationTitleEn", "Tên vị trí (EN)", "Location title (EN)"],
                  ["locationDescriptionVi", "Hướng dẫn di chuyển (VI)", "Arrival details (VI)"],
                  ["locationDescriptionEn", "Hướng dẫn di chuyển (EN)", "Arrival details (EN)"],
                  ["conciergeDescriptionVi", "Mô tả lễ tân (VI)", "Concierge details (VI)"],
                  ["conciergeDescriptionEn", "Mô tả lễ tân (EN)", "Concierge details (EN)"],
                  ["operatingHours", "Giờ phục vụ hiển thị", "Displayed operating hours"],
                  ["hoursDescriptionVi", "Chi tiết giờ phục vụ (VI)", "Service hours details (VI)"],
                  ["hoursDescriptionEn", "Chi tiết giờ phục vụ (EN)", "Service hours details (EN)"],
                ].map(([key, labelVi, labelEn]) => (
                  <label key={key} className="text-xs text-[#555B54]">
                    {vi ? labelVi : labelEn}
                    <input
                      required
                      maxLength={500}
                      value={settings.publicContact?.[key] ?? ""}
                      onChange={(event) => setSettings((current) => ({
                        ...current,
                        publicContact: { ...current.publicContact, [key]: event.target.value },
                      }))}
                      className={inputClass}
                    />
                  </label>
                ))}
              </div>
              <p className="mt-4 text-xs text-[#777B73]">
                {vi ? "Số điện thoại ở thẻ Lễ tân dùng Hotline Lễ tân phía trên." : "The concierge card uses the hotline above."}
              </p>
            </section>

            {/* Section 2: Check-in / Check-out & Booking Window */}
            <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {vi ? "Chính sách lưu trú" : "Stay Policy"}
              </p>
              <h3 className="mt-1 font-display text-2xl text-[#1B2B21]">
                {vi ? "Giờ nhận / trả phòng & Thời hạn đặt trước" : "Check-in / Check-out & Booking Window"}
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-3">
                <label className="text-xs text-[#555B54]">
                  {vi ? "Giờ nhận phòng" : "Check-in time"}
                  <input
                    type="time"
                    value={settings.checkInTime ?? ""}
                    onChange={(event) => setSettings((current) => ({ ...current, checkInTime: event.target.value }))}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs text-[#555B54]">
                  {vi ? "Giờ trả phòng" : "Check-out time"}
                  <input
                    type="time"
                    value={settings.checkOutTime ?? ""}
                    onChange={(event) => setSettings((current) => ({ ...current, checkOutTime: event.target.value }))}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs text-[#555B54]">
                  {vi ? "Mở đặt trước tối đa (ngày)" : "Advance booking (days)"}
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={settings.reservationWindowDays ?? ""}
                    onChange={(event) => setSettings((current) => ({ ...current, reservationWindowDays: event.target.value }))}
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-[#1B2B21]/10 pt-5">
                <button
                  type="submit"
                  disabled={saving || status === "loading" || status === "error"}
                  className="bg-[#1B2B21] px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-[#FBFAF6] transition hover:bg-[#304735] disabled:opacity-50"
                >
                  {saving ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Lưu cài đặt" : "Save settings")}
                </button>

                {message && (
                  <p role={isError ? "alert" : "status"} className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs ${isError ? "border-[#8A4038]/30 bg-[#F6ECEA] text-[#8A4038]" : "border-[#A18456]/40 bg-[#F3F0E8] text-[#1B2B21]"}`}>
                    <span className="material-symbols-outlined text-sm">{isError ? "error_outline" : "check_circle"}</span>
                    {message}
                  </p>
                )}
              </div>
            </section>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
