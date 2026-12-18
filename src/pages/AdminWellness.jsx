import Translate from "../components/Translate";
import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminDataTable from "../admin/components/AdminDataTable";
import AdminResourceEditor from "../admin/components/AdminResourceEditor";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const roomFields = [{ name: "isActive", label: "Room status", options: [["true", "Active"], ["false", "Inactive"]], parse: (value) => value === "true" }];

export default function AdminWellness() {
  const { language, ui } = useLanguage();
  const vi = language === "vi";
  const { items: rooms, status: roomsStatus, reload } = useCatalog("wellness/rooms", "/api/admin/data");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveMessage, setSaveMessage] = useState("");

  const createRoom = async (event) => {
    event.preventDefault();
    setSaveStatus("saving");
    setSaveMessage("");
    try {
      const response = await fetch("/api/admin/data/wellness/rooms", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, serviceCategory }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save treatment room.");
      setCode("");
      setName("");
      setServiceCategory("");
      setSaveStatus("saved");
      setSaveMessage("Treatment room saved to the database.");
      reload();
    } catch (error) {
      setSaveStatus("error");
      setSaveMessage(error.message);
    }
  };

  return <AdminLayout title="Wellness & Spa" subtitle="Treatment catalog and appointment requests from the database.">
    <div className="space-y-6">
      <AdminCatalogManager resource="wellness-services" title="Treatments and rates" titleVI="Liệu trình và giá" />
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <h2 className="font-display text-2xl"><Translate>Treatment rooms</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter verified Spa rooms. A room alone does not confirm a treatment request; therapist availability is also required.</Translate></p>
        <form onSubmit={createRoom} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 md:grid-cols-[0.8fr_1.2fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Room code</Translate>
            <input required maxLength="40" value={code} onChange={(event) => setCode(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Room name</Translate>
            <input required maxLength="150" value={name} onChange={(event) => setName(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{vi ? "Nhóm dịch vụ" : "Service category"}
            <select value={serviceCategory} onChange={(event) => setServiceCategory(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]">
              <option value="">{vi ? "Dùng chung" : "All services"}</option>
              <option value="Movement">{vi ? "Chuyển động / Yoga" : "Movement / Yoga"}</option>
              <option value="Massage">Massage</option>
              <option value="Facial">{vi ? "Chăm sóc da mặt" : "Facial"}</option>
              <option value="Ritual">{vi ? "Nghi thức thư giãn" : "Ritual"}</option>
            </select>
          </label>
          <button type="submit" disabled={saveStatus === "saving"} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50">{ui(saveStatus === "saving" ? "Saving…" : "Add room")}</button>
        </form>
        {saveMessage && <p role={saveStatus === "error" ? "alert" : "status"} className={`mt-3 text-sm ${saveStatus === "error" ? "text-[#8A4038]" : "text-[#1B2B21]"}`}>{ui(saveMessage)}</p>}
        {roomsStatus === "loading" && <p className="mt-4 text-sm"><Translate>Loading treatment rooms…</Translate></p>}
        {roomsStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load treatment rooms.</Translate></p>}
        {roomsStatus === "ready" && !rooms.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No treatment rooms have been configured yet.</Translate></p>}
        {rooms.map((room) => <div key={room.id} className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 py-3 text-sm">
          <div><p className="font-medium">{room.name}</p><p className="text-xs text-[#777B73]">{room.code}</p></div>
          <AdminResourceEditor key={`${room.id}-${room.isActive}`} path={`/api/admin/data/wellness/rooms/${room.id}`} fields={roomFields} values={{ isActive: String(Boolean(room.isActive)) }} onSaved={reload} />
        </div>)}
      </section>
      <AdminDataTable resource="wellness" title="Appointment requests" columns={[["Guest","guest"],["Treatment","service"],["Preferred time","scheduledAt"],["Status","status"]]} />
    </div>
  </AdminLayout>;
}
