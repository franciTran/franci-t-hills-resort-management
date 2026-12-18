import Translate from "../components/Translate";
import BrandMark from "../components/BrandMark";

import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function AdminAccess() {
  const { text } = useLanguage();
  return (
    <main className="min-h-screen bg-[#F3F0E8] text-[#1B2B21]">
      {/* HEADER */}
      <header className="flex items-center justify-between border-b border-[#1B2B21]/10 px-6 py-5 md:px-12">
        <Link
          to="/"
          className="flex items-center gap-2 font-display text-lg tracking-wide transition-opacity hover:opacity-70"
        >
          <BrandMark className="h-11 w-11" />
          FRANCI.T HILLS
        </Link>

        {/* MANAGER LOGIN */}
        <Link
          to="/admin/login"
          aria-label={text("Manager login", "Đăng nhập quản lý")}
          title={text("Manager login", "Đăng nhập quản lý")}
          className="flex h-10 w-10 items-center justify-center bg-[#1B2B21] text-sm font-medium text-white transition-colors hover:bg-[#2B4032]"
        >
          A
        </Link>
      </header>

      {/* MAIN CONTENT */}
      <section className="flex min-h-[80vh] items-center justify-center px-6 py-16">
        <div className="w-full max-w-xl border border-[#1B2B21]/10 bg-[#FFFEFA] p-8 sm:p-12">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#9A8054]">
            FRANCI.T HILLS GOLF & RESORT
          </p>

          <h1 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">
            <Translate>Welcome to the estate</Translate>
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#777B73]">
            {text("Discover our golf course, wellness experiences, dining, and accommodation at Franci.T Hills Golf & Resort.", "Khám phá sân golf, trải nghiệm chăm sóc sức khỏe, ẩm thực và lưu trú tại Franci.T Hills Golf & Resort.")}
          </p>

          <Link
            to="/"
            className="mt-8 flex items-center justify-center gap-2 border border-[#1B2B21]/15 px-5 py-4 text-sm transition-colors hover:bg-[#F3F0E8]"
          >
            <span className="material-symbols-outlined text-lg">
              arrow_back
            </span>
            <Translate>Return to website</Translate>
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#1B2B21]/10 px-6 py-5 text-center text-[10px] uppercase tracking-[0.15em] text-[#777B73]">
        Franci.T Hills Golf & Resort
      </footer>
    </main>
  );
}
