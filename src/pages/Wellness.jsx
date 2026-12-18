import Translate from "../components/Translate";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import { Link } from "react-router-dom";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";
import { useLanguage } from "../context/LanguageContext";

const images = {
  spa: "/images/wellness-spa.png",
  seafood: "/images/wellness-seafood.png",
  yoga: "/images/wellness-yoga.png",
  sailing: "/images/wellness-sailing.png",
  whiskey: "/images/wellness-whiskey.png",
};

function ExperienceItem({
  index,
  category,
  title,
  description,
  duration,
  ctaLabel,
  image,
  imageAlt,
  imageRatio = "aspect-[4/3]",
  reverse = false,
  to,
  state,
  priceLabel,
}) {
  const { ui, text } = useLanguage();
  const textOrder = reverse ? "order-2 md:order-1" : "order-2";
  const textCols = reverse ? "md:col-span-5" : "md:col-span-5 md:col-start-8";
  const imageOrder = reverse ? "order-1 md:order-2" : "order-1";
  const imageCols = reverse
    ? "md:col-span-6 md:col-start-7"
    : "md:col-span-6";

  return (
    <article className="mb-section-gap grid grid-cols-1 items-center gap-gutter md:grid-cols-12">
      <div className={`col-span-1 ${textOrder} ${textCols}`}>
        <div className="mb-6 flex items-baseline gap-4">
          <span className="font-headline-sm text-headline-sm text-surface-tint">
            {index}
          </span>
          <span className="font-label-caps text-label-caps text-outline">
            {ui(category)}
          </span>
        </div>

        <h2 className="mb-6 font-headline-lg text-headline-lg-mobile text-primary md:text-headline-lg">
          {ui(title)}
        </h2>

        <p className="mb-8 max-w-md font-body-md text-body-md text-on-surface-variant">
          {ui(description)}
        </p>

        <div className="flex flex-wrap items-center gap-6">
          <span className="border-b border-outline/30 pb-1 font-metadata text-metadata text-outline">
            {text("Duration", "Thời lượng")}: {ui(duration)}
          </span>
          {priceLabel && <span className="font-metadata text-metadata text-primary">{priceLabel}</span>}

        <Link
            to={to}
            state={state}
            className="border-b border-secondary pb-1 font-label-caps text-label-caps text-primary transition-colors hover:border-primary"
          >
            {ui(ctaLabel)}
          </Link>
        </div>
      </div>

      <div className={`col-span-1 mb-8 ${imageOrder} ${imageCols} md:mb-0`}>
        <div className={`group relative w-full overflow-hidden bg-surface-container-highest ${imageRatio}`}>
          <img
            src={image}
            alt={imageAlt}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </div>
      </div>
    </article>
  );
}

