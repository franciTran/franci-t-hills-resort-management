import { Link } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import CustomerLayout from "../components/CustomerLayout";

function CustomerAccount() {
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";

  const hasMembership = Boolean(customer?.membershipId);
  const membership = customer?.membership || (isVI ? "Chưa có hạng" : "No tier assigned");
  const points = customer?.points ?? 0;

  const quickActions = [
    {
      title: isVI ? "Đặt phòng nghỉ" : "Book a Stay",
      description: isVI
        ? "Khám phá phòng nghỉ và trải nghiệm nghỉ dưỡng."
        : "Discover rooms and resort experiences.",
      icon: "hotel",
      to: "/account/hotel",
    },
    {
      title: isVI ? "Trải nghiệm Golf" : "Golf Experience",
      description: isVI
        ? "Khám phá sân golf và khung giờ chơi."
        : "Explore our golf course and tee times.",
      icon: "golf_course",
      to: "/account/golf",
    },
    {
      title: isVI ? "Chăm sóc sức khỏe" : "Wellness",
      description: isVI
        ? "Tận hưởng những trải nghiệm thư giãn."
        : "Enjoy relaxing wellness experiences.",
      icon: "spa",
      to: "/account/wellness",
    },
    {
      title: isVI ? "Ẩm thực" : "Dining",
      description: isVI
        ? "Khám phá những trải nghiệm ẩm thực."
        : "Discover dining experiences.",
      icon: "restaurant",
      to: "/account/dining",
    },
  ];

  return (
    <CustomerLayout
      title="Member Overview"
      subtitle="Your personal experience at Franci.T Hills."
    >
      {/* WELCOME */}
      <section className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1B2B21]">
            {isVI ? "Chào mừng trở lại" : "Welcome back"},{" "}
            {customer?.name}
          </p>

          <p className="mt-1 text-[11px] text-[#777B73]">
            {isVI
              ? "Tổng quan về thành viên và các đặt chỗ của bạn."
              : "Here is your membership and reservation overview."}
          </p>
        </div>

        <span className="rounded-full border border-[#1B2B21]/10 bg-white/70 px-3.5 py-1.5 text-[9px] uppercase tracking-[0.13em] text-[#777B73] backdrop-blur-sm">
          {isVI ? "Tài khoản thành viên" : "Member account"}
        </span>
      </section>

      {/* MEMBER SUMMARY */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 p-4 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl md:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
              {isVI ? "Hạng thành viên" : "Membership Level"}
            </p>
            <span className="material-symbols-outlined text-lg">
              workspace_premium
            </span>
          </div>

          <p className="mt-3 font-display text-2xl md:mt-5 md:text-3xl">{membership}</p>

          <p className="mt-2 text-[10px] text-[#777B73] md:mt-3">
            {isVI ? "Hạng thành viên hiện tại" : "Your current member tier"}
          </p>
        </article>

        <article className="rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 p-4 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl md:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
              {isVI ? "Điểm hiện có" : "Available Points"}
            </p>
            <span className="material-symbols-outlined text-lg">
              stars
            </span>
          </div>

          <p className="mt-3 font-display text-2xl md:mt-5 md:text-3xl">
            {points.toLocaleString("en-US")}
          </p>

          <p className="mt-2 text-[10px] text-[#777B73] md:mt-3">
            {isVI ? "Số dư điểm thưởng" : "Loyalty points balance"}
          </p>
        </article>

        <article className="rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 p-4 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl md:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
              {isVI ? "Mã thành viên" : "Member ID"}
            </p>
            <span className="material-symbols-outlined text-lg">
              badge
            </span>
          </div>

          <p className="mt-3 truncate font-display text-2xl md:mt-5">
            {customer?.membershipId || "—"}
          </p>

          <p className="mt-2 text-[10px] text-[#777B73] md:mt-3">
            {isVI ? "Mã số thành viên của bạn" : "Your membership number"}
          </p>
        </article>

        <article className="rounded-[22px] border border-white/10 bg-[#1B2B21] p-4 text-[#F3F0E8] shadow-[0_8px_24px_rgba(27,43,33,0.14)] md:p-5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] uppercase tracking-[0.15em] text-white/65">
              {isVI ? "Trạng thái thành viên" : "Member Status"}
            </p>
            <span className="material-symbols-outlined text-lg">
              verified
            </span>
          </div>

          <p className="mt-3 font-display text-2xl md:mt-5 md:text-3xl">
            {hasMembership ? (isVI ? "Hoạt động" : "Active") : (isVI ? "Chưa có tư cách thành viên" : "No active membership")}
          </p>

          <p className="mt-2 text-[10px] text-white/60 md:mt-3">
            {hasMembership
              ? (isVI ? "Chào mừng đến với Franci.T Hills" : "Welcome to Franci.T Hills")
              : (isVI ? "Chưa có hạng thành viên được cấp" : "No membership tier has been assigned")}
          </p>
        </article>
      </section>

      {/* MEMBERSHIP CARD + POINTS */}
      <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        <article className="relative min-h-[220px] overflow-hidden rounded-[24px] bg-[#1B2B21] p-5 text-[#F3F0E8] shadow-[0_12px_32px_rgba(27,43,33,0.16)] md:min-h-[250px] md:p-9">
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#C7AD83]">
                  Franci.T Hills
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-white/50">
                  {isVI
                    ? "Thành viên Golf & Resort"
                    : "Golf & Resort Membership"}
                </p>
              </div>

              <span className="material-symbols-outlined text-3xl text-[#C7AD83]">
                workspace_premium
              </span>
            </div>

            <div className="mt-9">
              <p className="text-[9px] uppercase tracking-[0.2em] text-white/50">
                {isVI ? "Hạng thành viên" : "Membership Tier"}
              </p>

              <h2 className="mt-2 font-display text-4xl">
                {hasMembership ? `${membership} ${isVI ? "Thành viên" : "Member"}` : membership}
              </h2>

              <p className="mt-2 text-sm text-white/65">
                {customer?.name}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-white/45">
                  {isVI ? "Mã thành viên" : "Member ID"}
                </p>
                <p className="mt-1 text-xs tracking-wider">
                  {customer?.membershipId || "—"}
                </p>
              </div>

              <p className="text-[9px] uppercase tracking-[0.2em] text-[#C7AD83]">
                FRANCI.T MEMBER
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-16 -right-4 h-48 w-48 rounded-full border border-white/10" />
        </article>

        <article className="flex flex-col justify-between rounded-[24px] border border-[#1B2B21]/[0.06] bg-white/75 p-5 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl md:p-6">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[0.18em] text-[#777B73]">
                  {isVI ? "Chương trình khách hàng thân thiết" : "Loyalty Program"}
                </p>

                <h2 className="mt-2 font-display text-2xl">
                  {isVI ? "Phần thưởng của bạn" : "Your Rewards"}
                </h2>
              </div>

              <span className="material-symbols-outlined text-2xl">
                stars
              </span>
            </div>

            <p className="mt-7 font-display text-5xl">
              {points.toLocaleString("en-US")}
            </p>

            <p className="mt-2 text-xs text-[#777B73]">
              {isVI ? "Điểm thưởng hiện có" : "Available loyalty points"}
            </p>
          </div>

          <Link
            to="/account/points"
            className="mt-8 flex items-center justify-between border-t border-[#1B2B21]/10 pt-4 text-[10px] uppercase tracking-[0.12em] hover:text-[#9A8054]"
          >
            {isVI ? "Xem lịch sử điểm" : "View points history"}
            <span className="material-symbols-outlined text-base">
              arrow_forward
            </span>
          </Link>
        </article>
      </section>

      {/* QUICK ACTIONS */}
      <section className="mt-7">
        <div className="mb-4">
          <h2 className="font-display text-xl text-[#1B2B21] md:text-2xl">
            {isVI ? "Khám phá trải nghiệm" : "Explore Your Experiences"}
          </h2>

          <p className="mt-1 text-[11px] text-[#777B73]">
            {isVI
              ? "Khám phá và tận hưởng mọi dịch vụ tại Franci.T Hills."
              : "Discover and enjoy everything at Franci.T Hills."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className="group flex min-w-0 items-center gap-3 border border-[#1B2B21]/10 bg-[#FBFAF6] p-4 text-[#1B2B21] transition-colors hover:bg-[#1B2B21] focus-visible:bg-[#1B2B21]"
            >
              <span className="material-symbols-outlined text-2xl group-hover:text-[#F3F0E8] group-focus-visible:text-[#F3F0E8]">
                {action.icon}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium group-hover:text-[#F3F0E8] group-focus-visible:text-[#F3F0E8]">{action.title}</p>

                <p className="mt-1 text-[10px] opacity-70 group-hover:text-[#F3F0E8] group-focus-visible:text-[#F3F0E8]">
                  {action.description}
                </p>
              </div>

              <span className="material-symbols-outlined text-lg group-hover:text-[#F3F0E8] group-focus-visible:text-[#F3F0E8]">
                arrow_forward
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ACCOUNT SHORTCUTS */}
      <section className="mt-7 grid gap-5 md:grid-cols-2">
        <Link
          to="/account/reservations"
          className="flex items-center justify-between rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 p-4 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl transition hover:border-[#1B2B21]/25 md:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-2xl">
              calendar_month
            </span>

            <div>
              <h3 className="font-display text-xl">
                {isVI ? "Đặt chỗ của tôi" : "My Reservations"}
              </h3>
              <p className="mt-1 text-[10px] text-[#777B73]">
                {isVI
                  ? "Xem lại hoạt động đặt chỗ của bạn."
                  : "Review your booking activity."}
              </p>
            </div>
          </div>

          <span className="material-symbols-outlined">
            arrow_forward
          </span>
        </Link>

        <Link
          to="/account/membership"
          className="flex items-center justify-between rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 p-4 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl transition hover:border-[#1B2B21]/25 md:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-2xl">
              workspace_premium
            </span>

            <div>
              <h3 className="font-display text-xl">
                {isVI ? "Đặc quyền thành viên" : "Membership Benefits"}
              </h3>
              <p className="mt-1 text-[10px] text-[#777B73]">
                {isVI
                  ? "Khám phá những đặc quyền dành cho bạn."
                  : "Discover your member privileges."}
              </p>
            </div>
          </div>

          <span className="material-symbols-outlined">
            arrow_forward
          </span>
        </Link>
      </section>

      {/* CURATED EXPERIENCES SHOWCASE */}
      <section className="mt-7 grid gap-5 md:grid-cols-2">
        <Link
          to="/account/golf-academy"
          className="group grid overflow-hidden rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl transition hover:border-[#A18456]/40 sm:grid-cols-[160px_1fr]"
        >
          <div className="h-40 overflow-hidden sm:h-full">
            <img
              src="/images/academy.png"
              alt={isVI ? "Học viện Golf" : "Golf Academy"}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-col justify-between p-5">
            <div>
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {isVI ? "Huấn luyện riêng" : "Private Coaching"}
              </p>
              <h3 className="mt-1.5 font-display text-2xl text-[#1B2B21]">
                {isVI ? "Học viện Golf" : "Golf Academy"}
              </h3>
              <p className="mt-2 text-xs leading-5 text-[#777B73]">
                {isVI
                  ? "Nâng tầm kỹ thuật cùng huấn luyện viên PGA và sân tập tiêu chuẩn quốc tế."
                  : "Refine your swing with PGA instructors on championship practice grounds."}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#806637] transition group-hover:text-[#1B2B21]">
              {isVI ? "Khám phá học viện" : "Explore academy"}
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </span>
          </div>
        </Link>

        <Link
          to="/account/experiences"
          className="group grid overflow-hidden rounded-[22px] border border-[#1B2B21]/[0.06] bg-white/75 shadow-[0_4px_20px_rgba(27,43,33,0.04)] backdrop-blur-xl transition hover:border-[#A18456]/40 sm:grid-cols-[160px_1fr]"
        >
          <div className="h-40 overflow-hidden sm:h-full">
            <img
              src="/images/wellness-sailing.png"
              alt={isVI ? "Trải nghiệm giải trí" : "Curated Experiences"}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-col justify-between p-5">
            <div>
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {isVI ? "Nghệ thuật sống" : "Island & Hills"}
              </p>
              <h3 className="mt-1.5 font-display text-2xl text-[#1B2B21]">
                {isVI ? "Trải nghiệm giải trí" : "Curated Experiences"}
              </h3>
              <p className="mt-2 text-xs leading-5 text-[#777B73]">
                {isVI
                  ? "Du thuyền hoàng hôn, dã ngoại thiên nhiên và những hành trình thiết kế riêng."
                  : "Sunset cruises, nature trails, and bespoke journeys tailored to your stay."}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#806637] transition group-hover:text-[#1B2B21]">
              {isVI ? "Xem trải nghiệm" : "View experiences"}
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </span>
          </div>
        </Link>
      </section>

      {/* RESORT CONCIERGE SIGNATURE BANNER */}
      <section className="mt-7 relative overflow-hidden rounded-[24px] border border-white/10 bg-[#1B2B21] px-5 py-6 text-[#F3F0E8] shadow-[0_12px_32px_rgba(27,43,33,0.16)] md:px-9 md:py-7">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="text-[9px] uppercase tracking-[0.26em] text-[#C7AD83]">
              Franci.T Hills · {isVI ? "Dịch vụ Concierge" : "Private Concierge"}
            </p>
            <h3 className="mt-2 font-display text-2xl leading-snug md:text-3xl">
              {isVI
                ? "Mọi khoảnh khắc nghỉ dưỡng đều được chuẩn bị riêng cho bạn."
                : "Every moment of your stay, thoughtfully arranged."}
            </h3>
            <p className="mt-2 text-xs leading-5 text-white/65">
              {isVI
                ? "Đội ngũ lễ tân riêng sẵn sàng hỗ trợ đặt tee time, đưa đón sân bay và lịch trình cá nhân hóa từ 06:00 – 22:00 mỗi ngày."
                : "Our dedicated concierge team is available daily from 06:00 to 22:00 for tee times, transfers, and bespoke itineraries."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              to="/account/help"
              className="inline-flex items-center gap-2 rounded-full bg-[#F3F0E8]/95 px-6 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-[#1B2B21] shadow-[0_6px_18px_rgba(0,0,0,0.18)] transition hover:bg-white"
            >
              {isVI ? "Liên hệ Concierge" : "Contact Concierge"}
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full border border-white/10" />
      </section>
    </CustomerLayout>
  );
}

export default CustomerAccount;
