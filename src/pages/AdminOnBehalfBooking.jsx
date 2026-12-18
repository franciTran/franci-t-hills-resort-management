import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const field = "w-full border border-[#1B2B21]/15 bg-white px-3 py-2.5 text-sm text-[#1B2B21] outline-none focus:border-[#A18456]";
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

async function getJson(url, options) {
  const response = await fetch(url, { credentials: "same-origin", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Không tải được dữ liệu.");
  return data;
}

export default function AdminOnBehalfBooking({ onCreated }) {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.has("customerId"));
  const [query, setQuery] = useState(params.get("customerId") || "");
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState(params.get("customerId") || "");
  const [roomTypes, setRoomTypes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [addons, setAddons] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [type, setType] = useState("stay");
  const [form, setForm] = useState({ arrival: "", departure: "", roomTypeCode: "", preferredRoomCode: "", roomCount: "1", guests: "2", courseId: "", date: "", time: "", players: "2", notes: "", inventoryId: "", inventoryQuantity: "1" });
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [teeTimes, setTeeTimes] = useState([]);
  const [availabilityError, setAvailabilityError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [customerConsent, setCustomerConsent] = useState(false);
  const conversationId = params.get("conversationId");
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([getJson("/api/catalog/rooms"), getJson("/api/golf/courses"), getJson("/api/golf/addons"), getJson("/api/catalog/inventory-addons?category=Golf")])
      .then(([rooms, golf, golfAddons, supplies]) => { if (active) { setRoomTypes(rooms); setCourses(golf); setAddons(golfAddons); setInventory(supplies); } })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getJson(`/api/admin/data/reservations/on-behalf/customers?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(setCustomers).catch((error) => { if (error.name !== "AbortError") setMessage(error.message); });
    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, query]);

  useEffect(() => {
    setAvailableRooms([]);
    setTeeTimes([]);
    setAvailabilityError("");
    if (!open) return;
    const controller = new AbortController();
    if (type === "stay" && form.roomTypeCode && form.arrival && form.departure && form.departure > form.arrival) {
      getJson(`/api/catalog/stay/availability?roomTypeCode=${encodeURIComponent(form.roomTypeCode)}&arrival=${form.arrival}&departure=${form.departure}`, { signal: controller.signal })
        .then((data) => setAvailableRooms(data.rooms || [])).catch((error) => { if (error.name !== "AbortError") setAvailabilityError(error.message); });
    }
    if (type === "golf" && form.courseId && form.date) {
      getJson(`/api/golf/tee-times?courseId=${encodeURIComponent(form.courseId)}&date=${form.date}&players=${form.players}`, { signal: controller.signal })
        .then(setTeeTimes).catch((error) => { if (error.name !== "AbortError") setAvailabilityError(error.message); });
    }
    return () => controller.abort();
  }, [open, type, form.roomTypeCode, form.arrival, form.departure, form.courseId, form.date, form.players]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const base = { type, customerId: Number(customerId), customerConsent, notes: form.notes.trim(), ...(conversationId ? { conversationId: Number(conversationId) } : {}) };
      const details = type === "stay"
        ? { arrival: form.arrival, departure: form.departure, roomTypeCode: form.roomTypeCode, roomCount: Number(form.roomCount), guests: Number(form.guests), ...(form.preferredRoomCode ? { preferredRoomCode: form.preferredRoomCode } : {}) }
        : { courseId: form.courseId, date: form.date, time: form.time, players: Number(form.players), addOnIds: selectedAddons, ...(form.inventoryId ? { inventoryItems: [{ itemId: Number(form.inventoryId), quantity: Number(form.inventoryQuantity) }] } : {}) };
      const result = await getJson("/api/admin/data/reservations/on-behalf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, ...details }) });
      setMessage(`Đã tạo yêu cầu ${type === "stay" ? "lưu trú" : "Golf"} #${result.id} cho khách. Yêu cầu đang chờ xác nhận; chưa ghi thanh toán.`);
      onCreated({ type, id: result.id });
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
    <div className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">DỊCH VỤ KHÁCH HÀNG</p><h2 className="mt-1 font-display text-xl">Tạo đặt chỗ cho khách</h2><p className="mt-1 text-xs text-[#777B73]">Nhân viên nhập yêu cầu thay khách đã đồng ý. Sau đó xác nhận chỗ và xử lý thanh toán theo quy trình.</p></div><button type="button" onClick={() => setOpen((value) => !value)} className="border border-[#1B2B21]/30 px-4 py-2 text-[11px] uppercase tracking-widest hover:bg-[#1B2B21] hover:text-white">{open ? "Thu gọn" : "Tạo yêu cầu"}</button></div>
    {open && <form onSubmit={submit} className="grid gap-4 border-t border-[#1B2B21]/10 p-5 md:grid-cols-2">
      <label className="text-xs">Tìm khách theo tên hoặc email<input className={field + " mt-1"} value={query} onChange={(event) => { setQuery(event.target.value); setCustomerId(""); }} placeholder="Nhập tên, email hoặc mã khách" /></label>
      <label className="text-xs">Tài khoản khách<select className={field + " mt-1"} required value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Chọn khách</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email}</option>)}</select></label>
      <label className="text-xs">Dịch vụ<select className={field + " mt-1"} value={type} onChange={(event) => setType(event.target.value)}><option value="stay">Lưu trú</option><option value="golf">Golf</option></select></label>
      <div className="self-end text-xs text-[#806637]">{conversationId ? `Tạo từ hội thoại Fini #${conversationId}` : "Nguồn: nhân viên tạo hộ"}</div>
      {type === "stay" ? <>
        <label className="text-xs">Ngày đến<input type="date" min={today()} required className={field + " mt-1"} value={form.arrival} onChange={(event) => update("arrival", event.target.value)} /></label>
        <label className="text-xs">Ngày đi<input type="date" min={form.arrival || today()} required className={field + " mt-1"} value={form.departure} onChange={(event) => update("departure", event.target.value)} /></label>
        <label className="text-xs">Hạng phòng<select required className={field + " mt-1"} value={form.roomTypeCode} onChange={(event) => { update("roomTypeCode", event.target.value); update("preferredRoomCode", ""); }}><option value="">Chọn hạng phòng</option>{roomTypes.map((room) => <option key={room.code} value={room.code}>{room.nameVI || room.name}</option>)}</select></label>
        <label className="text-xs">Phòng mong muốn<select className={field + " mt-1"} value={form.preferredRoomCode} onChange={(event) => update("preferredRoomCode", event.target.value)} disabled={Number(form.roomCount) !== 1}><option value="">Bất kỳ phòng còn trống</option>{availableRooms.map((room) => <option key={room.id} value={room.code}>{room.code}</option>)}</select></label>
        <label className="text-xs">Số phòng<input type="number" min="1" max="6" required className={field + " mt-1"} value={form.roomCount} onChange={(event) => { update("roomCount", event.target.value); update("preferredRoomCode", ""); }} /></label>
        <label className="text-xs">Số khách<input type="number" min="1" required className={field + " mt-1"} value={form.guests} onChange={(event) => update("guests", event.target.value)} /></label>
        {form.roomTypeCode && form.arrival && form.departure && <p className="text-xs text-[#596258] md:col-span-2">Phòng còn trống trong khoảng ngày: {availableRooms.length}. Hệ thống sẽ kiểm tra lại khi lưu và xác nhận.</p>}
      </> : <>
        <label className="text-xs">Sân Golf<select required className={field + " mt-1"} value={form.courseId} onChange={(event) => { update("courseId", event.target.value); update("time", ""); }}><option value="">Chọn sân</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name_vi || course.name}</option>)}</select></label>
        <label className="text-xs">Ngày chơi<input type="date" min={today()} required className={field + " mt-1"} value={form.date} onChange={(event) => { update("date", event.target.value); update("time", ""); }} /></label>
        <label className="text-xs">Số người chơi<input type="number" min="1" max="8" required className={field + " mt-1"} value={form.players} onChange={(event) => { update("players", event.target.value); update("time", ""); }} /></label>
        <label className="text-xs">Giờ phát bóng<select required className={field + " mt-1"} value={form.time} onChange={(event) => update("time", event.target.value)}><option value="">Chọn Tee Time còn chỗ</option>{teeTimes.map((slot) => <option key={slot.id} value={slot.time}>{slot.time} · còn {slot.remaining} chỗ</option>)}</select></label>
        <fieldset className="md:col-span-2"><legend className="text-xs">Dịch vụ Golf đi kèm</legend><div className="mt-2 flex flex-wrap gap-3">{addons.map((addon) => <label key={addon.id} className="flex items-center gap-2 border border-[#1B2B21]/15 px-3 py-2 text-xs"><input type="checkbox" checked={selectedAddons.includes(addon.id)} onChange={(event) => setSelectedAddons((current) => event.target.checked ? [...current, addon.id] : current.filter((id) => id !== addon.id))} />{addon.nameVI || addon.name}</label>)}</div></fieldset>
        <label className="text-xs">Vật phẩm từ kho (tùy chọn)<select className={field + " mt-1"} value={form.inventoryId} onChange={(event) => update("inventoryId", event.target.value)}><option value="">Không chọn vật phẩm</option>{inventory.map((item) => <option key={item.id} value={item.id}>{item.name} · còn {item.balance}</option>)}</select></label>
        <label className="text-xs">Số lượng vật phẩm<input type="number" min="1" max="20" disabled={!form.inventoryId} className={field + " mt-1"} value={form.inventoryQuantity} onChange={(event) => update("inventoryQuantity", event.target.value)} /></label>
      </>}
      <label className="text-xs md:col-span-2">Ghi chú theo lời khách<textarea rows="3" maxLength="2000" className={field + " mt-1"} value={form.notes} onChange={(event) => update("notes", event.target.value)} /></label>
      <label className="flex items-start gap-2 text-xs md:col-span-2"><input type="checkbox" required checked={customerConsent} onChange={(event) => setCustomerConsent(event.target.checked)} /><span>Tôi xác nhận khách đã đồng ý để nhân viên tạo yêu cầu đặt chỗ này thay mình.</span></label>
      {availabilityError && <p role="alert" className="text-xs text-[#A43D32] md:col-span-2">{availabilityError}</p>}
      {message && <p role="status" className="text-xs text-[#284A34] md:col-span-2">{message}</p>}
      <div className="md:col-span-2"><button disabled={busy || !customerConsent || !customerId || Boolean(availabilityError) || (type === "stay" && availableRooms.length < Number(form.roomCount))} className="bg-[#1B2B21] px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white disabled:opacity-40">{busy ? "Đang lưu…" : "Tạo yêu cầu cho khách"}</button></div>
    </form>}
  </section>;
}
