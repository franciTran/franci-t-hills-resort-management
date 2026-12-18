import Translate from "../components/Translate";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";
import { useLanguage } from "../context/LanguageContext";


function Rooms() {
  const { language, text, ui } = useLanguage();
  const { items: roomTypes, status, reload } = useCatalog("rooms");
  const location = useLocation();
  const highlightedRoom = location.state?.roomType;

  return (
    <div className="resort-public flex min-h-screen flex-col bg-[#F3F0E8] text-[#1B2B21]">
      <Navbar />

      <main className="flex-1 pt-20">
        <Reveal>
          <section className="border-b border-[#1B2B21]/10 px-6 py-8 md:px-12 md:py-12 xl:px-16">
          <div className="rooms-hero mx-auto grid max-w-[1800px] overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6] lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rooms-hero-copy flex flex-col justify-between p-8 md:p-12 lg:p-16">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A8060]">
                  <Translate>Accommodation collection</Translate>
                </p>
                <h1 className="mt-5 max-w-2xl font-display text-5xl leading-tight md:text-7xl">
                  <Translate>Stay your way.</Translate>
                </h1>
                <p className="mt-6 max-w-xl text-sm leading-7 text-[#62675F]">
                  {text("Explore rooms, suites and private residences before booking. Choose a space shaped around the way you want to stay.", "Khám phá phòng nghỉ, phòng suite và biệt thự riêng trước khi đặt. Chọn không gian phù hợp với kỳ nghỉ của bạn.")}
                </p>
              </div>

              <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-[#1B2B21]/10 pt-5">
                <div>
                  <p className="font-display text-2xl">{status === "ready" ? roomTypes.length : "—"}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-[#777B73]">
                    <Translate>Room types</Translate>
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl">{status === "ready" && roomTypes.length ? `${Math.min(...roomTypes.map((room) => room.guests))}–${Math.max(...roomTypes.map((room) => room.guests))}` : "—"}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-[#777B73]">
                    <Translate>Guests</Translate>
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl">{status === "ready" && roomTypes.length ? `${Math.min(...roomTypes.map((room) => Number(room.size)))}–${Math.max(...roomTypes.map((room) => Number(room.size)))}` : "—"}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-[#777B73]">
                    <Translate>Square metres</Translate>
                  </p>
                </div>
              </div>
            </div>

            <div className="relative min-h-[280px] overflow-hidden lg:min-h-full">
              <img
                src="/images/deluxe1.png"
                alt="Franci.T Hills accommodation interior"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B2B21]/55 via-transparent to-transparent" />
              <p className="absolute bottom-7 left-7 text-[10px] uppercase tracking-[0.22em] text-white/85 md:bottom-10 md:left-10">
                <Translate>Designed for unhurried stays</Translate>
              </p>
            </div>
          </div>
          </section>
        </Reveal>

        <section className="px-6 py-14 md:px-12 md:py-20 xl:px-16">
          {status !== "ready" && <div role={status === "error" ? "alert" : "status"} className="mx-auto max-w-[1800px] pb-8 text-sm text-[#62675F]">
            <p>{status === "error" ? text("Rooms are temporarily unavailable. Please try again later.", "Danh sách phòng tạm thời không khả dụng. Vui lòng thử lại sau.") : text("Loading rooms…", "Đang tải danh sách phòng…")}</p>
            {status === "error" && <button type="button" onClick={reload} className="mt-4 border-b border-[#1B2B21] pb-1 text-[10px] uppercase tracking-[0.16em] text-[#1B2B21] transition hover:text-[#9A8060]"><Translate>Try again</Translate></button>}
          </div>}
          <div className="mx-auto grid max-w-[1800px] gap-6 md:grid-cols-2 xl:grid-cols-3">
            {roomTypes.map((room, index) => {
              const isHighlighted = room.name === highlightedRoom;
              const hotelPath = `/account/hotel?roomType=${encodeURIComponent(room.code)}`;

              return (
                <Reveal
                  key={room.name}
                  delay={Math.min(index, 2) * 70}
                  className="h-full"
                >
                  <article
                  className={`flex h-full flex-col overflow-hidden border bg-[#FBFAF6] ${
                    isHighlighted
                      ? "border-[#1B2B21] shadow-md"
                      : "border-[#1B2B21]/15"
                  }`}
                  >
                  <Link to={hotelPath} className="block aspect-[4/3] overflow-hidden bg-[#E9E5DA]">
                    <img
                      src={room.image}
                      alt={language === "vi" ? room.nameVI || room.name : room.name}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-5 md:p-7">
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
                      {language === "vi" ? room.typeVI || ui(room.type) : room.type}
                    </p>
                    <h2 className="mt-2 font-display text-2xl md:mt-3 md:text-3xl"><Link to={hotelPath} className="transition hover:text-[#9A8060]">{language === "vi" ? room.nameVI || room.name : room.name}</Link></h2>
                    <p className="mt-4 text-sm leading-6 text-[#62675F]">
                      {language === "vi" ? room.descriptionVI || room.description : room.description}
                    </p>

                    <div className="mt-6 flex gap-5 border-y border-[#1B2B21]/10 py-4 text-xs text-[#62675F]">
                      <span>{room.guests} {text("guests", "khách")}</span>
                      <span>{room.size} m²</span>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
                      <p className="font-display text-lg">{formatCurrency(room.rateAmount, room.rateCurrency) ? `${text("Guide price from", "Giá tham khảo từ")} ${formatCurrency(room.rateAmount, room.rateCurrency)} / ${text("night", "đêm")}` : text("Rate confirmed on request", "Giá được xác nhận khi đặt chỗ")}</p>
                      <Link
                        to={hotelPath}
                        className="bg-[#1B2B21] px-5 py-3 text-[10px] uppercase tracking-[0.16em] !text-white transition hover:bg-[#304735]"
                      >
                        {text("View details", "Xem chi tiết")}
                      </Link>
                    </div>
                  </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Rooms;
