
import { NavLink } from "react-router-dom";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import BrandMark from "./BrandMark";

const menuGroups = [
  {
    key: "overviewGroup",
    items: [
      {
        key: "overview",
        label: "Overview",
        path: "/account",
        icon: "dashboard",
      },
    ],
  },
  {
    key: "experiencesGroup",
    items: [
      {
        key: "reservations",
        label: "My Reservations",
        path: "/account/reservations",
        icon: "calendar_month",
      },
      {
        key: "hotel",
        label: "Hotel",
        path: "/account/hotel",
        icon: "hotel",
      },
      {
        key: "golf",
        label: "Golf",
        path: "/account/golf",
        icon: "golf_course",
      },
      {
        key: "wellness",
        label: "Wellness",
        path: "/account/wellness",
        icon: "spa",
      },
      {
        key: "dining",
        label: "Dining",
        path: "/account/dining",
        icon: "restaurant",
      },
      {
        key: "experiences",
        label: "Leisure Experiences",
        path: "/account/experiences",
        icon: "sailing",
      },
      {
        key: "golfAcademy",
        label: "Golf Academy",
        path: "/account/golf-academy",
        icon: "school",
      },
    ],
  },
  {
    key: "membershipGroup",
    items: [
      {
        key: "membership",
        label: "Membership",
        path: "/account/membership",
        icon: "workspace_premium",
      },
      {
        key: "points",
        label: "Loyalty Points",
        path: "/account/points",
        icon: "stars",
      },
      {
        key: "offers",
        label: "Offers & Promotions",
        path: "/account/offers",
        icon: "card_giftcard",
      },
    ],
  },
  {
    key: "accountGroup",
    items: [
      {
        key: "profile",
        label: "My Profile",
        path: "/account/profile",
        icon: "person",
      },
      {
        key: "settings",
        label: "Account Settings",
        path: "/account/settings",
        icon: "settings",
      },
      {
        key: "help",
        label: "Help & Support",
        path: "/account/help",
        icon: "support_agent",
      },
    ],
  },
];

const translations = {
  en: {
    overviewGroup: "OVERVIEW",
    experiencesGroup: "RESORT EXPERIENCES",
    membershipGroup: "MEMBERSHIP & REWARDS",
    accountGroup: "ACCOUNT & SUPPORT",

    overview: "Overview",
    reservations: "My Reservations",
    hotel: "Hotel",
    golf: "Golf",
    wellness: "Wellness",
    dining: "Dining",
    experiences: "Leisure Experiences",
    golfAcademy: "Golf Academy",
    membership: "Membership",
    points: "Loyalty Points",
    offers: "Offers & Promotions",
    profile: "My Profile",
    settings: "Account Settings",
    help: "Help & Support",

    title: "Member Experience",
    back: "Back to website",
    navigation: "Customer navigation",
  },

  vi: {
    overviewGroup: "TỔNG QUAN",
    experiencesGroup: "TRẢI NGHIỆM NGHỈ DƯỠNG",
    membershipGroup: "THÀNH VIÊN & ĐẶC QUYỀN",
    accountGroup: "TÀI KHOẢN & HỖ TRỢ",

    overview: "Tổng quan",
    reservations: "Đặt chỗ của tôi",
    hotel: "Khách sạn",
    golf: "Sân golf",
    wellness: "Chăm sóc sức khỏe",
    dining: "Ẩm thực",
    experiences: "Trải nghiệm giải trí",
    golfAcademy: "Học viện Golf",
    membership: "Thẻ thành viên",
    points: "Điểm tích lũy",
    offers: "Ưu đãi & Khuyến mãi",
    profile: "Hồ sơ cá nhân",
    settings: "Cài đặt tài khoản",
    help: "Trợ giúp & Hỗ trợ",

    title: "Khu vực thành viên",
    back: "Quay lại website",
    navigation: "Điều hướng khách hàng",
  },
};

function CustomerSidebar({ mobileOpen = false, onClose = () => {} }) {
  const { language } = useCustomerLanguage();
  const words = translations[language] || translations.en;

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#1B2B21]/40 backdrop-blur-[2px] md:hidden"
        />
      )}
      <aside
        className={`customer-sidebar-glass fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(86vw,320px)] shrink-0 flex-col transition-transform duration-300 ease-out md:static md:z-auto md:h-auto md:min-h-0 md:w-90 md:translate-x-0 md:sticky md:top-3 md:self-start ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >

      {/* BRAND */}
      <div className="flex h-[84px] items-center justify-between border-b border-[#1B2B21]/10 px-5 py-4 md:h-[110px] md:flex-col md:items-start md:justify-center md:px-7 md:py-6">
        <div>
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-2 whitespace-nowrap font-display text-xl tracking-tight text-[#1B2B21] transition-opacity hover:opacity-70 md:text-2xl"
          >
            <BrandMark className="h-9 w-9 md:h-11 md:w-11" />
            Franci.T Hills
          </NavLink>

          <div className="mt-2 flex items-center gap-3 md:mt-4">
            <span className="h-px w-6 bg-[#A18456] md:w-7" />
            <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#777B73]">
              {words.title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={language === "vi" ? "Đóng menu" : "Close menu"}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1B2B21]/15 text-[#1B2B21] transition hover:bg-[#1B2B21]/5 md:hidden"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* CUSTOMER NAVIGATION */}
      <nav
        aria-label={words.navigation}
        className="flex-1 space-y-7 overflow-y-auto px-4 py-7"
      >
        {menuGroups.map((group) => (
          <div key={group.key}>
            {/* GROUP TITLE */}
            <p className="mb-3 px-3 text-[9px] font-medium tracking-[0.2em] text-[#A18456]">
              {words[group.key]}
            </p>

            {/* GROUP ITEMS */}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/account"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    [
                      "flex w-full items-center gap-3 rounded-2xl border px-4 py-3",
                      "text-xs font-medium leading-5 tracking-[0.01em]",
                      "transition-all duration-200 ease-out",
                      isActive
                        ? "border-white/70 bg-white/55 !text-[#1B2B21] shadow-[0_6px_18px_rgba(27,43,33,0.09)] backdrop-blur-md"
                        : "border-transparent text-[#555B54] hover:bg-white/35 hover:text-[#1B2B21]",
                    ].join(" ")
                  }
                >
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined shrink-0 text-lg text-inherit"
                  >
                    {item.icon}
                  </span>

                  <span>{words[item.key] || item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* BACK TO WEBSITE */}
      <div className="border-t border-[#1B2B21]/10 p-5">
        <NavLink
          to="/"
          onClick={onClose}
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-xs font-medium text-[#555B54] transition-colors hover:bg-[#1B2B21]/5 hover:text-[#1B2B21]"
        >
          <span className="material-symbols-outlined shrink-0 text-lg">
            arrow_back
          </span>

          <span>{words.back}</span>
        </NavLink>
      </div>
    </aside>
    </>
  );
}

export default CustomerSidebar;
