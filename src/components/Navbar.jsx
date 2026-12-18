
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import BrandMark from "./BrandMark";

const searchSources = [
  { url: "/api/catalog/rooms", vi: "Phòng nghỉ", en: "Rooms", getTo: () => "/rooms" },
  { url: "/api/golf/courses", vi: "Sân golf", en: "Golf", getTo: (item) => `/golf/${item.id}` },
  { url: "/api/catalog/wellness", vi: "Chăm sóc sức khỏe", en: "Wellness", getTo: () => "/wellness" },
  { url: "/api/catalog/dining", vi: "Ẩm thực", en: "Dining", getTo: () => "/account/dining" },
  { url: "/api/catalog/experiences", vi: "Trải nghiệm", en: "Experiences", getTo: () => "/account/experiences" },
  { url: "/api/catalog/academy", vi: "Học viện Golf", en: "Golf Academy", getTo: () => "/account/golf-academy" },
];

function Navbar() {
  const [visible, setVisible] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileMounted, setMobileMounted] = useState(false);
  const [mobileVisible, setMobileVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const searchRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { customer, isAuthenticated, isLoading } = useCustomerAuth();

  const isVietnamese = language === "vi";
  const isReserve = location.pathname === "/reserve";

  const ensureCatalogLoaded = async () => {
    if (catalogLoaded || catalogLoading) return;
    setCatalogLoading(true);
    try {
      const responses = await Promise.all(
        searchSources.map(async (source) => {
          try {
            const res = await fetch(source.url);
            if (!res.ok) return [];
            const rows = await res.json();
            if (!Array.isArray(rows)) return [];
            return rows.map((row) => ({
              key: `${source.en}-${row.id || row.code || row.name}`,
              name: row.name || "",
              nameVI: row.nameVI || row.name || "",
              categoryVI: source.vi,
              categoryEN: source.en,
              to: source.getTo(row),
            }));
          } catch {
            return [];
          }
        })
      );
      setCatalogItems(responses.flat());
      setCatalogLoaded(true);
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    if (!searchOpen) return undefined;
    const handlePointerDown = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (mobileOpen) {
      const showTimer = window.setTimeout(() => setMobileMounted(true), 0);
      const animTimer = window.setTimeout(() => setMobileVisible(true), 20);
      return () => {
        window.clearTimeout(showTimer);
        window.clearTimeout(animTimer);
      };
    }
    const hideTimer = window.setTimeout(() => setMobileVisible(false), 0);
    const unmountTimer = window.setTimeout(() => setMobileMounted(false), 300);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileMounted) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMounted]);

  const trimmedQuery = query.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? catalogItems
      .filter((item) =>
        item.name.toLowerCase().includes(trimmedQuery)
        || item.nameVI.toLowerCase().includes(trimmedQuery)
        || item.categoryVI.toLowerCase().includes(trimmedQuery)
        || item.categoryEN.toLowerCase().includes(trimmedQuery)
      )
      .slice(0, 8)
    : catalogItems.slice(0, 6);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDifference = currentScrollY - lastScrollY;
      setScrolled(currentScrollY > 24);

      if (currentScrollY < 80) {
        setVisible(true);
      } else if (Math.abs(scrollDifference) > 5) {
        const nextVisible = scrollDifference < 0;
        setVisible(nextVisible);
        if (!nextVisible) setSearchOpen(false);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `font-body text-label-caps uppercase tracking-[0.12em] font-medium pb-1 border-b-2 transition-all duration-300 ${
      isReserve
        ? isActive
          ? "text-white border-white"
          : "text-white/80 border-transparent hover:text-white"
        : isActive
          ? "text-black border-black"
          : "text-black/80 border-transparent hover:text-black"
    }`;

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 flex justify-between items-center px-margin-mobile md:px-margin-desktop py-3 md:py-4 border-b transition-all duration-300 ease-in-out ${
        visible ? "translate-y-0" : "-translate-y-full"
      } ${
        scrolled
          ? isReserve
            ? "bg-[#1B2B21]/90 backdrop-blur-md border-white/10 md:bg-transparent md:backdrop-blur-none md:border-transparent"
            : "bg-[#F3F0E8]/92 backdrop-blur-md border-[#1B2B21]/10 shadow-sm md:bg-transparent md:backdrop-blur-none md:border-transparent md:shadow-none"
          : "bg-transparent border-transparent"
      }`}
    >
      <Link to="/" aria-label="Franci.T Hills Golf & Resort" className="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-75">
        <BrandMark variant={isReserve ? "ivory" : "forest"} className="h-12 w-12 md:h-18 md:w-18 xl:h-20 xl:w-20" />
        <span className={`hidden flex-col xl:flex ${isReserve ? "text-[#F3F0E8]" : "text-[#1B2B21]"}`}>
          <span className="font-display text-[22px] leading-none tracking-tight">Franci.T Hills</span>
          <span className={`mt-1 text-[8px] font-medium uppercase tracking-[0.22em] ${isReserve ? "text-[#D4BD90]" : "text-[#9A8054]"}`}>Golf &amp; Resort</span>
        </span>
      </Link>
      {/* DESKTOP NAVIGATION */}
      <div className="ml-auto hidden md:flex items-center gap-6 xl:gap-8">
        {/* TRANSPARENT SEARCH */}
        <div ref={searchRef} className="relative flex items-center">
          <div
            className={`flex items-center gap-2 border-b pb-1 transition-all duration-300 ${
              isReserve
                ? "border-white/40 text-white focus-within:border-white"
                : "border-black/25 text-black focus-within:border-black"
            }`}
          >
            <span className="material-symbols-outlined text-[16px] opacity-75">search</span>
            <input
              type="search"
              value={query}
              onFocus={() => {
                setSearchOpen(true);
                ensureCatalogLoaded();
              }}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
                ensureCatalogLoaded();
              }}
              placeholder={isVietnamese ? "Tìm dịch vụ..." : "Search services..."}
              aria-label={isVietnamese ? "Tìm kiếm dịch vụ trong resort" : "Search resort services"}
              className={`w-28 bg-transparent font-body text-xs outline-none transition-all duration-300 focus:w-44 xl:w-36 xl:focus:w-48 ${
                isReserve ? "text-white placeholder:text-white/65" : "text-black placeholder:text-black/55"
              }`}
            />
          </div>

          {searchOpen && visible && (
            <div className="absolute left-0 top-full z-50 mt-3 w-80 border border-[#1B2B21]/15 bg-[#FBFAF6] shadow-[0_20px_45px_rgba(27,43,33,0.14)]">
              <div className="border-b border-[#1B2B21]/10 px-4 py-2.5 text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
                {catalogLoading
                  ? (isVietnamese ? "Đang tải dịch vụ…" : "Loading services…")
                  : trimmedQuery
                    ? (isVietnamese ? `Kết quả cho "${query.trim()}"` : `Results for "${query.trim()}"`)
                    : (isVietnamese ? "Dịch vụ nổi bật" : "Featured services")}
              </div>
              {!catalogLoading && !searchResults.length ? (
                <p className="px-4 py-5 text-xs text-[#777B73]">
                  {isVietnamese ? "Không tìm thấy dịch vụ phù hợp." : "No matching services found."}
                </p>
              ) : (
                <ul className="max-h-80 divide-y divide-[#1B2B21]/10 overflow-y-auto">
                  {searchResults.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                          navigate(item.to);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F3F0E8]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-base text-[#1B2B21]">
                            {isVietnamese ? item.nameVI : item.name}
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#806637]">
                            {isVietnamese ? item.categoryVI : item.categoryEN}
                          </p>
                        </div>
                        <span className="material-symbols-outlined text-base text-[#777B73]">arrow_forward</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <NavLink to="/" end className={navLinkClass}>
          {isVietnamese ? "Khu nghỉ dưỡng" : "The Estate"}
        </NavLink>

        <NavLink to="/rooms" className={navLinkClass}>
          {isVietnamese ? "Khách sạn" : "Rooms"}
        </NavLink>

        <NavLink to="/wellness" className={navLinkClass}>
          {isVietnamese ? "Chăm sóc sức khỏe" : "Wellness"}
        </NavLink>

        <NavLink to="/golf" className={navLinkClass}>
          {isVietnamese ? "Sân golf" : "Golf"}
        </NavLink>

        <NavLink
          to="/inquire"
          className={({ isActive }) =>
            `${navLinkClass({ isActive })} ml-4`
          }
        >
          {isVietnamese ? "Liên hệ" : "Inquire"}
        </NavLink>

        {/* RESERVE + CUSTOMER ACCOUNT */}
        <div className="relative -top-[3px] flex items-center gap-3">
          <Link
            to="/reserve"
            style={{
              color: "#FFFFFF",
              backgroundColor: "#1B2B21",
            }}
            className="whitespace-nowrap rounded-xl px-6 py-3 font-body text-label-caps font-medium uppercase tracking-[0.12em] shadow-[0_4px_16px_rgba(27,43,33,0.12)] transition-[opacity,box-shadow] duration-200 hover:opacity-90 hover:shadow-[0_6px_20px_rgba(27,43,33,0.18)]"
          >
            {isVietnamese ? "Đặt chỗ" : "Reserve"}
          </Link>

          <Link
            to={isAuthenticated ? "/account" : "/login"}
            className={`max-w-[220px] truncate whitespace-nowrap rounded-xl border px-5 py-3 font-body text-label-caps font-medium uppercase tracking-[0.12em] shadow-[0_4px_16px_rgba(27,43,33,0.08)] backdrop-blur-[5px] transition-[background-color,border-color,box-shadow] duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62] ${
              isReserve
                ? "border-white/40 bg-[#1B2B21]/28 text-white hover:bg-[#1B2B21]/45"
                : "border-white/45 bg-[#F3F0E8]/28 text-[#1B2B21] hover:border-[#B49A62]/60 hover:bg-[#F3F0E8]/45"
            }`}
          >
            {isLoading
              ? "…"
              : isAuthenticated
                ? customer?.name?.trim() || customer?.email
                : isVietnamese ? "Đăng nhập" : "Login"}
          </Link>
        </div>
      </div>

      {/* MOBILE MENU BUTTON */}
      <button
        type="button"
        onClick={() => {
          setMobileOpen(true);
          ensureCatalogLoaded();
        }}
        style={{
          color: isReserve ? "#FFFFFF" : "#1B2B21",
        }}
        className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl border border-current/20 backdrop-blur-[4px] transition hover:opacity-80 md:hidden"
        aria-expanded={mobileOpen}
        aria-label={
          isVietnamese ? "Mở menu điều hướng" : "Open navigation menu"
        }
      >
        <span className="material-symbols-outlined">menu</span>
      </button>

      {mobileMounted && createPortal(
        <div className="fixed inset-0 z-50 flex justify-end md:hidden" role="dialog" aria-modal="true" aria-label={isVietnamese ? "Menu điều hướng" : "Navigation menu"}>
          <div
            className={`fixed inset-0 bg-[#1B2B21]/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
              mobileVisible ? "opacity-100" : "opacity-0"
            }`}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={`relative z-10 flex h-full w-full max-w-[360px] flex-col border-l border-[#1B2B21]/15 bg-[#FBFAF6] shadow-[-20px_0_60px_rgba(27,43,33,0.2)] transition-transform duration-300 ease-out ${
              mobileVisible ? "translate-x-0" : "translate-x-full"
            }`}
          >
            {/* Mobile Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#A18456]/30 bg-[#1B2B21] px-6 py-5 text-[#FBFAF6]">
              <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3">
                <BrandMark variant="ivory" className="h-11 w-11 shrink-0" />
                <div>
                  <p className="font-display text-xl leading-none">Franci.T Hills</p>
                  <p className="mt-1 text-[8px] uppercase tracking-[0.24em] text-[#C7AD83]">Golf &amp; Resort</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={isVietnamese ? "Đóng menu" : "Close menu"}
                className="flex h-9 w-9 items-center justify-center border border-white/20 text-[#FBFAF6] transition hover:border-[#C7AD83]"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Mobile Search */}
            <div className="border-b border-[#1B2B21]/10 bg-[#F8F6F0] px-6 py-4">
              <div className="flex items-center gap-2 border-b border-[#1B2B21]/25 pb-2 focus-within:border-[#1B2B21]">
                <span className="material-symbols-outlined text-[18px] text-[#806637]">search</span>
                <input
                  type="search"
                  value={query}
                  onFocus={ensureCatalogLoaded}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    ensureCatalogLoaded();
                  }}
                  placeholder={isVietnamese ? "Tìm dịch vụ trong resort..." : "Search resort services..."}
                  aria-label={isVietnamese ? "Tìm kiếm dịch vụ" : "Search services"}
                  className="w-full bg-transparent font-body text-sm text-[#1B2B21] outline-none placeholder:text-[#777B73]"
                />
              </div>

              {trimmedQuery && (
                <div className="mt-3 max-h-48 overflow-y-auto border border-[#1B2B21]/10 bg-[#FBFAF6]">
                  {catalogLoading ? (
                    <p className="px-3 py-3 text-xs text-[#777B73]">{isVietnamese ? "Đang tải dịch vụ…" : "Loading services…"}</p>
                  ) : !searchResults.length ? (
                    <p className="px-3 py-3 text-xs text-[#777B73]">{isVietnamese ? "Không tìm thấy dịch vụ phù hợp." : "No matching services found."}</p>
                  ) : (
                    <ul className="divide-y divide-[#1B2B21]/10">
                      {searchResults.map((item) => (
                        <li key={item.key}>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileOpen(false);
                              setQuery("");
                              navigate(item.to);
                            }}
                            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-[#F3F0E8]"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-display text-base text-[#1B2B21]">{isVietnamese ? item.nameVI : item.name}</p>
                              <p className="text-[9px] uppercase tracking-[0.14em] text-[#806637]">{isVietnamese ? item.categoryVI : item.categoryEN}</p>
                            </div>
                            <span className="material-symbols-outlined text-base text-[#777B73]">arrow_forward</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex-1 overflow-y-auto px-6 py-4" aria-label={isVietnamese ? "Điều hướng di động" : "Mobile navigation"}>
              <ul className="divide-y divide-[#1B2B21]/10">
                {[
                  ["/", isVietnamese ? "Khu nghỉ dưỡng" : "The Estate", true],
                  ["/rooms", isVietnamese ? "Khách sạn" : "Rooms", false],
                  ["/wellness", isVietnamese ? "Chăm sóc sức khỏe" : "Wellness", false],
                  ["/golf", isVietnamese ? "Sân golf" : "Golf", false],
                  ["/inquire", isVietnamese ? "Liên hệ" : "Inquire", false],
                ].map(([to, label, exact]) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={exact}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between py-4 font-display text-2xl transition ${
                          isActive ? "text-[#806637]" : "text-[#1B2B21] hover:text-[#806637]"
                        }`
                      }
                    >
                      <span>{label}</span>
                      <span className="material-symbols-outlined text-lg opacity-50">arrow_forward</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Mobile Footer CTAs */}
            <div className="space-y-2.5 border-t border-[#1B2B21]/10 bg-[#F8F6F0] px-6 py-5">
              <Link
                to="/reserve"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-xl bg-[#1B2B21] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-white transition hover:opacity-90"
              >
                {isVietnamese ? "Đặt chỗ ngay" : "Reserve"}
              </Link>
              <Link
                to={isAuthenticated ? "/account" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-xl border border-[#1B2B21]/25 bg-[#FBFAF6] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#1B2B21] transition hover:border-[#A18456]"
              >
                {isLoading
                  ? "…"
                  : isAuthenticated
                    ? customer?.name?.trim() || customer?.email
                    : isVietnamese ? "Đăng nhập" : "Login"}
              </Link>
            </div>
          </aside>
        </div>,
        document.body
      )}
    </nav>
  );
}

export default Navbar;
