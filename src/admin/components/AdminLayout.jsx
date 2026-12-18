

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { useLanguage } from "../../context/LanguageContext";
import AdminSidebar from "./AdminSidebar";
import AdminNotifications from "./AdminNotifications";

function AdminLayout({
  children,
  title = "Operations Overview",
  subtitle = "An overview of resort performance and activity.",
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const navigate = useNavigate();
  const { adminUser, logout } = useAdminAuth();
  const { ui } = useLanguage();
  const adminName = adminUser?.name || "Administrator";

  useEffect(() => {
    let previousScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - previousScrollY;
      if (currentScrollY < 80) setHeaderVisible(true);
      else if (Math.abs(scrollDelta) > 6) setHeaderVisible(scrollDelta < 0);
      previousScrollY = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const openAccountSwitcher = () => {
    setIsAccountMenuOpen(false);
    navigate("/admin/login", { state: { switchAccount: true } });
  };

  const signOut = async () => {
    setIsAccountMenuOpen(false);
    await logout();
    window.location.assign("/");
  };

  return (
    <div className="admin-shell min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#1B2B21] md:flex">
      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#07160D]/50 backdrop-blur-[1px] md:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`admin-header admin-header-glass sticky top-2.5 z-30 mx-3 my-2.5 flex min-h-[72px] items-center justify-between gap-3 rounded-[22px] px-3.5 py-3 transition-transform duration-500 ease-out md:top-3 md:my-3 md:h-[110px] md:min-h-[110px] md:gap-4 md:rounded-[28px] md:px-9 md:py-5 ${headerVisible ? "translate-y-0" : "-translate-y-full"}`}>
          <div className="flex min-w-0 items-center gap-3 md:gap-5">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setIsSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B2B21]/15 text-[#1B2B21] transition hover:border-[#A18456] hover:text-[#A18456] md:hidden"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-[9px] uppercase tracking-[0.24em] text-[#A18456]">
                  Franci.T Hills / Admin
                </p>
              </div>

              <h1 className="mt-0.5 truncate font-display text-xl leading-tight tracking-tight text-[#1B2B21] md:mt-1 md:text-3xl">
                {ui(title)}
              </h1>

              <p className="mt-0.5 truncate text-[11px] text-[#777B73] md:mt-1">
                {ui(subtitle)}
              </p>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <AdminNotifications />

            {/* ADMINISTRATOR ACCOUNT MENU */}
            <div className="relative">
              <button
              type="button"
              onClick={() => setIsAccountMenuOpen((open) => !open)}
              aria-expanded={isAccountMenuOpen}
              aria-label="Administrator profile"
              className="flex h-10 items-center gap-2 rounded-xl border border-[#1B2B21]/10 bg-white/75 py-1.5 pl-1.5 pr-2 text-[#1B2B21] backdrop-blur-sm transition hover:border-[#A18456] hover:bg-white/90 sm:pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1B2B21] font-display text-xs text-[#F3F0E8]">
                {adminName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[112px] truncate text-[11px] font-medium leading-none sm:block">
                {adminName}
              </span>
              <span className="material-symbols-outlined hidden text-base text-[#A18456] sm:block">
                {isAccountMenuOpen ? "expand_less" : "expand_more"}
              </span>
              </button>

              {isAccountMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[#1B2B21]/10 bg-[#FBFAF6]/95 p-2 shadow-xl backdrop-blur-md">
                  <div className="border-b border-[#1B2B21]/10 px-3 py-3">
                    <p className="truncate text-[11px] font-medium leading-none text-[#1B2B21]">
                      {adminName}
                    </p>
                    <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-[#777B73]">
                      {ui(adminUser?.role || "System Manager")}
                    </p>
                  </div>

                  <Link
                    to="/admin/profile"
                    onClick={() => setIsAccountMenuOpen(false)}
                    className="mt-1 flex items-center gap-3 px-3 py-3 text-[12px] font-medium text-[#1B2B21] transition hover:bg-[#F3F0E8] hover:text-[#8D7546]"
                  >
                    <span className="material-symbols-outlined text-lg text-[#A18456]">
                      person
                    </span>
                    <span className="leading-5" style={{ fontSize: "12px" }}>
                      {ui("Admin profile")}
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={openAccountSwitcher}
                    className="flex w-full items-center gap-3 whitespace-nowrap border-t border-[#1B2B21]/10 px-3 py-3 text-left text-[12px] font-medium text-[#1B2B21] transition hover:bg-[#F3F0E8] hover:text-[#8D7546]"
                  >
                    <span className="material-symbols-outlined text-lg text-[#A18456]">
                      switch_account
                    </span>
                    <span className="leading-5" style={{ fontSize: "12px" }}>
                      {ui("Switch account")}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-3 border-t border-[#1B2B21]/10 px-3 py-3 text-left text-[12px] font-medium text-[#8A4038] transition hover:bg-[#F5E2DF]/55 hover:text-[#742F29]"
                  >
                    <span className="material-symbols-outlined text-lg">
                      logout
                    </span>
                    <span className="leading-5" style={{ fontSize: "12px" }}>
                      {ui("Sign out")}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="relative w-full min-w-0 flex-1 px-3.5 py-4 md:px-8 md:py-7">
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center select-none md:pl-[260px]">
            <div className="flex items-center gap-6 opacity-[0.04] md:gap-8">
              <BrandMark variant="forest" className="h-36 w-36 md:h-48 md:w-48 lg:h-56 lg:w-56" />
              <span className="whitespace-nowrap font-display text-5xl tracking-tight text-[#1B2B21] md:text-7xl lg:text-8xl xl:text-9xl">
                Franci.T Hills
              </span>
            </div>
          </div>
          <div className="relative z-10">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
