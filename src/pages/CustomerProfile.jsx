
import { useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";

function ProfileForm({ customer, updateProfile, isVI }) {
  const [name, setName] = useState(customer?.name || "");
  const [phone, setPhone] = useState(customer?.phone || "");
  const [dateOfBirth, setDateOfBirth] = useState(customer?.dateOfBirth || "");
  const [city, setCity] = useState(customer?.city || "");
  const [address, setAddress] = useState(customer?.address || "");
  const [preferences, setPreferences] = useState(customer?.preferences || "");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setIsError(false);
    try {
      await updateProfile({ name, phone, dateOfBirth, city, address, preferences });
      setMessage(isVI ? "Thông tin hồ sơ đã được cập nhật." : "Profile details updated.");
    } catch (error) {
      setIsError(true);
      setMessage(error.message || (isVI ? "Không lưu được hồ sơ." : "Could not save profile."));
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-2 w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#A18456]";

  return (
    <form onSubmit={handleSave} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
      <p className="text-[9px] uppercase tracking-[0.22em] text-[#9A8060]">
        {isVI ? "Cập nhật thông tin" : "Update details"}
      </p>
      <h2 className="mt-1 font-display text-xl">{isVI ? "Chỉnh sửa hồ sơ" : "Edit profile"}</h2>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-xs text-[#555B54]">
          {isVI ? "Họ và tên *" : "Full name *"}
          <input required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-[#555B54]">
          {isVI ? "Số điện thoại" : "Phone number"}
          <input type="tel" maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-[#555B54]">
          {isVI ? "Ngày sinh" : "Date of birth"}
          <input type="date" max={new Date().toISOString().slice(0, 10)} value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-[#555B54]">
          {isVI ? "Tỉnh / Thành phố" : "City / Region"}
          <input maxLength={120} value={city} onChange={(event) => setCity(event.target.value)} placeholder={isVI ? "VD: TP. Hồ Chí Minh" : "e.g. Ho Chi Minh City"} className={inputClass} />
        </label>
        <label className="text-xs text-[#555B54] sm:col-span-2">
          {isVI ? "Địa chỉ" : "Address"}
          <input maxLength={255} value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} />
        </label>
        <label className="text-xs text-[#555B54] sm:col-span-2">
          {isVI ? "Sở thích nghỉ dưỡng & lưu ý cá nhân" : "Stay preferences & personal notes"}
          <textarea
            rows={3}
            maxLength={2000}
            value={preferences}
            onChange={(event) => setPreferences(event.target.value)}
            placeholder={isVI ? "VD: Ưu tiên phòng tầng cao, không dùng hải sản, thích tee time buổi sáng..." : "e.g. High-floor room, morning tee times, dietary notes..."}
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={saving} className="bg-[#1B2B21] px-6 py-3 text-xs uppercase tracking-widest text-white transition hover:bg-[#304735] disabled:opacity-50">
          {saving ? (isVI ? "Đang lưu…" : "Saving…") : (isVI ? "Lưu hồ sơ" : "Save profile")}
        </button>
        {message && (
          <p role={isError ? "alert" : "status"} className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs ${isError ? "border-[#8A4038]/30 bg-[#F6ECEA] text-[#8A4038]" : "border-[#A18456]/40 bg-[#F3F0E8] text-[#1B2B21]"}`}>
            <span className="material-symbols-outlined text-sm">{isError ? "error_outline" : "check_circle"}</span>
            {message}
          </p>
        )}
      </div>
    </form>
  );
}

function CustomerProfile() {
  const { customer, updateProfile } = useCustomerAuth();
  const { language } = useCustomerLanguage();

  const isVI = language === "vi";

  const notAvailable = isVI ? "Chưa cập nhật" : "Not provided";
  const points = customer?.points || 0;

  const profileItems = [
    {
      label: isVI ? "Họ và tên" : "Full Name",
      value: customer?.name || notAvailable,
      icon: "person",
    },
    {
      label: isVI ? "Địa chỉ email" : "Email Address",
      value: customer?.email || notAvailable,
      icon: "mail",
    },
    {
      label: isVI ? "Số điện thoại" : "Phone number",
      value: customer?.phone || notAvailable,
      icon: "call",
    },
    {
      label: isVI ? "Ngày sinh" : "Date of birth",
      value: customer?.dateOfBirth || notAvailable,
      icon: "cake",
    },
    {
      label: isVI ? "Tỉnh / Thành phố" : "City / Region",
      value: customer?.city || notAvailable,
      icon: "location_city",
    },
    {
      label: isVI ? "Địa chỉ" : "Address",
      value: customer?.address || notAvailable,
      icon: "home",
    },
    {
      label: isVI ? "Sở thích & lưu ý cá nhân" : "Preferences & Notes",
      value: customer?.preferences || notAvailable,
      icon: "favorite",
    },
    {
      label: isVI ? "Ngày tham gia" : "Member since",
      value: customer?.createdAt || notAvailable,
      icon: "calendar_today",
    },
    {
      label: isVI ? "Mã khách hàng" : "Customer ID",
      value: customer?.id || notAvailable,
      icon: "badge",
    },
    {
      label: isVI ? "Hạng thành viên" : "Membership Tier",
      value: customer?.membership || (isVI ? "Chưa có hạng" : "No tier assigned"),
      icon: "workspace_premium",
    },
    {
      label: isVI ? "Điểm thưởng hiện có" : "Available Points",
      value: `${points.toLocaleString(isVI ? "vi-VN" : "en-US")} ${
        isVI ? "điểm" : "points"
      }`,
      icon: "stars",
    },
  ];

  return (
    <CustomerLayout
      title="My Profile"
      subtitle="Your personal information and membership details."
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Profile heading */}
        <section className="flex flex-col items-center gap-5 border border-[#1B2B21]/10 bg-[#FBFAF6] p-7 sm:flex-row sm:p-9">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#1B2B21] font-display text-3xl text-white">
            {customer?.name?.charAt(0)?.toUpperCase() || "C"}
          </div>

          <div className="text-center sm:text-left">
            <p className="text-[9px] uppercase tracking-[0.25em] text-[#9A8060]">
              Franci.T {isVI ? "Thành viên" : "Member"}
            </p>

            <h2 className="mt-2 font-display text-2xl">
              {customer?.name || (isVI ? "Khách hàng" : "Guest")}
            </h2>

            <p className="mt-1 text-sm text-[#777B73]">
              {customer?.email || ""}
            </p>
          </div>

          <div className="sm:ml-auto">
            <span className="inline-flex items-center border border-[#9A8060]/30 px-4 py-2 text-[10px] uppercase tracking-[0.15em] text-[#9A8060]">
              {customer?.membership || (isVI ? "Chưa có hạng" : "No tier assigned")}
            </span>
          </div>
        </section>

        {/* Personal information */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-6 py-5">
            <p className="text-[9px] uppercase tracking-[0.22em] text-[#9A8060]">
              {isVI ? "Thông tin tài khoản" : "Account information"}
            </p>

            <h2 className="mt-1 font-display text-xl">
              {isVI ? "Thông tin cá nhân" : "Personal Details"}
            </h2>
          </div>

          <div className="divide-y divide-[#1B2B21]/10 px-6">
            {profileItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-4 py-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F3F0E8]">
                  <span className="material-symbols-outlined text-xl text-[#9A8060]">
                    {item.icon}
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.15em] text-[#8A8C84]">
                    {item.label}
                  </p>

                  <p className="mt-1 break-words text-sm text-[#1B2B21]">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <ProfileForm
          key={customer?.id || "guest"}
          customer={customer}
          updateProfile={updateProfile}
          isVI={isVI}
        />
      </div>
    </CustomerLayout>
  );
}

export default CustomerProfile;
