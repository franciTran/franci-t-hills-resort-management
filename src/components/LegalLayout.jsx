
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useLanguage } from "../context/LanguageContext";

function LegalLayout({ eyebrow, title, intro, children }) {
  const { ui } = useLanguage();
  return (
    <div className="resort-public flex min-h-screen flex-col bg-[#F3F0E8] text-[#1B2B21]">
      <Navbar />

      <main className="flex-1 px-6 pb-24 pt-36 md:px-16">
        <div className="mx-auto max-w-5xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#8A7957]">
            {ui(eyebrow)}
          </p>

          <h1 className="max-w-4xl font-display text-5xl font-normal leading-tight md:text-7xl">
            {ui(title)}
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-[#696B60] md:text-base">
            {ui(intro)}
          </p>

          <div className="mt-14 border-t border-[#D8D2C6] pt-10">
            {children}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default LegalLayout;
