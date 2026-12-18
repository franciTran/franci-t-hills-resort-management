import Translate from "../components/Translate";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import { Link } from "react-router-dom";
import useGolfCourses from "../hooks/useGolfCourses";
import formatCurrency from "../utils/formatCurrency";
import { useLanguage } from "../context/LanguageContext";

const golfHeroImage = "/images/golfz.png";
const architectureImage = "/images/architecture.png";

const academyImage = "/images/academy.png";

function CourseFeature({
  image,
  category,
  title,
  description,
  par,
  yardage,
  courseSlug,
  rateAmount,
  rateCurrency,
}) {
  const { text } = useLanguage();
  return (
    <article className="group grid grid-cols-1 items-start gap-gutter md:grid-cols-12">
      <div className="group col-span-1 aspect-[4/3] overflow-hidden bg-surface-variant md:col-span-5">
        <img
          src={image}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>

      <div className="col-span-1 pt-4 md:col-span-4 md:col-start-7">
        <p className="mb-2 font-metadata text-metadata uppercase tracking-widest text-outline">
          {category}
        </p>

        <h4 className="mb-4 font-headline-lg text-headline-lg-mobile text-primary md:text-headline-lg">
          {title}
        </h4>

        <p className="mb-6 max-w-lg font-body-md text-body-md text-on-surface-variant">
          {description}
        </p>
        {formatCurrency(rateAmount, rateCurrency) && <p className="mb-4 font-body-md text-body-md text-primary">{text("Guide price from", "Giá tham khảo từ")} {formatCurrency(rateAmount, rateCurrency)} / {text("player", "người chơi")}</p>}

        <Link
          to={`/golf/${courseSlug}`}
          className="border-b border-secondary-fixed pb-1 font-label-caps text-label-caps text-primary transition-colors hover:text-tertiary-container"
        >
          <Translate>View Course Guide</Translate>
        </Link>
      </div>

      <div className="hidden pt-4 text-right md:col-span-2 md:col-start-11 md:block">
        {par != null && (
          <>
            <p className="mb-1 font-metadata text-metadata text-outline">Par</p>
            <p className="font-body-md text-body-md text-primary">{par}</p>
          </>
        )}
        {yardage && (
          <>
            <p className="mb-1 mt-4 font-metadata text-metadata text-outline"><Translate>Yardage</Translate></p>
            <p className="font-body-md text-body-md text-primary">{yardage}</p>
          </>
        )}
      </div>
    </article>
  );
}

function CourseCard({ image, title, holes, description, night = false, courseSlug, rateAmount, rateCurrency }) {
  const { text } = useLanguage();
  return (
    <article className="group">
      <div className="mb-4 aspect-video overflow-hidden bg-surface-variant">
        <img
          src={image}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>

      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h4 className="flex items-center gap-2 font-headline-sm text-headline-sm text-primary">
          {title}

          {night && (
            <span className="material-symbols-outlined text-[18px]">
              dark_mode
            </span>
          )}
        </h4>

        <span className="font-metadata text-metadata text-outline">
          {holes}
        </span>
      </div>

      <p className="mb-4 font-body-md text-body-md text-on-surface-variant">
        {description}
      </p>
      {formatCurrency(rateAmount, rateCurrency) && <p className="mb-4 font-body-md text-body-md text-primary">{text("Guide price from", "Giá tham khảo từ")} {formatCurrency(rateAmount, rateCurrency)} / {text("player", "người chơi")}</p>}

      <Link
        to={`/golf/${courseSlug}`}
        className="border-b border-outline/30 pb-1 font-label-caps text-label-caps text-primary transition-colors group-hover:border-secondary-fixed"
      >
        <Translate>View Course Guide</Translate>
      </Link>
    </article>
  );
}

