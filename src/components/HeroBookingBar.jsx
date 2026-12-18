import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Translate from "./Translate";
import { useLanguage } from "../context/LanguageContext";

const MONTHS_EN_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_EN_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAYS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function parseIso(iso) {
  const [year, month, day] = String(iso || "").split("-").map(Number);
  return { year: year || 2026, month: month || 1, day: day || 1 };
}

function toIso(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addDaysIso(iso, days) {
  const { year, month, day } = parseIso(iso);
  const date = new Date(year, month - 1, day + days);
  return toIso(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function formatDisplayDate(iso, isVI) {
  if (!iso) return "—";
  const { year, month, day } = parseIso(iso);
  if (isVI) return `${String(day).padStart(2, "0")} Thg ${month}, ${year}`;
  return `${String(day).padStart(2, "0")} ${MONTHS_EN_SHORT[month - 1]} ${year}`;
}

function buildCalendarDays(year, month) {
  const firstDayJs = new Date(year, month - 1, 1).getDay();
  const leadingBlanks = (firstDayJs + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(toIso(year, month, d));
  return cells;
}

export default function HeroBookingBar({
  today,
  arrival,
  departure,
  guests,
  availabilityError,
  onArrivalChange,
  onDepartureChange,
  onGuestsChange,
  onSubmit,
}) {
  const { language, ui } = useLanguage();
  const isVI = language === "vi";

  const [activePanel, setActivePanel] = useState(null); // "arrival" | "departure" | "guests" | null
  const [viewYm, setViewYm] = useState(() => {
    const { year, month } = parseIso(arrival || today);
    return { year, month };
  });
  const [anchorStyle, setAnchorStyle] = useState(null);

  const arrivalBtnRef = useRef(null);
  const departureBtnRef = useRef(null);
  const guestsBtnRef = useRef(null);
  const popoverRef = useRef(null);

  const computePosition = (panel) => {
    const trigger =
      panel === "arrival"
        ? arrivalBtnRef.current
        : panel === "departure"
          ? departureBtnRef.current
          : guestsBtnRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const isCalendar = panel === "arrival" || panel === "departure";
    const width = isCalendar ? Math.min(324, window.innerWidth - 24) : Math.min(224, window.innerWidth - 24);
    const estHeight = isCalendar ? 356 : 272;

    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, window.innerWidth - width - 12)
    );

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estHeight + 16 && rect.top > spaceBelow;

    return openUpward
      ? { width, left, bottom: Math.max(12, window.innerHeight - rect.top + 12) }
      : { width, left, top: Math.min(window.innerHeight - estHeight - 12, rect.bottom + 12) };
  };

  const togglePanel = (panel) => {
    if (activePanel === panel) {
      setActivePanel(null);
      return;
    }
    if (panel === "arrival" || panel === "departure") {
      const targetIso = panel === "departure" ? departure || arrival || today : arrival || today;
      const { year, month } = parseIso(targetIso);
      setViewYm({ year, month });
    }
    setAnchorStyle(computePosition(panel));
    setActivePanel(panel);
  };

  useEffect(() => {
    if (!activePanel) return undefined;

    const syncAnchor = () => {
      setAnchorStyle(computePosition(activePanel));
    };

    const handlePointerDown = (event) => {
      const target = event.target;
      if (
        popoverRef.current?.contains(target) ||
        arrivalBtnRef.current?.contains(target) ||
        departureBtnRef.current?.contains(target) ||
        guestsBtnRef.current?.contains(target)
      ) {
        return;
      }
      setActivePanel(null);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActivePanel(null);
    };

    window.addEventListener("resize", syncAnchor);
    window.addEventListener("scroll", syncAnchor, { passive: true });
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", syncAnchor);
      window.removeEventListener("scroll", syncAnchor);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePanel]);

  const shiftMonth = (delta) => {
    setViewYm((current) => {
      const date = new Date(current.year, current.month - 1 + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() + 1 };
    });
  };

  const handleSelectDay = (iso) => {
    if (activePanel === "arrival") {
      onArrivalChange(iso);
      if (!departure || departure <= iso) {
        onDepartureChange(addDaysIso(iso, 2));
      }
      const nextTarget = !departure || departure <= iso ? addDaysIso(iso, 2) : departure;
      const { year, month } = parseIso(nextTarget);
      setViewYm({ year, month });
      setAnchorStyle(computePosition("departure"));
      setActivePanel("departure");
    } else if (activePanel === "departure") {
      onDepartureChange(iso);
      setActivePanel(null);
    }
  };

  const isCalendarOpen = activePanel === "arrival" || activePanel === "departure";
  const calendarDays = isCalendarOpen ? buildCalendarDays(viewYm.year, viewYm.month) : [];
  const weekdays = isVI ? WEEKDAYS_VI : WEEKDAYS_EN;
  const monthHeading = isVI
    ? `Tháng ${viewYm.month}, ${viewYm.year}`
    : `${MONTHS_EN_FULL[viewYm.month - 1]} ${viewYm.year}`;

  return (
    <div className="relative w-full">
      {/* Top-Left Creeping Botanical Vine */}
      <svg
        aria-hidden="true"
        viewBox="0 0 250 95"
        className="hero-breeze-left pointer-events-none absolute -left-3 -top-6 z-30 h-auto w-40 overflow-visible sm:w-52"
        fill="none"
      >
        <path d="M8,82 C14,40 44,19 96,18 C144,17 178,24 226,16 C235,14 239,21 233,25" stroke="#35533C" strokeWidth="1.6" strokeLinecap="round" className="hero-vine-stem" />
        <path d="M48,26 C66,10 92,8 114,18" stroke="#B89758" strokeWidth="1.15" strokeLinecap="round" className="hero-vine-stem" />
        <path d="M24,56 C11,48 14,34 28,38 C32,45 30,53 24,56 Z" fill="#2D4B36" className="hero-vine-leaf hero-leaf-d1" />
        <path d="M54,23 C46,10 56,1 68,10 C66,19 60,23 54,23 Z" fill="#2D4B36" className="hero-vine-leaf hero-leaf-d2" />
        <path d="M82,19 C88,30 102,31 106,20 C98,14 88,15 82,19 Z" fill="#3F6248" className="hero-vine-leaf hero-leaf-d3" />
        <path d="M124,17 C120,5 132,-1 142,8 C138,15 130,18 124,17 Z" fill="#B89758" className="hero-vine-leaf hero-leaf-d3" />
        <path d="M162,20 C170,30 183,29 186,19 C178,14 168,16 162,20 Z" fill="#2D4B36" className="hero-vine-leaf hero-leaf-d4" />
        <path d="M198,18 C196,8 206,3 214,10 C210,16 204,18 198,18 Z" fill="#B89758" className="hero-vine-leaf hero-leaf-d5" />
      </svg>

      {/* Bottom-Right Creeping Botanical Vine */}
      <svg
        aria-hidden="true"
        viewBox="0 0 195 80"
        className="hero-breeze-right pointer-events-none absolute -bottom-5 -right-2.5 z-30 h-auto w-36 overflow-visible sm:w-44"
        fill="none"
      >
        <path d="M184,12 C178,46 150,62 104,63 C68,64 40,58 12,64 C4,66 1,59 7,55" stroke="#35533C" strokeWidth="1.5" strokeLinecap="round" className="hero-vine-stem" />
        <path d="M168,34 C180,40 178,53 165,50 C161,44 163,37 168,34 Z" fill="#2D4B36" className="hero-vine-leaf hero-leaf-d2" />
        <path d="M136,60 C142,72 130,79 121,70 C124,63 130,60 136,60 Z" fill="#3F6248" className="hero-vine-leaf hero-leaf-d3" />
        <path d="M98,63 C92,52 79,52 76,62 C83,67 92,66 98,63 Z" fill="#B89758" className="hero-vine-leaf hero-leaf-d4" />
        <path d="M56,61 C58,71 47,76 40,68 C44,63 50,61 56,61 Z" fill="#2D4B36" className="hero-vine-leaf hero-leaf-d5" />
      </svg>

      {/* Reservation Form */}
      <form
        onSubmit={onSubmit}
        className="hero-reservation-bar relative z-20 flex w-full flex-col items-stretch justify-between gap-2 p-3 md:flex-row md:flex-nowrap md:items-center md:gap-2.5 md:p-2.5"
      >
        {/* ARRIVAL FIELD */}
        <button
          ref={arrivalBtnRef}
          type="button"
          onClick={() => togglePanel("arrival")}
          aria-expanded={activePanel === "arrival"}
          aria-haspopup="dialog"
          className={`group flex w-full flex-1 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 md:w-auto md:min-w-[148px] ${
            activePanel === "arrival"
              ? "border-[#B89758]/60 bg-white/80 shadow-[0_4px_14px_rgba(27,43,33,0.07)]"
              : "border-transparent hover:bg-white/50"
          }`}
        >
          <span className="min-w-0">
            <span className="mb-0.5 block font-label-caps text-[10px] uppercase tracking-[0.16em] text-[#666D64]">
              <Translate>Arrival</Translate>
            </span>
            <span className="block truncate font-display text-[15px] text-[#1B2B21]">
              {formatDisplayDate(arrival, isVI)}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`material-symbols-outlined text-[17px] transition-colors ${
              activePanel === "arrival" ? "text-[#9A7B42]" : "text-[#7A8077] group-hover:text-[#1B2B21]"
            }`}
          >
            calendar_today
          </span>
        </button>

        <div className="hidden h-7 w-px bg-[#1B2B21]/12 md:block" />

        {/* DEPARTURE FIELD */}
        <button
          ref={departureBtnRef}
          type="button"
          onClick={() => togglePanel("departure")}
          aria-expanded={activePanel === "departure"}
          aria-haspopup="dialog"
          className={`group flex w-full flex-1 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 md:w-auto md:min-w-[148px] ${
            activePanel === "departure"
              ? "border-[#B89758]/60 bg-white/80 shadow-[0_4px_14px_rgba(27,43,33,0.07)]"
              : "border-transparent hover:bg-white/50"
          }`}
        >
          <span className="min-w-0">
            <span className="mb-0.5 block font-label-caps text-[10px] uppercase tracking-[0.16em] text-[#666D64]">
              <Translate>Departure</Translate>
            </span>
            <span className="block truncate font-display text-[15px] text-[#1B2B21]">
              {formatDisplayDate(departure, isVI)}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`material-symbols-outlined text-[17px] transition-colors ${
              activePanel === "departure" ? "text-[#9A7B42]" : "text-[#7A8077] group-hover:text-[#1B2B21]"
            }`}
          >
            calendar_today
          </span>
        </button>

        <div className="hidden h-7 w-px bg-[#1B2B21]/12 md:block" />

        {/* GUESTS FIELD */}
        <button
          ref={guestsBtnRef}
          type="button"
          onClick={() => togglePanel("guests")}
          aria-expanded={activePanel === "guests"}
          aria-haspopup="listbox"
          className={`group flex w-full flex-1 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 md:w-auto md:min-w-[136px] ${
            activePanel === "guests"
              ? "border-[#B89758]/60 bg-white/80 shadow-[0_4px_14px_rgba(27,43,33,0.07)]"
              : "border-transparent hover:bg-white/50"
          }`}
        >
          <span className="min-w-0">
            <span className="mb-0.5 block font-label-caps text-[10px] uppercase tracking-[0.16em] text-[#666D64]">
              <Translate>Guests</Translate>
            </span>
            <span className="block truncate font-display text-[15px] text-[#1B2B21]">
              {guests} {ui(Number(guests) === 1 ? "Adult" : "Adults")}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`material-symbols-outlined text-[19px] text-[#6E756C] transition-transform duration-200 ${
              activePanel === "guests" ? "rotate-180 text-[#9A7B42]" : "group-hover:text-[#1B2B21]"
            }`}
          >
            expand_more
          </span>
        </button>

        <button
          type="submit"
          className="w-full whitespace-nowrap rounded-full bg-primary-container px-7 py-3.5 font-label-caps text-[11px] uppercase tracking-[0.16em] text-white shadow-[0_8px_20px_rgba(27,43,33,0.2)] transition-all hover:bg-tertiary-container active:scale-[0.98] md:w-auto md:px-7"
        >
          <Translate>Request Availability</Translate>
        </button>

        {availabilityError && (
          <p role="alert" className="w-full px-2 text-left text-xs text-red-800 md:hidden">
            {ui(availabilityError)}
          </p>
        )}
      </form>

      {availabilityError && (
        <p role="alert" className="mt-2 hidden text-center text-xs font-medium text-[#7A271A] drop-shadow-sm md:block">
          {ui(availabilityError)}
        </p>
      )}

      {/* FROSTED GLASS POPOVERS (PORTALED TO BODY) */}
      {activePanel &&
        anchorStyle &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={anchorStyle}
            role={isCalendarOpen ? "dialog" : "listbox"}
            aria-label={
              activePanel === "arrival"
                ? isVI ? "Chọn ngày đến" : "Select arrival date"
                : activePanel === "departure"
                  ? isVI ? "Chọn ngày đi" : "Select departure date"
                  : isVI ? "Chọn số khách" : "Select guests"
            }
            className="hero-popover-enter fixed z-[95] overflow-hidden rounded-[22px] border border-white/90 bg-[#FBFAF6]/95 p-3.5 text-[#1B2B21] shadow-[0_24px_54px_rgba(14,31,20,0.22),0_4px_14px_rgba(14,31,20,0.08)] backdrop-blur-2xl"
          >
            {isCalendarOpen ? (
              <div>
                {/* Mode Switcher Pills */}
                <div className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-[#1B2B21]/[0.06] p-1 text-[10px] uppercase tracking-[0.14em]">
                  <button
                    type="button"
                    onClick={() => {
                      const { year, month } = parseIso(arrival || today);
                      setViewYm({ year, month });
                      setActivePanel("arrival");
                    }}
                    className={`rounded-full py-1.5 font-medium transition-all ${
                      activePanel === "arrival"
                        ? "bg-[#1B2B21] text-[#F3F0E8] shadow-sm"
                        : "text-[#5C635B] hover:text-[#1B2B21]"
                    }`}
                  >
                    {isVI ? "Ngày đến" : "Arrival"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const { year, month } = parseIso(departure || arrival || today);
                      setViewYm({ year, month });
                      setActivePanel("departure");
                    }}
                    className={`rounded-full py-1.5 font-medium transition-all ${
                      activePanel === "departure"
                        ? "bg-[#1B2B21] text-[#F3F0E8] shadow-sm"
                        : "text-[#5C635B] hover:text-[#1B2B21]"
                    }`}
                  >
                    {isVI ? "Ngày đi" : "Departure"}
                  </button>
                </div>

                {/* Month Navigation */}
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label={isVI ? "Tháng trước" : "Previous month"}
                    className="grid h-8 w-8 place-items-center rounded-full border border-[#1B2B21]/10 bg-white/70 text-[#1B2B21] transition hover:border-[#B89758] hover:bg-white"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>
                  <p className="font-display text-[17px] tracking-tight text-[#1B2B21]">
                    {monthHeading}
                  </p>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label={isVI ? "Tháng sau" : "Next month"}
                    className="grid h-8 w-8 place-items-center rounded-full border border-[#1B2B21]/10 bg-white/70 text-[#1B2B21] transition hover:border-[#B89758] hover:bg-white"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                </div>

                {/* Weekday Header */}
                <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium uppercase tracking-[0.1em] text-[#8B754B]">
                  {weekdays.map((dayName) => (
                    <span key={dayName} className="py-1">
                      {dayName}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                  {calendarDays.map((iso, index) => {
                    if (!iso) return <span key={`blank-${index}`} />;
                    const minAllowed = activePanel === "departure" ? addDaysIso(arrival || today, 1) : today;
                    const isDisabled = iso < minAllowed;
                    const isStart = iso === arrival;
                    const isEnd = iso === departure;
                    const isSelected = isStart || isEnd;
                    const isInRange = Boolean(arrival && departure && iso > arrival && iso < departure);
                    const isToday = iso === today;
                    const dayNumber = Number(iso.slice(8, 10));

                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleSelectDay(iso)}
                        className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-[13px] transition-all ${
                          isDisabled
                            ? "cursor-not-allowed text-[#1B2B21]/25"
                            : isSelected
                              ? "bg-[#1B2B21] font-medium text-[#F3F0E8] shadow-[0_4px_12px_rgba(27,43,33,0.24)]"
                              : isInRange
                                ? "bg-[#E7DCC4]/65 font-medium text-[#1B2B21] hover:bg-[#DECFAEE6]"
                                : isToday
                                  ? "font-medium text-[#1B2B21] ring-1 ring-[#B89758]/70 hover:bg-[#1B2B21]/[0.07]"
                                  : "text-[#1B2B21] hover:bg-[#1B2B21]/[0.07]"
                        }`}
                      >
                        {dayNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* GUESTS LISTBOX */
              <div className="space-y-1">
                <p className="px-2.5 pb-1 pt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8B754B]">
                  {isVI ? "Số lượng khách" : "Number of guests"}
                </p>
                {[1, 2, 3, 4, 5, 6].map((count) => {
                  const value = String(count);
                  const selected = guests === value;
                  return (
                    <button
                      key={count}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onGuestsChange(value);
                        setActivePanel(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-all ${
                        selected
                          ? "bg-[#1B2B21] font-medium text-[#F3F0E8] shadow-[0_4px_12px_rgba(27,43,33,0.18)]"
                          : "text-[#1B2B21] hover:bg-[#1B2B21]/[0.06]"
                      }`}
                    >
                      <span className="font-display text-[14px]">
                        {count} {ui(count === 1 ? "Adult" : "Adults")}
                      </span>
                      {selected && (
                        <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#DEC389]">
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
