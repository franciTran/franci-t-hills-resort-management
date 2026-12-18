import Translate from "../components/Translate";
import { useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import { useLanguage } from "../context/LanguageContext";

async function request(path, method, body) {
  const response = await fetch(path, {
    method, credentials: "same-origin", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Could not save Academy settings.");
  return result;
}

function ProgramDuration({ program, onSaved }) {
  const { language, ui } = useLanguage();
  const [minutes, setMinutes] = useState(program.durationMinutes || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await request(`/api/admin/academy/programs/${encodeURIComponent(program.id)}/duration`, "PATCH", { durationMinutes: Number(minutes) });
      setMessage("Duration saved.");
      onSaved();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <form onSubmit={save} className="flex flex-wrap items-end justify-between gap-3 border-t border-[#1B2B21]/10 py-4 text-sm">
    <div><p className="font-display text-lg">{language === "vi" ? program.nameVI || program.name : program.name}</p><p className="mt-1 text-xs text-[#777B73]">{ui(program.isActive ? "Active" : "Inactive")} · {ui("Set the verified length of one lesson.")}</p></div>
    <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-xs"><Translate>Minutes</Translate><input required type="number" min="1" max="65535" value={minutes} onChange={(event) => setMinutes(event.target.value)} className="min-h-10 w-28 border border-[#1B2B21]/20 bg-white px-3 text-sm" /></label><button type="submit" disabled={busy} className="min-h-10 bg-[#1B2B21] px-4 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50"><Translate>Save duration</Translate></button></div>
    {message && <p role="status" className="w-full text-xs text-[#806637]">{ui(message)}</p>}
  </form>;
}

export default function AdminAcademy() {
  const { ui } = useLanguage();
  const { items: programs, status: programStatus, reload: reloadPrograms } = useCatalog("academy/programs", "/api/admin");
  const { items: staff, status: staffStatus } = useCatalog("staff", "/api/admin");
  const { items: shifts, status: shiftStatus, reload: reloadShifts } = useCatalog("academy/availability", "/api/admin");
  const [instructorId, setInstructorId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const instructors = staff.filter((person) => person.isInstructor && person.status === "active" && person.invitationAcceptedAt);

  const addShift = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await request("/api/admin/academy/availability", "POST", { instructorId: Number(instructorId), startsAt, endsAt });
      setStartsAt("");
      setEndsAt("");
      setMessage("Working hours saved.");
      reloadShifts();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  const closeShift = async (id) => {
    setBusy(true);
    setMessage("");
    try {
      await request(`/api/admin/academy/availability/${id}`, "PATCH", { status: "closed" });
      setMessage("Working hours closed.");
      reloadShifts();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <AdminLayout title="Golf Academy" subtitle="Lesson durations, instructors and working hours.">
    <div className="space-y-6">
      <AdminCatalogManager resource="academy-programs" title="Lesson programmes and rates" titleVI="Chương trình học và giá" onChanged={reloadPrograms} />
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Lesson programmes</Translate></p>
        <h2 className="mt-2 font-display text-2xl"><Translate>Configure lesson duration</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter an approved duration for each programme before its requests can be confirmed. Existing prices are unchanged.</Translate></p>
        {programStatus === "loading" && <p className="mt-4 text-sm"><Translate>Loading programmes…</Translate></p>}
        {programStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load programmes.</Translate></p>}
        <div className="mt-5">{programs.map((program) => <ProgramDuration key={program.id} program={program} onSaved={reloadPrograms} />)}</div>
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Academy operations</Translate></p>
        <h2 className="mt-2 font-display text-2xl"><Translate>Instructor working hours</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter actual shifts. A lesson can be confirmed only when an activated instructor is free for its full duration.</Translate> <Link to="/admin/staff" className="border-b border-[#A18456] text-[#1B2B21]"><Translate>Invite an instructor</Translate></Link></p>
        <form onSubmit={addShift} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Instructor</Translate><select required value={instructorId} onChange={(event) => setInstructorId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Choose instructor")}</option>{instructors.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Start</Translate><input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" /></label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>End</Translate><input required type="datetime-local" min={startsAt} value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" /></label>
          <button type="submit" disabled={busy || staffStatus !== "ready" || !instructors.length} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50"><Translate>Save hours</Translate></button>
        </form>
        {message && <p role="status" className="mt-3 text-sm text-[#806637]">{ui(message)}</p>}
        {shiftStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load instructor shifts.</Translate></p>}
        {shiftStatus === "ready" && !shifts.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No upcoming instructor shifts configured.</Translate></p>}
        {shifts.map((shift) => <div key={shift.id} className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 pt-4 text-sm"><div><p className="font-medium">{shift.instructor}</p><p className="mt-1 text-xs text-[#777B73]">{shift.startsAt} – {shift.endsAt} · {ui(shift.status)}</p></div>{shift.status === "open" && <button type="button" disabled={busy} onClick={() => closeShift(shift.id)} className="border border-[#1B2B21]/30 px-4 py-2 text-[10px] uppercase tracking-widest transition hover:bg-[#1B2B21] hover:text-white"><Translate>Close hours</Translate></button>}</div>)}
      </section>
      <p className="text-xs text-[#777B73]"><Translate>Confirm pending Academy requests from Reservations once the programme duration and instructor schedule are configured.</Translate></p>
    </div>
  </AdminLayout>;
}