export default function Golf() {
  const { language, text } = useLanguage();
  const { courses: golfCourses, status } = useGolfCourses();
  const courses = golfCourses.filter((course) => course.isActive);
  const totalHoles = courses.reduce((sum, course) => sum + course.holes, 0);
  return (
    <main className="resort-public min-h-screen overflow-x-hidden bg-background text-on-surface">
      <Navbar />

      {/* HERO */}
      <header className="relative flex min-h-[78svh] w-full items-end px-margin-mobile pb-section-gap pt-24 md:min-h-[900px] md:px-margin-desktop">
        <div className="absolute inset-0 -z-0">
          <img
            src={golfHeroImage}
            alt="Franci.T Hills golf course"
            className="h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#F3F0E8] via-[#F3F0E8]/75 to-transparent md:from-background md:via-background/20" />
        </div>

        <Reveal className="relative z-20 max-w-4xl pt-32">
          <p className="mb-4 font-label-caps text-label-caps uppercase tracking-[0.2em] text-outline">
            <Translate>The Collection</Translate>
          </p>

          <h1 className="font-display-lg text-[120px] leading-none tracking-tighter text-primary md:text-[180px]">
            {status === "ready" ? totalHoles : "—"}
          </h1>

          <h2 className="mb-8 max-w-2xl font-headline-lg text-headline-lg-mobile text-primary md:text-headline-lg">
            {text("Holes across six masterful courses, etched into the highland topography.", "Hố golf trên sáu sân được thiết kế theo địa hình cao nguyên.")}
          </h2>

          <div className="flex flex-wrap gap-4">
            <a
              href="#courses"
              className="rounded-full bg-primary-container px-6 py-3.5 text-[11px] font-normal uppercase tracking-[0.1em] !text-[#F8F6F0] shadow-[0_6px_18px_rgba(27,43,33,0.18)] transition-colors hover:bg-tertiary-container"
            >
              <Translate>EXPLORE THE COURSES</Translate>
            </a>

            <Link
              to="/reserve"
              state={{ experience: "golf" }}
              className="rounded-full border border-[#1B2B21]/15 bg-[#FBFAF6]/75 px-6 py-3.5 font-label-caps text-label-caps text-primary backdrop-blur-md transition-all duration-300 hover:border-[#C7AD83] hover:bg-surface-container-low hover:shadow-[0_0_0_3px_rgba(199,173,131,0.12),0_8px_22px_rgba(27,43,33,0.10)]"
            >
              <Translate>BOOK A TEE TIME</Translate>
            </Link>
          </div>
        </Reveal>
      </header>

      {/* COURSE ROSTER */}
      <section
        id="courses"
        className="bg-background px-margin-mobile py-section-gap md:px-margin-desktop"
      >
          <div className="mb-16 flex items-end justify-between border-b border-outline/20 pb-4">
            <h3 className="font-headline-sm text-headline-sm text-primary">
              <Translate>The Roster</Translate>
            </h3>

            <span className="font-metadata text-metadata text-outline">
              01 / {status === "ready" ? String(courses.length).padStart(2, "0") : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-12">
            {status !== "ready" && (
              <p role={status === "error" ? "alert" : "status"} className="text-sm text-on-surface-variant">
                {status === "error" ? text("Course information is temporarily unavailable. Please try again later.", "Thông tin sân tạm thời không khả dụng. Vui lòng thử lại sau.") : text("Loading courses…", "Đang tải danh sách sân…")}
              </p>
            )}
            {courses.slice(0, 2).map((course) => (
              <div key={course.id} className="contents">
                <CourseFeature
                  image={course.image}
                  category={course.category}
                  title={language === "vi" ? course.nameVI || course.name : course.name}
                  description={language === "vi" ? course.descriptionVI || course.description : course.description}
                  par={course.par}
                  yardage={course.formattedYardage}
                  courseSlug={course.slug}
                  rateAmount={course.rateAmount}
                  rateCurrency={course.rateCurrency}
                />
                <div className="h-px w-full bg-outline/10" />
              </div>
            ))}

            {/* OTHER COURSES */}
            <div className="grid grid-cols-1 gap-x-gutter gap-y-12 pt-8 md:grid-cols-2">
              {courses.slice(2).map((course) => (
                <CourseCard
                  key={course.id}
                  image={course.image}
                  title={language === "vi" ? course.nameVI || course.name : course.name}
                  holes={`${course.holes} ${text("Holes", "hố")}`}
                  description={language === "vi" ? course.descriptionVI || course.description : course.description}
                  night={course.isNightGolf}
                  courseSlug={course.slug}
                  rateAmount={course.rateAmount}
                  rateCurrency={course.rateCurrency}
                />
              ))}
            </div>
          </div>
      </section>

      {/* CLUBHOUSE */}
      <Reveal delay={150}>
        <section className="bg-background px-margin-mobile py-section-gap md:px-margin-desktop">
          <div className="grid grid-cols-1 items-center gap-gutter md:grid-cols-2">
            <div className="order-2 md:order-1">
              <p className="mb-4 font-label-caps text-label-caps uppercase tracking-[0.2em] text-outline">
                <Translate>The Clubhouse</Translate>
              </p>

              <h3 className="mb-6 font-display-md text-display-md text-primary">
                <Translate>Architectural Serenity</Translate>
              </h3>

              <p className="mb-8 font-body-lg text-body-lg text-on-surface-variant">
                {text("Nestled within the ancient pines, our clubhouse is a masterpiece of minimalist design, offering a sanctuary of quiet luxury before and after your round.", "Nằm giữa rừng thông cổ thụ, clubhouse mang kiến trúc tối giản và là nơi nghỉ ngơi yên tĩnh trước và sau mỗi vòng golf.")}
              </p>

              <a
                href="#"
                className="border-b border-secondary-fixed pb-1 font-label-caps text-label-caps text-primary transition-colors hover:text-tertiary-container"
              >
                <Translate>Explore the Clubhouse</Translate>
              </a>
            </div>

            <div className="group order-1 aspect-video overflow-hidden bg-surface-variant md:order-2">
              <img
                src={architectureImage}
                alt="Franci.T Hills clubhouse"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>
          </div>
        </section>
      </Reveal>

      {/* ACADEMY */}
      <Reveal>
        <section className="bg-surface-container-low px-margin-mobile py-section-gap md:px-margin-desktop">
          <div className="grid grid-cols-1 items-center gap-gutter md:grid-cols-2">
            <div className="group aspect-video overflow-hidden bg-surface-variant">
              <img
                src={academyImage}
                alt="Franci.T Hills Golf Academy"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>

            <div className="md:pl-12">
              <p className="mb-4 font-label-caps text-label-caps uppercase tracking-[0.2em] text-outline">
                <Translate>The Academy</Translate>
              </p>

              <h3 className="mb-6 font-display-md text-display-md text-primary">
                <Translate>Precision Perfected</Translate>
              </h3>

              <p className="mb-8 font-body-lg text-body-lg text-on-surface-variant">
                {text("Refine your game with state-of-the-art swing analysis and professional instruction in our world-class training facility.", "Nâng cao kỹ năng với công nghệ phân tích cú đánh hiện đại và hướng dẫn chuyên nghiệp tại khu luyện tập của chúng tôi.")}
              </p>

              <Link
                to="/account/golf-academy"
                className="border-b border-secondary-fixed pb-1 font-label-caps text-label-caps text-primary transition-colors hover:text-tertiary-container"
              >
                <Translate>Book a Lesson</Translate>
              </Link>
            </div>
          </div>
        </section>
      </Reveal>

      <Footer />
    </main>
  );
}
