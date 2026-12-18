import { useState } from "react";
import { useLocation } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useLanguage } from "../context/LanguageContext";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";

function CustomerExperiences() {
  const { items: experiences, status } = useCatalog("experiences");
  const { customer } = useCustomerAuth();
  const { language, ui } = useLanguage();
  const location = useLocation();
  const isVI = language === "vi";
  const [selectedExperience, setSelectedExperience] = useState(
    () => location.state?.selectedExperience || ""
  );
  const [today] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }));
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [sailingSlotId, setSailingSlotId] = useState("");
  const [passengers, setPassengers] = useState(1);
  const sailing = experiences.find((item) => item.name === selectedExperience)?.code === "sunset-sailing";
  const sailingPriced = !sailing || experiences.find((item) => item.name === selectedExperience)?.pricingUnit === "per_person";
  const { items: sailingSlots, status: sailingStatus } = useCatalog(`sailing/slots?date=${date}`);
  const selectedSailingSlot = sailingSlots.find((slot) => String(slot.id) === String(sailingSlotId));
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectExperience = (name) => {
    setSelectedExperience(name);
    setSailingSlotId("");
    setMessage("");
    document.getElementById("experience-booking")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const experience = experiences.find((item) => item.name === selectedExperience);
    if (!experience) { setMessage(isVI ? "Trải nghiệm không còn khả dụng." : "Experience is unavailable."); return; }
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ type: "leisure", experienceId: experience.id, date, ...(sailing ? { sailingSlotId: Number(sailingSlotId), passengers: Number(passengers) } : { time }) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setMessage(result.existing ? (isVI ? `Bạn đã có yêu cầu #${result.id} cho chuyến này.` : `You already have request #${result.id} for this trip.`) : (isVI ? `Đã giữ chỗ cho yêu cầu #${result.id}; đang chờ xác nhận. Tàu khởi hành đúng giờ.` : `Seats held for request #${result.id}; awaiting confirmation. The boat departs on schedule.`));
    } catch (error) { setMessage(error.message || (isVI ? "Không lưu được yêu cầu." : "Could not save request.")); }
    finally { setIsSubmitting(false); }
  };

  return (
    <CustomerLayout
      title="Leisure Experiences"
      subtitle="Plan memorable moments beyond your stay."
    >
      <div className="space-y-7">
        <section className="customer-depth-hero relative overflow-hidden p-7 text-white md:p-10">
          <p className="text-[9px] uppercase tracking-[0.24em] text-[#D1C7A8]">
            FRANCI.T HILLS · CURATED JOURNEYS
          </p>
          <h2 className="mt-4 max-w-xl font-display text-3xl leading-tight md:text-4xl">
            {isVI ? "Những trải nghiệm để ghi nhớ." : "Moments worth remembering."}
          </h2>
          <p className="mt-3 max-w-xl text-xs leading-6 text-white/70">
            {isVI
              ? "Khám phá những trải nghiệm được thiết kế cho nhịp sống chậm rãi tại Franci.T Hills."
              : "Discover experiences designed for a slower rhythm at Franci.T Hills."}
          </p>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          {status !== "ready" && <p role={status === "error" ? "alert" : "status"} className="text-xs text-[#777B73]">{status === "error" ? (isVI ? "Không tải được danh sách trải nghiệm." : "Could not load experiences.") : (isVI ? "Đang tải trải nghiệm…" : "Loading experiences…")}</p>}
          {experiences.map((experience) => (
            <article key={experience.name} className="overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6]">
              <img src={experience.image} alt={isVI ? experience.nameVI || ui(experience.name) : experience.name} className="h-56 w-full object-cover" />
              <div className="p-5">
                <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">
                  {ui(experience.category)}
                </p>
                <h3 className="mt-2 font-display text-2xl text-[#1B2B21]">{isVI ? experience.nameVI || ui(experience.name) : experience.name}</h3>
                <p className="mt-2 text-xs leading-6 text-[#777B73]">{experience.code === "sunset-sailing"
                  ? (isVI ? "Du thuyền chung theo chuyến công bố. Tàu rời bến và cập bến đúng giờ, khách đặt chỗ theo số người." : "Shared sailing on a published trip. The boat departs and returns on time; seats are booked per person.")
                  : (isVI ? experience.descriptionVI || ui(experience.description) : experience.description)}</p>
                {experience.code === "sunset-sailing" && experience.pricingUnit !== "per_person" && <p className="mt-4 text-xs text-[#806637]">{isVI ? "Lịch chuyến và giá mỗi khách đang được cập nhật." : "Trip schedule and per-person fare are being updated."}</p>}
                {(experience.code !== "sunset-sailing" || experience.pricingUnit === "per_person") && formatCurrency(experience.priceAmount, experience.priceCurrency) && (
                  <p className="mt-4 font-display text-lg text-[#1B2B21]">
                    {isVI ? "Giá tham khảo" : "Guide price"} {formatCurrency(experience.priceAmount, experience.priceCurrency)} / {experience.pricingUnit === "per_charter" ? (isVI ? "chuyến riêng" : "private charter") : (isVI ? "người" : "person")}
                  </p>
                )}
                <div className="mt-5 flex items-center justify-between border-t border-[#1B2B21]/10 pt-4">
                  <span className="text-[10px] text-[#777B73]">{experience.durationMinutes ? `${experience.durationMinutes} ${isVI ? "phút" : "min"}` : (isVI ? "Thời lượng xác nhận sau" : "Duration on request")}</span>
                  <button type="button" onClick={() => selectExperience(experience.name)} className="shrink-0 bg-[#1B2B21] px-5 py-3 !text-[10px] uppercase tracking-[0.16em] !text-white transition hover:bg-[#304735]">
                    {isVI ? "Chọn trải nghiệm" : "Select experience"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section id="experience-booking" className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5 md:p-7">
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
            {isVI ? "Đặt trải nghiệm" : "Reserve an experience"}
          </p>
          <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">
            {sailing ? (isVI ? "Chọn chuyến du thuyền" : "Choose a sailing") : (isVI ? "Yêu cầu thời gian của bạn" : "Request your preferred time")}
          </h2>
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-[#555B54]">
              {isVI ? "Trải nghiệm" : "Experience"}
              <select required value={selectedExperience} onChange={(event) => { setSelectedExperience(event.target.value); setSailingSlotId(""); }} className="mt-2 w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50">
                <option value="">{isVI ? "Chọn trải nghiệm" : "Select an experience"}</option>
                {experiences.map((experience) => <option key={experience.name} value={experience.name}>{isVI ? experience.nameVI || ui(experience.name) : experience.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-[#555B54]">
              {isVI ? "Ngày mong muốn" : "Preferred date"}
              <input required type="date" min={today} value={date} onChange={(event) => { setDate(event.target.value); setSailingSlotId(""); }} className="mt-2 w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50" />
            </label>
            {sailing ? <>
              <label className="text-xs text-[#555B54]">{isVI ? "Chuyến tàu (rời bến – cập bến)" : "Sailing (departure – return)"}
                <select required value={sailingSlotId} onChange={(event) => setSailingSlotId(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs">
                  <option value="">{isVI ? "Chọn chuyến còn chỗ" : "Choose an available trip"}</option>
                  {sailingSlots.filter((slot) => slot.remaining > 0).map((slot) => <option key={slot.id} value={slot.id}>{slot.departsAt} – {slot.returnsAt} · {slot.remaining} {isVI ? "chỗ" : "seats"}</option>)}
                </select>
                {!sailingPriced && <span className="mt-2 block text-[#8A4038]">{isVI ? "Resort chưa công bố giá/người và lịch tàu, nên hiện chưa nhận đặt chỗ." : "The resort has not published a per-person fare and sailing schedule, so booking is not open yet."}</span>}
                {sailingPriced && sailingStatus === "ready" && !sailingSlots.some((slot) => slot.remaining > 0) && <span className="mt-2 block text-[#8A4038]">{isVI ? "Ngày này không có chuyến còn chỗ. Chọn ngày khác." : "No seats are available on this date. Choose another date."}</span>}
              </label>
              <label className="text-xs text-[#555B54]">{isVI ? "Số hành khách" : "Passengers"}
                <input required type="number" min="1" max={selectedSailingSlot?.remaining || 500} value={passengers} onChange={(event) => setPassengers(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs" />
              </label>
            </> : <label className="text-xs text-[#555B54]">
              {isVI ? "Thời gian mong muốn" : "Preferred time"}
              <input required type="time" value={time} onChange={(event) => setTime(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50" />
            </label>}
            <div className="text-xs text-[#555B54]">
              {isVI ? "Thành viên" : "Member"}
              <p className="mt-2 border border-[#1B2B21]/10 bg-[#F3F0E8] px-3 py-3">{customer?.name || (isVI ? "Thành viên" : "Member")}</p>
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={isSubmitting || !sailingPriced || (sailing && (!selectedSailingSlot || Number(passengers) < 1 || Number(passengers) > selectedSailingSlot.remaining))} className="bg-[#1B2B21] px-6 py-4 text-[10px] uppercase tracking-[0.15em] text-white transition hover:bg-[#304735] disabled:cursor-not-allowed disabled:opacity-50">
                {isVI ? "Gửi yêu cầu" : "Send request"}
              </button>
              {message && <p role="status" className="mt-4 border border-[#9A8060]/25 bg-[#9A8060]/5 p-4 text-xs leading-5 text-[#6E6045]">{message}</p>}
            </div>
          </form>
        </section>
      </div>
    </CustomerLayout>
  );
}

export default CustomerExperiences;
