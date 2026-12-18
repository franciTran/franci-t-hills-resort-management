
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import CustomerSidebar from "./CustomerSidebar";
import CustomerNotifications from "./CustomerNotifications";
import BrandMark from "./BrandMark";

function CustomerLayoutContent({
  children,
  title = "Member Overview",
  subtitle = "Your personal experience at Franci.T Hills.",
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { customer, logout } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const [profileOpen, setProfileOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isVI = language === "vi";

  useEffect(() => {
    let previousScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - previousScrollY;

      if (currentScrollY < 80) {
        setHeaderVisible(true);
      } else if (Math.abs(scrollDelta) > 6) {
        setHeaderVisible(scrollDelta < 0);
      }

      previousScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const translations = {
    "Account Settings": "Cài đặt tài khoản",
    "Manage your account preferences and security.":
      "Quản lý tùy chọn và bảo mật tài khoản.",

    "Member Overview": "Tổng quan thành viên",
    "Your personal experience at Franci.T Hills.":
      "Trải nghiệm cá nhân tại Franci.T Hills.",

    "My Membership": "Hạng thành viên của tôi",
    "Your membership card and exclusive privileges.":
      "Thẻ thành viên và những đặc quyền dành riêng cho bạn.",

    "My Reservations": "Đặt chỗ của tôi",
    "Manage your personal resort reservations.":
      "Quản lý các đặt chỗ dịch vụ cá nhân tại khu nghỉ dưỡng.",

    "Loyalty Points": "Điểm thưởng",
    "Manage your rewards and membership points.":
      "Quản lý phần thưởng và điểm thành viên của bạn.",

    "My Profile": "Hồ sơ của tôi",
    "Your personal information and membership details.":
      "Thông tin cá nhân và chi tiết thành viên của bạn.",

    "Hotel & Resort": "Khách sạn & Khu nghỉ dưỡng",
    "Explore accommodations and find your perfect stay.":
      "Khám phá các lựa chọn lưu trú và tìm không gian nghỉ dưỡng phù hợp.",

    "Golf Experience": "Trải nghiệm Golf",
    "Discover the courses and plan your next round.":
      "Khám phá các sân golf và lên kế hoạch cho vòng chơi tiếp theo.",

    "Wellness & Spa": "Chăm sóc sức khỏe & Spa",
    "Discover treatments designed around your wellbeing.":
      "Khám phá các liệu trình chăm sóc sức khỏe và thư giãn.",

    "Dining & Restaurant": "Ẩm thực & Nhà hàng",
    "Discover dining spaces and plan your resort experience.":
      "Khám phá không gian ẩm thực và lên kế hoạch trải nghiệm tại khu nghỉ dưỡng.",

    "Help & Support": "Trợ giúp & Hỗ trợ",
    "We're here to help with your resort experience.":
    "Chúng tôi luôn sẵn sàng hỗ trợ trải nghiệm của bạn tại khu nghỉ dưỡng.",

    "Offers & Promotions": "Ưu đãi & Khuyến mãi",
    "Discover exclusive resort experiences and offers.":
    "Khám phá những trải nghiệm và ưu đãi tại khu nghỉ dưỡng.",
    "Discover current resort offers.": "Khám phá các ưu đãi hiện có tại khu nghỉ dưỡng.",

    "Leisure Experiences": "Trải nghiệm giải trí",
    "Plan memorable moments beyond your stay.":
      "Lên kế hoạch cho những khoảnh khắc đáng nhớ trong kỳ nghỉ.",
  };

  const pageTitle = isVI ? translations[title] || title : title;
  const pageSubtitle = isVI
    ? translations[subtitle] || subtitle
    : subtitle;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="customer-shell min-h-screen bg-[#F3F0E8] text-[#1B2B21] md:flex">
      <CustomerSidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* HEADER */}
        <header
          className={`customer-header-glass sticky top-2 z-30 mx-3 my-2 flex min-h-[72px] items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-transform duration-500 ease-out md:top-3 md:my-3 md:h-[110px] md:gap-5 md:rounded-[28px] md:px-10 md:py-5 ${
            headerVisible ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={isVI ? "Mở menu" : "Open menu"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B2B21]/15 bg-white/65 text-[#1B2B21] transition hover:bg-white md:hidden"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>

            <div className="min-w-0">
              <p className="mb-0.5 truncate text-[9px] uppercase tracking-[0.22em] text-[#A18456] md:mb-2 md:tracking-[0.26em]">
                Franci.T Hills / {isVI ? "Thành viên" : "Member"}
              </p>

              <h1 className="truncate font-display text-lg leading-tight tracking-tight text-[#1B2B21] sm:text-xl md:text-3xl">
                {pageTitle}
              </h1>

              <p className="mt-1 hidden text-[11px] text-[#777B73] sm:block">
                {pageSubtitle}
              </p>
            </div>
          </div>

          {/* HEADER ACTIONS */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <CustomerNotifications />
            {/* PROFILE DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                className="flex max-w-[220px] items-center gap-3 rounded-xl border border-[#1B2B21]/15 bg-white/55 py-2 pl-2 pr-2 backdrop-blur-sm transition hover:border-[#A18456] hover:bg-white/75"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5ECE2] font-display text-xs text-[#1B2B21]">
                  {(customer?.name || "M").charAt(0).toUpperCase()}
                </span>
                <span className="hidden truncate text-xs font-medium sm:inline">
                  {customer?.name || "Member"}
                </span>

                <span className="material-symbols-outlined text-base">
                  {profileOpen ? "expand_less" : "expand_more"}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#1B2B21]/10 bg-[#FBFAF6]/95 p-4 shadow-lg backdrop-blur-md">
                  <p className="text-sm font-medium">
                    {customer?.name}
                  </p>

                  <p className="mt-1 truncate text-[10px] text-[#777B73]">
                    {customer?.email}
                  </p>

                  <div className="mt-4 border-y border-[#1B2B21]/10 py-3">
                    <p className="text-[9px] uppercase tracking-widest text-[#777B73]">
                      {isVI ? "Hạng thành viên" : "Membership level"}
                    </p>

                    <p className="mt-1 font-display text-xl">
                      {customer?.membership || (isVI ? "Chưa có hạng" : "No tier assigned")}
                    </p>

                    <p className="mt-2 text-[10px] text-[#777B73]">
                      ID: {customer?.membershipId || "—"}
                    </p>

                    <p className="mt-1 text-[10px] text-[#777B73]">
                      {isVI ? "Điểm thưởng" : "Points"}:{" "}
                      {customer?.points ?? 0}
                    </p>
                  </div>

                  <Link
                    to="/account/profile"
                    onClick={() => setProfileOpen(false)}
                    className="mt-3 flex items-center gap-2 py-2 text-xs hover:text-[#9A8054]"
                  >
                    <span className="material-symbols-outlined text-base">
                      person
                    </span>
                    {isVI ? "Hồ sơ của tôi" : "My Profile"}
                  </Link>

                  <Link
                    to="/account/membership"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 py-2 text-xs hover:text-[#9A8054]"
                  >
                    <span className="material-symbols-outlined text-base">
                      workspace_premium
                    </span>
                    {isVI ? "Hạng thành viên" : "Membership"}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full items-center gap-2 border-t border-[#1B2B21]/10 pt-3 text-left text-xs text-red-800 hover:text-red-600"
                  >
                    <span className="material-symbols-outlined text-base">
                      logout
                    </span>
                    {isVI ? "Đăng xuất" : "Sign out"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="relative w-full flex-1 px-5 py-6 md:px-8 md:py-7 lg:px-9">
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center select-none md:pl-[260px]">
            <div className="flex items-center gap-6 opacity-[0.04] md:gap-8">
              <BrandMark variant="forest" className="h-36 w-36 md:h-48 md:w-48 lg:h-56 lg:w-56" />
              <span className="whitespace-nowrap font-display text-5xl tracking-tight text-[#1B2B21] md:text-7xl lg:text-8xl xl:text-9xl">
                Franci.T Hills
              </span>
            </div>
          </div>
          <div
            key={location.pathname}
            className="customer-page-enter customer-page-content relative z-10 mx-auto w-full max-w-[1500px]"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default CustomerLayoutContent;
