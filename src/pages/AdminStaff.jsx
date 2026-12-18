import Translate from "../components/Translate";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

export default function AdminStaff() {
  const { ui, language } = useLanguage();
  const { items: staff, status, reload } = useCatalog("staff", "/api/admin");
  const { items: shifts, status: shiftStatus, reload: reloadShifts } = useCatalog("staff/availability", "/api/admin");
  const { items: golfShifts, status: golfShiftStatus, reload: reloadGolfShifts } = useCatalog("staff/shifts", "/api/admin");
  const [filter, setFilter] = useState("all");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [role, setRole] = useState("therapists");
  const [therapistId, setTherapistId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [golfStaffId, setGolfStaffId] = useState("");
  const [golfStartsAt, setGolfStartsAt] = useState("");
  const [golfEndsAt, setGolfEndsAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [invitation, setInvitation] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [activationError, setActivationError] = useState("");

  useEffect(() => {
    const timer = window.setInterval(reload, 60_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const roleLabel = (person) => ui(person.isInstructor ? "Golf instructor" : person.isGolfOperations ? "Golf Operations" : person.isTherapist ? "Spa therapist" : person.jobTitle || "Resort management");
  const dutyLabel = (person) => ui(person.status !== "active" ? "Not active" : ({ serving: "Serving a guest", on_shift: "On shift", off_shift: "Outside shift", not_tracked: "Schedule not configured" })[person.dutyStatus] || "Unknown");
  const visibleStaff = staff.filter((person) => filter === "all" || (filter === "instructor" && person.isInstructor) || (filter === "golf_operations" && person.isGolfOperations) || (filter === "therapist" && person.isTherapist) || (filter === "resort_staff" && person.isResortStaff) || (filter === "other" && !person.isInstructor && !person.isGolfOperations && !person.isTherapist && !person.isResortStaff));
  const generalEmployees = staff.filter((person) => (person.isGolfOperations || person.isResortStaff) && person.status === "active" && person.invitationAcceptedAt);

  const request = async (path, method, body) => {
    const response = await fetch(path, {
      method, credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Could not update employee.");
    return result;
  };

  const showInvite = ({ id, token }) => {
    setInvitation({ id, token });
    setNewPassword("");
    setConfirmPassword("");
    setActivationError("");
    setMessage("");
    window.dispatchEvent(new Event("francit:notifications-changed"));
  };

  const closeActivation = () => {
    setInvitation(null);
    setNewPassword("");
    setConfirmPassword("");
    setActivationError("");
  };

  const activateInline = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) { setActivationError("Passwords do not match."); return; }
    setBusy(true);
    setActivationError("");
    try {
      await request("/api/staff/activate", "POST", { accountId: invitation.id, token: invitation.token, password: newPassword });
      closeActivation();
      setMessage("Employee account activated.");
      reload();
      window.dispatchEvent(new Event("francit:notifications-changed"));
    } catch (error) { setActivationError(error.message); }
    finally { setBusy(false); }
  };

  const createTherapist = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    closeActivation();
    try {
      showInvite(await request(`/api/admin/staff/${role}`, "POST", { name, email, jobTitle }));
      setName("");
      setEmail("");
      setJobTitle("");
      reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const changeStaff = async (path, method, body, onSuccess) => {
    setBusy(true);
    setMessage("");
    closeActivation();
    try {
      const result = await request(path, method, body);
      if (onSuccess) onSuccess(result);
      else setMessage("Employee status updated.");
      reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const addShift = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await request("/api/admin/staff/availability", "POST", { therapistId: Number(therapistId), startsAt, endsAt });
      setStartsAt("");
      setEndsAt("");
      setMessage("Working hours saved.");
      reloadShifts();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const addGolfShift = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await request("/api/admin/staff/shifts", "POST", { staffId: Number(golfStaffId), startsAt: golfStartsAt, endsAt: golfEndsAt });
      setGolfStartsAt("");
      setGolfEndsAt("");
      setMessage("Staff shift saved.");
      reloadGolfShifts();
      reload();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <AdminLayout title="Staff Management" subtitle="Resort team, working hours and guest service status.">
    <div className="space-y-6">
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Resort team</Translate></p>
        <h2 className="mt-2 font-display text-2xl"><Translate>Invite an employee</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter a real employee. The account stays disabled until they set their own password through a one-time invitation.</Translate> {ui("The activation form opens here after inviting.")}</p>
        <form onSubmit={createTherapist} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Role</Translate>
            <select value={role} onChange={(event) => setRole(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="therapists">{ui("Spa therapist")}</option><option value="instructors">{ui("Golf instructor")}</option><option value="golf-operations">{ui("Golf Operations")}</option><option value="resort-staff">{ui("Other resort staff")}</option></select>
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Full name</Translate>
            <input required maxLength="150" value={name} onChange={(event) => setName(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Work email</Translate>
            <input required type="email" maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          {role === "resort-staff" && <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Job title</Translate><input required maxLength="100" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>}
          <button type="submit" disabled={busy} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50"><Translate>Invite employee</Translate></button>
        </form>
        {message && <p role="status" className="mt-3 text-sm">{ui(message)}</p>}
      </section>
      {invitation && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#07160D]/65 px-4 py-8" role="presentation"><div role="dialog" aria-modal="true" aria-labelledby="staff-activation-title" className="w-full max-w-md border border-[#A18456]/30 bg-[#FBFAF6] p-7 shadow-2xl sm:p-9"><div className="flex items-start justify-between gap-4"><div><p className="text-[10px] uppercase tracking-[0.2em] text-[#A18456]">FRANCI.T HILLS · {ui("Staff invitation")}</p><h2 id="staff-activation-title" className="mt-3 font-display text-3xl">{ui("Activate your account")}</h2></div><button type="button" onClick={closeActivation} aria-label={ui("Close")} className="p-1 text-[#1B2B21] transition hover:text-[#A18456]"><span className="material-symbols-outlined">close</span></button></div><p className="mt-4 text-sm leading-6 text-[#777B73]">{ui("The employee should enter their private password themselves. This one-time invitation expires in 24 hours.")}</p><form onSubmit={activateInline} className="mt-6 space-y-4"><label className="block text-xs">{ui("New password")}<input autoFocus required type="password" autoComplete="new-password" minLength="12" maxLength="128" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white px-4 py-3 text-sm" /></label><label className="block text-xs">{ui("Confirm password")}<input required type="password" autoComplete="new-password" minLength="12" maxLength="128" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 w-full border border-[#1B2B21]/20 bg-white px-4 py-3 text-sm" /></label>{activationError && <p role="alert" className="text-sm text-[#8A4038]">{ui(activationError)}</p>}<button type="submit" disabled={busy} className="w-full bg-[#1B2B21] px-5 py-4 text-xs uppercase tracking-widest text-white transition hover:bg-[#354C3A] disabled:opacity-50">{ui(busy ? "Activating…" : "Activate account")}</button></form></div></div>}
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>People & availability</Translate></p><h2 className="mt-2 font-display text-2xl"><Translate>Staff directory</Translate></h2></div><p className="text-xs text-[#777B73]"><Translate>Current status refreshes every minute.</Translate></p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[["Team members", staff.length], ["On shift", staff.filter((person) => ["on_shift", "serving"].includes(person.dutyStatus)).length], ["Serving guests", staff.filter((person) => person.dutyStatus === "serving").length]].map(([label, value]) => <div key={label} className="border border-[#1B2B21]/10 bg-[#F3F0E8]/50 px-4 py-3"><p className="text-[10px] uppercase tracking-widest text-[#806637]">{ui(label)}</p><p className="mt-1 font-display text-2xl">{value}</p></div>)}
        </div>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter staff by role">
          {[["all", "All"], ["golf_operations", "Golf Operations"], ["instructor", "Golf instructors"], ["therapist", "Spa therapists"], ["resort_staff", "Resort staff"], ["other", "Management" ]].map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`border px-3 py-2 text-xs transition ${filter === value ? "border-[#1B2B21] bg-[#1B2B21] text-[#FBFAF6]" : "border-[#1B2B21]/20 hover:border-[#9A8060]"}`}>{ui(label)}</button>)}
        </div>
        {status === "loading" && <p className="mt-4 text-sm"><Translate>Loading employees…</Translate></p>}
        {status === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load employees.</Translate></p>}
        {status === "ready" && !visibleStaff.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No employees in this group.</Translate></p>}
        <div className="mt-5 border-t border-[#1B2B21]/10">
          <div className="hidden gap-5 border-b border-[#1B2B21]/10 py-3 text-[10px] uppercase tracking-[0.14em] text-[#806637] xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(190px,0.55fr)_360px]">
            <span>{ui("Team members")}</span><span>{language === "vi" ? "Ca làm" : "Shift"}</span><span>{language === "vi" ? "Thao tác" : "Actions"}</span>
          </div>
          {visibleStaff.map((person) => <div key={person.id} className="grid gap-4 border-b border-[#1B2B21]/10 py-4 text-sm xl:min-h-[112px] xl:grid-cols-[minmax(0,1fr)_minmax(190px,0.55fr)_360px] xl:items-center xl:gap-5">
            <div className="min-w-0"><p className="font-medium">{person.name}</p><p className="mt-1 break-words text-xs text-[#777B73]">{person.email} · {roleLabel(person)}</p><p className="mt-1 text-[10px] uppercase tracking-widest text-[#9A8060]">{ui(person.status === "active" ? "Account active" : (person.isTherapist || person.isInstructor || person.isGolfOperations || person.isResortStaff) && !person.invitationAcceptedAt ? "Awaiting activation" : "Account disabled")}</p>{Boolean(person.isInstructor && person.academyAutoSchedule) && <p className="mt-1 text-[10px] text-[#3C684C]">{language === "vi" ? "Tự xếp lịch Golf: bật" : "Golf auto scheduling: on"}</p>}</div>
            <div className="min-w-0"><p className={`text-xs font-medium ${person.dutyStatus === "serving" ? "text-[#1B2B21]" : "text-[#806637]"}`}>{dutyLabel(person)}</p><p className="mt-1 text-xs text-[#777B73]">{person.currentShiftEndsAt ? `${ui("Shift ends")} ${person.currentShiftEndsAt}` : person.nextShiftStartsAt ? `${ui("Next shift")} ${person.nextShiftStartsAt}` : ui("No upcoming shift recorded")}</p></div>
            <div className="grid grid-cols-2 gap-2">
              {Boolean(person.isTherapist || person.isInstructor || person.isGolfOperations || person.isResortStaff) && <>
                {person.status === "disabled" && !person.invitationAcceptedAt && <button type="button" disabled={busy} onClick={() => changeStaff(`/api/admin/staff/${person.id}/invite`, "POST", {}, showInvite)} className="min-h-9 border border-[#1B2B21]/30 px-2 py-2 text-[10px] uppercase tracking-[0.08em] transition hover:bg-[#1B2B21] hover:text-white"><Translate>Renew invite</Translate></button>}
                {person.invitationAcceptedAt && <button type="button" disabled={busy} onClick={() => changeStaff(`/api/admin/staff/${person.id}/status`, "PATCH", { status: person.status === "active" ? "disabled" : "active" })} className="min-h-9 border border-[#1B2B21]/30 px-2 py-2 text-[10px] uppercase tracking-[0.08em] transition hover:bg-[#1B2B21] hover:text-white">{ui(person.status === "active" ? "Disable" : "Enable")}</button>}
                {Boolean(person.isInstructor && person.status === "active" && person.invitationAcceptedAt) && <button type="button" disabled={busy} onClick={() => changeStaff(`/api/admin/staff/${person.id}/academy-auto-schedule`, "PATCH", { enabled: !person.academyAutoSchedule })} className="min-h-9 border border-[#1B2B21]/30 px-2 py-2 text-[10px] uppercase tracking-[0.08em] transition hover:bg-[#1B2B21] hover:text-white xl:whitespace-nowrap">{language === "vi" ? (person.academyAutoSchedule ? "Tắt tự xếp lịch" : "Bật tự xếp lịch") : (person.academyAutoSchedule ? "Disable auto schedule" : "Enable auto schedule")}</button>}
              </>}
            </div>
          </div>)}
        </div>
        <p className="mt-5 border-t border-[#1B2B21]/10 pt-4 text-xs text-[#777B73]"><Translate>“Serving a guest” is shown only for a confirmed Spa treatment or Golf Academy lesson assigned to that employee. Other roles have no individual guest assignment in the current booking data.</Translate></p>
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Resort operations</Translate></p>
        <h2 className="mt-2 font-display text-2xl"><Translate>Resort team shifts</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Record actual working hours for resort and Golf Operations staff. Teaching schedules remain in</Translate> <Link to="/admin/academy" className="border-b border-[#A18456] text-[#1B2B21]">Golf Academy</Link>.</p>
        <form onSubmit={addGolfShift} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Employee</Translate><select required value={golfStaffId} onChange={(event) => setGolfStaffId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Choose employee")}</option>{generalEmployees.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Start</Translate><input required type="datetime-local" value={golfStartsAt} onChange={(event) => setGolfStartsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" /></label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>End</Translate><input required type="datetime-local" min={golfStartsAt} value={golfEndsAt} onChange={(event) => setGolfEndsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" /></label>
          <button type="submit" disabled={busy || !generalEmployees.length} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50"><Translate>Save shift</Translate></button>
        </form>
        {golfShiftStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load course team shifts.</Translate></p>}
        {golfShiftStatus === "ready" && !golfShifts.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No upcoming resort team shifts recorded.</Translate></p>}
        {golfShifts.map((shift) => <div key={shift.id} className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 pt-4 text-sm"><div><p className="font-medium">{shift.staffName}</p><p className="mt-1 text-xs text-[#777B73]">{shift.startsAt} – {shift.endsAt} · {shift.status}</p></div>{shift.status === "open" && <button type="button" disabled={busy} onClick={() => changeStaff(`/api/admin/staff/shifts/${shift.id}`, "PATCH", { status: "closed" }, () => { setMessage("Shift closed."); reloadGolfShifts(); })} className="border border-[#1B2B21]/30 px-4 py-2 text-[10px] uppercase tracking-widest transition hover:bg-[#1B2B21] hover:text-white"><Translate>Close shift</Translate></button>}</div>)}
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]"><Translate>Spa operations</Translate></p>
        <h2 className="mt-2 font-display text-2xl"><Translate>Therapist working hours</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter actual shifts. A treatment can be confirmed only when one active shift covers its full duration.</Translate></p>
        <form onSubmit={addShift} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Therapist</Translate>
            <select required value={therapistId} onChange={(event) => setTherapistId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Choose therapist")}</option>{staff.filter((person) => person.isTherapist && person.status === "active" && person.invitationAcceptedAt).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Start</Translate>
            <input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>End</Translate>
            <input required type="datetime-local" min={startsAt} value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm text-[#1B2B21]" />
          </label>
          <button type="submit" disabled={busy || !staff.some((person) => person.isTherapist && person.status === "active")} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50"><Translate>Save hours</Translate></button>
        </form>
        {shiftStatus === "loading" && <p className="mt-4 text-sm"><Translate>Loading working hours…</Translate></p>}
        {shiftStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load working hours.</Translate></p>}
        {shiftStatus === "ready" && !shifts.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No upcoming working hours configured.</Translate></p>}
        {shifts.map((shift) => <div key={shift.id} className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 pt-4 text-sm">
          <div><p className="font-medium">{shift.therapist}</p><p className="mt-1 text-xs text-[#777B73]">{shift.startsAt} – {shift.endsAt} · {shift.status}</p></div>
          {shift.status === "open" && <button type="button" disabled={busy} onClick={() => changeStaff(`/api/admin/staff/availability/${shift.id}`, "PATCH", { status: "closed" }, () => { setMessage("Working hours closed."); reloadShifts(); })} className="border border-[#1B2B21]/30 px-4 py-2 text-[10px] uppercase tracking-widest transition hover:bg-[#1B2B21] hover:text-white"><Translate>Close hours</Translate></button>}
        </div>)}
      </section>
    </div>
  </AdminLayout>;
}
