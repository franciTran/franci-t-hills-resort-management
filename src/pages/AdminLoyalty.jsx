import { useEffect, useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const field = "mt-1.5 w-full border border-[#1B2B21]/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A18456]";
const action = "bg-[#1B2B21] px-5 py-3 text-xs uppercase tracking-widest text-white transition hover:bg-[#324438] disabled:opacity-50";
const tierCodeOptions = [
  { code: "BASIC", vi: "Cơ bản", en: "Basic" },
  { code: "SILVER", vi: "Bạc", en: "Silver" },
  { code: "GOLD", vi: "Vàng", en: "Gold" },
  { code: "PLATINUM", vi: "Bạch kim", en: "Platinum" },
  { code: "DIAMOND", vi: "Kim cương", en: "Diamond" },
  { code: "VIP", vi: "VIP", en: "VIP" },
];

async function request(path, method = "GET", body) {
  const response = await fetch(`/api/admin/loyalty/${path}`, { method, credentials: "same-origin", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export default function AdminLoyalty() {
  const vi = useLanguage().language === "vi";
  const tiers = useCatalog("tiers", "/api/admin/loyalty");
  const offers = useCatalog("offers", "/api/admin/loyalty");
  const benefits = useCatalog("benefits", "/api/admin/loyalty");
  const customers = useCatalog("list/customers", "/api/admin/data");
  const [tier, setTier] = useState({ code: "", name: "", description: "" });
  const [program, setProgram] = useState({ currency: "", amountPerPoint: "", thresholds: {} });
  const [programStatus, setProgramStatus] = useState("loading");
  const [offer, setOffer] = useState({ code: "", title: "", description: "", category: "Hotel", startsAt: "", endsAt: "" });
  const [benefit, setBenefit] = useState({ code: "", name: "", description: "" });
  const [benefitTierId, setBenefitTierId] = useState("");
  const [assignedBenefitId, setAssignedBenefitId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customer, setCustomer] = useState(null);
  const [manualTierId, setManualTierId] = useState("");
  const [tierReason, setTierReason] = useState("");
  const [pointAdjustment, setPointAdjustment] = useState({ pointsDelta: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/loyalty/program", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Program unavailable"); return response.json(); })
      .then((data) => { if (data) setProgram({ currency: data.currency, amountPerPoint: data.amountPerPoint, thresholds: Object.fromEntries(data.tiers.map((entry) => [entry.tierId, entry.minSpend])) }); setProgramStatus(data ? "ready" : "unconfigured"); })
      .catch((error) => { if (error.name !== "AbortError") setProgramStatus("error"); });
    return () => controller.abort();
  }, []);

  const run = async (task, success) => {
    setBusy(true); setMessage("");
    try { await task(); setMessage(success); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const createTier = (event) => { event.preventDefault(); run(async () => { await request("tiers", "POST", tier); setTier({ code: "", name: "", description: "" }); tiers.reload(); }, vi ? "Đã tạo hạng thành viên." : "Tier created."); };
  const chooseTierCode = (event) => {
    const option = tierCodeOptions.find((item) => item.code === event.target.value);
    setTier((current) => ({ ...current, code: option?.code || "", name: option ? option[vi ? "vi" : "en"] : "" }));
  };
  const saveProgram = (event) => { event.preventDefault(); run(async () => { const values = { currency: program.currency.toUpperCase(), amountPerPoint: program.amountPerPoint, tiers: tiers.items.map((entry) => ({ tierId: entry.id, minSpend: program.thresholds[entry.id] })) }; await request("program", "PUT", values); setProgramStatus("ready"); }, vi ? "Đã lưu quy định. Thanh toán sau thời điểm này sẽ được xét điểm và hạng." : "Program saved. Subsequent payments will earn points and qualify for tiers."); };
  const createOffer = (event) => { event.preventDefault(); run(async () => { await request("offers", "POST", offer); setOffer({ code: "", title: "", description: "", category: "Hotel", startsAt: "", endsAt: "" }); offers.reload(); }, vi ? "Đã tạo ưu đãi nháp." : "Draft offer created."); };
  const createBenefit = (event) => { event.preventDefault(); run(async () => { await request("benefits", "POST", benefit); setBenefit({ code: "", name: "", description: "" }); benefits.reload(); }, vi ? "Đã tạo quyền lợi." : "Benefit created."); };
  const assignBenefit = (event) => { event.preventDefault(); run(async () => { await request(`tiers/${benefitTierId}/benefits`, "POST", { benefitId: Number(assignedBenefitId) }); benefits.reload(); }, vi ? "Đã gắn quyền lợi cho hạng." : "Benefit assigned to tier."); };
  const setOfferStatus = (id, status) => run(async () => { await request(`offers/${id}`, "PATCH", { status }); offers.reload(); }, vi ? "Đã cập nhật ưu đãi." : "Offer updated.");
  const refreshCustomer = async (id) => {
    const details = await request(`customers/${id}`);
    setCustomer(details);
    setManualTierId(String(details.membership?.tierId || ""));
  };
  const loadCustomer = async (id) => { setCustomerId(id); setCustomer(null); setManualTierId(""); setTierReason(""); setPointAdjustment({ pointsDelta: "", reason: "" }); if (id) await run(() => refreshCustomer(id), ""); };
  const assignCustomerTier = (event) => { event.preventDefault(); run(async () => {
    await request(`customers/${customerId}/membership`, "POST", { tierId: Number(manualTierId), reason: tierReason.trim() });
    setTierReason("");
    await refreshCustomer(customerId);
  }, vi ? "Đã cập nhật hạng thủ công. Thao tác được ghi vào lịch sử kiểm toán." : "Tier updated manually. This action was audited."); };
  const adjustCustomerPoints = (event) => { event.preventDefault(); run(async () => {
    await request(`customers/${customerId}/points`, "POST", { pointsDelta: Number(pointAdjustment.pointsDelta), reason: pointAdjustment.reason.trim() });
    setPointAdjustment({ pointsDelta: "", reason: "" });
    await refreshCustomer(customerId);
  }, vi ? "Đã điều chỉnh điểm và ghi nhận lý do." : "Points adjusted with a recorded reason."); };

  return <AdminLayout title="Membership & Rewards" subtitle="Configure verified loyalty rules and publish offers."><div className="space-y-6">
    <p className="border border-[#A18456]/30 bg-[#EAE5D9] p-5 text-xs leading-5 text-[#555B54]">{vi ? "Chỉ thanh toán đã ghi nhận thành công mới tính vào tổng chi tiêu. Mốc hạng và số tiền cho mỗi điểm do Admin cấu hình; không có mức mặc định. Ưu đãi phải được phát hành riêng." : "Only successfully recorded payments count toward lifetime spend. Admin configures tier thresholds and amount per point; there are no default values. Offers are published separately."}</p>
    {message && <p role="status" className="border border-[#A18456]/30 bg-[#FBFAF6] p-4 text-sm">{message}</p>}
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={createTier} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><h2 className="font-display text-2xl">{vi ? "Tạo hạng thành viên" : "Create membership tier"}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs">{vi ? "Mã hạng" : "Tier code"}<select required value={tier.code} onChange={chooseTierCode} className={field}>
  <option value="">{vi ? "Chọn mã hạng" : "Select a tier code"}</option>
  {tierCodeOptions.map((option) => <option key={option.code} value={option.code} disabled={tiers.items.some((entry) => entry.code?.toUpperCase() === option.code)}>{option[vi ? "vi" : "en"]} · {option.code}</option>)}
</select></label><label className="text-xs">{vi ? "Tên hạng" : "Tier name"}<input required maxLength={100} value={tier.name} onChange={(event) => setTier({ ...tier, name: event.target.value })} className={field} /></label><label className="text-xs sm:col-span-2">{vi ? "Mô tả" : "Description"}<textarea rows="2" value={tier.description} onChange={(event) => setTier({ ...tier, description: event.target.value })} className={field} /></label></div><button disabled={busy} className={`${action} mt-4`}>{vi ? "Tạo hạng" : "Create tier"}</button><div className="mt-5 divide-y divide-[#1B2B21]/10">{tiers.items.map((entry) => <p key={entry.id} className="py-2 text-sm">{entry.name} <span className="text-xs text-[#777B73]">· {entry.code}</span></p>)}</div></form>
      <form onSubmit={saveProgram} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><h2 className="font-display text-2xl">{vi ? "Quy định tích điểm & nâng hạng" : "Points & tier rules"}</h2>{programStatus === "unconfigured" && <p className="mt-2 text-xs text-[#8A4038]">{vi ? "Chưa cấu hình: hệ thống chưa tự tính điểm hay nâng hạng." : "Not configured: automatic points and upgrades are off."}</p>}<div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs">{vi ? "Tiền tệ áp dụng" : "Program currency"}<input required maxLength={3} placeholder="VND" value={program.currency} onChange={(event) => setProgram({ ...program, currency: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Chi tiêu cho 1 điểm" : "Spend per point"}<input required type="number" min="0.01" step="0.01" value={program.amountPerPoint} onChange={(event) => setProgram({ ...program, amountPerPoint: event.target.value })} className={field} /></label></div><div className="mt-4 space-y-3">{tiers.items.map((entry) => <label key={entry.id} className="block text-xs">{entry.name} · {vi ? "Tổng chi tiêu tối thiểu" : "Minimum lifetime spend"}<input required type="number" min="0" step="0.01" value={program.thresholds[entry.id] ?? ""} onChange={(event) => setProgram({ ...program, thresholds: { ...program.thresholds, [entry.id]: event.target.value } })} className={field} /></label>)}</div><p className="mt-3 text-xs text-[#777B73]">{vi ? "Hạng đầu tiên phải bắt đầu từ 0; các mốc phải khác nhau và tăng dần." : "First tier starts at 0; thresholds must be distinct and ascending."}</p><button disabled={busy || !tiers.items.length || programStatus === "error"} className={`${action} mt-4`}>{vi ? "Lưu quy định" : "Save rules"}</button></form>
    </div>
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><h2 className="font-display text-2xl">{vi ? "Kiểm tra thành viên" : "Member status"}</h2><select value={customerId} onChange={(event) => loadCustomer(event.target.value)} className={`${field} mt-4 max-w-md`}><option value="">{vi ? "Chọn khách hàng" : "Select customer"}</option>{customers.items.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.email}</option>)}</select>{customer && <div className="mt-4 text-sm"><p>{customer.customer.name} · {customer.membership?.tier || (vi ? "Chưa có hạng" : "No tier")} · {customer.points} {vi ? "điểm" : "points"}</p><p className="mt-2 text-xs text-[#777B73]">{vi ? "Mọi điều chỉnh thủ công cần ghi lý do; lịch sử thanh toán không thay đổi." : "Record a reason for each manual adjustment; payment history is unchanged."}</p><div className="mt-5 grid gap-5 lg:grid-cols-2"><form onSubmit={assignCustomerTier} className="border border-[#1B2B21]/10 bg-[#F3F0E8]/50 p-4"><h3 className="font-display text-xl">{vi ? "Điều chỉnh hạng" : "Adjust tier"}</h3><label className="mt-3 block text-xs">{vi ? "Hạng mới" : "New tier"}<select required value={manualTierId} onChange={(event) => setManualTierId(event.target.value)} className={field}><option value="">{vi ? "Chọn hạng" : "Select tier"}</option>{tiers.items.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><label className="mt-3 block text-xs">{vi ? "Lý do điều chỉnh" : "Reason for change"}<input required maxLength={200} value={tierReason} onChange={(event) => setTierReason(event.target.value)} className={field} /></label><button disabled={busy || !manualTierId || !tierReason.trim() || Number(manualTierId) === customer.membership?.tierId} className={`${action} mt-4`}>{vi ? "Lưu hạng" : "Save tier"}</button></form><form onSubmit={adjustCustomerPoints} className="border border-[#1B2B21]/10 bg-[#F3F0E8]/50 p-4"><h3 className="font-display text-xl">{vi ? "Điều chỉnh điểm" : "Adjust points"}</h3><p className="mt-1 text-xs text-[#777B73]">{vi ? "Nhập số dương để cộng, số âm để trừ; không thể trừ quá số dư." : "Use a positive number to add, negative to deduct; balance cannot go below zero."}</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs">{vi ? "Số điểm" : "Points"}<input required type="number" step="1" min="-1000000" max="1000000" value={pointAdjustment.pointsDelta} onChange={(event) => setPointAdjustment({ ...pointAdjustment, pointsDelta: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Lý do" : "Reason"}<input required maxLength={200} value={pointAdjustment.reason} onChange={(event) => setPointAdjustment({ ...pointAdjustment, reason: event.target.value })} className={field} /></label></div><button disabled={busy || !customer.membership || !pointAdjustment.reason.trim() || !Number(pointAdjustment.pointsDelta)} className={`${action} mt-4`}>{vi ? "Lưu điều chỉnh" : "Save adjustment"}</button></form></div><div className="mt-5 divide-y divide-[#1B2B21]/10">{customer.history.map((entry) => <p key={entry.id} className="py-2 text-xs">{entry.reason} · {entry.pointsDelta > 0 ? "+" : ""}{entry.pointsDelta}</p>)}</div></div>}</section>
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><h2 className="font-display text-2xl">{vi ? "Quyền lợi theo hạng" : "Benefits by tier"}</h2><p className="mt-2 text-xs text-[#777B73]">{vi ? "Chỉ nhập quyền lợi đã được resort phê duyệt. Khách sẽ thấy đúng quyền lợi của hạng hiện tại." : "Enter only approved benefits. Guests see benefits attached to their current tier."}</p><div className="mt-4 grid gap-5 xl:grid-cols-2"><form onSubmit={createBenefit} className="grid gap-3 border border-[#1B2B21]/10 bg-[#F3F0E8]/50 p-4"><label className="text-xs">{vi ? "Mã quyền lợi" : "Benefit code"}<input required maxLength={60} value={benefit.code} onChange={(event) => setBenefit({ ...benefit, code: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Tên quyền lợi" : "Benefit name"}<input required maxLength={150} value={benefit.name} onChange={(event) => setBenefit({ ...benefit, name: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Điều kiện áp dụng" : "Terms"}<textarea required rows="2" value={benefit.description} onChange={(event) => setBenefit({ ...benefit, description: event.target.value })} className={field} /></label><button disabled={busy} className={action}>{vi ? "Tạo quyền lợi" : "Create benefit"}</button></form><form onSubmit={assignBenefit} className="grid content-start gap-3 border border-[#1B2B21]/10 bg-[#F3F0E8]/50 p-4"><label className="text-xs">{vi ? "Hạng thành viên" : "Tier"}<select required value={benefitTierId} onChange={(event) => setBenefitTierId(event.target.value)} className={field}><option value="">{vi ? "Chọn hạng" : "Select tier"}</option>{tiers.items.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><label className="text-xs">{vi ? "Quyền lợi" : "Benefit"}<select required value={assignedBenefitId} onChange={(event) => setAssignedBenefitId(event.target.value)} className={field}><option value="">{vi ? "Chọn quyền lợi" : "Select benefit"}</option>{benefits.items.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><button disabled={busy || !benefits.items.length || !tiers.items.length} className={action}>{vi ? "Gắn vào hạng" : "Assign to tier"}</button></form></div><div className="mt-4 divide-y divide-[#1B2B21]/10">{benefits.items.map((entry) => <p key={entry.id} className="py-3 text-sm">{entry.name} <span className="text-xs text-[#777B73]">· {entry.tierIds.map((id) => tiers.items.find((tier) => tier.id === id)?.name || id).join(", ") || (vi ? "Chưa gắn hạng" : "No tier assigned")}</span></p>)}</div></section>
    <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><h2 className="font-display text-2xl">{vi ? "Ưu đãi & khuyến mãi" : "Offers & promotions"}</h2><p className="mt-2 text-xs text-[#777B73]">{vi ? "Nội dung và thời hạn do Admin xác nhận. Ưu đãi nháp chỉ xuất hiện với khách sau khi được phát hành." : "Admin enters confirmed terms and dates. Draft offers appear to guests only after publishing."}</p><form onSubmit={createOffer} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><label className="text-xs">{vi ? "Mã ưu đãi" : "Offer code"}<input required maxLength={60} value={offer.code} onChange={(event) => setOffer({ ...offer, code: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Tiêu đề" : "Title"}<input required maxLength={200} value={offer.title} onChange={(event) => setOffer({ ...offer, title: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Dịch vụ" : "Service"}<select value={offer.category} onChange={(event) => setOffer({ ...offer, category: event.target.value })} className={field}>{["Hotel", "Golf", "Wellness", "Dining"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs">{vi ? "Bắt đầu" : "Starts"}<input required type="datetime-local" value={offer.startsAt} onChange={(event) => setOffer({ ...offer, startsAt: event.target.value })} className={field} /></label><label className="text-xs">{vi ? "Kết thúc" : "Ends"}<input required type="datetime-local" min={offer.startsAt} value={offer.endsAt} onChange={(event) => setOffer({ ...offer, endsAt: event.target.value })} className={field} /></label><label className="text-xs sm:col-span-2 xl:col-span-3">{vi ? "Điều khoản ưu đãi" : "Offer terms"}<textarea required rows="3" value={offer.description} onChange={(event) => setOffer({ ...offer, description: event.target.value })} className={field} /></label><button disabled={busy} className={action}>{vi ? "Tạo ưu đãi nháp" : "Create draft offer"}</button></form><div className="mt-5 divide-y divide-[#1B2B21]/10">{offers.items.map((entry) => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"><div><p className="font-medium">{entry.title} · {entry.code}</p><p className="mt-1 text-xs text-[#777B73]">{entry.category} · {entry.status} · {entry.startsAt} – {entry.endsAt}</p></div><div className="flex gap-2">{entry.status !== "active" && <button type="button" disabled={busy} onClick={() => setOfferStatus(entry.id, "active")} className="border border-[#1B2B21]/20 px-3 py-2 text-xs hover:bg-[#EAE5D9]">{vi ? "Phát hành" : "Publish"}</button>}{entry.status === "active" && <button type="button" disabled={busy} onClick={() => setOfferStatus(entry.id, "archived")} className="border border-[#1B2B21]/20 px-3 py-2 text-xs hover:bg-[#EAE5D9]">{vi ? "Ngừng" : "Archive"}</button>}</div></div>)}</div></section>
  </div></AdminLayout>;
}
