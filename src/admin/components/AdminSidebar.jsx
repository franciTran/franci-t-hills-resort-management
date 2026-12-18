
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";
import { useAdminAuth } from "../../context/AdminAuthContext";
import BrandMark from "../../components/BrandMark";

const menuGroups = [
  {
    title: "workspace",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        path: "/admin",
        icon: "dashboard",
      },
    ],
  },
  {
    title: "operations",
    items: [
      { key: "reservations", label: "Reservations", path: "/admin/reservations", icon: "calendar_month" },
      { key: "hotel", label: "Hotel", path: "/admin/hotel", icon: "hotel" },
      { key: "golf", label: "Golf", path: "/admin/golf", icon: "golf_course" },
      { key: "academy", label: "Golf Academy", path: "/admin/academy", icon: "school" },
      { key: "wellness", label: "Wellness", path: "/admin/wellness", icon: "spa" },
      { key: "dining", label: "Dining", path: "/admin/dining", icon: "restaurant" },
      { key: "experiences", label: "Experiences", path: "/admin/experiences", icon: "sailing" },
    ],
  },
  {
    title: "management",
    items: [
      { key: "customers", label: "Customers", path: "/admin/customers", icon: "groups" },
      { key: "staff", label: "Staff", path: "/admin/staff", icon: "badge" },
      { key: "finance", label: "Finance", path: "/admin/finance", icon: "payments" },
      { key: "loyalty", label: "Membership & Rewards", path: "/admin/loyalty", icon: "workspace_premium" },
      { key: "ai", label: "AI Conversations", path: "/admin/ai", icon: "smart_toy" },
      { key: "analytics", label: "Analytics", path: "/admin/analytics", icon: "analytics" },
      { key: "inventory", label: "Inventory", path: "/admin/inventory", icon: "inventory_2" },
    ],
  },
];

const sidebarTranslations = {
  en: {
    dashboard: "Dashboard",
    reservations: "Reservations",
    hotel: "Hotel",
    golf: "Golf",
    academy: "Golf Academy",
    wellness: "Wellness",
    dining: "Dining",
    experiences: "Experiences",
    customers: "Customers",
    staff: "Staff",
    finance: "Finance",
    loyalty: "Membership & Rewards",
    ai: "AI Conversations",
    analytics: "Analytics",
    inventory: "Inventory",
    workspace: "Workspace",
    operations: "Operations",
    management: "Management",
    administration: "RESORT MANAGEMENT",
    controlCenter: "ADMIN CONTROL CENTER",
    administrator: "Administrator",
    systemManager: "System Manager",
    accountSettings: "Account Settings",
    notifications: "Notifications",
    myProfile: "My Profile",
    back: "Back to website",
  },
  vi: {
    dashboard: "Tổng quan",
    reservations: "Đặt chỗ",
    hotel: "Khách sạn",
    golf: "Sân golf",
    academy: "Học viện Golf",
    wellness: "Chăm sóc sức khỏe",
    dining: "Ẩm thực",
    experiences: "Trải nghiệm giải trí",
    customers: "Khách hàng",
    staff: "Nhân viên",
    finance: "Tài chính",
    loyalty: "Thành viên & Điểm thưởng",
    ai: "Hội thoại AI",
    analytics: "Phân tích",
    inventory: "Kho hàng",
    workspace: "Không gian làm việc",
    operations: "Vận hành",
    management: "Quản lý",
    administration: "QUẢN TRỊ KHU NGHỈ DƯỠNG",
    controlCenter: "TRUNG TÂM ĐIỀU HÀNH",
    administrator: "Quản trị viên",
    systemManager: "Quản lý hệ thống",
    accountSettings: "Cài đặt tài khoản",
    notifications: "Thông báo",
    myProfile: "Hồ sơ cá nhân",
    back: "Quay lại website",
  },
};

