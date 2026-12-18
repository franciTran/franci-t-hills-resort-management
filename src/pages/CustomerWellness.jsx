import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Link } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import formatCurrency from "../utils/formatCurrency";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import { categoryTranslations } from "../data/wellnessData";
import useCatalog from "../hooks/useCatalog";

const treatmentImages = {
  "Coastal Yoga": "/images/treatment-coastal-yoga.jpg",
  "Botanical Facial": "/images/treatment-botanical-facial.jpg",
  "Signature Aroma Massage": "/images/treatment-aroma-massage.jpg",
  "Hot Stone Therapy": "/images/treatment-hot-stone.jpg",
  "Deep Relaxation Ritual": "/images/treatment-relaxation-ritual.jpg",
};

const appointmentTimes = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const isFutureAppointment = (date, time, now = Date.now()) => new Date(`${date}T${time}:00+07:00`).getTime() > now;

function CustomerWellness() {
  const { items: treatments, status } = useCatalog("wellness");
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const location = useLocation();
  const isVI = language === "vi";

  const [selectedTreatment, setSelectedTreatment] = useState(
    () => location.state?.selectedExperience || ""
  );
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [wellnessOptions, setWellnessOptions] = useState({ activities: [], rooms: [] });
  const [optionsStatus, setOptionsStatus] = useState("idle");
  const [optionsRevision, setOptionsRevision] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const activeTreatment = treatments.find((item) => item.name === selectedTreatment) || null;
  const activeTreatmentId = activeTreatment?.id ?? null;
  const availableTimes = selectedDate ? appointmentTimes.filter((time) => isFutureAppointment(selectedDate, time, now)) : [];

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeTreatmentId) return undefined;
    const controller = new AbortController();
    const params = selectedDate && selectedTime
      ? `?date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}`
      : "";
    fetch(`/api/customer/wellness/options/${activeTreatmentId}${params}`, {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Wellness options unavailable");
        return response.json();
      })
      .then((data) => {
        setWellnessOptions({ activities: data.activities || [], rooms: data.rooms || [] });
        setOptionsStatus("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setOptionsStatus("error");
      });
    return () => controller.abort();
  }, [activeTreatmentId, selectedDate, selectedTime, optionsRevision]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedTreatment || !selectedDate || !selectedTime) {
      setMessage(
        isVI
          ? "Vui lòng điền đầy đủ các thông tin đặt lịch bắt buộc."
          : "Please complete all required booking information."
      );
      return;
    }
    if (!isFutureAppointment(selectedDate, selectedTime)) {
      setMessage(isVI ? "Giờ hẹn đã qua. Vui lòng chọn ngày hoặc giờ khác trong tương lai." : "This appointment time has passed. Choose a future date or time.");
      return;
    }

    const treatment = treatments.find((item) => item.name === selectedTreatment);
    if (!treatment) { setMessage(isVI ? "Liệu trình không còn khả dụng." : "Treatment is unavailable."); return; }
    // A customer may request a service without choosing a specific activity or room.
    // The resort assigns the final space and therapist when confirming the request.
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ type: "wellness", serviceId: treatment.id, ...(selectedActivityId ? { activityId: Number(selectedActivityId) } : {}), ...(selectedRoomId ? { roomId: Number(selectedRoomId) } : {}), date: selectedDate, time: selectedTime, notes }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setMessage(isVI ? `Đã lưu yêu cầu #${result.id}; đang chờ xác nhận.` : `Request #${result.id} saved; awaiting confirmation.`);
      setSelectedRoomId("");
      setOptionsRevision((value) => value + 1);
    } catch (error) { setMessage(error.message || (isVI ? "Không lưu được yêu cầu." : "Could not save request.")); }
    finally { setIsSubmitting(false); }
  };

  return (
    <CustomerLayout
      title="Wellness & Spa"
      subtitle="Discover treatments designed around your wellbeing."
    >
      <div className="space-y-7">
        {/* HERO */}
        <section className="relative min-h-[270px] overflow-hidden bg-[#DCDCCF]">
          <img
            src="/images/spa-new.jpg"
            alt={
              isVI
                ? "Không gian spa và chăm sóc sức khỏe"
                : "Peaceful spa and wellness retreat"
            }
            className="absolute inset-0 h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#F3F0E8]/95 via-[#F3F0E8]/75 to-[#F3F0E8]/10" />

          <div className="relative flex min-h-[270px] flex-col justify-center p-6 md:p-9">
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#5C695B]">
              FRANCI.T HILLS · WELLNESS RETREAT
            </p>

            <h2 className="mt-5 max-w-lg font-display text-3xl leading-tight text-[#1B2B21] md:text-4xl">
              {isVI
                ? "Khoảnh khắc trở về với chính mình."
                : "A moment to return to yourself."}
            </h2>

            <p className="mt-3 max-w-md text-xs leading-relaxed text-[#4F5B50]">
              {isVI
                ? "Khám phá các liệu trình thư giãn giúp cân bằng và nâng cao trải nghiệm nghỉ dưỡng của bạn."
                : "Discover a collection of restorative treatments created to bring balance to your resort experience."}
            </p>
          </div>
        </section>

        {/* TREATMENT COLLECTION */}
        <section>
          <div className="mb-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#8B8C7E]">
              {isVI ? "Bộ sưu tập chăm sóc sức khỏe" : "The wellness collection"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21] md:text-2xl">
              {isVI ? "Liệu trình đặc trưng" : "Signature Treatments"}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-6">
            {status !== "ready" && <p role={status === "error" ? "alert" : "status"} className="text-xs text-[#777B73]">{status === "error" ? (isVI ? "Không tải được danh sách liệu trình." : "Could not load treatments.") : (isVI ? "Đang tải liệu trình…" : "Loading treatments…")}</p>}
            {treatments.map((treatment, index) => (
              <article
                key={treatment.id}
                className={`group flex flex-col overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6] transition duration-300 hover:border-[#9A8060]/60 hover:shadow-[0_18px_38px_rgba(27,43,33,0.11)] ${index >= 3 && treatments.length === 5 ? "xl:col-span-3" : "xl:col-span-2"}`}
              >
                <div className="relative h-52 overflow-hidden bg-[#E4E4D8] md:h-56">
                  <img
                    src={treatmentImages[treatment.name] || "/images/spa-new.jpg"}
                    alt={isVI ? `Không gian liệu trình ${treatment.nameVI || treatment.name}` : `${treatment.name} wellness treatment`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#10221B]/70 to-transparent" />
                  <span className="absolute bottom-4 left-5 text-[9px] uppercase tracking-[0.17em] text-white">
                    {isVI
                      ? categoryTranslations[treatment.category] || treatment.category
                      : treatment.category}
                  </span>
                  <span className="absolute right-4 top-4 border border-white/60 bg-[#10221B]/45 px-2.5 py-1.5 text-[9px] tracking-[0.15em] text-white">
                    {String(index + 1).padStart(2, "0")} / {String(treatments.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl leading-snug text-[#1B2B21]">
                    {isVI
                      ? treatment.nameVI || treatment.name
                      : treatment.name}
                  </h3>

                  <p className="mt-2 text-[11px] leading-relaxed text-[#777B73]">
                    {isVI
                      ? treatment.descriptionVI || treatment.description
                      : treatment.description}
                  </p>

                  <div className="mt-auto flex items-center justify-between border-t border-[#1B2B21]/10 pt-4">
                    <span className="text-[10px] text-[#777B73]">
                      {treatment.durationMinutes} {isVI ? "phút" : "min"}
                    </span>

                    <span className="font-display text-lg text-[#1B2B21]">
                      {formatCurrency(treatment.rateAmount, treatment.rateCurrency)
                        ? `${formatCurrency(treatment.rateAmount, treatment.rateCurrency)} / ${isVI ? "buổi" : "session"}`
                        : (isVI ? "Giá xác nhận sau" : "Rate on request")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTreatment(treatment.name);
                        setSelectedActivityId("");
                        setSelectedRoomId("");
                        setOptionsStatus("loading");
                        setMessage("");
                      document
                        .getElementById("wellness-booking")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="shrink-0 bg-[#1B2B21] px-5 py-3 !text-[10px] uppercase tracking-[0.16em] !text-white transition hover:bg-[#304735]"
                  >
                    {isVI ? "Chọn liệu trình" : "Select Treatment"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* TREATMENT SUB-ACTIVITIES & SPACES */}
        {activeTreatment && (
          <section className="space-y-6 border border-[#1B2B21]/10 bg-[#FBFAF6] px-6 py-7 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#1B2B21]/10 pb-4">
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
                  {isVI ? "Chi tiết liệu trình đã chọn" : "Selected treatment details"}
                </p>
                <h3 className="mt-1.5 font-display text-2xl text-[#1B2B21]">
                  {isVI ? activeTreatment.nameVI || activeTreatment.name : activeTreatment.name}
                </h3>
              </div>
              <span className="text-xs text-[#777B73]">
                {activeTreatment.durationMinutes} {isVI ? "phút" : "min"}
              </span>
            </div>

            {optionsStatus === "loading" && (
              <p role="status" className="text-sm text-[#777B73]">
                {isVI ? "Đang tải hoạt động và phòng trị liệu…" : "Loading options and spaces…"}
              </p>
            )}
            {optionsStatus === "error" && (
              <p role="alert" className="text-sm text-[#8A4038]">
                {isVI ? "Không tải được chi tiết liệu trình." : "Could not load treatment details."}
              </p>
            )}

            {optionsStatus === "ready" && (
              <div className="space-y-7">
                {wellnessOptions.activities.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#806637]">
                      {isVI ? "Hoạt động / liệu pháp cụ thể (không bắt buộc)" : "Specific experience (optional)"}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {wellnessOptions.activities.map((act) => {
                        const isSelected = String(selectedActivityId) === String(act.id);
                        return (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => {
                              setSelectedActivityId(String(act.id));
                              setMessage("");
                            }}
                            className={`flex flex-col justify-between border p-4 text-left transition ${
                              isSelected
                                ? "border-[#1B2B21] bg-[#F3F0E8] shadow-sm"
                                : "border-[#1B2B21]/10 bg-white hover:border-[#A18456]"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="font-display text-lg text-[#1B2B21]">
                                  {isVI ? act.nameVI || act.name : act.name}
                                </h4>
                                <span className="shrink-0 text-[10px] text-[#806637]">
                                  {act.durationMinutes} {isVI ? "phút" : "min"}
                                </span>
                              </div>
                              <p className="mt-2 text-xs leading-5 text-[#777B73]">
                                {isVI ? act.descriptionVI || act.description : act.description}
                              </p>
                            </div>
                            <span className="mt-4 inline-block self-start border-b border-[#1B2B21] pb-0.5 text-[10px] uppercase tracking-[0.12em] text-[#1B2B21]">
                              {isSelected ? (isVI ? "Đã chọn" : "Selected") : (isVI ? "Chọn hoạt động này" : "Select option")}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {wellnessOptions.rooms.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#806637]">
                      {isVI ? "Không gian / phòng trị liệu (không bắt buộc)" : "Treatment space or room (optional)"}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {wellnessOptions.rooms.map((room) => {
                        const available = room.isActive && !room.reservedInSlot;
                        const isSelected = String(selectedRoomId) === String(room.id) && available;
                        const statusText = !room.isActive
                          ? (isVI ? "Tạm ngừng phục vụ" : "Unavailable")
                          : room.reservedInSlot
                            ? (isVI ? "Đã có khách đặt" : "Reserved in this slot")
                            : (isVI ? "Sẵn sàng" : "Available");
                        return (
                          <button
                            key={room.id}
                            type="button"
                            disabled={!available}
                            onClick={() => {
                              setSelectedRoomId(String(room.id));
                              setMessage("");
                            }}
                            className={`block border p-5 text-left transition ${
                              isSelected
                                ? "border-[#1B2B21] bg-[#F3F0E8] shadow-sm"
                                : available
                                  ? "border-[#1B2B21]/10 bg-white hover:border-[#A18456] hover:shadow-sm"
                                  : "cursor-not-allowed border-[#1B2B21]/10 bg-[#F3F0E8]/40 opacity-65"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">
                                  {room.code}
                                </p>
                                <h4 className="mt-1.5 font-display text-xl text-[#1B2B21]">
                                  {room.name}
                                </h4>
                              </div>
                              <span
                                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${available ? "bg-[#67836A]" : "bg-[#C0A46D]"}`}
                                aria-hidden="true"
                              />
                            </div>
                            <p className="mt-4 border-t border-[#1B2B21]/10 pt-3 text-xs text-[#62675F]">
                              {statusText}
                            </p>
                            <span className="mt-3 inline-block border-b border-[#1B2B21] pb-0.5 text-[10px] uppercase tracking-[0.12em] text-[#1B2B21]">
                              {isSelected
                                ? (isVI ? "Đang chọn phòng này" : "Selected")
                                : available
                                  ? (isVI ? "Chọn không gian này" : "Select space")
                                  : (isVI ? "Không thể chọn" : "Unavailable")}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-[11px] leading-5 text-[#777B73]">
                  {selectedDate && selectedTime
                    ? (isVI ? `Trạng thái phòng đang kiểm tra theo khung giờ từ ${selectedTime} ngày ${selectedDate}.` : `Space availability is checked for the slot starting ${selectedTime} on ${selectedDate}.`)
                    : (isVI ? "Chọn ngày và giờ hẹn bên dưới để kiểm tra phòng/không gian còn trống theo khung giờ." : "Select your date and time below to check slot availability.")}
                </p>
              </div>
            )}
          </section>
        )}

        {/* BOOKING FORM */}
        <section
          id="wellness-booking"
          className="border border-[#1B2B21]/10 bg-[#FBFAF6]"
        >
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Hành trình chăm sóc sức khỏe" : "Your wellness journey"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21] md:text-2xl">
              {isVI ? "Yêu cầu đặt lịch hẹn" : "Request an Appointment"}
            </h2>

            <p className="mt-1 text-[11px] text-[#777B73]">
              {isVI
                ? "Chọn liệu trình, ngày và giờ mong muốn. Bạn có thể chọn thêm liệu pháp/phòng ở phía trên; nếu bỏ qua, resort sẽ sắp xếp khi xác nhận."
                : "Choose a treatment, date and time. You may select a specific option or room above, or let the resort assign one when confirming."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Liệu trình" : "Treatment"}
                </span>

                <select
                  value={selectedTreatment}
                  onChange={(event) => {
                    setSelectedTreatment(event.target.value);
                    setSelectedActivityId("");
                    setSelectedRoomId("");
                    setOptionsStatus(event.target.value ? "loading" : "idle");
                  }}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  <option value="">
                    {isVI ? "Chọn liệu trình" : "Select a treatment"}
                  </option>

                  {treatments.map((item) => (
                    <option key={item.name} value={item.name}>
                      {isVI
                        ? item.nameVI || item.name
                        : item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Ngày mong muốn" : "Preferred date"}
                </span>

                <input
                  type="date"
                  min={new Date(now).toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" })}
                  value={selectedDate}
                  onChange={(event) => { setNow(Date.now()); setSelectedDate(event.target.value); setSelectedTime(""); setSelectedRoomId(""); setMessage(""); }}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Thời gian mong muốn" : "Preferred time"}
                </span>

                <select
                  value={availableTimes.includes(selectedTime) ? selectedTime : ""}
                  onChange={(event) => { setSelectedTime(event.target.value); setSelectedRoomId(""); setMessage(""); }}
                  disabled={!selectedDate || availableTimes.length === 0}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  <option value="">
                    {isVI ? "Chọn thời gian" : "Select a time"}
                  </option>

                  {availableTimes.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
                {selectedDate && availableTimes.length === 0 && <span className="mt-2 block text-xs text-[#8A4038]">{isVI ? "Hôm nay đã hết giờ nhận lịch. Vui lòng chọn ngày khác." : "No appointment times remain today. Choose another date."}</span>}
              </label>

              <div>
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Thành viên" : "Member"}
                </span>

                <div className="border border-[#1B2B21]/10 bg-[#F3F0E8] px-3 py-3 text-xs text-[#555B54]">
                  {customer?.name || "Customer"}
                </div>
              </div>
            </div>

            <label className="block">
              <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                {isVI ? "Yêu cầu đặc biệt" : "Special requests"}
              </span>

              <textarea
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={
                  isVI
                    ? "Chia sẻ sở thích hoặc yêu cầu của bạn..."
                    : "Tell us about any preferences..."
                }
                className="w-full resize-y border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#1B2B21] px-6 py-4 text-[10px] uppercase tracking-[0.15em] text-white transition hover:bg-[#304735]"
            >
              {isVI ? "Yêu cầu đặt lịch" : "Request Appointment"}
            </button>

            {message && (
              <p
                role="status"
                className="border border-[#9A8060]/25 bg-[#9A8060]/5 p-4 text-xs leading-5 text-[#6E6045]"
              >
                {message}
              </p>
            )}
          </form>
        </section>

        {/* PERSONAL APPOINTMENTS */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Hoạt động cá nhân" : "Personal activity"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21]">
              {isVI ? "Lịch hẹn Wellness của tôi" : "My Wellness Appointments"}
            </h2>
          </div>

          <div className="px-5 py-10 text-center">
            <span className="material-symbols-outlined text-4xl text-[#9A8060]/70">
              spa
            </span>

            <h3 className="mt-3 font-display text-lg text-[#1B2B21]">
              {isVI ? "Xem lịch hẹn của bạn" : "View your appointments"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Yêu cầu đã lưu sẽ xuất hiện trong lịch sử đặt chỗ."
                : "Saved requests appear in your reservation history."}
            </p>
            <Link to="/account/reservations" className="mt-4 inline-block border-b border-[#1B2B21] pb-1 text-xs text-[#1B2B21]">{isVI ? "Xem lịch sử đặt chỗ" : "View reservations"}</Link>
          </div>
        </section>

        <p className="text-[10px] leading-5 text-[#8A8C84]">
          {isVI
            ? "Danh mục và giá tham khảo lấy từ cơ sở dữ liệu. Giá cuối cùng và lịch hẹn chờ khu nghỉ dưỡng xác nhận."
            : "Treatments and guide prices come from the database. Final rates and appointment times await resort confirmation."}
        </p>
      </div>
    </CustomerLayout>
  );
}

export default CustomerWellness;
