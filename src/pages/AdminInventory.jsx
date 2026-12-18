import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const inputClass = "w-full border border-[#1B2B21]/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A18456]";
const buttonClass = "mt-4 bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white transition hover:bg-[#324438] disabled:opacity-50";
const initialLocation = { name: "", department: "" };
const initialItem = { sku: "", name: "", category: "", unit: "", minimumQuantity: "" };
const initialMovement = { itemId: "", locationId: "", quantityDelta: "", reason: "", unitCost: "", currency: "" };

function Field({ label, value, onChange, type = "text", required = false, ...props }) {
  return <label className="block text-xs text-[#555B54]">{label}<input {...props} type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} mt-1.5`} /></label>;
}

export default function AdminInventory() {
  const { language, ui } = useLanguage();
  const vi = language === "vi";
  const locations = useCatalog("inventory/locations", "/api/admin/operations");
  const items = useCatalog("list/inventory", "/api/admin/data");
  const movements = useCatalog("inventory/movements", "/api/admin/operations");
  const lowStockCount = items.items.filter((entry) => entry.minimumQuantity != null && Number(entry.balance) <= Number(entry.minimumQuantity)).length;
  const [location, setLocation] = useState(initialLocation);
  const [item, setItem] = useState(initialItem);
  const [movement, setMovement] = useState(initialMovement);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const change = (setter, current, key) => (value) => setter({ ...current, [key]: value });
  const submit = (path, values, reset, refresh) => async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/operations/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save.");
      reset(); refresh(); setMessage(vi ? "Đã lưu vào CSDL." : "Saved to the database.");
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  return <AdminLayout title="Inventory" subtitle="Stock balances calculated from recorded inventory movements."><div className="space-y-6">
    <p className="border border-[#A18456]/30 bg-[#EAE5D9] p-5 text-xs text-[#555B54]">{vi ? "Tồn kho được tính từ lịch sử nhập và xuất. Không thể xuất quá số lượng đang có ở từng vị trí." : "Stock is calculated from receipts and issues. You cannot issue more than the balance at a location."}</p>
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="flex flex-col gap-5">
        <form onSubmit={submit("inventory/locations", location, () => setLocation(initialLocation), locations.reload)} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><h2 className="font-display text-2xl">{vi ? "Vị trí lưu kho" : "Storage location"}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label={vi ? "Tên vị trí" : "Location name"} required maxLength={150} value={location.name} onChange={change(setLocation, location, "name")} /><Field label={vi ? "Bộ phận" : "Department"} required maxLength={80} value={location.department} onChange={change(setLocation, location, "department")} /></div><button disabled={busy} className={buttonClass}>{vi ? "Thêm vị trí" : "Add location"}</button></form>
        <section className="flex-1 border border-[#1B2B21]/10 bg-[#FBFAF6] p-5" aria-label={vi ? "Tổng quan kho và vị trí" : "Storage and stock pulse"}>
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "TỔNG QUAN KHO & VỊ TRÍ" : "STORAGE & STOCK PULSE"}</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <div><p className="text-[11px] text-[#777B73]">{vi ? "Vị trí kho" : "Locations"}</p><p className="mt-1 font-display text-2xl text-[#1B2B21] tabular-nums">{locations.status === "ready" ? locations.items.length : "—"}</p></div>
            <div><p className="text-[11px] text-[#777B73]">{vi ? "Mặt hàng" : "Items"}</p><p className="mt-1 font-display text-2xl text-[#1B2B21] tabular-nums">{items.status === "ready" ? items.items.length : "—"}</p></div>
            <div><p className="text-[11px] text-[#777B73]">{vi ? "Sắp hết hàng" : "Low stock"}</p><p className={`mt-1 font-display text-2xl tabular-nums ${lowStockCount > 0 ? "text-[#9B463D]" : "text-[#315842]"}`}>{items.status === "ready" ? lowStockCount : "—"}</p></div>
          </div>
          {locations.status === "ready" && locations.items.length > 0 && <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1B2B21]/10 pt-3">
            {locations.items.map((entry) => <span key={entry.id} className="inline-flex items-center gap-1.5 border border-[#1B2B21]/10 bg-[#F3F0E8] px-2.5 py-1 text-[11px] text-[#555B54]"><span className="h-1.5 w-1.5 rounded-full bg-[#A18456]" />{ui(entry.name)}</span>)}
          </div>}
        </section>
      </div>
      <form onSubmit={submit("inventory/items", item, () => setItem(initialItem), items.reload)} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><h2 className="font-display text-2xl">{vi ? "Mặt hàng" : "Inventory item"}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="SKU" required maxLength={60} value={item.sku} onChange={change(setItem, item, "sku")} /><Field label={vi ? "Tên mặt hàng" : "Item name"} required maxLength={150} value={item.name} onChange={change(setItem, item, "name")} /><Field label={vi ? "Nhóm hàng" : "Category"} maxLength={80} value={item.category} onChange={change(setItem, item, "category")} /><Field label={vi ? "Đơn vị tính" : "Unit"} required maxLength={30} value={item.unit} onChange={change(setItem, item, "unit")} /><Field label={vi ? "Mức tồn tối thiểu" : "Minimum stock"} type="number" min="0" step="0.001" value={item.minimumQuantity} onChange={change(setItem, item, "minimumQuantity")} /></div><button disabled={busy} className={buttonClass}>{vi ? "Thêm mặt hàng" : "Add item"}</button></form>
    </div>
    <form onSubmit={submit("inventory/movements", movement, () => setMovement({ ...movement, quantityDelta: "", reason: "", unitCost: "", currency: "" }), () => { items.reload(); movements.reload(); })} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5"><h2 className="font-display text-2xl">{vi ? "Nhập / xuất kho" : "Stock movement"}</h2><p className="mt-1 text-xs text-[#777B73]">{vi ? "Số dương là nhập; số âm là xuất. Nếu ghi chi phí đơn vị, hãy nhập cả tiền tệ." : "Positive quantity is a receipt; negative is an issue. Unit cost requires a currency."}</p><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><label className="text-xs">{vi ? "Mặt hàng" : "Item"}<select required value={movement.itemId} onChange={(event) => change(setMovement, movement, "itemId")(event.target.value)} className={`${inputClass} mt-1.5`}><option value="">{vi ? "Chọn mặt hàng" : "Select item"}</option>{items.items.map((entry) => <option key={entry.id} value={entry.id}>{entry.sku} · {ui(entry.name)}</option>)}</select></label><label className="text-xs">{vi ? "Vị trí" : "Location"}<select required value={movement.locationId} onChange={(event) => change(setMovement, movement, "locationId")(event.target.value)} className={`${inputClass} mt-1.5`}><option value="">{vi ? "Chọn vị trí" : "Select location"}</option>{locations.items.map((entry) => <option key={entry.id} value={entry.id}>{ui(entry.name)}</option>)}</select></label><Field label={vi ? "Số lượng (+ nhập / - xuất)" : "Quantity (+ in / - out)"} type="number" step="0.001" required value={movement.quantityDelta} onChange={change(setMovement, movement, "quantityDelta")} /><Field label={vi ? "Lý do" : "Reason"} required maxLength={200} value={movement.reason} onChange={change(setMovement, movement, "reason")} /><Field label={vi ? "Chi phí đơn vị" : "Unit cost"} type="number" min="0" step="0.01" value={movement.unitCost} onChange={change(setMovement, movement, "unitCost")} /><Field label={vi ? "Tiền tệ (VD: VND)" : "Currency (e.g. USD)"} maxLength={3} value={movement.currency} onChange={change(setMovement, movement, "currency")} /></div><button disabled={busy || !items.items.length || !locations.items.length} className={buttonClass}>{vi ? "Lưu biến động" : "Save movement"}</button></form>
    {message && <p role="status" className="text-sm text-[#6B5636]">{message}</p>}
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]"><h2 className="border-b border-[#1B2B21]/10 p-5 font-display text-2xl">{vi ? "Tồn kho hiện tại" : "Current stock"}</h2>{items.status === "error" && <p role="alert" className="p-5 text-sm">{vi ? "Không tải được tồn kho." : "Could not load stock."}</p>}<div className="overflow-x-auto"><table className="w-full min-w-[550px] text-left text-xs"><thead className="bg-[#F3F0E8] text-[#8B6F4E]"><tr>{["SKU", vi ? "Mặt hàng" : "Item", vi ? "Đơn vị" : "Unit", vi ? "Tồn tổng" : "Total", vi ? "Tối thiểu" : "Minimum"].map((label) => <th key={label} className="px-5 py-3">{label}</th>)}</tr></thead><tbody>{items.items.map((entry) => <tr key={entry.id} className="border-t border-[#1B2B21]/10"><td className="px-5 py-3">{entry.sku}</td><td className="px-5 py-3">{ui(entry.name)}</td><td className="px-5 py-3">{ui(entry.unit)}</td><td className="px-5 py-3">{entry.balance}</td><td className="px-5 py-3">{entry.minimumQuantity ?? "—"}</td></tr>)}</tbody></table></div>{items.status === "ready" && !items.items.length && <p className="p-5 text-sm text-[#777B73]">{vi ? "Chưa có mặt hàng." : "No items yet."}</p>}</section>
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]"><h2 className="border-b border-[#1B2B21]/10 p-5 font-display text-2xl">{vi ? "Lịch sử nhập / xuất" : "Movement history"}</h2>{movements.status === "error" && <p role="alert" className="p-5 text-sm">{vi ? "Không tải được lịch sử." : "Could not load history."}</p>}<div className="divide-y divide-[#1B2B21]/10">{movements.items.map((entry) => <div key={entry.id} className="flex flex-wrap justify-between gap-3 px-5 py-4 text-xs"><span>{entry.sku} · {ui(entry.item)} · {ui(entry.location)}<small className="mt-1 block text-[#777B73]">{ui(entry.reason)} · {entry.actor || "—"}</small></span><span className="text-right">{Number(entry.quantityDelta) > 0 ? "+" : ""}{entry.quantityDelta}<small className="mt-1 block text-[#777B73]">{new Date(entry.recordedAt).toLocaleString(vi ? "vi-VN" : "en-US")}</small></span></div>)}</div>{movements.status === "ready" && !movements.items.length && <p className="p-5 text-sm text-[#777B73]">{vi ? "Chưa có biến động." : "No movements yet."}</p>}</section>
  </div></AdminLayout>;
}
