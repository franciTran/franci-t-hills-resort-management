import Translate from "../components/Translate";
import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminResourceEditor from "../admin/components/AdminResourceEditor";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const roomFields = [
  { name: "status", label: "Room status", options: [["active", "Active"], ["maintenance", "Maintenance"], ["inactive", "Inactive"]] },
  { name: "housekeepingStatus", label: "Housekeeping", options: [["ready", "Ready"], ["cleaning", "Cleaning"], ["inspection", "Inspection"]] },
];

function AdminHotel() {
  const { language, ui } = useLanguage();
  const { items: rooms, status, reload } = useCatalog("rooms", "/api/admin/data");
  const { items: roomTypes, status: typesStatus, reload: reloadTypes } = useCatalog("rooms");
  const [selectedTypeId, setSelectedTypeId] = useState(null);
  const [number, setNumber] = useState("");
  const [roomStatus, setRoomStatus] = useState("");
  const [housekeepingStatus, setHousekeepingStatus] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveMessage, setSaveMessage] = useState("");

  const createRoom = async (event) => {
    event.preventDefault();
    setSaveStatus("saving");
    setSaveMessage("");
    try {
      const response = await fetch("/api/admin/data/rooms", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomTypeId: selectedTypeId, number, status: roomStatus, housekeepingStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save room.");
      setNumber("");
      setSaveStatus("saved");
      setSaveMessage("Physical room saved to the database.");
      reload();
    } catch (error) {
      setSaveStatus("error");
      setSaveMessage(error.message);
    }
  };
  const counts = [
    ["Room types", roomTypes.length], ["Physical rooms", rooms.length],
    ["Active rooms", rooms.filter((room) => room.status === "active").length],
    ["Available today", rooms.filter((room) => room.status === "active" && room.housekeepingStatus === "ready" && !room.occupiedToday && !room.inHouse && !room.blockedToday).length],
  ];
  const selectedType = roomTypes.find((type) => type.id === selectedTypeId);
  const selectedRooms = rooms.filter((room) => room.roomTypeId === selectedTypeId);
  const availableToday = (room) => room.status === "active" && room.housekeepingStatus === "ready"
    && !room.occupiedToday && !room.inHouse && !room.blockedToday;

  return <AdminLayout title="Hotel Management" subtitle="Accommodation inventory and room readiness from the database.">
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{counts.map(([label, count], index) =>
        <article key={label} className={`rounded-[18px] border border-[#1B2B21]/10 p-5 ${index === 1 ? "bg-[#1B2B21] text-[#F3F0E8]" : "bg-[#FBFAF6]"}`}><p className="text-[9px] uppercase tracking-widest opacity-70">{ui(label)}</p><p className="mt-4 font-display text-3xl">{status === "ready" && typesStatus === "ready" ? count : "—"}</p></article>)}</section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">FRANCI.T HILLS · HOTEL</p><h2 className="mt-2 font-display text-2xl">{language === "vi" ? "Hạng phòng & danh sách phòng" : "Room categories & inventory"}</h2></div>
          <p className="text-xs text-[#777B73]">{language === "vi" ? "Chọn một hạng để quản lý từng phòng bên trong." : "Select a category to manage its rooms."}</p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {roomTypes.map((type) => {
            const categoryRooms = rooms.filter((room) => room.roomTypeId === type.id);
            const selected = selectedTypeId === type.id;
            return <button key={type.id} type="button" aria-expanded={selected} onClick={() => setSelectedTypeId(selected ? null : type.id)}
              className={`group flex min-w-0 items-center gap-4 rounded-xl border p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#A18456] hover:shadow-md ${selected ? "border-[#A18456] bg-[#1B2B21] text-[#FBFAF6]" : "border-[#1B2B21]/10 bg-white/60 text-[#1B2B21] backdrop-blur-sm"}`}>
              {type.image && <img src={type.image} alt="" className="h-20 w-24 shrink-0 object-cover" />}
              <span className="min-w-0 flex-1"><span className={`block text-[9px] uppercase tracking-[0.18em] ${selected ? "text-[#D2BD93]" : "text-[#9A8060]"}`}>{type.type || (language === "vi" ? "Hạng phòng" : "Room category")}</span>
                <span className="mt-1 block font-display text-lg leading-tight">{language === "vi" ? type.nameVI || type.name : type.name}</span>
                <span className={`mt-2 block text-[11px] ${selected ? "text-[#E4E1D9]" : "text-[#777B73]"}`}>{categoryRooms.length} {language === "vi" ? "phòng" : "rooms"} · {categoryRooms.filter(availableToday).length} {language === "vi" ? "sẵn sàng hôm nay" : "available today"}</span>
              </span><span className={`material-symbols-outlined text-xl transition-transform ${selected ? "rotate-180" : "group-hover:translate-x-0.5"}`}>{selected ? "expand_less" : "chevron_right"}</span>
            </button>;
          })}
        </div>
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <h2 className="font-display text-2xl">{selectedType ? (language === "vi" ? selectedType.nameVI || selectedType.name : selectedType.name) : (language === "vi" ? "Các phòng trong hạng" : "Rooms within a category")}</h2>
        {!selectedType ? <p className="mt-3 text-sm text-[#777B73]">{language === "vi" ? "Chọn một hạng phòng phía trên để xem các phòng thuộc hạng đó." : "Choose a room category above to see its individual rooms."}</p> : <>
        <p className="mt-2 text-xs text-[#777B73]">{selectedRooms.length} {language === "vi" ? "phòng trong hạng này. Mã phòng là mã quản lý nội bộ, không phải số trên cửa phòng." : "rooms in this category. Room codes are internal inventory identifiers, not door numbers."}</p>
        <form onSubmit={createRoom} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]">{language === "vi" ? "Mã phòng nội bộ" : "Internal room code"}
            <input required maxLength="40" value={number} onChange={(event) => setNumber(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Room status</Translate>
            <select required value={roomStatus} onChange={(event) => setRoomStatus(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Select status")}</option><option value="active">{ui("Active")}</option><option value="maintenance">{ui("Maintenance")}</option><option value="inactive">{ui("Inactive")}</option></select>
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Housekeeping</Translate>
            <select required value={housekeepingStatus} onChange={(event) => setHousekeepingStatus(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Select state")}</option><option value="ready">{ui("Ready")}</option><option value="cleaning">{ui("Cleaning")}</option><option value="inspection">{ui("Inspection")}</option></select>
          </label>
          <button type="submit" disabled={saveStatus === "saving" || typesStatus !== "ready"} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:cursor-not-allowed disabled:opacity-50">{ui(saveStatus === "saving" ? "Saving…" : "Add room")}</button>
        </form>
        {saveMessage && <p role={saveStatus === "error" ? "alert" : "status"} className={`mt-3 text-sm ${saveStatus === "error" ? "text-[#8A4038]" : "text-[#1B2B21]"}`}>{ui(saveMessage)}</p>}
        {status === "loading" && <p className="mt-4 text-sm"><Translate>Loading rooms…</Translate></p>}
        {status === "error" && <p role="alert" className="mt-4"><Translate>Could not load rooms.</Translate></p>}
        {status === "ready" && !selectedRooms.length && <p className="mt-4 text-sm text-[#777B73]">{language === "vi" ? "Chưa có phòng trong hạng này." : "No rooms in this category yet."}</p>}
        {selectedRooms.map((room) => <div key={room.id} className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 py-3 text-sm">
          <div><p className="font-medium">{room.number}</p><p className="text-xs text-[#777B73]">{room.type} · {room.status === "active" ? (room.inHouse ? (language === "vi" ? "Khách đang lưu trú" : "Guest checked in") : room.occupiedToday ? (language === "vi" ? "Đã đặt hôm nay" : "Reserved today") : room.blockedToday ? (language === "vi" ? "Đang chặn hôm nay" : "Blocked today") : room.housekeepingStatus === "ready" ? (language === "vi" ? "Sẵn sàng hôm nay" : "Available today") : (language === "vi" ? "Chưa sẵn sàng" : "Not ready")) : ui(room.status)}</p></div>
          <AdminResourceEditor key={`${room.id}-${room.status}-${room.housekeepingStatus}`} path={`/api/admin/data/rooms/${room.id}`} fields={roomFields} values={{ status: room.status, housekeepingStatus: room.housekeepingStatus }} onSaved={reload} />
        </div>)}
        </>}
      </section>
      <AdminCatalogManager resource="room-types" title="Room categories and rates" titleVI="Hạng phòng và giá" onChanged={reloadTypes} />
    </div>
  </AdminLayout>;
}

export default AdminHotel;
