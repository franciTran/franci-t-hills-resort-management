import Translate from "../components/Translate";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";
import AdminOnBehalfBooking from "./AdminOnBehalfBooking";
import { golfPhaseLabel } from "../utils/golfPhase";
import { academyPhaseLabel } from "../utils/academyPhase";

const types = ["all", "stay", "golf", "wellness", "dining", "leisure", "academy"];
const labels = {
  stay: "Stay", golf: "Golf", wellness: "Wellness", dining: "Dining",
  leisure: "Leisure", academy: "Golf Academy",
};

async function readApiJson(response) {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Backend API is unavailable. Start or restart the backend on port 5000.");
  }
  return response.json();
}

function DetailField({ label, value }) {
  const { ui } = useLanguage();
  return <div><dt className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{ui(label)}</dt><dd className="mt-1 text-sm text-[#1B2B21]">{ui(value) || "—"}</dd></div>;
}

function GolfConfirmation({ bookingId, onChanged }) {
  const { ui } = useLanguage();
  const [slots, setSlots] = useState([]);
  const [status, setStatus] = useState("loading");
  const [teeTimeId, setTeeTimeId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/golf/${bookingId}/options`, { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Tee Times unavailable"); return response.json(); })
      .then((items) => { setSlots(items); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [bookingId]);

  const confirm = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/data/reservations/golf/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teeTimeId: Number(teeTimeId) }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm request.");
      onChanged();
    } catch (error) {
      setStatus("ready");
      setMessage(error.message);
    }
  };

  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Confirm with a real Tee Time</Translate></p>
    {status === "loading" && <p className="mt-2 text-sm text-[#777B73]"><Translate>Checking configured Tee Times…</Translate></p>}
    {status === "error" && <p role="alert" className="mt-2 text-sm text-[#8A4038]"><Translate>Could not load Tee Time options.</Translate></p>}
    {status === "ready" && !slots.length && <p className="mt-2 text-sm text-[#777B73]"><Translate>No open Tee Time matches this course, date, preferred time and player count. The request remains pending.</Translate></p>}
    {(status === "ready" || status === "saving") && slots.length > 0 && <form onSubmit={confirm} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-64"><Translate>Available Tee Time</Translate>
        <select required value={teeTimeId} onChange={(event) => setTeeTimeId(event.target.value)} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose a slot")}</option>{slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.startsAt} · {slot.remaining} {ui("places left")}</option>)}</select>
      </label>
      <button type="submit" disabled={status === "saving"} className="min-h-11 w-full bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50 sm:w-auto">{ui(status === "saving" ? "Confirming…" : "Confirm Golf request")}</button>
    </form>}
    {message && <p role="alert" className="mt-2 text-sm text-[#8A4038]">{ui(message)}</p>}
  </div>;
}

function StayConfirmation({ bookingId, onChanged }) {
  const { ui, text } = useLanguage();
  const [options, setOptions] = useState(null);
  const [status, setStatus] = useState("loading");
  const [assignments, setAssignments] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/stay/${bookingId}/options`, { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Room options unavailable"); return response.json(); })
      .then((data) => { setOptions(data); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [bookingId]);

  const requested = options?.bookingRooms || [];
  const complete = requested.length > 0 && requested.every((row) => assignments[row.bookingRoomId]);
  const confirm = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/data/reservations/stay/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignments: requested.map((row) => ({ bookingRoomId: row.bookingRoomId, roomId: Number(assignments[row.bookingRoomId]) })) }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm stay.");
      onChanged();
    } catch (error) {
      setStatus("ready");
      setMessage(error.message);
    }
  };

  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Assign physical rooms before confirming</Translate></p>
    {status === "loading" && <p className="mt-2 text-sm text-[#777B73]"><Translate>Checking room availability…</Translate></p>}
    {status === "error" && <p role="alert" className="mt-2 text-sm text-[#8A4038]"><Translate>Could not load room options.</Translate></p>}
    {(status === "ready" || status === "saving") && <form onSubmit={confirm} className="mt-3 flex flex-wrap items-end gap-3">
      {requested.map((row) => {
        const otherSelections = Object.entries(assignments).filter(([id]) => Number(id) !== row.bookingRoomId).map(([, roomId]) => Number(roomId));
        const available = options.rooms.filter((room) => room.roomTypeId === row.roomTypeId && !otherSelections.includes(room.id) && (!row.preferredRoomId || room.id === row.preferredRoomId));
        return <label key={row.bookingRoomId} className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-56">{ui(row.roomType)} · {row.guests} {text("guests", "khách")}{row.preferredRoomCode && <span className="text-[#806637]">{text("Guest requested room", "Khách chọn phòng")} {row.preferredRoomCode}</span>}
          <select required value={assignments[row.bookingRoomId] || ""} onChange={(event) => setAssignments((current) => ({ ...current, [row.bookingRoomId]: event.target.value }))} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose a room")}</option>{available.map((room) => <option key={room.id} value={room.id}>{room.number} · {ui(room.housekeepingStatus)}</option>)}</select>
        </label>;
      })}
      <button type="submit" disabled={!complete || status === "saving"} className="min-h-11 w-full bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50 sm:w-auto">{ui(status === "saving" ? "Confirming…" : "Confirm stay")}</button>
    </form>}
    {status === "ready" && requested.some((row) => !options.rooms.some((room) => room.roomTypeId === row.roomTypeId)) && <p className="mt-2 text-sm text-[#777B73]"><Translate>No unblocked, unassigned room is available for at least one requested category. The request remains pending.</Translate> <a href="/admin/hotel" className="text-[#806637] underline underline-offset-4">{text("Manage physical rooms", "Quản lý phòng vật lý")}</a></p>}
    {status === "ready" && requested.some((row) => row.preferredRoomId && !options.rooms.some((room) => room.id === row.preferredRoomId)) && <p className="mt-2 text-sm text-[#8A4038]">{text("The guest's requested room is no longer available for these dates. Contact the guest before changing the request.", "Phòng khách chọn không còn trống trong khoảng ngày này. Hãy liên hệ khách trước khi thay đổi yêu cầu.")}</p>}
    {message && <p role="alert" className="mt-2 text-sm text-[#8A4038]">{ui(message)}</p>}
  </div>;
}

function AcademyConfirmation({ bookingId, onChanged }) {
  const { ui, text } = useLanguage();
  const [options, setOptions] = useState(null);
  const [status, setStatus] = useState("loading");
  const [instructorId, setInstructorId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/academy/${bookingId}/options`, { credentials: "same-origin", signal: controller.signal })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message || "Instructor availability unavailable."); return data; })
      .then((data) => { setOptions(data); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") { setMessage(error.message); setStatus("error"); } });
    return () => controller.abort();
  }, [bookingId]);

  const confirm = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/data/reservations/academy/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instructorId: Number(instructorId) }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm lesson.");
      onChanged();
    } catch (error) {
      setStatus("ready");
      setMessage(error.message);
    }
  };

  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Confirm with a scheduled Golf instructor</Translate></p>
    {status === "loading" && <p className="mt-2 text-sm text-[#777B73]"><Translate>Checking instructor availability…</Translate></p>}
    {status === "ready" && !options?.instructors.length && <p className="mt-2 text-sm text-[#777B73]">{text(`No instructor shift covers this ${options.durationMinutes}-minute lesson. The request remains pending.`, `Không có ca giảng viên phù hợp cho buổi học ${options.durationMinutes} phút. Yêu cầu vẫn đang chờ.`)}</p>}
    {(status === "ready" || status === "saving") && options?.instructors.length > 0 && <form onSubmit={confirm} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-56"><Translate>Available instructor</Translate><select required value={instructorId} onChange={(event) => setInstructorId(event.target.value)} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose instructor")}</option>{options.instructors.map((instructor) => <option key={instructor.id} value={instructor.id}>{instructor.name}</option>)}</select></label>
      <button type="submit" disabled={status === "saving"} className="min-h-11 w-full bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50 sm:w-auto">{ui(status === "saving" ? "Confirming…" : "Confirm lesson")}</button>
    </form>}
    {message && <p role="alert" className="mt-2 text-sm text-[#8A4038]">{ui(message)}</p>}
  </div>;
}

function WellnessConfirmation({ bookingId, onChanged }) {
  const { ui, text } = useLanguage();
  const [options, setOptions] = useState(null);
  const [status, setStatus] = useState("loading");
  const [roomId, setRoomId] = useState("");
  const [therapistId, setTherapistId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/wellness/${bookingId}/options`, { credentials: "same-origin", signal: controller.signal })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message || "Treatment availability unavailable."); return data; })
      .then((data) => { setOptions(data); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") { setMessage(error.message); setStatus("error"); } });
    return () => controller.abort();
  }, [bookingId]);

  const confirm = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/data/reservations/wellness/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: Number(roomId), therapistId: Number(therapistId) }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm treatment.");
      onChanged();
    } catch (error) {
      setStatus("ready");
      setMessage(error.message);
    }
  };

  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Confirm with a treatment room and working therapist</Translate></p>
    {status === "loading" && <p className="mt-2 text-sm text-[#777B73]"><Translate>Checking treatment availability…</Translate></p>}
    {status === "ready" && (!options?.rooms.length || !options?.therapists.length) && <p className="mt-2 text-sm text-[#777B73]">{text(`No compatible room or free therapist is available for this ${options.durationMinutes}-minute treatment. The request remains pending.`, `Không có phòng phù hợp hoặc chuyên viên rảnh cho liệu trình ${options.durationMinutes} phút. Yêu cầu vẫn đang chờ.`)}</p>}
    {(status === "ready" || status === "saving") && options?.rooms.length > 0 && options?.therapists.length > 0 && <form onSubmit={confirm} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-56"><Translate>Available treatment room</Translate>
        <select required value={roomId} onChange={(event) => setRoomId(event.target.value)} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose a room")}</option>{options.rooms.map((room) => <option key={room.id} value={room.id}>{room.code} · {room.name}</option>)}</select>
      </label>
      <label className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-56"><Translate>Available therapist</Translate>
        <select required value={therapistId} onChange={(event) => setTherapistId(event.target.value)} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose a therapist")}</option>{options.therapists.map((therapist) => <option key={therapist.id} value={therapist.id}>{therapist.name}</option>)}</select>
      </label>
      <button type="submit" disabled={status === "saving"} className="min-h-11 w-full bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50 sm:w-auto">{ui(status === "saving" ? "Confirming…" : "Confirm treatment")}</button>
    </form>}
    {message && <p role="alert" className="mt-2 text-sm text-[#8A4038]">{ui(message)}</p>}
  </div>;
}

