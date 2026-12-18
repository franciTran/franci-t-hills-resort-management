
import { useEffect, useRef, useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useLanguage } from "../context/LanguageContext";

function AdminProfile() {
  const { adminUser, updateProfile } = useAdminAuth();
  const { language } = useLanguage();

  const isVietnamese = language === "vi";
  const fileInputRef = useRef(null);

  const [name, setName] = useState(
    adminUser?.name || "Administrator"
  );

  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [savedName, setSavedName] = useState(false);
  const [savedAvatar, setSavedAvatar] = useState(false);
  const [error, setError] = useState("");

  const currentName = adminUser?.name || "Administrator";
  const currentAvatar = adminUser?.avatar || "";
  const adminRole = adminUser?.role || "System Manager";

  useEffect(() => {
    setName(currentName);
  }, [currentName]);

  const text = {
    pageTitle: isVietnamese ? "Hồ sơ cá nhân" : "My Profile",
    pageSubtitle: isVietnamese
      ? "Quản lý thông tin tài khoản quản trị viên."
      : "Manage your administrator account information.",

    account: isVietnamese ? "TÀI KHOẢN" : "ACCOUNT",

    personalProfile: isVietnamese
      ? "Thông tin hồ sơ cá nhân"
      : "Personal Profile",

    introduction: isVietnamese
      ? "Xem và quản lý hồ sơ quản trị viên của bạn."
      : "View and manage your administrator profile.",

    accountStatus: isVietnamese
      ? "Trạng thái tài khoản"
      : "Account status",

    authenticated: isVietnamese
      ? "Đã xác thực"
      : "Authenticated",

    personalInformation: isVietnamese
      ? "Thông tin cá nhân"
      : "Personal Information",

    updateInformation: isVietnamese
      ? "Cập nhật thông tin hiển thị của tài khoản quản trị viên."
      : "Update your administrator display information.",

    fullName: isVietnamese ? "Họ và tên" : "Full Name",

    namePlaceholder: isVietnamese
      ? "Nhập họ và tên của bạn"
      : "Enter your full name",

    email: isVietnamese ? "Địa chỉ email" : "Email Address",

    emailNote: isVietnamese
      ? "Email hiện được quản lý bởi hệ thống xác thực."
      : "Email is currently managed by the authentication system.",

    role: isVietnamese
      ? "Vai trò quản trị"
      : "Administrator Role",

    save: isVietnamese ? "Lưu thay đổi" : "Save Changes",

    saveAvatar: isVietnamese
      ? "Lưu ảnh đại diện"
      : "Save Avatar",

    cancel: isVietnamese ? "Hủy" : "Cancel",

    choosePhoto: isVietnamese
      ? "Chọn ảnh đại diện"
      : "Choose profile photo",

    changePhoto: isVietnamese
      ? "Thay đổi ảnh"
      : "Change photo",

    avatarSuccess: isVietnamese
      ? "Cập nhật ảnh đại diện thành công."
      : "Avatar updated successfully.",

    nameSuccess: isVietnamese
      ? "Cập nhật thông tin thành công."
      : "Profile updated successfully.",

    invalidImage: isVietnamese
      ? "Vui lòng chọn ảnh JPG, PNG hoặc WEBP."
      : "Please select a JPG, PNG, or WEBP image.",

    imageTooLarge: isVietnamese
      ? "Ảnh không được vượt quá 1 MB."
      : "Image must not exceed 1 MB.",

    defaultRole: isVietnamese
      ? "Quản lý hệ thống"
      : "System Manager",
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSavedAvatar(false);

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(text.invalidImage);
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setError(text.imageTooLarge);
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setSelectedAvatar(reader.result);
    };

    reader.onerror = () => {
      setError(text.invalidImage);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleSaveAvatar = () => {
    if (!selectedAvatar) return;

    try {
      updateProfile({ avatar: selectedAvatar });
      setSelectedAvatar("");
      setSavedAvatar(true);
      setError("");
    } catch {
      setError(
        isVietnamese
          ? "Không thể lưu ảnh. Vui lòng chọn ảnh nhỏ hơn."
          : "Unable to save image. Please choose a smaller image."
      );
    }
  };

  const handleCancelAvatar = () => {
    setSelectedAvatar("");
    setError("");
    setSavedAvatar(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) return;

    try {
      await updateProfile({ name: trimmedName });
      setName(trimmedName);
      setSavedName(true);
      setError("");
    } catch (cause) {
      setError(cause.message);
    }
  };

  const avatarToDisplay = selectedAvatar || currentAvatar;
  const avatarInitial = currentName.charAt(0).toUpperCase();

  return (
    <AdminLayout
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
    >
      <div className="mx-auto max-w-5xl space-y-6">

        {/* PAGE INTRODUCTION */}
        <section className="border-b border-[#1B2B21]/10 pb-6">
          <p className="text-[9px] uppercase tracking-[0.24em] text-[#A18A5B]">
            FRANCI.T HILLS / {text.account}
          </p>

          <h2 className="mt-3 font-display text-3xl text-[#1B2B21]">
            {text.personalProfile}
          </h2>

          <p className="mt-2 text-sm text-[#777B73]">
            {text.introduction}
          </p>
        </section>

        {/* PROFILE CONTENT */}
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">

          {/* PROFILE SUMMARY */}
          <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
            <div className="flex flex-col items-center text-center">

              {/* AVATAR */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={text.changePhoto}
                  className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#B49A62]/60 bg-[#B49A62]/15"
                >
                  {avatarToDisplay ? (
                    <img
                      src={avatarToDisplay}
                      alt="Administrator avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-4xl text-[#B49A62]">
                      {avatarInitial}
                    </span>
                  )}

                  <span className="absolute inset-0 flex items-center justify-center bg-[#1B2B21]/55 text-white opacity-0 transition group-hover:opacity-100">
                    <span className="material-symbols-outlined text-2xl">
                      photo_camera
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={text.changePhoto}
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#FBFAF6] bg-[#B49A62] text-[#1B2B21] transition hover:bg-[#D8C49A]"
                >
                  <span className="material-symbols-outlined text-base">
                    photo_camera
                  </span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 text-[10px] font-medium uppercase tracking-wider text-[#8D7546] hover:text-[#1B2B21]"
              >
                {text.changePhoto}
              </button>

              <h3 className="mt-4 font-display text-xl text-[#1B2B21]">
                {currentName}
              </h3>

              <p className="mt-1 text-xs text-[#777B73]">
                {adminUser?.email}
              </p>

              <span className="mt-4 border border-[#B49A62]/30 bg-[#B49A62]/10 px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#8D7546]">
                {isVietnamese ? text.defaultRole : adminRole}
              </span>
            </div>

            {/* AVATAR ACTIONS */}
            {selectedAvatar && (
              <div className="mt-5 border-t border-[#1B2B21]/10 pt-4">
                <p className="mb-3 text-center text-[10px] text-[#777B73]">
                  {text.choosePhoto}
                </p>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAvatar}
                    className="w-full bg-[#1B2B21] px-3 py-2.5 text-xs font-medium text-[#F3F0E8] transition hover:bg-[#2B4032]"
                  >
                    {text.saveAvatar}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelAvatar}
                    className="w-full border border-[#1B2B21]/15 px-3 py-2.5 text-xs text-[#777B73] transition hover:bg-[#F3F0E8]"
                  >
                    {text.cancel}
                  </button>
                </div>
              </div>
            )}

            {savedAvatar && (
              <p className="mt-3 text-center text-xs text-[#66876C]">
                {text.avatarSuccess}
              </p>
            )}

            {error && (
              <p className="mt-3 text-center text-xs text-red-700">
                {error}
              </p>
            )}

            {/* ACCOUNT STATUS */}
            <div className="mt-7 border-t border-[#1B2B21]/10 pt-5">
              <p className="text-[9px] uppercase tracking-[0.18em] text-[#A18A5B]">
                {text.accountStatus}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#66876C]" />

                <span className="text-xs text-[#1B2B21]">
                  {text.authenticated}
                </span>
              </div>
            </div>
          </section>

          {/* EDIT PROFILE */}
          <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">

            <div className="border-b border-[#1B2B21]/10 px-6 py-5">
              <h3 className="font-display text-xl text-[#1B2B21]">
                {text.personalInformation}
              </h3>

              <p className="mt-1 text-xs text-[#777B73]">
                {text.updateInformation}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-6 p-6"
            >

              {/* FULL NAME */}
              <div>
                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-[#777B73]">
                  {text.fullName}
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setSavedName(false);
                  }}
                  required
                  className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-sm text-[#1B2B21] outline-none transition focus:border-[#B49A62]"
                  placeholder={text.namePlaceholder}
                />
              </div>

              {/* EMAIL */}
              <div>
                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-[#777B73]">
                  {text.email}
                </label>

                <input
                  type="email"
                  value={adminUser?.email || ""}
                  readOnly
                  className="w-full cursor-not-allowed border border-[#1B2B21]/10 bg-[#F3F0E8] px-4 py-3 text-sm text-[#777B73] outline-none"
                />

                <p className="mt-2 text-[10px] text-[#777B73]">
                  {text.emailNote}
                </p>
              </div>

              {/* ADMIN ROLE */}
              <div>
                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-[#777B73]">
                  {text.role}
                </label>

                <input
                  type="text"
                  value={
                    isVietnamese
                      ? text.defaultRole
                      : adminRole
                  }
                  readOnly
                  className="w-full cursor-not-allowed border border-[#1B2B21]/10 bg-[#F3F0E8] px-4 py-3 text-sm text-[#777B73] outline-none"
                />
              </div>

              {/* SAVE NAME */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 pt-5">

                <p className="text-xs text-[#66876C]">
                  {savedName ? text.nameSuccess : ""}
                </p>

                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="bg-[#1B2B21] px-6 py-3 text-xs font-medium text-[#F3F0E8] transition hover:bg-[#2B4032] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {text.save}
                </button>
              </div>

            </form>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminProfile;
