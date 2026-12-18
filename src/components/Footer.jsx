import Translate from "./Translate";

import { Link } from "react-router-dom";
import BrandMark from "./BrandMark";

function Footer() {
  return (
    <footer className="grid grid-cols-12 gap-3 border-t border-white/10 bg-[#1B2B21] px-5 py-6 text-[#F3F0E8] md:gap-6 md:px-16 md:py-24">
      {/* BRAND */}
      <div className="col-span-12 md:col-span-5">
        <div className="flex items-center gap-3 md:block">
        <Link to="/" aria-label="Franci.T Hills Golf & Resort" className="inline-flex transition-opacity hover:opacity-75">
          <BrandMark variant="ivory" className="h-10 w-10 md:h-24 md:w-24" />
        </Link>
        <Link
          to="/"
          className="block font-display text-2xl uppercase tracking-tighter text-[#F3F0E8]/85 transition-colors duration-300 hover:text-[#F3F0E8] md:text-8xl md:text-[#F3F0E8]/70"
        >
          Franci.T
        </Link>

        </div>
        <p className="mt-2 text-[11px] text-[#D4D0C5]/75 md:mt-8 md:text-sm md:text-[#D4D0C5]/80">
          <Translate>© 2026 Franci.T Hills Golf & Resort. All rights reserved.</Translate>
        </p>
      </div>

      {/* FOOTER LINKS */}
      <div className="col-span-12 grid grid-cols-2 gap-x-5 gap-y-1.5 border-t border-white/10 pt-3 pr-16 md:col-span-7 md:flex md:flex-wrap md:items-end md:justify-end md:gap-x-8 md:gap-y-4 md:border-0 md:pt-0 md:pr-0">
        <Link
          to="/privacy"
          className="text-xs text-[#F3F0E8]/80 transition-colors hover:text-white md:text-sm"
        >
          <Translate>Privacy</Translate>
        </Link>

        <Link
          to="/terms"
          className="text-xs text-[#F3F0E8]/80 transition-colors hover:text-white md:text-sm"
        >
          <Translate>Terms</Translate>
        </Link>

        <Link
          to="/careers"
          className="text-xs text-[#F3F0E8]/80 transition-colors hover:text-white md:text-sm"
        >
          <Translate>Careers</Translate>
        </Link>

        <Link
          to="/sustainability"
          className="text-xs text-[#F3F0E8]/80 transition-colors hover:text-white md:text-sm"
        >
          <Translate>Sustainability</Translate>
        </Link>
      </div>
    </footer>
  );
}

export default Footer;