function DiningConfirmation({ bookingId, onChanged }) {
  const { ui } = useLanguage();
  const [options, setOptions] = useState(null);
  const [status, setStatus] = useState("loading");
  const [tableId, setTableId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/dining/${bookingId}/options`, { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Table options unavailable"); return response.json(); })
      .then((data) => { setOptions(data); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [bookingId]);

  const confirm = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/data/reservations/dining/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: Number(tableId) }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm dining request.");
      onChanged();
    } catch (error) {
      setStatus("ready");
      setMessage(error.message);
    }
  };

  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Confirm with a real dining table</Translate></p>
    <p className="mt-2 text-xs text-[#777B73]"><Translate>Each booking occupies its table for 120 minutes. Hold the table for 15 minutes after arrival time; staff decide whether to release it if the guest does not arrive.</Translate></p>
    {status === "loading" && <p className="mt-2 text-sm text-[#777B73]"><Translate>Checking table availability…</Translate></p>}
    {status === "error" && <p role="alert" className="mt-2 text-sm text-[#8A4038]"><Translate>Could not load table options.</Translate></p>}
    {status === "ready" && !options?.tables.length && <p className="mt-2 text-sm text-[#777B73]"><Translate>No table in the requested area fits this party and two-hour period. The request remains pending.</Translate></p>}
    {(status === "ready" || status === "saving") && options?.tables.length > 0 && <form onSubmit={confirm} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="grid w-full gap-2 text-xs sm:w-auto sm:min-w-64"><Translate>Available table</Translate>
        <select required value={tableId} onChange={(event) => setTableId(event.target.value)} className="min-h-11 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm"><option value="">{ui("Choose a table")}</option>{options.tables.map((table) => <option key={table.id} value={table.id}>{table.code} · {table.seats} {ui("seats")}</option>)}</select>
      </label>
      <button type="submit" disabled={status === "saving"} className="min-h-11 w-full bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50 sm:w-auto">{ui(status === "saving" ? "Confirming…" : "Confirm dining request")}</button>
    </form>}
    {message && <p role="alert" className="mt-2 text-sm text-[#8A4038]">{ui(message)}</p>}
  </div>;
}

function LeisureConfirmation({ detail, onChanged }) {
  const { text } = useLanguage();
  const bookingId = detail.id;
  const scheduledSailing = detail.experienceCode === "sunset-sailing" && Boolean(detail.sailingSlotId);
  const [verificationNote, setVerificationNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const confirm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/data/reservations/leisure/${bookingId}/confirm`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationNote: verificationNote.trim() }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not confirm request.");
      onChanged();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };
  return <form onSubmit={confirm} className="mt-5 max-w-xl space-y-3 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-xs text-[#777B73]">{scheduledSailing
      ? text(`Daily sailing #${detail.sailingSlotId}, ${detail.passengerCount} passenger(s), ${detail.preferredAt}–${detail.scheduledEndAt?.slice(-5)}. The system checks departure time and seat capacity when confirming.`, `Chuyến cố định #${detail.sailingSlotId}, ${detail.passengerCount} khách, ${detail.preferredAt}–${detail.scheduledEndAt?.slice(-5)}. Hệ thống kiểm tra giờ khởi hành và sức chứa khi xác nhận.`)
      : text("Verify the provider, schedule and capacity before confirming this experience.", "Hãy kiểm tra đơn vị phục vụ, lịch và sức chứa trước khi xác nhận trải nghiệm này.")}</p>
    {!scheduledSailing && <label className="block text-xs">{text("How availability was verified", "Đã kiểm tra khả năng phục vụ như thế nào")}<textarea required maxLength={255} rows={2} value={verificationNote} onChange={(event) => setVerificationNote(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white p-3 text-sm" /></label>}
    <button type="submit" disabled={saving || (!scheduledSailing && !verificationNote.trim())} className="bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50">{scheduledSailing ? text("Confirm sailing", "Xác nhận chuyến tàu") : text("Confirm experience", "Xác nhận trải nghiệm")}</button>
    {error && <p role="alert" className="text-sm text-[#8A4038]">{error}</p>}
  </form>;
}

function StayOccupancy({ detail, onChanged }) {
  const { text } = useLanguage();
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const update = async (bookingRoomId, action) => {
    setSaving(`${bookingRoomId}-${action}`);
    setError("");
    try {
      const response = await fetch(`/api/admin/data/reservations/stay/${detail.id}/rooms/${bookingRoomId}/${action}`, { method: "POST", credentials: "same-origin" });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not update the room.");
      onChanged();
    } catch (failure) { setError(failure.message); }
    finally { setSaving(""); }
  };
  return <section className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <h4 className="font-display text-lg">{text("Guest arrival and departure", "Nhận và trả phòng")}</h4>
    <p className="mt-1 text-xs text-[#777B73]">{text("Check in only when the assigned room is ready. Check-out sends it to housekeeping; mark it ready again after cleaning.", "Chỉ nhận khách khi phòng đã sẵn sàng. Trả phòng sẽ chuyển sang chờ dọn; sau khi dọn xong, đánh dấu phòng sẵn sàng.")}</p>
    <div className="mt-3 space-y-2">{detail.items.map((room) => <div key={room.bookingRoomId} className="flex flex-wrap items-center justify-between gap-3 border border-[#1B2B21]/10 bg-[#FBFAF6] p-3 text-sm"><div><strong>{room.roomNumber || "—"}</strong><span className="ml-2 text-[#777B73]">{room.checkedOutAt ? text("Checked out", "Đã trả phòng") : room.checkedInAt ? text("Checked in", "Đã nhận phòng") : text("Awaiting arrival", "Chờ khách đến")}</span></div>{!room.checkedOutAt && <button type="button" disabled={Boolean(saving)} onClick={() => update(room.bookingRoomId, room.checkedInAt ? "check-out" : "check-in")} className="border border-[#1B2B21]/25 px-3 py-2 text-xs transition hover:bg-[#1B2B21] hover:text-white disabled:opacity-50">{room.checkedInAt ? text("Check out", "Trả phòng") : text("Check in", "Nhận phòng")}</button>}</div>)}</div>
    {error && <p role="alert" className="mt-3 text-sm text-[#8A4038]">{error}</p>}
  </section>;
}

function CancelPendingRequest({ type, bookingId, onChanged }) {
  const { text } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const cancel = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/data/reservations/${type}/${bookingId}/cancel`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not cancel request.");
      onChanged();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };
  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    {!open ? <button type="button" onClick={() => setOpen(true)} className="border border-[#8A4038]/40 px-4 py-2 text-xs text-[#8A4038] transition hover:bg-[#F2E9E5]">{text("Cancel pending request", "Hủy yêu cầu đang chờ")}</button> : <form onSubmit={cancel} className="max-w-xl space-y-3">
      <label className="block text-xs">{text("Reason for cancellation (shown in booking history)", "Lý do hủy (hiển thị trong lịch sử đặt chỗ)")}<textarea required maxLength={255} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white p-3 text-sm" /></label>
      <div className="flex flex-wrap gap-2"><button type="submit" disabled={saving || !reason.trim()} className="bg-[#8A4038] px-4 py-2 text-xs text-white disabled:opacity-50">{text("Confirm cancellation", "Xác nhận hủy")}</button><button type="button" disabled={saving} onClick={() => { setOpen(false); setError(""); }} className="border border-[#1B2B21]/20 px-4 py-2 text-xs">{text("Keep request", "Giữ yêu cầu")}</button></div>
      {error && <p role="alert" className="text-sm text-[#8A4038]">{error}</p>}
    </form>}
  </div>;
}

function GolfRoundControls({ detail, onChanged }) {
  const { language } = useLanguage();
  const vi = language === "vi";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const teeStartsAt = detail.preferredDate && detail.preferredTime
    ? new Date(`${detail.preferredDate}T${detail.preferredTime}:00+07:00`).getTime() : NaN;
  const canMarkNoShow = !detail.checkedInAt && Number.isFinite(teeStartsAt)
    && now >= teeStartsAt + 30 * 60_000;
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/data/reservations/golf/${detail.id}/operations`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not update Golf round.");
      setReason("");
      onChanged();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  if (detail.status !== "confirmed") return null;
  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{vi ? "Vận hành lượt Golf" : "Golf round operations"}</p>
    <p className="mt-2 text-sm text-[#555B54]">{vi ? "Quản trị viên ghi nhận các mốc thực tế theo xác nhận tại sân. Qua giờ dự kiến, lịch cần được kiểm tra; hệ thống không tự đánh dấu đã chơi xong." : "Record actual milestones after verifying with the course team. An overdue round needs review and is not automatically completed."}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      {!detail.checkedInAt && <button type="button" disabled={busy} onClick={() => run("check_in")} className="border border-[#1B2B21]/25 px-4 py-2 text-xs disabled:opacity-50">{vi ? "Xác nhận khách đã đến" : "Check guest in"}</button>}
      {detail.checkedInAt && !detail.startedAt && <button type="button" disabled={busy} onClick={() => run("start")} className="bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50">{vi ? "Bắt đầu chơi" : "Start round"}</button>}
      {detail.startedAt && <button type="button" disabled={busy} onClick={() => run("complete")} className="bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50">{vi ? "Xác nhận hoàn tất" : "Confirm completion"}</button>}
    </div>
    {canMarkNoShow && <div className="mt-4 flex flex-wrap items-end gap-2">
      <label className="w-full flex-1 text-xs sm:min-w-56">{vi ? "Lý do khách không đến" : "No-show reason"}<input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={255} className="mt-1 w-full border border-[#1B2B21]/20 bg-white px-3 py-2" /></label>
      <button type="button" disabled={busy || !reason.trim()} onClick={() => run("no_show")} className="w-full border border-[#8A4038]/40 px-4 py-2 text-xs text-[#8A4038] disabled:opacity-50 sm:w-auto">{vi ? "Ghi nhận không đến" : "Mark no-show"}</button>
    </div>}
    {error && <p role="alert" className="mt-2 text-xs text-[#8A4038]">{error}</p>}
  </div>;
}

function AcademyLessonControls({ detail, onChanged }) {
  const { language } = useLanguage();
  const vi = language === "vi";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  if (detail.status !== "confirmed") return null;
  const startsAt = detail.preferredAt ? new Date(`${detail.preferredAt.replace(" ", "T")}:00+07:00`).getTime() : NaN;
  const canMarkNoShow = !detail.checkedInAt && Number.isFinite(startsAt) && now >= startsAt + 30 * 60_000;
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/academy/requests/${detail.id}/operations`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const result = await readApiJson(response);
      if (!response.ok) throw new Error(result.message || "Could not update Academy lesson.");
      setReason("");
      onChanged();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <div className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{vi ? "Vận hành buổi học Golf" : "Golf Academy lesson operations"}</p>
    <p className="mt-2 text-sm text-[#555B54]">{vi ? "Ghi nhận các mốc thực tế theo xác nhận của giảng viên. Quá giờ dự kiến, buổi học cần được kiểm tra; hệ thống không tự đánh dấu hoàn tất." : "Record actual milestones after checking with the instructor. An overdue lesson needs review and is not automatically completed."}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      {!detail.checkedInAt && <button type="button" disabled={busy} onClick={() => run("check_in")} className="border border-[#1B2B21]/25 px-4 py-2 text-xs disabled:opacity-50">{vi ? "Xác nhận học viên đã đến" : "Check learner in"}</button>}
      {detail.checkedInAt && !detail.startedAt && <button type="button" disabled={busy} onClick={() => run("start")} className="bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50">{vi ? "Bắt đầu buổi học" : "Start lesson"}</button>}
      {detail.startedAt && <button type="button" disabled={busy} onClick={() => run("complete")} className="bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50">{vi ? "Xác nhận học xong" : "Confirm completion"}</button>}
    </div>
    {canMarkNoShow && <div className="mt-4 flex flex-wrap items-end gap-2">
      <label className="w-full flex-1 text-xs sm:min-w-56">{vi ? "Lý do học viên không đến" : "No-show reason"}<input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={255} className="mt-1 w-full border border-[#1B2B21]/20 bg-white px-3 py-2" /></label>
      <button type="button" disabled={busy || !reason.trim()} onClick={() => run("no_show")} className="w-full border border-[#8A4038]/40 px-4 py-2 text-xs text-[#8A4038] disabled:opacity-50 sm:w-auto">{vi ? "Ghi nhận không đến" : "Mark no-show"}</button>
    </div>}
    {error && <p role="alert" className="mt-2 text-xs text-[#8A4038]">{error}</p>}
  </div>;
}

function ReservationDetail({ detail, status, onChanged }) {
  const { ui, text, language } = useLanguage();
  if (status === "loading") return <p role="status" className="px-5 pb-5 text-sm text-[#777B73]"><Translate>Loading request details…</Translate></p>;
  if (status === "error") return <p role="alert" className="px-5 pb-5 text-sm text-[#8A4038]"><Translate>Could not load request details.</Translate></p>;
  if (!detail) return null;

  const fields = {
    stay: [["Arrival", detail.arrivalDate], ["Departure", detail.departureDate]],
    golf: [["Preferred date", detail.preferredDate], ["Preferred time", detail.preferredTime], ["Players", detail.playerCount], ["Tee Time", detail.teeTimeId ? `#${detail.teeTimeId}` : "Not assigned"], ["Round duration", detail.roundMinutes ? `${detail.roundMinutes} ${text("minutes", "phút")}` : null], ["Scheduled end", detail.scheduledEndAt], ["Golf employee", detail.assignedStaff], ["Checked in", detail.checkedInAt], ["Round started", detail.startedAt], ["Actual completion", detail.completedAt], ["No-show recorded", detail.noShowAt]],
    wellness: [["Preferred time", detail.preferredAt], ["Duration", detail.durationMinutes ? `${detail.durationMinutes} min` : null], ["Treatment room", detail.wellnessRoom || "Not assigned"], ["Therapist", detail.therapist || "Not assigned"]],
    dining: [["Preferred time", detail.preferredAt], ["Scheduled end", detail.scheduledEndAt], ["Party size", detail.partySize], ["Occasion", detail.occasion], ["Table", detail.tableCode || "Not assigned"], ["Restaurant employee", detail.assignedServer || "Not assigned"]],
    leisure: [["Preferred time", detail.preferredAt], ["Scheduled end", detail.scheduledEndAt],
      ...(detail.experienceCode === "sunset-sailing" ? [["Passengers", detail.sailingSlotId ? detail.passengerCount : text("Not recorded for this legacy request", "Lịch cũ chưa ghi số khách")], ["Daily sailing", detail.sailingSlotId ? `#${detail.sailingSlotId}` : text("Legacy booking, no sailing slot", "Lịch cũ, chưa gắn chuyến cố định")]] : [])],
    academy: [["Preferred time", detail.preferredAt], ["Duration", detail.durationMinutes ? `${detail.durationMinutes} min` : null], ["Scheduled end", detail.scheduledEndAt], ["Participants", detail.participantCount], ["Skill level", detail.skillLevel], ["Lesson format", detail.lessonFormat], ["Instructor", detail.instructor || "Not assigned"], ["Checked in", detail.checkedInAt], ["Lesson started", detail.startedAt], ["Actual completion", detail.completedAt], ["No-show recorded", detail.noShowAt]],
  };
  const service = language === "vi" ? (detail.courseVI || detail.serviceVI || detail.areaVI || detail.experienceVI || detail.programVI || detail.course || detail.service || detail.area || detail.experience || detail.program) : (detail.course || detail.service || detail.area || detail.experience || detail.program);

  return <div className="border-t border-[#1B2B21]/10 bg-[#F3F0E8]/55 px-5 py-5">
    <h3 className="font-display text-xl">{ui(labels[detail.type])} · {ui(service || "Request details")}</h3>
    <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {(fields[detail.type] || []).map(([label, value]) => <DetailField key={label} label={label} value={value} />)}
      <DetailField label="Guest contact" value={detail.contact ? `${detail.contact.firstName} ${detail.contact.lastName}` : detail.guest} />
      <DetailField label="Email" value={detail.contact?.email || detail.email} />
      <DetailField label="Phone" value={detail.contact?.phone || detail.phone} />
      <DetailField label="Submitted" value={new Date(detail.createdAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US")} />
    </dl>
    {detail.type === "leisure" && detail.experienceCode === "sunset-sailing" && detail.status === "confirmed" && detail.scheduledEndAt && new Date(`${detail.scheduledEndAt.replace(" ", "T")}:00+07:00`) <= new Date() &&
      <p className="mt-5 rounded-xl border border-[#8A5A28]/25 bg-[#F4E9D6]/60 p-3 text-xs text-[#805A2D]">{text("The scheduled return time has passed. Confirm with the boat operator whether the guest sailed before closing this request; confirmed does not mean completed.", "Đã qua giờ cập bến dự kiến. Cần xác minh với bộ phận du thuyền khách có đi chuyến này hay không; Đã xác nhận chưa có nghĩa là đã hoàn tất.")}</p>}
    {detail.items.length > 0 && <div className="mt-5 border-t border-[#1B2B21]/10 pt-4">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{ui(detail.type === "stay" ? "Requested rooms" : "Optional services")}</p>
      <ul className="mt-2 space-y-1 text-sm">{detail.items.map((item, index) => <li key={index}>{detail.type === "stay" ? <>{ui(item.roomType)} · {item.guests} {text("guests", "khách")} · {item.preferredRoomCode ? `${text("requested room", "phòng mong muốn")} ${item.preferredRoomCode} · ` : ""}{item.roomNumber ? `${text("room", "phòng")} ${item.roomNumber}` : ui("room not assigned")}</> : `${ui(item.addon)} · ${item.quantity}`}</li>)}</ul>
    </div>}
    {detail.inventoryItems?.length > 0 && <div className="mt-5 border-t border-[#1B2B21]/10 pt-4">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{text("Requested supplies & amenities", "Vật tư & tiện ích đi kèm")}</p>
      <ul className="mt-2 space-y-1 text-sm">{detail.inventoryItems.map((item) => <li key={item.itemId}>{item.sku} · {ui(item.name)} · {item.quantity} {ui(item.unit)}</li>)}</ul>
    </div>}
    {detail.notes && <div className="mt-5 border-t border-[#1B2B21]/10 pt-4"><p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Guest notes</Translate></p><p className="mt-2 whitespace-pre-wrap text-sm">{detail.notes}</p></div>}
    <div className="mt-5 border-t border-[#1B2B21]/10 pt-4">
      <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Status history</Translate></p>
      {detail.events.length ? <ol className="mt-3 space-y-3">{detail.events.map((event, index) => <li key={index} className="flex flex-wrap gap-x-3 gap-y-1 text-xs"><time className="text-[#777B73]">{new Date(event.changedAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US")}</time><strong className="font-medium capitalize">{detail.type === "academy" ? academyPhaseLabel(event.newStatus, language === "vi") : detail.type === "golf" ? golfPhaseLabel(event.newStatus, language === "vi") : ui(event.newStatus)}</strong><span className="text-[#777B73]">{ui(event.actor || "System")}</span>{event.reason && <span>{ui(event.reason)}</span>}</li>)}</ol> : <p className="mt-2 text-sm text-[#777B73]"><Translate>No status events recorded.</Translate></p>}
    </div>
    {detail.type === "golf" && detail.status === "requested" && <GolfConfirmation bookingId={detail.id} onChanged={onChanged} />}
    {detail.type === "golf" && <GolfRoundControls key={`${detail.id}-${detail.golfPhase}`} detail={detail} onChanged={onChanged} />}
    {detail.type === "academy" && <AcademyLessonControls key={`${detail.id}-${detail.academyPhase}`} detail={detail} onChanged={onChanged} />}
    {detail.type === "stay" && detail.status === "requested" && (new Date(`${detail.arrivalDate}T23:59:59`) < new Date()
      ? <p className="mt-5 border-t border-[#1B2B21]/10 pt-5 text-sm text-[#8A4038]">{text("The arrival date has passed. This stay cannot be confirmed; record a cancellation reason and ask the guest to submit new dates.", "Ngày nhận phòng đã qua. Không thể xác nhận yêu cầu này; hãy ghi lý do hủy và đề nghị khách đặt ngày mới.")}</p>
      : <StayConfirmation bookingId={detail.id} onChanged={onChanged} />)}
    {detail.type === "stay" && detail.status === "confirmed" && <StayOccupancy key={detail.id} detail={detail} onChanged={onChanged} />}
    {detail.type === "wellness" && detail.status === "requested" && (new Date(`${detail.preferredAt.replace(" ", "T")}:00+07:00`) <= new Date()
      ? <p className="mt-5 border-t border-[#1B2B21]/10 pt-5 text-sm text-[#8A4038]">{text("The requested Spa time has passed. This appointment cannot be confirmed. Record a cancellation reason below and ask the guest to choose a future time.", "Giờ hẹn Spa đã qua nên không thể xác nhận. Hãy ghi lý do hủy bên dưới và đề nghị khách chọn giờ mới trong tương lai.")}</p>
      : !detail.durationMinutes
        ? <p className="mt-5 border-t border-[#1B2B21]/10 pt-5 text-sm text-[#8A4038]">{text("Set the treatment duration in Wellness before confirming this request.", "Hãy cấu hình thời lượng liệu trình trong mục Chăm sóc sức khỏe trước khi xác nhận yêu cầu này.")} <Link to="/admin/wellness" className="border-b border-current">{text("Open Wellness", "Mở Chăm sóc sức khỏe")}</Link></p>
        : <WellnessConfirmation bookingId={detail.id} onChanged={onChanged} />)}
    {detail.type === "academy" && detail.status === "requested" && (new Date(`${detail.preferredAt.replace(" ", "T")}:00+07:00`) <= new Date()
      ? <p className="mt-5 border-t border-[#1B2B21]/10 pt-5 text-sm text-[#8A4038]">{text("The requested lesson time has passed. Record a cancellation reason and ask the guest to choose a future time.", "Giờ học yêu cầu đã qua. Hãy ghi lý do hủy và đề nghị khách chọn giờ mới.")}</p>
      : !detail.durationMinutes
        ? <p className="mt-5 border-t border-[#1B2B21]/10 pt-5 text-sm text-[#8A4038]">{text("Set this programme's lesson duration in Golf Academy before confirming it.", "Hãy nhập thời lượng buổi học của chương trình này tại Học viện Golf trước khi xác nhận.")} <Link to="/admin/academy" className="border-b border-current">{text("Open Golf Academy", "Mở Học viện Golf")}</Link></p>
        : <AcademyConfirmation bookingId={detail.id} onChanged={onChanged} />)}
    {detail.type === "dining" && detail.status === "requested" && <DiningConfirmation bookingId={detail.id} onChanged={onChanged} />}
    {detail.type === "leisure" && detail.status === "requested" && <LeisureConfirmation key={detail.id} detail={detail} onChanged={onChanged} />}
    {detail.status === "requested" && <CancelPendingRequest key={`${detail.type}-${detail.id}`} type={detail.type} bookingId={detail.id} onChanged={onChanged} />}
  </div>;
}

function AdminReservations() {
  const [searchParams] = useSearchParams();
  const { ui, language } = useLanguage();
  const { items: reservations, status, reload } = useCatalog("reservations", "/api/admin/data");
  const [type, setType] = useState(() => types.includes(searchParams.get("type")) ? searchParams.get("type") : "all");
  const [query, setQuery] = useState(() => searchParams.get("query") || "");
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailStatus, setDetailStatus] = useState("idle");
  const [detailRevision, setDetailRevision] = useState(0);
  const visible = reservations.filter((item) => (type === "all" || item.type === type) && `${item.guest} ${item.email} ${item.service} ${item.id}`.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    fetch(`/api/admin/data/reservations/${selected.type}/${selected.id}`, { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Request details unavailable"); return response.json(); })
      .then((data) => { setDetail(data); setDetailStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setDetailStatus("error"); });
    return () => controller.abort();
  }, [selected, detailRevision]);

  const toggleDetail = (item) => {
    if (selected?.type === item.type && selected?.id === item.id) { setSelected(null); setDetail(null); setDetailStatus("idle"); return; }
    setDetail(null);
    setDetailStatus("loading");
    setSelected({ type: item.type, id: item.id });
  };

  return <AdminLayout title="Reservations" subtitle="Service requests recorded in the database.">
    <div className="space-y-6">
      <AdminOnBehalfBooking onCreated={(booking) => { reload(); setSelected(booking); setDetail(null); setDetailStatus("loading"); }} />
      <section className="grid gap-4 sm:grid-cols-3">
        {[["All requests", reservations.length], ["Awaiting review", reservations.filter((item) => item.status === "requested").length], ["Confirmed", reservations.filter((item) => item.status === "confirmed").length]].map(([label, count]) =>
          <article key={label} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{ui(label)}</p><p className="mt-4 font-display text-3xl">{status === "ready" ? count : "—"}</p></article>
        )}
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
        <div className="flex flex-wrap gap-3 border-b border-[#1B2B21]/10 p-4 md:p-5">
          <input aria-label={ui("Search reservations")} placeholder={ui("Search name, email or service")} value={query} onChange={(event) => setQuery(event.target.value)} className="w-full flex-1 border border-[#1B2B21]/15 bg-white px-4 py-3 text-xs sm:min-w-56" />
          <select aria-label={ui("Filter service")} value={type} onChange={(event) => setType(event.target.value)} className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3 text-xs sm:w-auto">{types.map((item) => <option key={item} value={item}>{ui(item === "all" ? "All services" : labels[item])}</option>)}</select>
        </div>
        {status === "loading" && <p className="p-6 text-sm"><Translate>Loading reservations…</Translate></p>}
        {status === "error" && <p role="alert" className="p-6 text-sm"><Translate>Could not load reservations.</Translate></p>}
        {status === "ready" && !visible.length && <p className="p-6 text-sm text-[#777B73]"><Translate>No matching requests.</Translate></p>}
        <div className="divide-y divide-[#1B2B21]/10">
          {visible.map((item) => <article key={`${item.type}-${item.id}`}>
            <div className="grid gap-3 p-5 text-sm md:grid-cols-[repeat(3,minmax(0,1fr))_8.5rem_9rem] md:items-center">
            <div><p className="font-medium">{item.guest}</p><p className="mt-1 text-xs text-[#777B73]">{item.email}</p></div>
            <div><p className="font-display text-lg">{ui(language === "vi" ? item.serviceVI || item.service : item.service)}</p><p className="text-[10px] uppercase tracking-widest text-[#9A8060]">{ui(labels[item.type])} · #{item.id}</p></div>
            <time className="text-xs text-[#777B73]">{new Date(item.bookedFor).toLocaleDateString(language === "vi" ? "vi-VN" : "en-US")}</time>
            <span className="border border-[#1B2B21]/15 px-3 py-2 text-center text-[10px] uppercase tracking-widest">{item.type === "golf" ? golfPhaseLabel(item.golfPhase || item.status, language === "vi") : item.type === "academy" ? academyPhaseLabel(item.academyPhase || item.status, language === "vi") : ui(item.status)}</span>
            <button type="button" aria-expanded={selected?.type === item.type && selected?.id === item.id} onClick={() => toggleDetail(item)} className="border border-[#1B2B21]/30 px-4 py-2 text-center text-[10px] uppercase tracking-widest transition hover:border-[#A18456] hover:bg-[#1B2B21] hover:text-[#FBFAF6]">{ui(selected?.type === item.type && selected?.id === item.id ? "Close" : "View details")}</button>
            </div>
            {selected?.type === item.type && selected?.id === item.id && <ReservationDetail detail={detail} status={detailStatus} onChanged={() => { setDetailStatus("loading"); reload(); setDetailRevision((value) => value + 1); }} />}
          </article>)}
        </div>
      </section>
      <p className="text-xs text-[#777B73]"><Translate>Requests are recorded as awaiting review. Confirmation requires available resources and an approved operating workflow.</Translate></p>
    </div>
  </AdminLayout>;
}

export default AdminReservations;
