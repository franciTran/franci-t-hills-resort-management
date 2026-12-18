import Translate from "../components/Translate";
import { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";
import { Link } from "react-router-dom";


const occasions = [
  "Dinner",
  "Family dinner",
  "Anniversary",
  "Birthday",
  "Private event",
  "Other",
];

const occasionTranslations = {
  Dinner: "Bữa tối",
  "Family dinner": "Bữa tối gia đình",
  Anniversary: "Kỷ niệm ngày đặc biệt",
  Birthday: "Sinh nhật",
  "Private event": "Sự kiện riêng tư",
  Other: "Khác",
};
const diningTimes = ["17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"];

function CustomerDining() {
  const { items: diningAreas, status } = useCatalog("dining");
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";

  const [selectedArea, setSelectedArea] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [occasion, setOccasion] = useState("Dinner");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [areaTables, setAreaTables] = useState([]);
  const [tablesStatus, setTablesStatus] = useState("idle");
  const [tablesRevision, setTablesRevision] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = new Date(now).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  const currentTime = new Date(now).toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
  const availableDiningTimes = diningTimes.filter((time) => !selectedDate || selectedDate > today || (selectedDate === today && time > currentTime));

  const activeArea = diningAreas.find((item) => item.name === selectedArea) || null;
  const activeAreaId = activeArea?.id ?? null;

  useEffect(() => {
    if (!activeAreaId) return undefined;
    const controller = new AbortController();
    const params = selectedDate && selectedTime
      ? `?date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}`
      : "";
    fetch(`/api/customer/dining/tables/${activeAreaId}${params}`, {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Tables unavailable");
        return response.json();
      })
      .then((rows) => {
        setAreaTables(rows);
        setTablesStatus("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setTablesStatus("error");
      });
    return () => controller.abort();
  }, [activeAreaId, selectedDate, selectedTime, tablesRevision]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedDate || !selectedTime || selectedDate < today || !availableDiningTimes.includes(selectedTime)) {
      setMessage(
        isVI
          ? "Vui lòng chọn ngày và thời gian dùng bữa mong muốn."
          : "Please select your preferred date and dining time."
      );
      return;
    }

    const area = diningAreas.find((item) => item.name === selectedArea);
    if (!area) { setMessage(isVI ? "Vui lòng chọn khu vực còn hoạt động." : "Please select an available dining area."); return; }
    if (areaTables.length > 0 && !selectedTableId) {
      setMessage(isVI ? "Vui lòng chọn một bàn còn trống ở danh sách bàn phía trên." : "Please select an available table from the table list above.");
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ type: "dining", areaId: area.id, ...(selectedTableId ? { tableId: Number(selectedTableId) } : {}), date: selectedDate, time: selectedTime, partySize: Number(partySize), occasion, notes }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setMessage(isVI ? `Đã lưu yêu cầu #${result.id}; đang chờ xác nhận.` : `Request #${result.id} saved; awaiting confirmation.`);
      setSelectedTableId("");
      setTablesRevision((value) => value + 1);
    } catch (error) { setMessage(error.message || (isVI ? "Không lưu được yêu cầu." : "Could not save request.")); }
    finally { setIsSubmitting(false); }
  };

  return (
    <CustomerLayout
      title="Dining & Restaurant"
      subtitle="Discover dining spaces and plan your resort experience."
    >
      <div className="space-y-7">
        {/* DINING HERO */}
        <section className="customer-depth-hero relative min-h-[270px] overflow-hidden text-[#F3F0E8]">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1800&q=85"
            alt={
              isVI
                ? "Không gian nhà hàng sang trọng"
                : "Elegant resort restaurant dining room"
            }
            className="absolute inset-0 h-full w-full object-cover opacity-50"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#102017]/95 via-[#1B2B21]/78 to-[#4A543E]/42" />

          <div className="relative flex min-h-[270px] flex-col justify-center p-6 md:p-9">
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#D1C7A8]">
              FRANCI.T HILLS · DINING EXPERIENCE
            </p>

            <h2 className="mt-5 max-w-lg font-display text-3xl leading-tight md:text-4xl">
              {isVI ? (
                <>
                  Mỗi bữa ăn,
                  <br />
                  Một khoảnh khắc đáng nhớ.
                </>
              ) : (
                <>
                  <Translate>Every meal,</Translate>
                  <br />
                  <Translate>A moment to remember.</Translate>
                </>
              )}
            </h2>

            <p className="mt-3 max-w-md text-xs leading-relaxed text-white/75">
              {isVI
                ? "Khám phá những không gian ẩm thực độc đáo cho các bữa ăn thường ngày và những dịp đáng nhớ."
                : "Discover distinctive dining spaces for everyday moments and memorable occasions."}
            </p>
          </div>
        </section>

        {/* DINING AREAS */}
        <section>
          <div className="mb-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Khám phá không gian" : "Discover our spaces"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21] md:text-2xl">
              {isVI ? "Không gian ẩm thực" : "Dining Collections"}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {status !== "ready" && <p role={status === "error" ? "alert" : "status"} className="text-xs text-[#777B73]">{status === "error" ? "Could not load dining areas." : "Loading dining areas…"}</p>}
            {diningAreas.map((area) => (
              <article
                key={area.name}
                className="border border-[#1B2B21]/10 bg-[#FBFAF6] transition hover:border-[#9A8060]/50"
              >
                <div className="flex h-28 items-end justify-between bg-[#E8E5DA] p-5">
                  <span className="material-symbols-outlined text-3xl text-[#53644F]">
                    {area.icon}
                  </span>

                  <span className="text-[9px] uppercase tracking-[0.13em] text-[#777B73]">
                    {isVI
                      ? area.subtitleVI || area.subtitle
                      : area.subtitle}
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="font-display text-lg text-[#1B2B21]">
                    {isVI ? area.nameVI || area.name : area.name}
                  </h3>

                  <p className="mt-2 min-h-[60px] text-[10px] leading-5 text-[#777B73]">
                    {isVI
                      ? area.descriptionVI || area.description
                      : area.description}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-[#1B2B21]/10 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                        {isVI ? "Số khách gợi ý" : "Suggested party"}
                      </span>

                      <span className="text-xs text-[#1B2B21]">
                        {area.minPartySize && area.maxPartySize ? `${area.minPartySize}–${area.maxPartySize}` : (isVI ? "Xác nhận sau" : "On request")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                        {isVI ? "Mức giá" : "Dining rate"}
                      </span>

                      <span className="text-xs font-medium text-[#806637]">
                        {area.priceAmount != null && area.priceCurrency
                          ? `${formatCurrency(area.priceAmount, area.priceCurrency)} / ${area.pricingUnit === "per_table" ? (isVI ? "bàn" : "table") : (isVI ? "khách" : "guest")}`
                          : (isVI ? "Theo thực đơn" : "À la carte")}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArea(area.name);
                      setSelectedTableId("");
                      setTablesStatus("loading");
                      setMessage("");
                      document
                        .getElementById("dining-booking")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="mt-4 self-start bg-[#1B2B21] px-5 py-3 text-[10px] uppercase tracking-[0.16em] !text-white transition hover:bg-[#304735]"
                  >
                    {isVI ? "Chọn khu vực ăn uống" : "Select Dining Area"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SELECTED AREA TABLES (matching hotel room inventory style) */}
        {activeArea && (
          <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] px-6 py-7 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
                  {isVI ? "Danh sách bàn" : "Table inventory"}
                </p>
                <h3 className="mt-2 font-display text-2xl text-[#1B2B21]">
                  {isVI
                    ? `Các bàn thuộc ${activeArea.nameVI || activeArea.name}`
                    : `Tables in ${activeArea.name}`}
                </h3>
              </div>
              <span className="text-xs text-[#777B73]">
                {tablesStatus === "ready" ? `${areaTables.length} ${isVI ? "bàn" : "tables"}` : "—"}
              </span>
            </div>

            {tablesStatus === "loading" && (
              <p role="status" className="mt-5 text-sm text-[#777B73]">
                {isVI ? "Đang tải danh sách bàn…" : "Loading tables…"}
              </p>
            )}
            {tablesStatus === "error" && (
              <p role="alert" className="mt-5 text-sm text-[#8A4038]">
                {isVI ? "Không tải được danh sách bàn." : "Could not load tables."}
              </p>
            )}
            {tablesStatus === "ready" && !areaTables.length && (
              <p className="mt-5 text-sm text-[#777B73]">
                {isVI ? "Khu vực này chưa cấu hình bàn nhỏ; lễ tân sẽ sắp xếp bàn phù hợp khi xác nhận." : "No individual tables configured yet; the concierge will assign a table upon confirmation."}
              </p>
            )}

            {tablesStatus === "ready" && areaTables.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {areaTables.map((table) => {
                  const enoughSeats = table.seats >= Number(partySize || 1);
                  const available = table.status === "available" && !table.reservedInSlot && enoughSeats;
                  const isSelected = String(selectedTableId) === String(table.id) && available;
                  const statusText = table.status !== "available"
                    ? (isVI ? "Tạm ngừng phục vụ" : "Unavailable")
                    : table.reservedInSlot
                      ? (isVI ? "Đã có khách đặt" : "Reserved in this slot")
                      : !enoughSeats
                        ? (isVI ? `Không đủ chỗ (${table.seats} ghế)` : `Too small (${table.seats} seats)`)
                        : (isVI ? "Sẵn sàng" : "Available");
                  return (
                    <button
                      key={table.id}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        setSelectedTableId(String(table.id));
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
                            {isVI ? "Mã bàn" : "Table code"} · {table.seats} {isVI ? "chỗ ngồi" : "seats"}
                          </p>
                          <h4 className="mt-2 font-display text-2xl text-[#1B2B21]">{table.code}</h4>
                        </div>
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${available ? "bg-[#67836A]" : "bg-[#C0A46D]"}`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-5 border-t border-[#1B2B21]/10 pt-3 text-xs text-[#62675F]">
                        {statusText}
                      </p>
                      <span className="mt-4 inline-block border-b border-[#1B2B21] pb-1 text-[10px] uppercase tracking-[0.12em] text-[#1B2B21]">
                        {isSelected
                          ? (isVI ? "Đang chọn bàn này" : "Selected")
                          : available
                            ? (isVI ? "Chọn bàn này" : "Select this table")
                            : (isVI ? "Không thể chọn" : "Unavailable")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-5 text-[11px] leading-5 text-[#777B73]">
              {selectedDate && selectedTime
                ? (isVI ? `Trạng thái bàn đang kiểm tra theo khung 2 giờ từ ${selectedTime} ngày ${selectedDate}.` : `Table availability is checked for the 2-hour window starting ${selectedTime} on ${selectedDate}.`)
                : (isVI ? "Chọn ngày và giờ dùng bữa bên dưới để kiểm tra bàn còn trống theo khung 2 giờ." : "Select your date and dining time below to check 2-hour slot availability.")}
            </p>
          </section>
        )}

        {/* RESERVATION FORM */}
        <section
          id="dining-booking"
          className="border border-[#1B2B21]/10 bg-[#FBFAF6]"
        >
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Trải nghiệm ẩm thực của bạn" : "Your dining experience"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21] md:text-2xl">
              {isVI ? "Yêu cầu đặt bàn" : "Request a Table"}
            </h2>

            <p className="mt-1 text-[11px] text-[#777B73]">
              {isVI
                ? "Chia sẻ thông tin về kế hoạch dùng bữa của bạn."
                : "Share your preferred dining arrangements."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Khu vực ăn uống" : "Dining area"}
                </span>

                <select
                  value={selectedArea}
                  onChange={(event) => { setSelectedArea(event.target.value); setSelectedTableId(""); setTablesStatus(event.target.value ? "loading" : "idle"); }}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  {diningAreas.map((area) => (
                    <option key={area.name} value={area.name}>
                      {isVI ? area.nameVI || area.name : area.name}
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
                  required
                  min={today}
                  value={selectedDate}
                  onChange={(event) => { setSelectedDate(event.target.value); setSelectedTime(""); setSelectedTableId(""); }}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Thời gian mong muốn" : "Preferred time"}
                </span>

                <select
                  required
                  value={selectedTime}
                  onChange={(event) => setSelectedTime(event.target.value)}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  <option value="">
                    {isVI ? "Chọn thời gian" : "Select a time"}
                  </option>

                  {availableDiningTimes.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Số lượng khách" : "Number of guests"}
                </span>

                <select
                  value={partySize}
                  onChange={(event) => setPartySize(event.target.value)}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                    <option key={number} value={number}>
                      {number}{" "}
                      {isVI
                        ? "Khách"
                        : number === 1
                          ? "Guest"
                          : "Guests"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Dịp đặc biệt" : "Occasion"}
                </span>

                <select
                  value={occasion}
                  onChange={(event) => setOccasion(event.target.value)}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  {occasions.map((item) => (
                    <option key={item} value={item}>
                      {isVI ? occasionTranslations[item] : item}
                    </option>
                  ))}
                </select>
              </label>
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
                    ? "Sở thích ăn uống hoặc các yêu cầu khác..."
                    : "Dietary preferences or other requests..."
                }
                className="w-full resize-y border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
              />
            </label>

            <div className="border-t border-[#1B2B21]/10 pt-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                    {isVI ? "Thông tin đặt bàn" : "Booking under"}
                  </p>

                  <p className="mt-1 text-xs text-[#1B2B21]">
                    {customer?.name || "Customer"}{(() => { const t = areaTables.find((t) => String(t.id) === String(selectedTableId)); return t ? ` · ${isVI ? "Bàn" : "Table"} ${t.code}` : ""; })()}
                  </p>
                </div>

                {(() => {
                  const chosen = diningAreas.find((item) => item.name === selectedArea);
                  if (!chosen || chosen.priceAmount == null || !chosen.priceCurrency) return null;
                  const total = chosen.pricingUnit === "per_table"
                    ? Number(chosen.priceAmount)
                    : Number(chosen.priceAmount) * Number(partySize || 1);
                  return (
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                        {isVI ? "Ước tính chi phí" : "Estimated charge"}
                      </p>
                      <p className="mt-1 font-display text-xl text-[#1B2B21]">
                        {formatCurrency(total, chosen.priceCurrency)}
                      </p>
                      <p className="text-[10px] text-[#777B73]">
                        {isVI ? "Ưu đãi thành viên & tích điểm áp dụng khi thanh toán." : "Member discounts & points apply at billing."}
                      </p>
                    </div>
                  );
                })()}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#1B2B21] px-6 py-4 text-[10px] uppercase tracking-[0.15em] text-white transition hover:bg-[#304735]"
              >
                {isVI ? "Gửi yêu cầu đặt bàn" : "Request Table"}
              </button>

              {message && (
                <p
                  role="status"
                  className="mt-4 border border-[#9A8060]/25 bg-[#9A8060]/5 p-4 text-xs leading-5 text-[#6E6045]"
                >
                  {message}
                </p>
              )}
            </div>
          </form>
        </section>

        {/* PERSONAL RESERVATIONS */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Hoạt động cá nhân" : "Personal activity"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21]">
              {isVI ? "Đặt bàn của tôi" : "My Dining Reservations"}
            </h2>
          </div>

          <div className="px-5 py-10 text-center">
            <span className="material-symbols-outlined text-4xl text-[#9A8060]/70">
              restaurant
            </span>

            <h3 className="mt-3 font-display text-lg text-[#1B2B21]">
              {isVI ? "Xem lịch đặt bàn của bạn" : "View your dining requests"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Yêu cầu đã lưu sẽ xuất hiện trong lịch sử đặt chỗ."
                : "Saved requests appear in your reservation history."}
            </p>
            <Link to="/account/reservations" className="mt-4 inline-block border-b border-[#1B2B21] pb-1 text-xs text-[#1B2B21]">{isVI ? "Xem lịch sử" : "View reservations"}</Link>
          </div>
        </section>

        <p className="text-[10px] leading-5 text-[#8A8C84]">
          {isVI
            ? "Khu vực ăn uống lấy từ CSDL. Tình trạng bàn và sức chứa sẽ được nhà hàng xác nhận."
            : "Dining areas come from the database. Table availability and capacity require restaurant confirmation."}
        </p>
      </div>
    </CustomerLayout>
  );
}

export default CustomerDining;
