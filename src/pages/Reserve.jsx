import Translate from "../components/Translate";

import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import {
  GOLF_BOOKING_RULES,
} from "../data/golfData";
import useGolfCourses from "../hooks/useGolfCourses";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";
import { useLanguage } from "../context/LanguageContext";
import {
  normalizeGolfAddOnIds,
  validateGolfReservation,
} from "../utils/golfReservation";

const experiences = [
  {
    id: "golf",
    number: "01",
    title: "Golf",
    subtitle: "The Game, Refined",
    description:
      "Discover our championship courses, shaped by the landscape and the Atlantic coast.",
  },
  {
    id: "stay",
    number: "02",
    title: "Stay",
    subtitle: "A Place to Unwind",
    description:
      "Find your sanctuary in thoughtfully designed rooms and private estate suites.",
  },
  {
    id: "wellness",
    number: "03",
    title: "Wellness",
    subtitle: "Restore Your Balance",
    description:
      "Make space for stillness with restorative treatments and considered wellness experiences.",
  },
];

const inputClass =
  "mt-2 w-full border-b border-[#1B2B21]/30 bg-transparent py-3 text-sm text-[#1B2B21] outline-none transition-colors focus:border-[#1B2B21]";

const labelClass = "block text-xs text-[#62675F]";

function Reserve() {
  const { language, text, ui } = useLanguage();
  const { courses, status: golfCatalogStatus } = useGolfCourses();
  const { items: golfAddOns, status: golfAddOnStatus } = useCatalog("addons", "/api/golf");
  const { items: roomTypes, status: roomCatalogStatus } = useCatalog("rooms");
  const { items: wellnessServices, status: wellnessCatalogStatus } = useCatalog("wellness");
  const { items: inventoryAddons } = useCatalog("inventory-addons");
  const [selectedSupplies, setSelectedSupplies] = useState({});
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useCustomerAuth();
  const reservationDraft = location.state?.reservationDraft;
  const reservationData = reservationDraft || location.state;
  const [experience, setExperience] = useState(
    () => reservationData?.experience || "golf"
  );
  const [submitted, setSubmitted] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [stayAvailability, setStayAvailability] = useState({ status: "idle", available: 0, rooms: [] });
  const [roomUnits, setRoomUnits] = useState({ status: "idle", items: [] });

  const [form, setForm] = useState(
    () =>
      reservationData?.form || {
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        arrival: reservationData?.reservationSearch?.arrival || "",
        departure: reservationData?.reservationSearch?.departure || "",
        time: "",
        guests: reservationData?.reservationSearch?.guests || "2",
        rooms: "1",
        courseId:
          reservationData?.form?.courseId ||
          reservationData?.courseId ||
          "",
        players: reservationData?.form?.players || "2",
        golfAddOnIds: reservationData?.form?.golfAddOnIds || [],
        roomType: reservationData?.roomType || "",
        preferredRoomCode: reservationData?.preferredRoomCode || "",
        wellnessType:
          reservationData?.wellnessType ||
          reservationData?.selectedExperience ||
          "",
        notes: "",
      }
  );

  useEffect(() => {
    if (courses.length && !form.courseId) {
      setForm((previous) => ({ ...previous, courseId: previous.courseId || courses[0].id }));
    }
  }, [courses, form.courseId]);

  useEffect(() => {
    if (roomTypes.length && !form.roomType) setForm((previous) => ({ ...previous, roomType: previous.roomType || roomTypes[0].name }));
  }, [roomTypes, form.roomType]);

  const selectedRoomType = roomTypes.find((room) => room.name === form.roomType);
  const roomUnitsReady = roomUnits.status === "ready" && roomUnits.roomTypeCode === selectedRoomType?.code;
  const availabilityKey = `${selectedRoomType?.code || ""}|${form.arrival}|${form.departure}`;
  const availabilityReady = stayAvailability.status === "ready" && stayAvailability.key === availabilityKey;
  const selectedRoomUnavailable = availabilityReady && form.preferredRoomCode
    && !stayAvailability.rooms.some((room) => room.code === form.preferredRoomCode);

  useEffect(() => {
    if (!selectedRoomType?.code) return;
    const controller = new AbortController();
    setRoomUnits({ status: "loading", roomTypeCode: selectedRoomType.code, items: [] });
    fetch(`/api/catalog/stay/rooms?roomTypeCode=${encodeURIComponent(selectedRoomType.code)}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Room list unavailable"); return response.json(); })
      .then((items) => setRoomUnits({ status: "ready", roomTypeCode: selectedRoomType.code, items }))
      .catch((error) => { if (error.name !== "AbortError") setRoomUnits({ status: "error", roomTypeCode: selectedRoomType.code, items: [] }); });
    return () => controller.abort();
  }, [selectedRoomType?.code]);

  useEffect(() => {
    if (!reservationData?.preferredRoomCode) return;
    const frame = requestAnimationFrame(() => document.getElementById("reservation-form")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [reservationData?.preferredRoomCode]);

  useEffect(() => {
    const room = roomTypes.find((item) => item.name === form.roomType);
    if (experience !== "stay" || !room || !form.arrival || !form.departure || form.departure <= form.arrival) return;
    const controller = new AbortController();
    setStayAvailability({ status: "loading", key: `${room.code}|${form.arrival}|${form.departure}`, available: 0, rooms: [] });
    const query = new URLSearchParams({ roomTypeCode: room.code, arrival: form.arrival, departure: form.departure });
    fetch(`/api/catalog/stay/availability?${query}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Availability unavailable"); return response.json(); })
      .then((data) => setStayAvailability({ status: "ready", key: `${room.code}|${form.arrival}|${form.departure}`, available: data.available, rooms: data.rooms || [] }))
      .catch((error) => { if (error.name !== "AbortError") setStayAvailability({ status: "error", key: `${room.code}|${form.arrival}|${form.departure}`, available: 0, rooms: [] }); });
    return () => controller.abort();
  }, [experience, form.arrival, form.departure, form.roomType, roomTypes]);

  useEffect(() => {
    if (wellnessServices.length && !form.wellnessType) setForm((previous) => ({ ...previous, wellnessType: previous.wellnessType || wellnessServices[0].name }));
  }, [wellnessServices, form.wellnessType]);

  const updateForm = (event) => {
    const { name, value } = event.target;

    setFormError("");
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "roomType" || (name === "rooms" && value !== "1") ? { preferredRoomCode: "" } : {}),
    }));
  };

  const handleExperienceChange = (id) => {
    setExperience(id);
    setSubmitted(false);
  };

  const toggleGolfAddOn = (addOnId) => {
    setForm((previous) => {
      const selectedAddOns = previous.golfAddOnIds || [];
      const nextAddOns = selectedAddOns.includes(addOnId)
        ? selectedAddOns.filter((id) => id !== addOnId)
        : [...selectedAddOns, addOnId];

      return {
        ...previous,
        golfAddOnIds: normalizeGolfAddOnIds(nextAddOns, golfAddOns),
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedForm = {
      ...form,
      golfAddOnIds: normalizeGolfAddOnIds(form.golfAddOnIds || [], golfAddOns),
    };

    if (experience === "golf") {
      if (golfCatalogStatus !== "ready" || golfAddOnStatus !== "ready") {
        setFormError("Course information is unavailable. Please try again later.");
        return;
      }
      const golfValidation = validateGolfReservation(
        normalizedForm,
        courses,
        GOLF_BOOKING_RULES
      );

      if (!golfValidation.isValid) {
        setFormError(golfValidation.error);
        return;
      }

      normalizedForm.players = String(golfValidation.value.players);
    }

    if (experience === "stay" && normalizedForm.departure <= normalizedForm.arrival) {
      setFormError("Departure date must be after the arrival date.");
      return;
    }
    if (experience === "stay" && (!availabilityReady || stayAvailability.available < Number(normalizedForm.rooms))) {
      setFormError(text("Room availability is not confirmed for these dates. Check the dates or category and try again.", "Chưa xác nhận được số phòng còn trống trong khoảng ngày này. Vui lòng kiểm tra ngày hoặc hạng phòng rồi thử lại."));
      return;
    }
    if (experience === "stay" && (Number(normalizedForm.guests) < Number(normalizedForm.rooms) || (selectedRoomType?.guests && Number(normalizedForm.guests) > selectedRoomType.guests * Number(normalizedForm.rooms)))) {
      setFormError(text("Guest count does not match this room category and number of rooms.", "Số khách không phù hợp với sức chứa của hạng phòng và số phòng đã chọn."));
      return;
    }
    if (experience === "stay" && normalizedForm.preferredRoomCode && (Number(normalizedForm.rooms) !== 1 || !stayAvailability.rooms.some((room) => room.code === normalizedForm.preferredRoomCode))) {
      setFormError(text("The selected room is unavailable for these dates. Choose another room or dates.", "Phòng đã chọn không còn trống trong khoảng ngày này. Vui lòng chọn phòng hoặc ngày khác."));
      return;
    }

    if ((experience === "stay" && roomCatalogStatus !== "ready") || (experience === "wellness" && wellnessCatalogStatus !== "ready")) {
      setFormError("Service information is unavailable. Please try again later.");
      return;
    }

    setFormError("");

    if (!isAuthenticated) {
      navigate("/login", {
        state: {
          from: "/reserve",
          confirmReservation: true,
          reservationDraft: { experience, form: normalizedForm },
        },
      });
      return;
    }

    const roomType = roomTypes.find((room) => room.name === normalizedForm.roomType);
    const wellnessService = wellnessServices.find((service) => service.name === normalizedForm.wellnessType);
    const common = {
      type: experience,
      ...(inventoryAddons.some((item) => item.category === (experience === "golf" ? "Golf" : experience === "stay" ? "Resort" : "Spa") && Number(selectedSupplies[item.id] || 0) > 0)
        ? {
          inventoryItems: inventoryAddons
            .filter((item) => item.category === (experience === "golf" ? "Golf" : experience === "stay" ? "Resort" : "Spa") && Number(selectedSupplies[item.id] || 0) > 0)
            .map((item) => ({ itemId: item.id, quantity: Number(selectedSupplies[item.id]) })),
        }
        : {}),
      notes: normalizedForm.notes,
      contact: { firstName: normalizedForm.firstName, lastName: normalizedForm.lastName, email: normalizedForm.email, phone: normalizedForm.phone },
    };
    const details = experience === "golf"
      ? { courseId: normalizedForm.courseId, date: normalizedForm.arrival, time: normalizedForm.time, players: Number(normalizedForm.players), addOnIds: normalizedForm.golfAddOnIds }
      : experience === "stay"
        ? { arrival: normalizedForm.arrival, departure: normalizedForm.departure, roomTypeCode: roomType?.code, preferredRoomCode: normalizedForm.preferredRoomCode || null, roomCount: Number(normalizedForm.rooms), guests: Number(normalizedForm.guests) }
        : { serviceId: wellnessService?.id, date: normalizedForm.arrival, time: normalizedForm.time };

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ ...common, ...details }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Reservation request could not be saved.");
      setBookingId(result.id);
      setSubmitted(true);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedExperience = experiences.find(
    (item) => item.id === experience
  );

  return (
    <div className="resort-public min-h-screen bg-[#F3F0E8] text-[#1B2B21]">
      <Navbar />

      <main>
        {/* HERO */}
        <section className="relative flex min-h-[460px] items-center justify-center overflow-hidden md:min-h-[560px]">
          <img
            src="/images/reserve-hero.jpg"
            alt="Landscape at Franci.T Hills Golf and Resort"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-[#07160D]/40" />

          <Reveal>
            <div className="relative z-10 mx-auto max-w-3xl px-6 pt-24 text-center text-white">
              <p className="mb-5 text-[10px] uppercase tracking-[0.35em]">
                FRANCI.T HILLS GOLF & RESORT
              </p>

              <h1 className="font-display text-5xl leading-tight md:text-7xl">
                <Translate>Your Stay, Your Way</Translate>
              </h1>

              <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-white/85 md:text-base">
                {text("A considered escape, shaped around the experiences that matter to you.", "Kỳ nghỉ tinh tế được thiết kế theo những trải nghiệm quan trọng với bạn.")}
              </p>
            </div>
          </Reveal>

          <div className="absolute bottom-0 h-24 w-full bg-gradient-to-t from-[#F3F0E8] to-transparent" />
        </section>

        {/* INTRO */}
        <section className="px-6 pb-12 pt-10 md:px-16 md:pb-16">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-4 text-[10px] uppercase tracking-[0.3em] text-[#687467]">
                <Translate>BEGIN YOUR JOURNEY</Translate>
              </p>

              <h2 className="font-display text-3xl md:text-5xl">
                <Translate>Make it yours.</Translate>
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#62675F]">
                {text("Tell us what you have in mind. Our team will help shape a stay, a round of golf, or a moment of restoration around you.", "Hãy chia sẻ mong muốn của bạn. Đội ngũ của chúng tôi sẽ giúp bạn lên kế hoạch nghỉ dưỡng, chơi golf hoặc thư giãn.")}
              </p>
            </div>
          </Reveal>
        </section>

        {/* EXPERIENCE SELECTOR */}
        <section className="px-6 pb-12 md:px-16 md:pb-16">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
            {experiences.map((item) => (
              <Reveal key={item.id}>
                <button
                  type="button"
                  onClick={() => handleExperienceChange(item.id)}
                  aria-pressed={experience === item.id}
                  className={`h-full w-full border p-6 text-left transition-colors duration-300 md:p-8 ${
                    experience === item.id
                      ? "border-[#1B2B21] bg-[#1B2B21] text-[#F3F0E8]"
                      : "border-[#1B2B21]/20 bg-transparent hover:border-[#1B2B21]/60"
                  }`}
                >
                  <span className="text-[10px] tracking-[0.2em] opacity-70">
                    {item.number}
                  </span>

                  <h3 className="mt-5 font-display text-3xl">
                    {ui(item.title)}
                  </h3>

                  <p className="mt-2 text-[10px] uppercase tracking-[0.2em] opacity-75">
                    {ui(item.subtitle)}
                  </p>

                  <p className="mt-5 text-sm leading-6 opacity-80">
                    {ui(item.description)}
                  </p>

                  <span className="mt-6 inline-block border-b border-current pb-1 text-[10px] uppercase tracking-[0.15em]">
                    {ui(experience === item.id
                      ? "Selected"
                      : "Select experience")}
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </section>

        {/* RESERVATION FORM */}
        <section id="reservation-form" className="scroll-mt-8 px-6 pb-24 md:px-16">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
            <Reveal>
              <div>
                <p className="mb-4 text-[10px] uppercase tracking-[0.3em] text-[#687467]">
                  <Translate>YOUR REQUEST</Translate>
                </p>

                <h2 className="font-display text-4xl leading-tight md:text-5xl">
                  {ui(selectedExperience.title)}
                  <br />
                  <span className="italic"><Translate>Reservation</Translate></span>
                </h2>

                <p className="mt-6 text-sm leading-7 text-[#62675F]">
                  {ui(selectedExperience.description)}
                </p>

                <div className="mt-10 border-t border-[#1B2B21]/20 pt-5">
                  <p className="text-xs leading-6 text-[#62675F]">
                    {text("Share your preferred dates and details. Our team can follow up to discuss availability and the next steps.", "Chia sẻ ngày mong muốn và thông tin chi tiết. Đội ngũ của chúng tôi sẽ liên hệ để trao đổi về tình trạng còn chỗ và các bước tiếp theo.")}
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal>
              {submitted ? (
                <div
                  className="border border-[#1B2B21]/20 p-8 md:p-12"
                  role="status"
                  aria-live="polite"
                >
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#687467]">
                    {text("REQUEST SAVED", "ĐÃ LƯU YÊU CẦU")} · #{bookingId}
                  </p>

                  <h3 className="mt-5 font-display text-3xl">
                    {text("Thank you", "Cảm ơn")}, {form.firstName}.
                  </h3>

                  <p className="mt-5 text-sm leading-7 text-[#62675F]">
                    {text("Your request is awaiting confirmation. Our team will review availability and contact you about the next steps.", "Yêu cầu của bạn đang chờ xác nhận. Đội ngũ sẽ kiểm tra tình trạng còn chỗ và liên hệ để hướng dẫn bước tiếp theo.")}
                  </p>

                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-8 border-b border-[#1B2B21] pb-1 text-xs uppercase tracking-[0.15em]"
                  >
                    <Translate>Return to form</Translate>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* DATES */}
                  <div>
                    <h3 className="mb-5 font-display text-2xl">
                      <Translate>Preferred dates</Translate>
                    </h3>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className={labelClass}>
                        {ui(experience === "golf"
                          ? "Preferred date"
                          : "Arrival date")}

                        <input
                          type="date"
                          name="arrival"
                          value={form.arrival}
                          onChange={updateForm}
                          required
                          className={inputClass}
                        />
                      </label>

                      {experience !== "golf" && (
                        <label className={labelClass}>
                          <Translate>Departure date</Translate>

                          <input
                            type="date"
                            name="departure"
                            value={form.departure}
                            onChange={updateForm}
                            min={form.arrival || undefined}
                            required
                            className={inputClass}
                          />
                        </label>
                      )}

                      {experience !== "stay" && (
                        <label className={labelClass}>
                          <Translate>Preferred time</Translate>

                          <input
                            type="time"
                            name="time"
                            value={form.time}
                            onChange={updateForm}
                            required
                            className={inputClass}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* WELLNESS TYPE */}
                  {experience === "wellness" && (
                    <div>
                      <label className={labelClass}>
                        <Translate>Wellness experience</Translate>

                        <select
                          name="wellnessType"
                          value={form.wellnessType}
                          onChange={updateForm}
                          className={inputClass}
                        >
                          {wellnessServices.map((treatment) => (
                            <option key={treatment.name} value={treatment.name}>
                              {language === "vi" ? treatment.nameVI || treatment.name : treatment.name}{formatCurrency(treatment.rateAmount, treatment.rateCurrency) ? ` · ${formatCurrency(treatment.rateAmount, treatment.rateCurrency)} / ${text("session", "buổi")}` : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {/* GOLF DETAILS */}
                  {experience === "golf" && (
                    <div className="space-y-7 border-y border-[#1B2B21]/15 py-7">
                      <div>
                        <h3 className="font-display text-2xl"><Translate>Golf details</Translate></h3>
                        <p className="mt-2 text-xs leading-6 text-[#62675F]">
                          {text("Select your preferred course and services. Tee-time availability will be confirmed by Golf Operations. Displayed prices are guide prices per player or service unit.", "Chọn sân và dịch vụ mong muốn. Bộ phận Golf sẽ xác nhận giờ phát bóng. Giá hiển thị là giá tham khảo cho mỗi người chơi hoặc đơn vị dịch vụ.")}
                        </p>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className={labelClass}>
                          <Translate>Golf course</Translate>

                          <select
                            name="courseId"
                            value={form.courseId}
                            onChange={updateForm}
                            className={`${inputClass} truncate pr-8`}
                          >
                            {courses.filter((course) => course.isActive).map(
                              (course) => (
                                <option key={course.id} value={course.id}>
                                  {language === "vi" ? course.nameVI || course.name : course.name} · {course.holes} {text("holes", "hố")}{formatCurrency(course.rateAmount, course.rateCurrency) ? ` · ${formatCurrency(course.rateAmount, course.rateCurrency)} / ${text("player", "người chơi")}` : ""}
                                </option>
                              )
                            )}
                          </select>
                        </label>

                        <label className={labelClass}>
                          <Translate>Number of players</Translate>

                          <select
                            name="players"
                            value={form.players}
                            onChange={updateForm}
                            className={inputClass}
                          >
                            {Array.from(
                              {
                                length:
                                  GOLF_BOOKING_RULES.maxPlayersPerBooking -
                                  GOLF_BOOKING_RULES.minPlayersPerBooking +
                                  1,
                              },
                              (_, index) =>
                                GOLF_BOOKING_RULES.minPlayersPerBooking + index
                            ).map((number) => (
                              <option key={number} value={String(number)}>
                                {number} {text(number === 1 ? "player" : "players", "người chơi")}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <fieldset>
                        <legend className="text-xs text-[#62675F]">
                          <Translate>Optional services</Translate>
                        </legend>

                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          {golfAddOns.map((addOn) => {
                            const isSelected = (form.golfAddOnIds || []).includes(
                              addOn.id
                            );

                            return (
                              <label
                                key={addOn.id}
                                className={`cursor-pointer border p-4 transition-colors ${
                                  isSelected
                                    ? "border-[#1B2B21] bg-[#1B2B21] text-[#F3F0E8]"
                                    : "border-[#1B2B21]/20 hover:border-[#1B2B21]/60"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleGolfAddOn(addOn.id)}
                                  className="sr-only"
                                />
                                <span className="block text-xs font-medium">
                                  {language === "vi" ? addOn.nameVI || addOn.name : addOn.name}
                                </span>
                                <span className="mt-2 block text-[11px] leading-5 opacity-75">
                                  {formatCurrency(addOn.priceAmount, addOn.priceCurrency)
                                    ? `${formatCurrency(addOn.priceAmount, addOn.priceCurrency)} / ${ui({ per_player: "player", per_cart: "cart", per_set: "set" }[addOn.pricingUnit])}`
                                    : ui("Rate confirmed on request")}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {/* ROOM TYPE */}
                  {experience === "stay" && (
                    <div>
                      <label className={labelClass}>
                        <Translate>Room category</Translate>

                        <select
                          name="roomType"
                          value={form.roomType}
                          onChange={updateForm}
                          className={inputClass}
                        >
                          {roomCatalogStatus !== "ready" && <option value="">{text("Loading room categories…", "Đang tải hạng phòng…")}</option>}
                          {roomTypes.map((room) => (
                            <option key={room.id} value={room.name}>{language === "vi" ? room.nameVI || room.name : room.name}{formatCurrency(room.rateAmount, room.rateCurrency) ? ` · ${formatCurrency(room.rateAmount, room.rateCurrency)} / ${text("night", "đêm")}` : ""}</option>
                          ))}
                        </select>
                      </label>
                      {roomCatalogStatus === "ready" && <p className="mt-2 text-xs text-[#62675F]">{text(`${roomTypes.length} room categories are available to choose from.`, `Có ${roomTypes.length} hạng phòng để lựa chọn.`)}</p>}
                      <label className={`${labelClass} mt-5`}>
                        {text("Preferred room", "Phòng mong muốn")}
                        <select
                          name="preferredRoomCode"
                          value={form.preferredRoomCode}
                          onChange={updateForm}
                          disabled={form.rooms !== "1" || !roomUnitsReady || !availabilityReady}
                          className={inputClass}
                        >
                          <option value="">{text("Any available room in this category", "Bất kỳ phòng còn trống trong hạng này")}</option>
                          {form.preferredRoomCode && (!roomUnitsReady || !roomUnits.items.some((room) => room.code === form.preferredRoomCode)) && <option value={form.preferredRoomCode} disabled={roomUnitsReady}>{form.preferredRoomCode} · {roomUnitsReady ? text("no longer in this category", "không còn trong hạng này") : text("checking availability", "đang kiểm tra")}</option>}
                          {(roomUnitsReady ? roomUnits.items : []).map((room) => {
                            const unavailable = availabilityReady && !stayAvailability.rooms.some((item) => item.id === room.id);
                            return <option key={room.id} value={room.code} disabled={unavailable} className={unavailable ? "text-[#A2A8A1]" : undefined}>{room.code}{unavailable ? ` · ${text("unavailable for these dates", "không còn trong khoảng ngày này")}` : ""}</option>;
                          })}
                        </select>
                      </label>
                      <p className="mt-2 text-xs leading-5 text-[#62675F]">{form.rooms !== "1"
                        ? text("Choose one room to request a specific room code.", "Chọn một phòng để yêu cầu mã phòng cụ thể.")
                        : !form.arrival || !form.departure || form.departure <= form.arrival ? text("Choose check-in and check-out dates to see selectable rooms.", "Chọn ngày nhận và trả phòng để xem những phòng có thể đặt.")
                          : stayAvailability.status === "error" && stayAvailability.key === availabilityKey ? text("Could not check room availability. Please try again.", "Không kiểm tra được phòng trống. Vui lòng thử lại.")
                            : roomUnits.status === "error" && roomUnits.roomTypeCode === selectedRoomType?.code ? text("Could not load room codes. Please try again.", "Không tải được mã phòng. Vui lòng thử lại.")
                          : !availabilityReady ? text("Checking which rooms are free for these dates…", "Đang kiểm tra phòng trống cho khoảng ngày đã chọn…")
                        : roomUnits.status === "loading" ? text("Loading rooms in this category…", "Đang tải các phòng trong hạng này…")
                            : text("A room code is a preference until the resort confirms availability for your dates.", "Mã phòng là lựa chọn mong muốn cho đến khi khu nghỉ dưỡng xác nhận còn chỗ theo ngày.")}</p>
                      {selectedRoomUnavailable && <p className="mt-2 text-xs leading-5 text-[#8A4038]" role="alert">{text(`${form.preferredRoomCode} is no longer available for these dates. Choose another room.`, `${form.preferredRoomCode} không còn trống trong khoảng ngày này. Vui lòng chọn phòng khác.`)}</p>}
                      {form.arrival && form.departure && form.departure > form.arrival && <p className="mt-3 text-xs text-[#62675F]" role="status">{availabilityReady
                        ? (stayAvailability.available >= Number(form.rooms)
                          ? text(`${stayAvailability.available} physical room(s) currently available for these dates. Your stay is held only after the resort confirms it.`, `Hiện có ${stayAvailability.available} phòng vật lý phù hợp trong khoảng ngày này. Phòng chỉ được giữ sau khi khu nghỉ dưỡng xác nhận.`)
                          : text("Not enough rooms are currently available for these dates. Choose another category or dates.", "Hiện không đủ phòng trong khoảng ngày này. Vui lòng chọn hạng phòng hoặc ngày khác."))
                        : stayAvailability.status === "error" && stayAvailability.key === availabilityKey ? text("Could not check room availability. Please try again.", "Không kiểm tra được số phòng còn trống. Vui lòng thử lại.") : text("Checking room availability…", "Đang kiểm tra phòng còn trống…")}</p>}
                    </div>
                  )}

                  {/* GUESTS */}
                  {experience !== "golf" && (
                  <div>
                    <h3 className="mb-5 font-display text-2xl">
                      <Translate>Guests & accommodation</Translate>
                    </h3>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className={labelClass}>
                        <Translate>Number of guests</Translate>

                        <select
                          name="guests"
                          value={form.guests}
                          onChange={updateForm}
                          className={inputClass}
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                            <option key={number} value={String(number)}>
                              {number} {text(number === 1 ? "guest" : "guests", "khách")}
                            </option>
                          ))}
                        </select>
                      </label>

                      {experience === "stay" && (
                        <label className={labelClass}>
                          <Translate>Number of rooms</Translate>

                          <select
                            name="rooms"
                            value={form.rooms}
                            onChange={updateForm}
                            className={inputClass}
                          >
                            {[1, 2, 3, 4, 5, 6].map((number) => (
                              <option key={number} value={String(number)}>
                                {number} {text(number === 1 ? "room" : "rooms", "phòng")}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  </div>
                  )}

                  {/* CONTACT DETAILS */}
                  <div>
                    <h3 className="mb-5 font-display text-2xl">
                      <Translate>Your details</Translate>
                    </h3>

                    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                      <label className={labelClass}>
                        <Translate>First name</Translate>

                        <input
                          name="firstName"
                          value={form.firstName}
                          onChange={updateForm}
                          autoComplete="given-name"
                          required
                          className={inputClass}
                        />
                      </label>

                      <label className={labelClass}>
                        <Translate>Last name</Translate>

                        <input
                          name="lastName"
                          value={form.lastName}
                          onChange={updateForm}
                          autoComplete="family-name"
                          required
                          className={inputClass}
                        />
                      </label>

                      <label className={labelClass}>
                        <Translate>Email address</Translate>

                        <input
                          type="email"
                          name="email"
                          value={form.email}
                          onChange={updateForm}
                          autoComplete="email"
                          required
                          className={inputClass}
                        />
                      </label>

                      <label className={labelClass}>
                        <Translate>Phone number</Translate>

                        <input
                          type="tel"
                          name="phone"
                          value={form.phone}
                          onChange={updateForm}
                          autoComplete="tel"
                          required
                          className={inputClass}
                        />
                      </label>
                    </div>
                  </div>

                  {/* RESORT SUPPLIES / ADD-ONS */}
                  {(() => {
                    const category = experience === "golf" ? "Golf" : experience === "stay" ? "Resort" : "Spa";
                    const available = inventoryAddons.filter((item) => item.category === category);
                    if (!available.length) return null;
                    const adjustSupply = (id, delta, max) => setSelectedSupplies((prev) => {
                      const next = Math.max(0, Math.min(max, Number(prev[id] || 0) + delta));
                      const copy = { ...prev };
                      if (next === 0) delete copy[id];
                      else copy[id] = next;
                      return copy;
                    });
                    const selectedCount = available.reduce((sum, item) => sum + Number(selectedSupplies[item.id] || 0), 0);
                    return (
                      <details className="border border-[#1B2B21]/20 transition open:border-[#A18456]/60">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-xs text-[#1B2B21] marker:hidden">
                          <span>
                            {text("Resort supplies & amenities (optional — deducted upon confirmation)", "Vật phẩm & tiện ích đi kèm (tùy chọn — trừ kho khi xác nhận)")}
                          </span>
                          <span className="shrink-0 text-[11px] uppercase tracking-[0.14em] text-[#806637]">
                            {selectedCount > 0
                              ? text(`${selectedCount} selected`, `Đã chọn ${selectedCount}`)
                              : text(`${available.length} items`, `${available.length} mục`)}
                          </span>
                        </summary>
                        <div className="divide-y divide-[#1B2B21]/10 border-t border-[#1B2B21]/10">
                          {available.map((item) => {
                            const qty = Number(selectedSupplies[item.id] || 0);
                            const max = Math.min(10, Math.floor(Number(item.balance)));
                            return (
                              <div key={item.id} className={`flex items-center justify-between gap-4 px-4 py-3 text-xs transition ${qty > 0 ? "bg-[#1B2B21]/[0.04]" : ""}`}>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[#1B2B21]">{ui(item.name)}</p>
                                  <p className="text-[11px] text-[#777B73]">{Math.floor(Number(item.balance))} {ui(item.unit)} {text("in stock", "có sẵn")}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  <button type="button" onClick={() => adjustSupply(item.id, -1, max)} disabled={qty === 0} className="h-7 w-7 border border-[#1B2B21]/25 text-center leading-none text-[#1B2B21] transition hover:border-[#1B2B21] disabled:opacity-30">-</button>
                                  <span className="w-5 text-center tabular-nums text-[#1B2B21]">{qty}</span>
                                  <button type="button" onClick={() => adjustSupply(item.id, 1, max)} disabled={qty >= max} className="h-7 w-7 border border-[#1B2B21]/25 text-center leading-none text-[#1B2B21] transition hover:border-[#1B2B21] disabled:opacity-30">+</button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </details>
                    );
                  })()}

                  {/* NOTES */}
                  <div>
                    <label className={labelClass}>
                      <Translate>Additional notes</Translate>

                      <textarea
                        name="notes"
                        value={form.notes}
                        onChange={updateForm}
                        rows={4}
                        placeholder={text("Tell us about any preferences or special requests...", "Chia sẻ sở thích hoặc yêu cầu đặc biệt của bạn...")}
                        className={`${inputClass} resize-y`}
                      />
                    </label>
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs leading-6 text-red-800">
                      {ui(formError)}
                    </p>
                  )}

                  {location.state?.confirmReservation && !formError && (
                    <p role="status" className="text-xs leading-6 text-[#62675F]"><Translate>You are signed in. Review the details and confirm your request below.</Translate></p>
                  )}

                  <p className="text-xs leading-6 text-[#62675F]">
                    {text("Your preferred details will be sent as a reservation request. Final availability is confirmed by the resort team.", "Thông tin của bạn sẽ được gửi dưới dạng yêu cầu đặt chỗ. Đội ngũ resort sẽ xác nhận tình trạng còn chỗ.")}
                  </p>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[#1B2B21] px-6 py-3.5 !text-[11px] uppercase tracking-[0.16em] text-[#F3F0E8] transition-colors hover:bg-[#304536] sm:w-auto"
                  >
                    {ui(isSubmitting ? "Saving request…" : "Confirm reservation request")}
                  </button>
                </form>
              )}
            </Reveal>
          </div>
        </section>

        {/* CLOSING */}
        <section className="border-t border-[#1B2B21]/10 px-6 py-16 text-center md:px-16 md:py-24">
          <Reveal>
            <p className="font-display text-2xl italic md:text-3xl">
              <Translate>We look forward to welcoming you.</Translate>
            </p>

            <Link
              to="/"
              className="mt-6 inline-block border-b border-[#1B2B21] pb-1 text-[10px] uppercase tracking-[0.2em]"
            >
              <Translate>Return to the estate</Translate>
            </Link>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Reserve;
