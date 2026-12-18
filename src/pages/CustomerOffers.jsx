import { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import useCatalog from "../hooks/useCatalog";

const categories = ["All", "Hotel", "Golf", "Wellness", "Dining"];
const categoryVI = { All: "Tất cả", Hotel: "Khách sạn", Golf: "Golf", Wellness: "Chăm sóc sức khỏe", Dining: "Ẩm thực" };

function CustomerOffers() {
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";
  const [category, setCategory] = useState("All");
  const [visitReward, setVisitReward] = useState(null);
  const { items: offers, status } = useCatalog("offers");
  const visible = category === "All" ? offers : offers.filter((offer) => offer.category === category);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/visit-reward", { credentials: "same-origin", signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((policy) => { if (!controller.signal.aborted) setVisitReward(policy); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <CustomerLayout title="Offers & Promotions" subtitle="Discover current resort offers.">
      <div className="space-y-8">
        <section className="customer-depth-hero px-7 py-10 text-[#F3F0E8] md:px-10 md:py-14">
          <p className="text-[9px] uppercase tracking-[0.3em] text-[#C7AD83]">FRANCI.T HILLS / PRIVILEGES</p>
          <h2 className="mt-4 font-display text-3xl md:text-4xl">{isVI ? "Ưu đãi dành cho bạn" : "Offers for you"}</h2>
          <p className="mt-4 text-xs text-white/70">{isVI ? "Các chương trình đang áp dụng tại khu nghỉ dưỡng." : "Current offers across the resort."}</p>
        </section>
        <div className="flex flex-wrap gap-2">
          {categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`border px-5 py-3 text-[10px] transition ${category === item ? "border-[#1B2B21] bg-[#1B2B21] text-white" : "border-[#1B2B21]/15 bg-[#FBFAF6] hover:border-[#A18456]"}`}>{isVI ? categoryVI[item] : item}</button>)}
        </div>
        {status === "loading" && <p>{isVI ? "Đang tải ưu đãi…" : "Loading offers…"}</p>}
        {status === "error" && <p role="alert">{isVI ? "Không thể tải ưu đãi." : "Could not load offers."}</p>}
        {visitReward && <article className="border border-[#C7AD83]/50 bg-[#FBFAF6] p-7">
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#A18456]">FRANCI.T HILLS / MEMBER RATE</p>
          <h3 className="mt-3 font-display text-2xl">{isVI ? `Lần đến sau giảm ${visitReward.discountPercent}%` : `${visitReward.discountPercent}% off your next visit`}</h3>
          <p className="mt-3 text-xs leading-6 text-[#777B73]">{isVI ? `Thanh toán tổng cộng từ ${visitReward.qualifyingSpend} ${visitReward.currency} cho các dịch vụ trong một lần đến để nhận ưu đãi cho một lần đến kế tiếp. Gồm lưu trú, Golf, Spa, ẩm thực, trải nghiệm và Học viện Golf. Khách không lưu trú được tính theo từng ngày. Giảm trên giá dịch vụ trước phí hoặc thuế, không cộng dồn ưu đãi khác.` : `Pay at least ${visitReward.qualifyingSpend} ${visitReward.currency} across services in one visit to receive the discount on one next visit. Stays, golf, spa, dining, leisure and Golf Academy count together. Day guests are grouped by calendar day. The discount applies before fees or tax and does not stack with other offers.`}</p>
          {visitReward.latestVisit && <p className="mt-3 text-xs text-[#1B2B21]">{isVI ? `Lần đến gần nhất: đã thanh toán ${visitReward.latestVisit.paidUsd} ${visitReward.currency}${Number(visitReward.latestVisit.paidUsd) >= Number(visitReward.qualifyingSpend) ? " · đã đạt ngưỡng" : ""}.` : `Latest visit: ${visitReward.latestVisit.paidUsd} ${visitReward.currency} paid${Number(visitReward.latestVisit.paidUsd) >= Number(visitReward.qualifyingSpend) ? " · threshold reached" : ""}.`}</p>}
        </article>}
        {status === "ready" && !visible.length && !visitReward && <p className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-8 text-sm text-[#777B73]">{isVI ? "Hiện chưa có ưu đãi nào đang áp dụng." : "There are no active offers at the moment."}</p>}
        <div className="grid gap-5 md:grid-cols-2">
          {visible.map((offer) => <article key={offer.id} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-7 transition hover:border-[#C7AD83]/60 hover:shadow-md">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#A18456]">{isVI ? categoryVI[offer.category] || offer.category : offer.category}</p>
            <h3 className="mt-3 font-display text-2xl">{offer.title}</h3>
            {offer.description && <p className="mt-3 text-xs leading-6 text-[#777B73]">{offer.description}</p>}
          </article>)}
        </div>
      </div>
    </CustomerLayout>
  );
}

export default CustomerOffers;
