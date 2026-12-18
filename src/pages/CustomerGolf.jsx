import Translate from "../components/Translate";
import { useEffect, useRef, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { Link } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import {
  GOLF_BOOKING_RULES,
} from "../data/golfData";
import useGolfCourses from "../hooks/useGolfCourses";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";
import { golfPhaseLabel } from "../utils/golfPhase";

function CustomerGolf() {
  const { courses, status } = useGolfCourses();
  const { items: addOns, status: addOnStatus } = useCatalog("addons", "/api/golf");
  const { items: inventoryAddons, status: inventoryStatus, reload: reloadInventory } = useCatalog("inventory-addons");
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [players, setPlayers] = useState("2");
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [selectedSupplies, setSelectedSupplies] = useState({});
  const [availableTeeTimes, setAvailableTeeTimes] = useState([]);
  const [teeTimeStatus, setTeeTimeStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [golfHistory, setGolfHistory] = useState([]);
  const [historyStatus, setHistoryStatus] = useState("loading");
  const [historyRevision, setHistoryRevision] = useState(0);
  const bookingSectionRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/reservations", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Golf history unavailable"); return response.json(); })
      .then((items) => { setGolfHistory(items.filter((item) => item.type === "golf")); setHistoryStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setHistoryStatus("error"); });
    return () => controller.abort();
  }, [historyRevision]);

  useEffect(() => {
    if (courses.length && !courses.some((course) => course.id === selectedCourse)) {
      setSelectedCourse(courses[0].id);
      setSelectedTime("");
    }
  }, [courses, selectedCourse]);

  useEffect(() => {
    if (!selectedCourse || !selectedDate) { setAvailableTeeTimes([]); setTeeTimeStatus("idle"); return; }
    const controller = new AbortController();
    setTeeTimeStatus("loading");
    fetch(`/api/golf/tee-times?courseId=${encodeURIComponent(selectedCourse)}&date=${encodeURIComponent(selectedDate)}&players=${encodeURIComponent(players)}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Tee Times unavailable"); return response.json(); })
      .then((slots) => { setAvailableTeeTimes(slots); setSelectedTime((previous) => slots.some((slot) => slot.time === previous) ? previous : ""); setTeeTimeStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") { setAvailableTeeTimes([]); setTeeTimeStatus("error"); } });
    return () => controller.abort();
  }, [selectedCourse, selectedDate, players]);

  const hasAvailableTeeTimes = availableTeeTimes.length > 0;
  const golfSupplies = inventoryAddons.filter((item) => item.category === "Golf");
  const selectedSupplyCount = golfSupplies.reduce((sum, item) => sum + Number(selectedSupplies[item.id] || 0), 0);

  const handleBookingRequest = async (event) => {
    event.preventDefault();
    if (!hasAvailableTeeTimes || !selectedTime || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const inventoryItems = golfSupplies.filter((item) => Number(selectedSupplies[item.id] || 0) > 0)
        .map((item) => ({ itemId: item.id, quantity: Number(selectedSupplies[item.id]) }));
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ type: "golf", courseId: selectedCourse, date: selectedDate, time: selectedTime, players: Number(players), addOnIds: selectedAddOns, inventoryItems }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setMessage(isVI ? `Đã lưu yêu cầu #${result.id}; đang chờ xác nhận.` : `Request #${result.id} saved; awaiting confirmation.`);
      setSelectedTime("");
      setSelectedSupplies({});
      reloadInventory();
      setHistoryRevision((value) => value + 1);
    } catch (error) { setMessage(error.message || (isVI ? "Không lưu được yêu cầu." : "Could not save request.")); }
    finally { setIsSubmitting(false); }
  };

  const changeCourse = (courseId) => {
    setSelectedCourse(courseId);
    setSelectedTime("");
    bookingSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleAddOn = (addOnId) => {
    setSelectedAddOns((previous) =>
      previous.includes(addOnId)
        ? previous.filter((id) => id !== addOnId)
        : [...previous, addOnId]
    );
  };

  const adjustSupply = (itemId, delta, balance) => {
    const max = Math.min(10, Math.floor(Number(balance)));
    setSelectedSupplies((previous) => {
      const quantity = Math.max(0, Math.min(max, Number(previous[itemId] || 0) + delta));
      const next = { ...previous };
      if (quantity) next[itemId] = quantity;
      else delete next[itemId];
      return next;
    });
  };

  return (
    <CustomerLayout
      title="Golf Experience"
      subtitle="Discover the courses and plan your next round."
    >
      <div className="space-y-7">
        {/* HERO */}
        <section className="customer-depth-hero relative min-h-[245px] overflow-hidden text-white">
          <img
            src="https://images.unsplash.com/photo-1587174486073-ae5e5cec7fb2?auto=format&fit=crop&w=1800&q=85"
            alt={isVI ? "Khung cảnh sân golf" : "Golf course landscape"}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#102017]/95 via-[#1B2B21]/82 to-[#4A543E]/45" />

          <div className="relative max-w-2xl p-7 md:p-10">
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#D1C7A8]">
              FRANCI.T HILLS · GOLF EXPERIENCE
            </p>

            <h2 className="mt-4 font-display text-3xl leading-tight md:text-4xl">
              {isVI ? (
                <>
                  Vòng golf tiếp theo
                  <br />
                  Bắt đầu tại đây.
                </>
              ) : (
                <>
                  <Translate>Your Next Round</Translate>
                  <br />
                  <Translate>Begins Here.</Translate>
                </>
              )}
            </h2>

            <p className="mt-3 max-w-md text-xs leading-6 text-white/75">
              {isVI
                ? "Khám phá các sân golf và lên kế hoạch cho một ngày đáng nhớ trên thảm cỏ xanh."
                : "Explore our golf courses and plan a memorable day on the greens."}
            </p>
          </div>
        </section>

        {/* COURSE COLLECTION */}
        <section>
          {status !== "ready" && <p role={status === "error" ? "alert" : "status"} className="mb-5 text-xs text-[#777B73]">{status === "error" ? "Không tải được danh sách sân golf. Vui lòng thử lại sau." : "Đang tải danh sách sân golf…"}</p>}
          <div className="mb-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Khám phá các sân golf" : "Explore the courses"}
            </p>

            <h2 className="mt-1 font-display text-2xl text-[#1B2B21]">
              {isVI ? "Khám phá sân golf" : "Discover Our Courses"}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {courses.filter((course) => course.isActive).map((course) => (
              <article
                key={course.id}
                className={`overflow-hidden border bg-[#FBFAF6] transition-colors ${
                  selectedCourse === course.id
                    ? "border-[#1B2B21]"
                    : "border-[#1B2B21]/10"
                }`}
              >
                <button type="button" onClick={() => changeCourse(course.id)} className="block w-full text-left" aria-label={`${isVI ? "Chọn sân" : "Select course"} ${isVI ? course.nameVI || course.name : course.name}`}>
                  <img
                    src={course.image}
                    alt={isVI ? course.nameVI || course.name : course.name}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </button>
                <div className="p-5">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-[#9A8060]">
                    {course.category}
                  </p>
                  <h3 className="mt-2 font-display text-xl text-[#1B2B21]"><button type="button" onClick={() => changeCourse(course.id)} className="text-left hover:underline">{isVI ? course.nameVI || course.name : course.name}</button></h3>
                  <p className="mt-2 text-xs leading-6 text-[#777B73]">
                    {isVI ? course.descriptionVI || course.description : course.description}
                  </p>
                  {formatCurrency(course.rateAmount, course.rateCurrency) && (
                    <p className="mt-3 font-display text-lg text-[#1B2B21]">
                      {isVI ? "Giá tham khảo từ" : "Guide price from"} {formatCurrency(course.rateAmount, course.rateCurrency)} / {isVI ? "người" : "player"}
                    </p>
                  )}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#1B2B21]/10 pt-3">
                    <span className="text-[10px] text-[#777B73]">
                      {course.holes} {isVI ? "hố" : "holes"}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeCourse(course.id)}
                      className={`px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] !text-white transition-colors ${
                        selectedCourse === course.id
                          ? "bg-[#304735] ring-1 ring-[#A18456]"
                          : "bg-[#1B2B21] hover:bg-[#304735]"
                      }`}
                    >
                      {selectedCourse === course.id
                        ? isVI
                          ? "Đã chọn"
                          : "Selected"
                        : isVI
                          ? "Chọn sân"
                          : "Select course"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* TEE TIME BOOKING */}
        <section ref={bookingSectionRef} className="scroll-mt-6 border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Lên kế hoạch chơi golf" : "Plan your round"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21] md:text-2xl">
              {isVI ? "Yêu cầu đặt giờ chơi" : "Request a Tee Time"}
            </h2>

            <p className="mt-1 text-[11px] text-[#777B73]">
              {isVI
                ? "Chọn sân, ngày chơi và các dịch vụ đi kèm trước khi chọn khung giờ do sân cấu hình."
                : "Select a course, playing date and services before choosing an Operations-configured tee time."}
            </p>
          </div>

          <form onSubmit={handleBookingRequest} className="space-y-6 p-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Ngày chơi" : "Playing date"}
                </span>

                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={selectedDate}
                  onChange={(event) => { setSelectedDate(event.target.value); setSelectedTime(""); }}
                  required
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Sân golf" : "Golf course"}
                </span>

                <select
                  value={selectedCourse}
                  onChange={(event) => changeCourse(event.target.value)}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  {courses.filter((course) => course.isActive).map((course) => (
                    <option key={course.id} value={course.id}>
                      {isVI ? course.nameVI || course.name : course.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Số người chơi" : "Number of players"}
                </span>

                <select
                  value={players}
                  onChange={(event) => { setPlayers(event.target.value); setSelectedTime(""); }}
                  className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs outline-none focus:border-[#1B2B21]/50"
                >
                  {Array.from(
                    {
                      length:
                        GOLF_BOOKING_RULES.maxPlayersPerBooking -
                        GOLF_BOOKING_RULES.minPlayersPerBooking +
                        1,
                    },
                    (_, index) => GOLF_BOOKING_RULES.minPlayersPerBooking + index
                  ).map((number) => (
                    <option key={number} value={String(number)}>
                      {number}{" "}
                      {isVI
                        ? "Người chơi"
                        : number === 1
                          ? "Player"
                          : "Players"}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset>
              <legend className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                {isVI ? "Dịch vụ đi kèm" : "Optional services"}
              </legend>

              {addOnStatus !== "ready" && <p role={addOnStatus === "error" ? "alert" : "status"} className="mt-2 text-xs text-[#777B73]">{addOnStatus === "error" ? "Could not load add-ons." : "Loading add-ons…"}</p>}

              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {addOns.map((addOn) => {
                  const isSelected = selectedAddOns.includes(addOn.id);

                  return (
                    <label
                      key={addOn.id}
                      className={`cursor-pointer border p-4 transition-colors ${
                        isSelected
                          ? "border-[#1B2B21] bg-[#1B2B21] text-white"
                          : "border-[#1B2B21]/15 bg-white hover:border-[#1B2B21]/50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleAddOn(addOn.id)}
                        className="sr-only"
                      />
                      <span className="block text-xs font-medium">
                        {isVI ? addOn.nameVI || addOn.name : addOn.name}
                      </span>
                      <span className="mt-2 block text-[10px] leading-5 opacity-75">
                        {formatCurrency(addOn.priceAmount, addOn.priceCurrency)
                          ? `${formatCurrency(addOn.priceAmount, addOn.priceCurrency)} / ${isVI ? { per_player: "người", per_cart: "xe", per_set: "bộ" }[addOn.pricingUnit] : { per_player: "player", per_cart: "cart", per_set: "set" }[addOn.pricingUnit]}`
                          : isVI ? "Giá xác nhận sau" : "Rate on request"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              {inventoryStatus === "error" && <p role="alert" className="text-xs text-[#8A4038]">{isVI ? "Không tải được vật phẩm đi kèm. Vui lòng tải lại trang." : "Could not load supplies. Please reload the page."}</p>}
              {inventoryStatus === "ready" && golfSupplies.length > 0 && <details className="border border-[#1B2B21]/20 transition open:border-[#A18456]/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-xs text-[#1B2B21] marker:hidden">
                  <span>{isVI ? "Vật phẩm & tiện ích đi kèm (tùy chọn — trừ kho khi xác nhận)" : "Supplies & amenities (optional — deducted upon confirmation)"}</span>
                  <span className="shrink-0 text-[11px] uppercase tracking-[0.14em] text-[#806637]">{selectedSupplyCount > 0 ? (isVI ? `Đã chọn ${selectedSupplyCount}` : `${selectedSupplyCount} selected`) : (isVI ? `${golfSupplies.length} mục` : `${golfSupplies.length} items`)}</span>
                </summary>
                <div className="divide-y divide-[#1B2B21]/10 border-t border-[#1B2B21]/10">
                  {golfSupplies.map((item) => {
                    const quantity = Number(selectedSupplies[item.id] || 0);
                    const max = Math.min(10, Math.floor(Number(item.balance)));
                    return <div key={item.id} className={`flex items-center justify-between gap-4 px-4 py-3 text-xs ${quantity ? "bg-[#1B2B21]/[0.04]" : ""}`}>
                      <div className="min-w-0"><p className="font-medium text-[#1B2B21]">{item.name}</p><p className="text-[11px] text-[#777B73]">{Math.floor(Number(item.balance))} {item.unit} {isVI ? "có sẵn" : "in stock"}</p></div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" aria-label={`${isVI ? "Giảm" : "Decrease"} ${item.name}`} onClick={() => adjustSupply(item.id, -1, item.balance)} disabled={!quantity} className="h-7 w-7 border border-[#1B2B21]/25 text-center leading-none text-[#1B2B21] transition hover:border-[#1B2B21] disabled:opacity-30">−</button>
                        <span className="w-5 text-center tabular-nums text-[#1B2B21]">{quantity}</span>
                        <button type="button" aria-label={`${isVI ? "Thêm" : "Add"} ${item.name}`} onClick={() => adjustSupply(item.id, 1, item.balance)} disabled={quantity >= max} className="h-7 w-7 border border-[#1B2B21]/25 text-center leading-none text-[#1B2B21] transition hover:border-[#1B2B21] disabled:opacity-30">+</button>
                      </div>
                    </div>;
                  })}
                </div>
              </details>}
            </div>

            <div>
              <div className="mb-3">
                <p className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
                  {isVI ? "Giờ phát bóng mong muốn" : "Preferred tee time"}
                </p>

                <p className="mt-1 text-[10px] text-[#8A8C84]">
                  {isVI
                    ? "Chỉ hiển thị giờ còn đủ chỗ cho số người chơi đã chọn."
                    : "Only tee times with enough places for your group are shown."}
                </p>
              </div>

              {teeTimeStatus === "error" ? <p role="alert" className="text-xs text-red-800">{isVI ? "Không tải được Tee Time." : "Could not load Tee Times."}</p> : teeTimeStatus === "loading" ? <p role="status" className="text-xs text-[#777B73]">{isVI ? "Đang kiểm tra giờ còn chỗ…" : "Checking available Tee Times…"}</p> : hasAvailableTeeTimes ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                {availableTeeTimes.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() => setSelectedTime(slot.time)}
                    className={`border px-3 py-3 text-xs transition ${
                      selectedTime === slot.time
                        ? "border-[#1B2B21] bg-[#1B2B21] text-white"
                        : "border-[#1B2B21]/15 bg-white text-[#1B2B21] hover:border-[#1B2B21]/50"
                    }`}
                  >
                    {slot.label || slot.time} · {slot.remaining} {isVI ? "chỗ" : "left"}
                  </button>
                ))}
              </div>
              ) : (
                <p className="border border-dashed border-[#9A8060]/35 bg-[#9A8060]/5 p-4 text-xs leading-6 text-[#6E6045]">
                  {teeTimeStatus === "idle"
                    ? isVI ? "Chọn sân và ngày chơi để xem giờ phát bóng còn chỗ." : "Select a course and playing date to see available Tee Times."
                    : isVI ? "Ngày này chưa có giờ phát bóng được mở hoặc không còn đủ chỗ. Hãy chọn ngày hoặc số người khác." : "No Tee Time is open with enough places on this date. Try another date or group size."}
                </p>
              )}
            </div>

            <div className="border-t border-[#1B2B21]/10 pt-5">
              <div className="mb-4 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                    {isVI ? "Thành viên" : "Member"}
                  </p>
                  <p className="mt-1 text-[#1B2B21]">
                    {customer?.name || "Customer"}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                    {isVI ? "Hạng thành viên" : "Membership"}
                  </p>
                  <p className="mt-1 text-[#1B2B21]">
                    {customer?.membership || (isVI ? "Chưa có hạng" : "Not assigned")}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={!hasAvailableTeeTimes || !selectedTime || isSubmitting || teeTimeStatus !== "ready"}
                className="w-full bg-[#1B2B21] px-6 py-4 text-[10px] uppercase tracking-[0.15em] text-white transition hover:bg-[#304735] disabled:cursor-not-allowed disabled:bg-[#9A9C94]"
              >
                {isVI ? "Gửi yêu cầu đặt giờ" : "Request Tee Time"}
              </button>
              {message && <p role="status" className="mt-3 text-xs text-[#6E6045]">{message}</p>}
            </div>
          </form>
        </section>

        {/* CUSTOMER BOOKING HISTORY */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Hoạt động cá nhân" : "Personal activity"}
            </p>

            <h2 className="mt-1 font-display text-xl text-[#1B2B21]">
              {isVI ? "Lịch đặt sân Golf của tôi" : "My Golf Reservations"}
            </h2>
          </div>

          {historyStatus === "error" && <p role="alert" className="p-5 text-xs text-[#8A4038]">{isVI ? "Không tải được lịch đặt sân. Vui lòng thử lại." : "Could not load golf reservations. Please try again."}</p>}
          {historyStatus === "loading" && <p role="status" className="p-5 text-xs text-[#777B73]">{isVI ? "Đang tải lịch đặt sân…" : "Loading golf reservations…"}</p>}
          {historyStatus === "ready" && !golfHistory.length && <p className="p-5 text-xs leading-6 text-[#777B73]">{isVI ? "Bạn chưa gửi yêu cầu đặt sân nào." : "You have not requested a Tee Time yet."}</p>}
          {historyStatus === "ready" && golfHistory.slice(0, 5).map((booking) => <article key={booking.id} className="grid gap-3 border-b border-[#1B2B21]/10 p-5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-center">
            <div><p className="font-display text-lg text-[#1B2B21]">{isVI && booking.service_vi ? booking.service_vi : booking.service}</p><p className="mt-1 text-xs text-[#777B73]">{booking.preferred_date}{booking.confirmedTime || booking.preferredTime ? ` · ${booking.confirmedTime || booking.preferredTime}` : ""} · {booking.playerCount} {isVI ? "người chơi" : "players"} · #{booking.id}</p>{booking.addOns && <p className="mt-1 text-xs text-[#777B73]">{isVI ? "Dịch vụ đi kèm" : "Add-ons"}: {booking.addOns}</p>}{booking.supplies && <p className="mt-1 text-xs text-[#777B73]">{isVI ? "Vật phẩm đi kèm" : "Supplies"}: {booking.supplies}</p>}{booking.assignedStaff && <p className="mt-1 text-xs text-[#777B73]">{isVI ? "Nhân viên phụ trách" : "Golf employee"}: {booking.assignedStaff} · {isVI ? "Dự kiến kết thúc" : "Scheduled end"}: {booking.scheduledEndAt}</p>}</div>
            <span className="border border-[#1B2B21]/15 px-3 py-2 text-center text-[10px] uppercase tracking-wider text-[#6E6045]">{golfPhaseLabel(booking.golfPhase || booking.status, isVI)}</span>
          </article>)}
          {historyStatus === "ready" && golfHistory.length > 5 && <div className="border-t border-[#1B2B21]/10 p-5"><Link to="/account/reservations" className="border-b border-[#1B2B21] pb-1 text-xs text-[#1B2B21]">{isVI ? "Xem tất cả đặt chỗ" : "View all reservations"}</Link></div>}
        </section>

        <p className="text-[10px] leading-5 text-[#8A8C84]">
          {isVI
            ? "Tee Time chỉ hiển thị sau khi Golf Operations cấu hình. Yêu cầu đã gửi luôn chờ xác nhận."
            : "Tee Times appear only after Golf Operations configures them. Submitted requests await confirmation."}
        </p>
      </div>
    </CustomerLayout>
  );
}

export default CustomerGolf;
