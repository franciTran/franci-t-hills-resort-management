import Translate from "../components/Translate";
import { useLanguage } from "../context/LanguageContext";
import { useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import HeroBookingBar from "../components/HeroBookingBar";
import { Link, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";

const heroImage = "/images/hero2.png";
const deluxeImage = "/images/deluxe1.png";
const architectureImage = "/images/WestCliffs.png";
const golfImage = "/images/golf.png";

function dateInputValue(daysFromToday) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function ArrowLink({ children, state, to = "/rooms" }) {
  return (
    <Link
      to={to}
      state={state}
      className="group relative inline-flex items-center whitespace-nowrap font-label-caps text-label-caps text-primary"
    >
      {children}

      <span className="material-symbols-outlined ml-2 text-[18px] transition-transform duration-300 group-hover:translate-x-1">
        arrow_forward
      </span>

      <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-secondary-fixed transition-transform duration-300 group-hover:scale-x-100" />
    </Link>
  );
}

export default function Home() {
  const { language, text } = useLanguage();
  const navigate = useNavigate();
  const { isAuthenticated } = useCustomerAuth();
  const today = dateInputValue(0);
  const [arrival, setArrival] = useState(() => dateInputValue(1));
  const [departure, setDeparture] = useState(() => dateInputValue(3));
  const [guests, setGuests] = useState("2");
  const [availabilityError, setAvailabilityError] = useState("");

  const handleCheckAvailability = (event) => {
    event.preventDefault();

    if (!arrival || !departure || departure <= arrival) {
      setAvailabilityError("Please select a departure date after your arrival date.");
      return;
    }

    setAvailabilityError("");
    navigate(isAuthenticated ? "/reserve" : "/login", {
      state: {
        from: "/reserve",
        experience: "stay",
        reservationSearch: { arrival, departure, guests },
      },
    });
  };

  return (
    <div className="resort-public min-h-screen overflow-x-hidden bg-background text-on-surface">
      <Navbar />

      <main className="home-main pt-0">
        {/* HERO */}
        <header id="estate" className="mb-section-gap">
          <div className="relative min-h-[84svh] w-full overflow-hidden md:min-h-0 md:aspect-[21/9]">
            <img
              src={heroImage}
              alt="Luxury resort arrival at Franci.T Hills"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/20 md:from-black/30 md:via-transparent md:to-black/10" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_50%_at_50%_62%,rgba(14,26,18,0.52),transparent_78%)]" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background via-background/30 to-transparent" />
            <span aria-hidden="true" className="hero-mote pointer-events-none absolute left-[20%] top-[34%] z-10 h-1.5 w-1.5 rounded-full bg-[#F3E5C3]/80 blur-[0.5px]" />
            <span aria-hidden="true" style={{ animationDelay: "1.5s" }} className="hero-mote pointer-events-none absolute right-[22%] top-[28%] z-10 h-1 w-1 rounded-full bg-[#FFFDF7]/85" />
            <span aria-hidden="true" style={{ animationDelay: "2.7s" }} className="hero-mote pointer-events-none absolute left-[32%] top-[56%] z-10 h-1.5 w-1.5 rounded-full bg-[#E5CE9B]/75 blur-[0.5px]" />
            <span aria-hidden="true" style={{ animationDelay: "0.9s" }} className="hero-mote pointer-events-none absolute right-[28%] top-[52%] z-10 h-1 w-1 rounded-full bg-[#F3E5C3]/80" />

            <div className="relative z-20 flex min-h-[84svh] flex-col items-center justify-end gap-5 px-4 pt-24 pb-8 text-center md:h-full md:min-h-0 md:gap-7 md:px-6 md:pt-0 md:pb-14">
              <Reveal>
                <div>
                  <p className="mb-3 inline-flex items-center gap-2.5 font-label-caps text-[10px] uppercase tracking-[0.26em] text-[#E9D7B0] drop-shadow-sm md:mb-4 md:gap-3.5 md:text-xs md:tracking-[0.34em]">
                    <svg aria-hidden="true" viewBox="0 0 54 20" className="hero-breeze-left h-4 w-10 overflow-visible" fill="none"><path d="M52,12 C36,12 20,10 6,6" stroke="#E5CE9B" strokeWidth="1.2" strokeLinecap="round" className="hero-vine-stem" /><path d="M36,11 C32,5 24,5 22,10 C27,13 33,13 36,11 Z" fill="#E5CE9B" className="hero-vine-leaf hero-leaf-d1" /><path d="M20,9 C18,3 10,2 8,7 C12,10 17,10 20,9 Z" fill="#A9C2A1" className="hero-vine-leaf hero-leaf-d2" /></svg>
                    <span>Franci.T Hills Golf &amp; Resort</span>
                    <svg aria-hidden="true" viewBox="0 0 54 20" className="hero-breeze-right h-4 w-10 overflow-visible" fill="none"><path d="M2,12 C18,12 34,10 48,6" stroke="#E5CE9B" strokeWidth="1.2" strokeLinecap="round" className="hero-vine-stem" /><path d="M18,11 C22,5 30,5 32,10 C27,13 21,13 18,11 Z" fill="#E5CE9B" className="hero-vine-leaf hero-leaf-d1" /><path d="M34,9 C36,3 44,2 46,7 C42,10 37,10 34,9 Z" fill="#A9C2A1" className="hero-vine-leaf hero-leaf-d2" /></svg>
                  </p>

                  <h1 className="mx-auto mb-3 max-w-4xl font-display-lg text-[36px] font-normal leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(10,22,15,0.35)] sm:text-[52px] md:mb-4 md:text-[68px] md:leading-[1.08] xl:text-[80px]">
                    {language === "vi" ? (
                      <>
                        Nơi Kiến Trúc Chạm Vào{" "}
                        <span className="hero-shimmer-nature relative inline-block pb-1 italic">
                          Thiên Nhiên
                          <svg aria-hidden="true" viewBox="0 0 210 28" className="hero-breeze-left pointer-events-none absolute -bottom-2.5 left-0 h-5 w-full overflow-visible" fill="none"><path d="M4,15 C52,23 128,7 196,15 C204,16 207,11 202,8" stroke="#E6CE9A" strokeWidth="1.4" strokeLinecap="round" className="hero-vine-stem" /><path d="M48,18 C43,11 51,6 59,12 C56,17 51,18 48,18 Z" fill="#A8C4A0" className="hero-vine-leaf hero-leaf-d2" /><path d="M108,14 C113,21 123,21 126,14 C120,10 113,11 108,14 Z" fill="#E6CE9A" className="hero-vine-leaf hero-leaf-d3" /><path d="M164,13 C161,6 170,2 177,8 C174,13 168,14 164,13 Z" fill="#A8C4A0" className="hero-vine-leaf hero-leaf-d4" /></svg>
                        </span>
                      </>
                    ) : (
                      <>
                        Where Architecture Meets{" "}
                        <span className="hero-shimmer-nature relative inline-block pb-1 italic">
                          Untamed Nature
                          <svg aria-hidden="true" viewBox="0 0 210 28" className="hero-breeze-left pointer-events-none absolute -bottom-2.5 left-0 h-5 w-full overflow-visible" fill="none"><path d="M4,15 C52,23 128,7 196,15 C204,16 207,11 202,8" stroke="#E6CE9A" strokeWidth="1.4" strokeLinecap="round" className="hero-vine-stem" /><path d="M48,18 C43,11 51,6 59,12 C56,17 51,18 48,18 Z" fill="#A8C4A0" className="hero-vine-leaf hero-leaf-d2" /><path d="M108,14 C113,21 123,21 126,14 C120,10 113,11 108,14 Z" fill="#E6CE9A" className="hero-vine-leaf hero-leaf-d3" /><path d="M164,13 C161,6 170,2 177,8 C174,13 168,14 164,13 Z" fill="#A8C4A0" className="hero-vine-leaf hero-leaf-d4" /></svg>
                        </span>
                      </>
                    )}
                  </h1>

                  <p className="mx-auto max-w-xl text-sm font-light leading-relaxed text-white/90 drop-shadow-[0_2px_12px_rgba(10,22,15,0.35)] md:text-[17px]">
                    {text("Six-star highland sanctuary, coastal championship golf, and bespoke wellness rituals.", "Trải nghiệm nghỉ dưỡng điền trang 6 sao, sân golf bờ biển và liệu trình chăm sóc sức khỏe riêng biệt.")}
                  </p>
                </div>
              </Reveal>

              <Reveal delay={300} className="w-full max-w-3xl">
                <HeroBookingBar
                  today={today}
                  arrival={arrival}
                  departure={departure}
                  guests={guests}
                  availabilityError={availabilityError}
                  onArrivalChange={setArrival}
                  onDepartureChange={setDeparture}
                  onGuestsChange={setGuests}
                  onSubmit={handleCheckAvailability}
                />
              </Reveal>
            </div>
          </div>
        </header>

        {/* DELUXE ROOM */}
        <Reveal>
          <section className="mb-section-gap">
            <div className="grid grid-cols-12 items-center gap-gutter px-margin-mobile md:px-margin-desktop">
              <div className="col-span-12 md:col-span-7">
                <div className="group aspect-[4/3] overflow-hidden bg-surface-container-high">
                  <img
                    src={deluxeImage}
                    alt="Luxury Deluxe Room at Franci.T Hills"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
              </div>

              <div className="col-span-12 mt-12 md:col-span-4 md:col-start-9 md:mt-0">
                <span className="mb-4 block font-label-caps text-label-caps text-outline">
                  FRANCI.T SIGNATURE
                </span>

                <h2 className="mb-6 font-headline-lg text-headline-lg text-primary">
                  <Translate>Deluxe Room</Translate>
                </h2>

                <p className="mb-8 font-body-md text-body-md text-on-surface-variant">
                  {text("Our foundational sanctuary. Defined by clean lines, tactile organic materials, and framed views of the surrounding canopy. A space designed to recalibrate the senses.", "Không gian nghỉ dưỡng đặc trưng với đường nét thanh thoát, vật liệu tự nhiên và tầm nhìn ra cảnh quan xanh mát. Một nơi để cơ thể và tinh thần thư thái.")}
                </p>

                <div className="mt-8 flex flex-col items-start gap-2 border-t border-outline/30 pt-5 sm:flex-row sm:items-center sm:justify-between md:pt-6">
                  <span className="font-metadata text-metadata uppercase tracking-wider text-on-surface">
                    <Translate>EXPLORE ACCOMMODATION</Translate>
                  </span>

                  <ArrowLink
                    state={{ experience: "stay", roomType: "Deluxe Room" }}
                  >
                    <Translate>EXPLORE ROOM</Translate>
                  </ArrowLink>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* ARCHITECTURE IMAGE */}
        <Reveal delay={150}>
          <section className="mb-section-gap px-margin-mobile md:px-margin-desktop">
            <div className="group aspect-[16/9] w-full overflow-hidden bg-surface-container-high">
              <img
                src={architectureImage}
                alt="Modern architectural detail of Franci.T Hills"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>
          </section>
        </Reveal>

        {/* GOLF VIEW */}
        <Reveal>
          <section id="golf" className="mb-section-gap">
            <div className="grid grid-cols-12 items-center gap-gutter px-margin-mobile md:px-margin-desktop">
              <div className="order-2 col-span-12 md:order-1 md:col-span-4">
                <span className="mb-4 block font-label-caps text-label-caps text-outline">
                  <Translate>PANORAMIC VISTAS</Translate>
                </span>

                <h2 className="mb-6 font-headline-lg text-headline-lg text-primary">
                  <Translate>Golf View</Translate>
                </h2>

                <p className="mb-8 font-body-md text-body-md text-on-surface-variant">
                  {text("Elevated perspectives over the championship fairways. The architectural framing draws the manicured greens into the living space, creating a seamless transition between interior comfort and outdoor expanse.", "Tầm nhìn rộng mở hướng ra sân golf. Thiết kế kết nối cảnh quan xanh với không gian sống, mang lại cảm giác liền mạch giữa tiện nghi bên trong và thiên nhiên bên ngoài.")}
                </p>

                <div className="mt-8 flex flex-col items-start gap-2 border-t border-outline/30 pt-5 sm:flex-row sm:items-center sm:justify-between md:pt-6">
                  <span className="font-metadata text-metadata uppercase tracking-wider text-on-surface">
                    <Translate>EXPLORE THE GOLF COURSES</Translate>
                  </span>

                  <ArrowLink to="/golf">
                    <Translate>EXPLORE GOLF</Translate>
                  </ArrowLink>
                </div>
              </div>

              <div className="order-1 col-span-12 md:order-2 md:col-span-7 md:col-start-6">
                <div className="group aspect-[16/9] overflow-hidden bg-surface-container-high">
                  <img
                    src={golfImage}
                    alt="Luxury room overlooking the golf course"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* WELLNESS */}
        <Reveal>
          <section id="wellness" className="mb-section-gap">
            <div className="grid grid-cols-12 items-center gap-gutter px-margin-mobile md:px-margin-desktop">
              <div className="col-span-12 md:col-span-6">
                <div className="group aspect-[4/3] overflow-hidden bg-surface-container-high">
                  <img
                    src="/images/spa-new.jpg"
                    alt="Wellness and spa experience at Franci.T Hills"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
              </div>

              <div className="col-span-12 mt-12 md:col-span-5 md:col-start-8 md:mt-0">
                <span className="mb-4 block font-label-caps text-label-caps text-outline">
                  <Translate>RESTORE YOUR BALANCE</Translate>
                </span>

                <h2 className="mb-6 font-headline-lg text-headline-lg text-primary">
                  <Translate>Wellness & Spa</Translate>
                </h2>

                <p className="mb-8 font-body-md text-body-md text-on-surface-variant">
                  {text("Reconnect with yourself through restorative treatments, quiet rituals and personalized experiences inspired by the natural rhythm of the coast.", "Tìm lại sự cân bằng với các liệu trình phục hồi, những nghi thức thư giãn và trải nghiệm được cá nhân hóa lấy cảm hứng từ nhịp sống ven biển.")}
                </p>

                <div className="mt-8 flex flex-col items-start gap-2 border-t border-outline/30 pt-5 sm:flex-row sm:items-center sm:justify-between md:pt-6">
                  <span className="font-metadata text-metadata uppercase tracking-wider text-on-surface">
                    <Translate>SIGNATURE WELLNESS EXPERIENCES</Translate>
                  </span>

                  <ArrowLink to="/wellness">
                    <Translate>EXPLORE WELLNESS</Translate>
                  </ArrowLink>
                </div>
              </div>
            </div>
          </section>
        </Reveal>
      </main>

      <Footer />
    </div>
  );
}