export default function Wellness() {
  const { language, text } = useLanguage();
  const { items: treatments } = useCatalog("wellness");
  const { items: experiences } = useCatalog("experiences");
  const spaRates = treatments.filter((item) => item.category !== "Movement" && item.rateAmount != null);
  const spaFrom = spaRates.length ? Math.min(...spaRates.map((item) => Number(item.rateAmount))) : null;
  const yoga = treatments.find((item) => item.name === "Coastal Yoga");
  const sailing = experiences.find((item) => item.code === "sunset-sailing");
  const tasting = experiences.find((item) => item.code === "whiskey-fireside-tasting");
  return (
    <div className="resort-public min-h-screen overflow-x-hidden bg-background text-on-surface">
      <Navbar />

      {/* PAGE HEADER */}
      <header className="px-margin-mobile pb-section-gap pt-32 md:px-margin-desktop">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="mb-8 block font-label-caps text-label-caps text-outline">
              <Translate>Curated Journeys</Translate>
            </span>

            <h1 className="mb-6 font-display-lg text-display-lg text-primary">
              <Translate>Experiences</Translate>
            </h1>

            <p className="mx-auto max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
              {text("A collection of refined encounters designed to restore balance, ignite passion, and foster deep connections with the surrounding nature and self.", "Những trải nghiệm được chọn lọc để khôi phục cân bằng, khơi nguồn cảm hứng và kết nối sâu hơn với thiên nhiên và chính mình.")}
            </p>
          </div>
        </Reveal>
      </header>

      {/* MAIN CONTENT */}
      <main className="wellness-main px-margin-mobile pb-section-gap md:px-margin-desktop">
        <Reveal>
          <ExperienceItem
            index="01"
            category="Restoration"
            title="The Sanctuary Spa"
            description="Immerse yourself in therapeutic treatments utilizing locally sourced botanicals. Our holistic approach integrates ancient techniques with modern wellness science to recalibrate the body and calm the mind."
            duration="60 - 120 Min"
            priceLabel={spaFrom == null ? null : `${text("Treatments from", "Liệu trình từ")} ${formatCurrency(spaFrom, spaRates[0].rateCurrency)} / ${text("session", "buổi")}`}
            ctaLabel="Explore Treatments"
            image={images.spa}
            imageAlt="Tranquil minimalist spa room with warm wooden accents at Franci.T Hills"
            imageRatio="aspect-[4/5]"
            reverse
            to="/account/wellness"
            state={{ selectedExperience: "Signature Aroma Massage" }}
          />
        </Reveal>

        <Reveal>
        <ExperienceItem
            index="02"
            category="Gastronomy"
            title="Atlantic Seafood Table"
            description="A celebration of the ocean's daily harvest. Our chefs source directly from local fishermen, transforming the Atlantic's finest catch into a refined tasting experience set against panoramic sea views."
            duration="120 Min"
            ctaLabel="Reserve Table"
            image={images.seafood}
            imageAlt="Fresh Atlantic seafood tasting table at Franci.T Hills"
            imageRatio="aspect-[16/9]"
            to="/account/dining"
        />
        </Reveal>

        <Reveal>
            <ExperienceItem
                index="03"
                category="Movement"
                title={language === "vi" ? yoga?.nameVI || "Yoga ven biển" : "Coastal Yoga"}
                description="Greet the morning atop windswept cliffs overlooking the Atlantic. Guided sessions blend breath and movement against a backdrop of crashing waves and endless horizon, grounding the body in the rhythm of the sea."
                duration="60 Min"
                priceLabel={formatCurrency(yoga?.rateAmount, yoga?.rateCurrency) ? `${formatCurrency(yoga.rateAmount, yoga.rateCurrency)} / ${text("session", "buổi")}` : null}
                ctaLabel="Join Session"
                image={images.yoga}
                imageAlt="Yoga session on a clifftop overlooking the ocean at Franci.T Hills"
                imageRatio="aspect-[4/3]"
                reverse
                to="/account/wellness"
                state={{ selectedExperience: "Coastal Yoga" }}
            />
            </Reveal>

        <Reveal>
            <ExperienceItem
                index="04"
                category="Coastal Escape"
                title={language === "vi" ? sailing?.nameVI || "Du thuyền ngắm hoàng hôn" : "Sunset Sailing"}
                description="Join a published sunset sailing along the rugged Atlantic coastline. The boat departs and returns on schedule, with seats shared by guests on the same trip."
                duration="90 Min"
                priceLabel={sailing?.pricingUnit === "per_person" && formatCurrency(sailing?.priceAmount, sailing?.priceCurrency) ? `${formatCurrency(sailing.priceAmount, sailing.priceCurrency)} / ${text("person", "người")}` : null}
                ctaLabel="Reserve Seat"
                image={images.sailing}
                imageAlt="Shared sunset sailing along the Atlantic coast near Franci.T Hills"
                imageRatio="aspect-[16/9]"
                to="/account/experiences"
                state={{ selectedExperience: "Sunset Sailing" }}
            />
            </Reveal>

        <Reveal>
            <ExperienceItem
                index="05"
                category="Leisure"
                title={language === "vi" ? tasting?.nameVI || "Thưởng thức Whiskey bên lò sưởi" : "Whiskey & Fireside Tasting"}
                description="Settle by a turf fire for a curated tasting of Ireland's finest single malts. A quiet ritual of warmth and reflection, pairing storied local whiskeys with the raw beauty of the Atlantic beyond the window."
                duration="Open Access"
                priceLabel={formatCurrency(tasting?.priceAmount, tasting?.priceCurrency) ? `${formatCurrency(tasting.priceAmount, tasting.priceCurrency)} / ${text("person", "người")}` : null}
                ctaLabel="Reserve Tasting"
                image={images.whiskey}
                imageAlt="Whiskey tasting by the fireside at Franci.T Hills"
                imageRatio="aspect-[4/3]"
                reverse
                to="/account/experiences"
                state={{ selectedExperience: "Whiskey & Fireside Tasting" }}
            />
            </Reveal>
      </main>

      <Footer />
    </div>
  );
}
