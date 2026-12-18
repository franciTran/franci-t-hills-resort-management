import Translate from "../components/Translate";
import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminResourceEditor from "../admin/components/AdminResourceEditor";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";
import { golfPhaseLabel } from "../utils/golfPhase";

const teeTimeFields = [{ name: "status", label: "Slot status", options: [["open", "Open"], ["closed", "Closed"]] }];

function AdminGolf() {
  const { language, ui } = useLanguage();
  const { items: golf, status, reload } = useCatalog("golf", "/api/admin/data");
  const { items: reservations, status: bookingsStatus } = useCatalog("reservations", "/api/admin/data");
  const golfBookings = reservations.filter((item) => item.type === "golf");
  const [courseId, setCourseId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [capacity, setCapacity] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveMessage, setSaveMessage] = useState("");
  const [batchFromDate, setBatchFromDate] = useState("");
  const [batchDays, setBatchDays] = useState("7");
  const [batchFirstTime, setBatchFirstTime] = useState("07:00");
  const [batchLastTime, setBatchLastTime] = useState("10:30");
  const [batchInterval, setBatchInterval] = useState("30");
  const [batchCapacity, setBatchCapacity] = useState("4");
  const [batchMessage, setBatchMessage] = useState("");
  const [batchStatus, setBatchStatus] = useState("idle");

  const createTeeTime = async (event) => {
    event.preventDefault();
    setSaveStatus("saving");
    setSaveMessage("");
    try {
      const response = await fetch("/api/admin/data/golf/tee-times", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, startsAt, capacity: Number(capacity) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save Tee Time.");
      setStartsAt("");
      setCapacity("");
      setSaveStatus("saved");
      setSaveMessage("Tee Time saved to the database.");
      reload();
    } catch (error) {
      setSaveStatus("error");
      setSaveMessage(error.message);
    }
  };

  const createTeeTimeBatch = async (event) => {
    event.preventDefault();
    setBatchStatus("saving");
    setBatchMessage("");
    try {
      const response = await fetch("/api/admin/data/golf/tee-times/batch", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, fromDate: batchFromDate, days: Number(batchDays), firstTime: batchFirstTime, lastTime: batchLastTime, intervalMinutes: Number(batchInterval), capacity: Number(batchCapacity) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not generate Tee Times.");
      setBatchStatus("saved");
      setBatchMessage(language === "vi" ? `Đã mở ${result.created} giờ phát bóng; bỏ qua ${result.skipped} giờ đã có hoặc đã qua.` : `Opened ${result.created} Tee Times; skipped ${result.skipped} existing or past slots.`);
      reload();
    } catch (error) { setBatchStatus("error"); setBatchMessage(error.message); }
  };

  return <AdminLayout title="Golf Operations" subtitle="Courses, Tee Times and golf requests from the database.">
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        {[["Golf courses", golf.courses?.length], ["Open Tee Times", golf.openTeeTimes], ["Golf requests", golfBookings.length]].map(([label, count]) =>
          <article key={label} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><p className="text-[10px] uppercase tracking-[0.18em] text-[#9A8060]">{ui(label)}</p><p className="mt-4 font-display text-3xl">{count ?? "—"}</p></article>
        )}
      </section>
      {status === "error" && <p role="alert"><Translate>Could not load Golf operations.</Translate></p>}
      {status === "loading" && <p><Translate>Loading Golf operations…</Translate></p>}
      <AdminCatalogManager resource="golf-courses" title="Courses and rates" titleVI="Sân Golf và giá" onChanged={reload} />
      <AdminCatalogManager resource="golf-addons" title="Golf add-ons" titleVI="Dịch vụ đi kèm" />
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="font-display text-2xl"><Translate>Tee Times</Translate></h2><p className="text-xs text-[#777B73]"><Translate>Only slots entered by Golf Operations are shown.</Translate></p></div>
        <form onSubmit={createTeeTime} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 lg:grid-cols-[1.2fr_1fr_0.55fr_auto] lg:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Golf course</Translate>
            <select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]">
              <option value="">{ui("Select a course")}</option>
              {golf.courses?.filter((course) => course.isActive).map((course) => <option key={course.id} value={course.id}>{language === "vi" ? course.nameVI || course.name : course.name}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Start time</Translate>
            <input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Capacity</Translate>
            <input required type="number" min="1" max="255" value={capacity} onChange={(event) => setCapacity(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <button type="submit" disabled={saveStatus === "saving" || status !== "ready"} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:cursor-not-allowed disabled:opacity-50">{ui(saveStatus === "saving" ? "Saving…" : "Add Tee Time")}</button>
        </form>
        {saveMessage && <p role={saveStatus === "error" ? "alert" : "status"} className={`mt-3 text-sm ${saveStatus === "error" ? "text-[#8A4038]" : "text-[#1B2B21]"}`}>{ui(saveMessage)}</p>}
        <details className="mt-6 border-t border-[#1B2B21]/10 pt-5">
          <summary className="cursor-pointer font-display text-xl">{language === "vi" ? "Mở lịch phát bóng nhiều ngày" : "Open Tee Times for multiple days"}</summary>
          <p className="mt-2 text-xs leading-6 text-[#777B73]">{language === "vi" ? "Chọn một sân và khung giờ phát bóng cuối cùng. Hệ thống tạo tối đa 200 giờ; giờ trùng hoặc đã qua được bỏ qua, lịch cũ được giữ nguyên." : "Choose a course and the last departure time. Up to 200 slots are created; existing and past slots are skipped without changing saved schedules."}</p>
          <form onSubmit={createTeeTimeBatch} className="mt-4 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 sm:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{ui("Golf course")}<select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Select a course")}</option>{golf.courses?.filter((course) => course.isActive).map((course) => <option key={course.id} value={course.id}>{language === "vi" ? course.nameVI || course.name : course.name}</option>)}</select></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Từ ngày" : "From date"}<input required type="date" value={batchFromDate} onChange={(event) => setBatchFromDate(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Số ngày liên tiếp" : "Consecutive days"}<input required type="number" min="1" max="14" value={batchDays} onChange={(event) => setBatchDays(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Sức chứa mỗi giờ" : "Places per slot"}<input required type="number" min="1" max="8" value={batchCapacity} onChange={(event) => setBatchCapacity(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Giờ đầu tiên" : "First Tee Time"}<input required type="time" value={batchFirstTime} onChange={(event) => setBatchFirstTime(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Giờ cuối cùng" : "Last Tee Time"}<input required type="time" value={batchLastTime} onChange={(event) => setBatchLastTime(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Cách nhau (phút)" : "Interval (minutes)"}<input required type="number" min="10" max="120" value={batchInterval} onChange={(event) => setBatchInterval(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" /></label>
            <button type="submit" disabled={batchStatus === "saving" || status !== "ready"} className="min-h-11 self-end bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-white disabled:opacity-50">{language === "vi" ? "Mở lịch" : "Open schedule"}</button>
          </form>
          {batchMessage && <p role={batchStatus === "error" ? "alert" : "status"} className={`mt-3 text-sm ${batchStatus === "error" ? "text-[#8A4038]" : "text-[#1B2B21]"}`}>{batchMessage}</p>}
        </details>
        {status === "ready" && !golf.teeTimes?.length && <p className="mt-4 text-sm text-[#777B73]">Chưa cấu hình Tee Time. Lịch và giá cần được Golf Operations xác nhận trước khi mở đặt sân.</p>}
        {golf.teeTimes?.map((slot) => <div key={slot.id} className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 py-3 text-sm">
          <div><p className="font-medium">{ui(slot.course)}</p><time className="text-xs text-[#777B73]">{new Date(slot.startsAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US")} · {slot.capacity} {ui("players")}</time></div>
          <AdminResourceEditor key={`${slot.id}-${slot.status}`} path={`/api/admin/data/golf/tee-times/${slot.id}`} fields={teeTimeFields} values={{ status: slot.status }} onSaved={reload} />
        </div>)}
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <h2 className="font-display text-2xl"><Translate>Golf requests</Translate></h2>
        {bookingsStatus === "error" && <p role="alert" className="mt-4"><Translate>Could not load requests.</Translate></p>}
        {bookingsStatus === "ready" && !golfBookings.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No golf requests yet.</Translate></p>}
        {golfBookings.map((booking) => <div key={booking.id} className="mt-3 grid gap-2 border-t border-[#1B2B21]/10 py-3 text-sm sm:grid-cols-4"><span>#{booking.id} · {booking.guest}</span><span>{ui(booking.service)}</span><span>{new Date(booking.bookedFor).toLocaleDateString(language === "vi" ? "vi-VN" : "en-US")}</span><span className="capitalize">{golfPhaseLabel(booking.golfPhase || booking.status, language === "vi")}</span></div>)}
      </section>
    </div>
  </AdminLayout>;
}

export default AdminGolf;
