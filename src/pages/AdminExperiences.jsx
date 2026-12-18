import { useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

export default function AdminExperiences() {
  const { language, ui } = useLanguage();
  const vi = language === "vi";
  const { items: requests, status } = useCatalog("list/leisure", "/api/admin/data");
  const { items: slots, reload: reloadSlots } = useCatalog("slots", "/api/admin/sailing");
  const [voyageDate, setVoyageDate] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }));
  const { items: voyages, status: voyageStatus } = useCatalog(`voyages?date=${voyageDate}`, "/api/admin/sailing");
  const [slotDraft, setSlotDraft] = useState({ startsOn: "", endsOn: "", departsAt: "", returnsAt: "", capacity: "" });
  const [slotMessage, setSlotMessage] = useState("");
  const [savingSlot, setSavingSlot] = useState(false);
  const [now] = useState(() => Date.now());
  const overdue = (request) => request.status === "confirmed" && new Date(request.endsAt || request.scheduledAt).getTime() < now;
  const addSlot = async (event) => {
    event.preventDefault(); setSavingSlot(true); setSlotMessage("");
    try {
      const response = await fetch("/api/admin/sailing/slots", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(slotDraft) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save sailing schedule.");
      setSlotDraft({ startsOn: "", endsOn: "", departsAt: "", returnsAt: "", capacity: "" });
      setSlotMessage(vi ? "Đã thêm chuyến chạy cố định." : "Daily sailing added."); reloadSlots();
    } catch (error) { setSlotMessage(error.message); }
    finally { setSavingSlot(false); }
  };

  return <AdminLayout title="Leisure Experiences" subtitle="Manage the published experiences and review guest requests.">
    <div className="space-y-6">
      <AdminCatalogManager resource="leisure-experiences" title="Experiences and prices" titleVI="Trải nghiệm và giá" />
      <section className="rounded-2xl border border-[#1B2B21]/10 bg-[#FBFAF6]/75 p-5 shadow-sm backdrop-blur-sm">
        <h2 className="font-display text-2xl">{vi ? "Lịch tàu cố định" : "Daily sailing schedule"}</h2>
        <p className="mt-1 text-xs text-[#6B7068]">{vi ? "Mỗi ngày chỉ có một chuyến trong khoảng ngày đã chọn. Tàu rời bến và cập bến đúng giờ; chỗ được giữ khi khách gửi yêu cầu và nhiều nhóm có thể đi cùng chuyến." : "Only one trip runs each day within its date range. The boat leaves and returns on time; seats are held when requested and groups may share the trip."}</p>
        <p className="mt-2 text-xs text-[#806637]">{vi ? "Chỉ mở đặt chỗ khi danh mục Du thuyền có giá theo người. Xác nhận sức chứa của tàu trước khi công bố lịch." : "Bookings open only when the sailing catalog has a per-person fare. Verify the vessel's capacity before publishing trips."}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{slots.map((slot) => <div key={slot.id} className="rounded-xl border border-[#1B2B21]/10 bg-white/50 p-3 text-xs"><strong>{slot.departsAt} – {slot.returnsAt}</strong><p className="mt-1 text-[#6B7068]">{slot.startsOn} → {slot.endsOn}</p><p>{slot.capacity} {vi ? "chỗ" : "seats"}</p></div>)}</div>
        <form onSubmit={addSlot} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[["startsOn", vi ? "Từ ngày" : "From", "date"], ["endsOn", vi ? "Đến ngày" : "Until", "date"], ["departsAt", vi ? "Rời bến" : "Departure", "time"], ["returnsAt", vi ? "Cập bến" : "Return", "time"], ["capacity", vi ? "Số chỗ" : "Seats", "number"]].map(([key, label, type]) => <label key={key} className="text-xs">{label}<input required type={type} min={type === "number" ? 1 : undefined} max={type === "number" ? 500 : undefined} value={slotDraft[key]} onChange={(event) => setSlotDraft((draft) => ({ ...draft, [key]: event.target.value }))} className="mt-1 block w-full rounded-lg border border-[#1B2B21]/15 bg-white/70 px-3 py-2" /></label>)}
          <button disabled={savingSlot} className="rounded-xl bg-[#1B2B21] px-4 py-2 text-xs text-white disabled:opacity-50 lg:col-span-5 lg:justify-self-start">{vi ? "Thêm chuyến hằng ngày" : "Add daily sailing"}</button>
        </form>
        {slotMessage && <p role="status" className="mt-3 text-xs">{slotMessage}</p>}
        <div className="mt-6 border-t border-[#1B2B21]/10 pt-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h3 className="font-display text-xl">{vi ? "Chuyến theo ngày" : "Voyages by date"}</h3><p className="mt-1 text-xs text-[#6B7068]">{vi ? "Trạng thái theo giờ chạy công bố, không phải xác nhận tàu đã vận hành thực tế." : "Phase follows the published timetable, not a verified operating log."}</p></div>
            <label className="text-xs">{vi ? "Ngày xem" : "Date"}<input type="date" value={voyageDate} onChange={(event) => setVoyageDate(event.target.value)} className="ml-2 rounded-lg border border-[#1B2B21]/15 bg-white/70 px-3 py-2" /></label>
          </div>
          {voyageStatus === "ready" && voyages.length === 0 && <p className="mt-4 text-xs text-[#6B7068]">{vi ? "Chưa có chuyến được cấu hình cho ngày này." : "No trips are configured for this date."}</p>}
          {voyageStatus === "error" && <p role="alert" className="mt-4 text-xs text-[#8A4038]">{vi ? "Không tải được chuyến theo ngày." : "Could not load voyages."}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{voyages.map((voyage) => <article key={voyage.id} className="rounded-xl border border-[#1B2B21]/10 bg-white/50 p-4 text-xs">
            <div className="flex items-start justify-between gap-3"><strong>{voyage.departsAt} – {voyage.returnsAt}</strong><span className="text-[#806637]">{voyage.phase === "returned" ? (vi ? "Theo lịch: đã cập bến" : "Scheduled return passed") : voyage.phase === "underway" ? (vi ? "Theo lịch: đang chạy" : "Scheduled underway") : (vi ? "Chưa khởi hành" : "Scheduled")}</span></div>
            <p className="mt-2 text-[#6B7068]">{vi ? "Đã giữ chỗ" : "Seats held"}: {voyage.reserved}/{voyage.capacity} · {vi ? "Đã xác nhận" : "Confirmed"}: {voyage.confirmed}</p>
          </article>)}</div>
        </div>
      </section>
      <section className="rounded-2xl border border-[#1B2B21]/10 bg-[#FBFAF6]/75 p-5 shadow-sm backdrop-blur-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">{vi ? "Yêu cầu trải nghiệm" : "Experience requests"}</h2>
            <p className="mt-1 text-xs text-[#6B7068]">{vi ? "Xác nhận và xem chi tiết trong mục Đặt chỗ. Lịch đã qua giờ cần xác minh thực tế với đơn vị phục vụ; hệ thống không tự coi khách đã tham gia." : "Confirm and inspect details in Reservations. Past bookings need verification with the provider; elapsed time alone does not prove attendance."}</p>
          </div>
          <Link to="/admin/reservations?type=leisure" className="rounded-xl border border-[#1B2B21]/20 bg-white/55 px-4 py-2.5 text-xs font-medium transition hover:bg-white">{vi ? "Mở quản lý đặt chỗ" : "Open reservations"}</Link>
        </div>
        {status === "loading" && <p className="mt-5 text-sm">{vi ? "Đang tải yêu cầu…" : "Loading requests…"}</p>}
        {status === "error" && <p role="alert" className="mt-5 text-sm text-[#8A4038]">{vi ? "Không tải được yêu cầu trải nghiệm." : "Could not load experience requests."}</p>}
        {status === "ready" && requests.length === 0 && <p className="mt-5 text-sm text-[#6B7068]">{vi ? "Chưa có yêu cầu." : "No requests yet."}</p>}
        {requests.length > 0 && <div className="mt-5 overflow-x-auto rounded-xl border border-[#1B2B21]/10">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-[#EAE7DE]/70 text-[10px] uppercase tracking-wider text-[#806637]"><tr><th className="px-4 py-3">ID</th><th className="px-4 py-3">{vi ? "Khách" : "Guest"}</th><th className="px-4 py-3">{vi ? "Trải nghiệm" : "Experience"}</th><th className="px-4 py-3">{vi ? "Giờ mong muốn" : "Preferred time"}</th><th className="px-4 py-3">{vi ? "Trạng thái" : "Status"}</th><th className="px-4 py-3"></th></tr></thead>
            <tbody className="divide-y divide-[#1B2B21]/10">{requests.map((request) => <tr key={request.id} className="hover:bg-white/40">
              <td className="px-4 py-3">#{request.id}</td><td className="px-4 py-3">{request.guest}</td><td className="px-4 py-3 font-medium">{ui(request.experience)}</td>
              <td className="px-4 py-3">{new Date(request.scheduledAt).toLocaleString(vi ? "vi-VN" : "en-US")}</td>
              <td className="px-4 py-3"><span className={overdue(request) ? "text-[#8A5A28]" : "text-[#1B2B21]"}>{ui(request.status)}{overdue(request) && (vi ? " · Đã qua giờ, cần xác minh" : " · Past time, verify attendance")}{request.experienceCode === "sunset-sailing" && !request.sailingSlotId && (vi ? " · Lịch cũ, chưa gắn chuyến" : " · Legacy booking, no sailing slot")}</span></td>
              <td className="px-4 py-3 text-right"><Link to={`/admin/reservations?type=leisure&query=${request.id}`} className="inline-flex rounded-lg border border-[#1B2B21]/20 bg-white/55 px-3 py-2 transition hover:bg-white">{vi ? "Xem chi tiết" : "View details"}</Link></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </div>
  </AdminLayout>;
}
