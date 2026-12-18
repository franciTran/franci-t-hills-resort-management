import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const vi = language === "vi";
  const { pathname } = useLocation();
  const showAdminEntry = pathname === "/";

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="fixed bottom-4 right-4 z-[40] sm:bottom-6 sm:right-6 md:z-[100]">
      {open && (
        <div
          id="resort-quick-controls"
          className="absolute bottom-0 right-14 w-56 rounded-[20px] border border-white/65 bg-[#FBFAF6]/82 p-3 text-[#1B2B21] shadow-[0_14px_36px_rgba(13,29,20,0.18)] backdrop-blur-xl sm:right-16"
        >
          <p className="px-2 pb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#9A8054]">
            Franci.T Hills
          </p>
          {showAdminEntry && <Link
            to="/admin"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-2.5 rounded-xl border border-[#1B2B21]/10 bg-white/45 px-3 text-xs font-medium transition hover:bg-white/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62]"
          >
            <span className="material-symbols-outlined text-lg text-[#A18456]" aria-hidden="true">dashboard</span>
            {vi ? "Quản trị" : "Admin"}
            <span className="material-symbols-outlined ml-auto text-base" aria-hidden="true">arrow_forward</span>
          </Link>}
          <div className={showAdminEntry ? "mt-3 border-t border-[#1B2B21]/10 pt-3" : ""}>
            <p className="mb-2 px-2 text-[9px] uppercase tracking-[0.16em] text-[#777B73]">
              {vi ? "Ngôn ngữ" : "Language"}
            </p>
            <div role="group" aria-label={vi ? "Chọn ngôn ngữ website" : "Choose website language"} className="flex gap-1 rounded-xl bg-[#1B2B21]/8 p-1">
              {["vi", "en"].map((option) => (
                <button
                  key={option}
                  type="button"
                  lang={option}
                  aria-label={option === "vi" ? "Tiếng Việt" : "English"}
                  aria-pressed={language === option}
                  onClick={() => { setLanguage(option); setOpen(false); }}
                  className={`min-h-10 flex-1 rounded-lg text-[11px] font-semibold uppercase tracking-[0.12em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62] ${language === option ? "bg-[#1B2B21] text-[#FBFAF6] shadow-sm" : "text-[#1B2B21] hover:bg-white/65"}`}
                >
                  {option === "vi" ? "VI" : "EN"}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? (vi ? "Đóng công cụ resort" : "Close resort controls") : (vi ? "Mở công cụ resort" : "Open resort controls")}
        aria-expanded={open}
        aria-controls={open ? "resort-quick-controls" : undefined}
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#B49A62]/65 bg-[#1B2B21]/88 text-[#F8F6F0] shadow-[0_8px_26px_rgba(13,29,20,0.22)] backdrop-blur-md transition-[background-color,box-shadow] duration-200 hover:bg-[#304735] hover:shadow-[0_10px_28px_rgba(13,29,20,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B49A62]"
      >
        <span className={`material-symbols-outlined text-xl transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true">expand_less</span>
      </button>
    </div>
  );
}
