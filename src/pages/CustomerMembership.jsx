import Translate from "../components/Translate";
import { useEffect, useState } from "react";

import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import CustomerLayout from "../components/CustomerLayout";

function CustomerMembership() {
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();

  const isVI = language === "vi";

  const membership = customer?.membership || (isVI ? "Chưa có hạng" : "No tier assigned");
  const points = customer?.points ?? 0;

  const [benefits, setBenefits] = useState([]);
  const [benefitStatus, setBenefitStatus] = useState("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/membership/benefits", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Benefits unavailable"); return response.json(); })
      .then((rows) => { setBenefits(rows); setBenefitStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setBenefitStatus("error"); });
    return () => controller.abort();
  }, [customer?.membershipId]);

  return (
    <CustomerLayout
      title="My Membership"
      subtitle="Your membership card and exclusive privileges."
    >
      <div className="w-full space-y-7">

        {/* INTRODUCTION */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[9px] font-medium uppercase tracking-[0.25em] text-[#A18456]">
              FRANCI.T HILLS / MEMBERSHIP
            </p>

            <h2 className="mt-2 font-display text-2xl md:text-3xl">
              {isVI ? "Đặc quyền thành viên" : "Your Membership"}
            </h2>

            <p className="mt-2 max-w-xl text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Khám phá thông tin thành viên và các trải nghiệm tại Franci.T Hills."
                : "Explore your membership information and experiences at Franci.T Hills."}
            </p>
          </div>

          <div className="flex items-center gap-2 border border-[#1B2B21]/10 bg-[#FBFAF6] px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-[#A18456]" />
            <span className="text-[10px] uppercase tracking-widest text-[#777B73]">
              {isVI ? "Hội viên" : "Member"}
            </span>
          </div>
        </section>

        {/* MEMBERSHIP MAIN GRID */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">

          {/* MEMBERSHIP CARD */}
          <article className="relative isolate min-h-[330px] overflow-hidden bg-[#17291F] p-7 text-[#F3F0E8] sm:p-10 xl:col-span-7">

            {/* Decorative background */}
            <div className="pointer-events-none absolute -right-24 -top-36 h-[430px] w-[430px] rounded-full border border-white/[0.08]" />
            <div className="pointer-events-none absolute -right-12 -top-24 h-[330px] w-[330px] rounded-full border border-white/[0.07]" />
            <div className="pointer-events-none absolute -bottom-40 right-20 h-[380px] w-[380px] rounded-full border border-white/[0.06]" />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.04] via-transparent to-black/20" />

            <div className="relative z-10 flex h-full flex-col justify-between gap-12">

              {/* Card header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display text-xl tracking-[0.12em] text-[#E5E0D5]">
                    Franci.T Hills
                  </p>

                  <p className="mt-2 text-[8px] uppercase tracking-[0.35em] text-[#C7AD83]">
                    Golf & Resort
                  </p>
                </div>

                <div className="border border-[#D5D9D5]/30 px-3 py-2">
                  <p className="text-[8px] uppercase tracking-[0.2em] text-[#D4D8D4]">
                    {isVI ? "Thẻ thành viên" : "Membership Card"}
                  </p>
                </div>
              </div>

              {/* Card tier */}
              <div>
                <p className="text-[9px] uppercase tracking-[0.35em] text-[#C7AD83]">
                  {isVI ? "Hạng thành viên" : "Membership Tier"}
                </p>

                <div className="mt-3 flex items-center gap-4">
                  <h2 className="font-display text-5xl tracking-wide text-[#E0E3E0] md:text-6xl">
                    {membership}
                  </h2>

                  <div className="h-10 w-10 rounded-full border border-[#D7DAD7]/40 bg-gradient-to-br from-[#F3F4F1] via-[#AEB7B3] to-[#6D7773] shadow-inner" />
                </div>

                <p className="mt-2 text-[9px] uppercase tracking-[0.25em] text-white/50">
                  {isVI ? "Thành viên Franci.T Hills" : "Franci.T Hills Member"}
                </p>
              </div>

              {/* Card footer */}
              <div className="grid grid-cols-2 gap-5 border-t border-white/15 pt-5">
                <div className="min-w-0">
                  <p className="text-[8px] uppercase tracking-[0.25em] text-white/45">
                    {isVI ? "Chủ thẻ" : "Cardholder"}
                  </p>

                  <p className="mt-2 truncate text-sm font-medium tracking-wide">
                    {customer?.name || "—"}
                  </p>
                </div>

                <div className="min-w-0 text-right">
                  <p className="text-[8px] uppercase tracking-[0.25em] text-white/45">
                    <Translate>Member ID</Translate>
                  </p>

                  <p className="mt-2 break-all text-xs tracking-wider">
                    {customer?.membershipId || "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom decorative accent */}
            <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#8F9A96] via-[#E1E5E1] to-[#8F9A96]" />
          </article>

          {/* MEMBER INFORMATION */}
          <div className="flex flex-col gap-5 xl:col-span-5">

            {/* Membership level */}
            <article className="flex-1 border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
              <div className="flex items-center justify-between">
                <span className="material-symbols-outlined text-2xl text-[#A18456]">
                  workspace_premium
                </span>

                <span className="text-[9px] uppercase tracking-[0.2em] text-[#99978D]">
                  {isVI ? "Hạng hiện tại" : "Current Tier"}
                </span>
              </div>

              <p className="mt-7 font-display text-3xl">
                {membership}
              </p>

              <p className="mt-2 text-xs text-[#777B73]">
                {isVI
                  ? "Hạng thành viên hiện tại của bạn tại Franci.T Hills."
                  : "Your current membership level at Franci.T Hills."}
              </p>
            </article>

            {/* Loyalty points */}
            <article className="flex-1 border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
              <div className="flex items-center justify-between">
                <span className="material-symbols-outlined text-2xl text-[#A18456]">
                  stars
                </span>

                <span className="text-[9px] uppercase tracking-[0.2em] text-[#99978D]">
                  {isVI ? "Điểm tích lũy" : "Loyalty Points"}
                </span>
              </div>

              <p className="mt-7 font-display text-3xl tabular-nums">
                {points.toLocaleString(isVI ? "vi-VN" : "en-US")}
              </p>

              <p className="mt-2 text-xs text-[#777B73]">
                {isVI
                  ? "Tổng điểm thưởng hiện có trong tài khoản."
                  : "Total reward points currently in your account."}
              </p>
            </article>

            {/* Program status */}
            <article className="flex items-center gap-4 border border-[#C7AD83]/30 bg-[#EAE5D9] p-5">
              <span className="material-symbols-outlined text-2xl text-[#8F754B]">
                verified_user
              </span>

              <div>
                <p className="text-xs font-medium text-[#1B2B21]">
                  {isVI ? "Hồ sơ thành viên" : "Membership Profile"}
                </p>

                <p className="mt-1 text-[10px] text-[#777B73]">
                  {isVI
                    ? "Thông tin tài khoản thành viên."
                    : "Your personal membership information."}
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* MEMBERSHIP EXPERIENCES */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.25em] text-[#A18456]">
                FRANCI.T HILLS
              </p>

              <h3 className="mt-2 font-display text-2xl">
                {isVI ? "Trải nghiệm thành viên" : "Member Experiences"}
              </h3>
            </div>

            <p className="text-[10px] text-[#99978D]">
              {isVI ? "Các dịch vụ tại khu nghỉ dưỡng" : "Resort Experiences"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {benefits.map((item, index) => (
              <article
                key={item.id}
                className="group border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#C7AD83]/60 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="material-symbols-outlined text-2xl text-[#A18456]">workspace_premium</span>

                  <span className="text-[9px] tracking-widest text-[#B3A68F]">
                    0{index + 1}
                  </span>
                </div>

                <h4 className="mt-7 font-display text-xl">
                  {item.name}
                </h4>

                <p className="mt-3 text-xs leading-6 text-[#777B73]">
                  {item.description}
                </p>

                <div className="mt-5 h-px w-full bg-[#1B2B21]/10 transition group-hover:bg-[#C7AD83]" />
              </article>
            ))}
          </div>
          {benefitStatus === "loading" && <p className="mt-4 text-xs text-[#777B73]">{isVI ? "Đang tải quyền lợi…" : "Loading benefits…"}</p>}
          {benefitStatus === "error" && <p role="alert" className="mt-4 text-xs text-[#8A4038]">{isVI ? "Không tải được quyền lợi." : "Could not load benefits."}</p>}
          {benefitStatus === "ready" && !benefits.length && <p className="mt-4 text-xs text-[#777B73]">{isVI ? "Hạng hiện tại chưa có quyền lợi được cấu hình." : "No benefits are configured for the current tier."}</p>}
        </section>

        {/* MEMBERSHIP PROGRAM NOTICE */}
        <section className="flex flex-col gap-4 border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:flex-row md:items-center md:justify-between md:p-7">
          <div className="flex items-start gap-4">
            <span className="material-symbols-outlined text-2xl text-[#A18456]">
              info
            </span>

            <div>
              <h4 className="font-display text-xl">
                {isVI ? "Chương trình khách hàng thân thiết" : "Loyalty Program"}
              </h4>

              <p className="mt-2 max-w-2xl text-xs leading-6 text-[#777B73]">
                {isVI
                  ? "Hạng của bạn được xét từ tổng chi tiêu đã thanh toán theo quy định hiện hành. Quyền lợi ở trên là những mục đã được resort cấu hình cho hạng này."
                  : "Your tier is based on paid lifetime spend under the current program rules. The benefits above are those configured for your tier."}
              </p>
            </div>
          </div>

          <span className="shrink-0 border border-[#C7AD83]/40 px-4 py-2 text-[9px] uppercase tracking-[0.2em] text-[#8F754B]">
            {isVI ? "Dữ liệu trực tuyến" : "Live data"}
          </span>
        </section>
      </div>
    </CustomerLayout>
  );
}

export default CustomerMembership;