function AdminSidebar({ isOpen = false, onClose = () => {} }) {
  const { language } = useLanguage();
  const { adminUser } = useAdminAuth();

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const words = sidebarTranslations[language] || sidebarTranslations.en;

  const adminName = adminUser?.name || words.administrator;
  const adminRole = adminUser?.role || words.systemManager;
  const adminInitial = adminName.charAt(0).toUpperCase();
  const adminAvatar = adminUser?.avatar || "";

  return (
    <aside
      className={`admin-sidebar-glass fixed inset-y-0 left-0 z-50 flex h-screen w-[292px] shrink-0 flex-col overflow-hidden bg-[#102017] text-[#F3F0E8] shadow-2xl transition-transform duration-300 ease-out md:sticky md:top-3 md:z-auto md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >

      {/* BRAND */}
      <div className="flex h-[110px] shrink-0 flex-col justify-center border-b border-white/10 px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <NavLink
            to="/admin"
            onClick={onClose}
            className="flex items-center gap-2 font-display text-[27px] leading-none tracking-tight text-[#F8F6F0] transition-opacity hover:opacity-75"
          >
            <BrandMark variant="ivory" className="h-11 w-11" />
            Franci.T Hills
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin navigation"
            className="flex h-8 w-8 items-center justify-center text-[#CBB889] transition hover:bg-white/10 md:hidden"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="h-px w-8 bg-[#B49A62]" />
          <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#CBB889]">
            {words.administration}
          </p>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-8 overflow-y-auto px-4 py-7"
      >
        {menuGroups.map((group) => (
          <div key={group.title}>
            <div className="mb-3 flex items-center gap-3 px-3">
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#AEB9AB]">
                {words[group.title]}
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    [
                      "group relative flex min-h-[44px] items-center gap-3 rounded-xl border-l-2 px-3 py-2.5",
                      "text-xs font-medium transition-all duration-200 ease-out",
                      isActive
                        ? "border-[#B49A62] bg-white/[0.08] text-[#F8F6F0]"
                        : "border-transparent text-[#C8D0C6] hover:bg-white/[0.06] hover:text-white",
                    ].join(" ")
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={[
                          "material-symbols-outlined shrink-0 text-[19px] transition-colors",
                          isActive
                            ? "text-[#D8C49A]"
                            : "text-[#A99261] group-hover:text-[#D8C49A]",
                        ].join(" ")}
                      >
                        {item.icon}
                      </span>

                      <span className="flex-1">
                        {words[item.key] || item.label}
                      </span>

                      {isActive && (
                        <span className="material-symbols-outlined text-base">
                          chevron_right
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ACCOUNT DROPDOWN */}
      <div className="relative border-t border-[#D8C49A]/15 bg-gradient-to-t from-[#193124]/80 to-transparent px-3 pb-3 pt-4">

        {isProfileOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl border border-[#B49A62]/30 bg-[#173026]/95 p-2 shadow-[0_16px_36px_rgba(0,0,0,0.25)] backdrop-blur-xl">
            <div className="border-b border-white/10 px-3 py-3">
              <p className="text-xs font-medium text-[#F3F0E8]">
                {adminName}
              </p>

              <p className="mt-1 text-[9px] text-[#A6AD9F]">
                {adminRole}
              </p>
            </div>

            <NavLink
              to="/admin/settings?tab=property"
              onClick={() => { setIsProfileOpen(false); onClose(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#D0D6CC] transition hover:bg-white/10 hover:text-[#D8C49A]"
            >
              <span className="material-symbols-outlined text-lg text-[#B49A62]">
                settings
              </span>
              {words.accountSettings}
            </NavLink>

            <NavLink
              to="/admin/settings?tab=notifications"
              onClick={() => { setIsProfileOpen(false); onClose(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#D0D6CC] transition hover:bg-white/10 hover:text-[#D8C49A]"
            >
              <span className="material-symbols-outlined text-lg text-[#B49A62]">
                notifications
              </span>
              {words.notifications}
            </NavLink>

            <div className="my-1 h-px bg-white/10" />

            {/* MY PROFILE */}
            <NavLink
              to="/admin/profile"
              onClick={() => { setIsProfileOpen(false); onClose(); }}
              className={({ isActive }) =>
                [
                  "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs transition",
                  isActive
                    ? "bg-white/10 text-[#D8C49A]"
                    : "text-[#D0D6CC] hover:bg-white/10 hover:text-[#D8C49A]",
                ].join(" ")
              }
            >
              <span className="material-symbols-outlined text-lg text-[#B49A62]">
                person
              </span>
              {words.myProfile}
            </NavLink>
          </div>
        )}

        {/* ADMINISTRATOR BUTTON */}
        <button
          type="button"
          onClick={() => setIsProfileOpen((prev) => !prev)}
          aria-expanded={isProfileOpen}
          aria-label="Open administrator menu"
          className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-3 text-left shadow-[inset_0_1px_rgba(255,255,255,0.08)] transition-colors hover:border-[#B49A62]/40 hover:bg-white/[0.11] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#B49A62]/70 bg-[#B49A62]/15 p-0.5">
            {adminAvatar ? (
              <img
                src={adminAvatar}
                alt="Administrator avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-display text-lg text-[#D8C49A]">
                {adminInitial}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F3F0E8]">
              {adminName}
            </p>

            <p className="mt-1 truncate text-[9px] tracking-[0.04em] text-[#B6C3B2]">
              {adminRole}
            </p>
          </div>

          <span className={`material-symbols-outlined flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-base text-[#D8C49A] transition-transform duration-200 ${isProfileOpen ? "rotate-180" : ""}`}>
            keyboard_arrow_up
          </span>
        </button>

        {/* BACK TO WEBSITE */}
        <NavLink
          to="/"
          onClick={onClose}
          className="mt-2 flex min-h-11 items-center gap-3 rounded-xl px-3 text-xs font-medium text-[#D0D9CD] transition-colors hover:bg-white/[0.07] hover:text-[#F3F0E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62]"
        >
          <span className="material-symbols-outlined text-lg text-[#C7AD83]">
            arrow_back
          </span>
          <span>{words.back}</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default AdminSidebar;
