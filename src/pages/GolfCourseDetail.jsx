import Translate from "../components/Translate";
import { Link, Navigate, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import Reveal from "../components/Reveal";
import useGolfCourses from "../hooks/useGolfCourses";
import { findGolfCourseBySlug } from "../utils/golfCourse";
import formatCurrency from "../utils/formatCurrency";
import { useLanguage } from "../context/LanguageContext";

function DetailItem({ label, value }) {
  const { ui } = useLanguage();
  return (
    <div className="border-t border-[#1B2B21]/15 pt-4">
      <p className="text-[10px] uppercase tracking-[0.18em] text-[#687467]">
        {ui(label)}
      </p>
      <p className="mt-2 font-display text-xl text-[#1B2B21]">{value}</p>
    </div>
  );
}

function GolfCourseDetail() {
  const { language, text } = useLanguage();
  const { courseSlug } = useParams();
  const { courses, status } = useGolfCourses();
  const course = findGolfCourseBySlug(courseSlug, courses);

  if (status !== "ready") {
    return <main className="min-h-screen bg-background text-primary"><Navbar /><p role={status === "error" ? "alert" : "status"} className="px-margin-mobile pt-32 md:px-margin-desktop">{status === "error" ? text("Course information is temporarily unavailable. Please try again later.", "Thông tin sân tạm thời không khả dụng. Vui lòng thử lại sau.") : text("Loading course…", "Đang tải thông tin sân…")}</p></main>;
  }

  if (!course) {
    return <Navigate to="/golf" replace />;
  }

  const courseInformation = [
    { label: "Course type", value: course.category },
    { label: "Holes", value: `${course.holes} ${text("holes", "hố")}` },
    ...(formatCurrency(course.rateAmount, course.rateCurrency)
      ? [{ label: text("Guide price / player", "Giá tham khảo / người chơi"), value: formatCurrency(course.rateAmount, course.rateCurrency) }]
      : []),
    ...(course.par === null ? [] : [{ label: "Par", value: course.par }]),
    ...(course.formattedYardage
      ? [{ label: "Yardage", value: `${course.formattedYardage} yards` }]
      : []),
  ];
  const hasLayout = Boolean(course.layout);
  const hasFacilities = Array.isArray(course.facilities) && course.facilities.length > 0;
  const hasGallery = Array.isArray(course.gallery) && course.gallery.length > 0;

  return (
    <main className="resort-public min-h-screen overflow-x-hidden bg-background text-on-surface">
      <Navbar />

      <section className="relative flex min-h-[560px] items-end overflow-hidden px-margin-mobile pb-16 pt-28 md:min-h-[680px] md:px-margin-desktop md:pb-24">
        <img
          src={course.image}
          alt={language === "vi" ? course.nameVI || course.name : course.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07160D]/90 via-[#07160D]/40 to-[#07160D]/15" />

        <Reveal>
          <div className="relative z-10 max-w-3xl text-[#F3F0E8]">
            <Link
              to="/golf"
              className="inline-flex border-b border-white/50 pb-1 text-[10px] uppercase tracking-[0.18em] transition-colors hover:border-white"
            >
              <Translate>Back to Golf</Translate>
            </Link>
            <p className="mt-10 text-[10px] uppercase tracking-[0.28em] text-[#D4C19A]">
              FRANCI.T HILLS · COURSE GUIDE
            </p>
            <h1 className="mt-5 font-display text-5xl leading-tight md:text-7xl">
              {language === "vi" ? course.nameVI || course.name : course.name}
            </h1>
            <p className="mt-5 text-sm uppercase tracking-[0.18em] text-white/80">
              {course.category}
            </p>
          </div>
        </Reveal>
      </section>

      <section className="px-margin-mobile py-section-gap md:px-margin-desktop">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Course overview</Translate>
              </p>
              <h2 className="mt-4 font-display text-4xl leading-tight text-primary md:text-5xl">
                <Translate>A round shaped by the landscape.</Translate>
              </h2>
              <p className="mt-7 max-w-2xl text-base leading-8 text-on-surface-variant">
                {language === "vi" ? course.descriptionVI || course.description : course.description}
              </p>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <aside className="border border-[#1B2B21]/15 bg-surface px-6 py-7 md:px-8 md:py-9">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Course information</Translate>
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                {courseInformation.map((item) => (
                  <DetailItem key={item.label} {...item} />
                ))}
              </div>
            </aside>
          </Reveal>
        </div>
      </section>

      {hasLayout && (
        <section className="bg-surface-container-low px-margin-mobile py-section-gap md:px-margin-desktop">
          <Reveal>
            <div className="mx-auto max-w-6xl">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Course layout</Translate>
              </p>
              <h2 className="mt-4 font-display text-4xl text-primary md:text-5xl">
                {course.layout.title}
              </h2>
              {course.layout.description && (
                <p className="mt-5 max-w-2xl text-base leading-8 text-on-surface-variant">
                  {course.layout.description}
                </p>
              )}
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {course.layout.holes?.map((hole) => <article key={hole.number} className="border border-[#1B2B21]/15 bg-surface p-5">
                  {hole.image && <img src={hole.image} alt={`Hole ${hole.number} layout`} className="mb-4 aspect-video w-full object-cover" />}
                  <h3 className="font-display text-xl">Hole {hole.number}</h3>
                  <p className="mt-2 text-xs text-on-surface-variant">{[hole.par && `Par ${hole.par}`, hole.yardage && `${hole.yardage} yards`].filter(Boolean).join(" · ")}</p>
                  {hole.description && <p className="mt-3 text-sm text-on-surface-variant">{hole.description}</p>}
                </article>)}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {hasFacilities && (
        <section className="px-margin-mobile py-section-gap md:px-margin-desktop">
          <Reveal>
            <div className="mx-auto max-w-6xl">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Facilities</Translate>
              </p>
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {course.facilities.map((facility) => (
                  <article key={facility} className="border border-[#1B2B21]/15 bg-surface p-6">
                    <p className="font-display text-xl text-primary">{facility}</p>
                  </article>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {hasGallery && (
        <section className="bg-surface-container-low px-margin-mobile py-section-gap md:px-margin-desktop">
          <Reveal>
            <div className="mx-auto max-w-6xl">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Gallery</Translate>
              </p>
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {course.gallery.map((image) => (
                  <img
                    key={image.src}
                    src={image.src}
                    alt={image.alt || course.name}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      <section className="border-t border-[#1B2B21]/15 px-margin-mobile py-20 md:px-margin-desktop md:py-28">
        <Reveal>
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#687467]">
                <Translate>Ready to play</Translate>
              </p>
              <h2 className="mt-4 font-display text-4xl text-primary md:text-5xl">
                <Translate>Plan your round.</Translate>
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-on-surface-variant">
                <Translate>Availability, tee times and pricing are confirmed by Golf Operations.</Translate>
              </p>
            </div>
            <Link
              to="/reserve"
              state={{ experience: "golf", courseId: course.id }}
              className="bg-[#1B2B21] px-7 py-4 text-[10px] uppercase tracking-[0.2em] !text-[#F8F6F0] transition-colors hover:bg-[#304536] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B2B21]"
            >
              <Translate>Book this course</Translate>
            </Link>
          </div>
        </Reveal>
      </section>

      <Footer />
    </main>
  );
}

export default GolfCourseDetail;
