import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import formatCurrency from "../utils/formatCurrency";

function roomState(room, vi) {
  if (room.inHouse) return vi ? "Đang có khách lưu trú" : "Guest checked in";
  if (room.reservedToday) return vi ? "Đã được đặt hôm nay" : "Reserved today";
  if (room.blockedToday || room.status !== "active") return vi ? "Tạm ngừng phục vụ" : "Unavailable";
  if (room.housekeepingStatus !== "ready") return vi ? "Đang chuẩn bị phòng" : "Being prepared";
  return vi ? "Sẵn sàng hôm nay" : "Available today";
}

export default function CustomerRoomInventory({ category, isVI }) {
  const [rooms, setRooms] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/customer/hotel/rooms/${encodeURIComponent(category.code)}`, { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Room inventory unavailable"); return response.json(); })
      .then((items) => { setRooms(items); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [category.code]);

  return <section className="overflow-hidden border border-[#1B2B21]/10 bg-[#FBFAF6]" aria-labelledby="selected-category-title">
    <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="relative min-h-56 overflow-hidden bg-[#E9E5DA] lg:min-h-80">
        <img src={category.image} alt={isVI ? category.nameVI || category.name : category.name} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14271B]/65 via-transparent to-transparent" />
        <p className="absolute bottom-6 left-6 text-[10px] uppercase tracking-[0.2em] text-white">FRANCI.T HILLS · {category.type}</p>
      </div>
      <div className="flex flex-col justify-between p-6 md:p-9">
        <div>
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{isVI ? "Hạng phòng đã chọn" : "Selected room category"}</p>
          <h2 id="selected-category-title" className="mt-3 font-display text-3xl text-[#1B2B21] md:text-4xl">{isVI ? category.nameVI || category.name : category.name}</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#62675F]">{isVI ? category.descriptionVI || category.description : category.description}</p>
          <p className="mt-5 text-xs text-[#777B73]">{category.guests} {isVI ? "khách" : "guests"} · {category.size} m² · {category.area}</p>
        </div>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-[#1B2B21]/10 pt-5">
          <p className="font-display text-xl text-[#1B2B21]">{formatCurrency(category.rateAmount, category.rateCurrency) || "—"} <span className="font-sans text-xs text-[#777B73]">/ {isVI ? "đêm" : "night"}</span></p>
          <Link to="/reserve" state={{ experience: "stay", roomType: category.name }} className="bg-[#1B2B21] px-5 py-3 text-[10px] uppercase tracking-[0.15em] text-white transition hover:bg-[#304735]">{isVI ? "Yêu cầu đặt hạng phòng" : "Request this category"}</Link>
        </div>
      </div>
    </div>
    <div className="border-t border-[#1B2B21]/10 px-6 py-7 md:px-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{isVI ? "Danh sách phòng" : "Room inventory"}</p><h3 className="mt-2 font-display text-2xl text-[#1B2B21]">{isVI ? `Các phòng thuộc ${category.nameVI || category.name}` : `Rooms in ${category.name}`}</h3></div>
        <span className="text-xs text-[#777B73]">{status === "ready" ? `${rooms.length} ${isVI ? "phòng" : "rooms"}` : "—"}</span>
      </div>
      {status === "loading" && <p role="status" className="mt-5 text-sm text-[#777B73]">{isVI ? "Đang tải danh sách phòng…" : "Loading rooms…"}</p>}
      {status === "error" && <p role="alert" className="mt-5 text-sm text-[#8A4038]">{isVI ? "Không tải được danh sách phòng." : "Could not load rooms."}</p>}
      {status === "ready" && !rooms.length && <p className="mt-5 text-sm text-[#777B73]">{isVI ? "Hạng này chưa được cấu hình phòng." : "No rooms are configured for this category."}</p>}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rooms.map((room) => {
        const available = room.status === "active" && room.housekeepingStatus === "ready" && !room.inHouse && !room.reservedToday && !room.blockedToday;
        return <Link key={room.id} to="/reserve" state={{ experience: "stay", roomType: category.name, preferredRoomCode: room.code }} className="block border border-[#1B2B21]/10 bg-white p-5 transition hover:border-[#A18456] hover:shadow-sm">
          <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{isVI ? "Mã phòng" : "Room code"}</p><h4 className="mt-2 font-display text-2xl text-[#1B2B21]">{room.code}</h4></div><span className={`h-2 w-2 rounded-full ${available ? "bg-[#67836A]" : "bg-[#C0A46D]"}`} aria-hidden="true" /></div>
          <p className="mt-5 border-t border-[#1B2B21]/10 pt-3 text-xs text-[#62675F]">{roomState(room, isVI)}</p>
          <span className="mt-4 inline-block border-b border-[#1B2B21] pb-1 text-[10px] uppercase tracking-[0.12em] text-[#1B2B21]">{isVI ? "Yêu cầu phòng này" : "Request this room"}</span>
        </Link>;
      })}</div>
      <p className="mt-5 text-[11px] leading-5 text-[#777B73]">{isVI ? "Trạng thái trên chỉ phản ánh hôm nay. Chọn ngày ở bước tiếp theo để kiểm tra phòng mong muốn; yêu cầu chỉ được giữ chỗ sau khi khu nghỉ dưỡng xác nhận." : "Statuses reflect today only. Check your dates in the next step; the room is held only after the resort confirms your request."}</p>
    </div>
  </section>;
}
