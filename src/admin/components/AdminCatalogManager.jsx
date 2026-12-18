import { useState } from "react";
import useCatalog from "../../hooks/useCatalog";
import { useLanguage } from "../../context/LanguageContext";

const f = (key, en, vi, kind = "text", required = false) => ({ key, en, vi, kind, required });
const names = [f("name", "Name", "Tên", "text", true), f("nameVI", "Vietnamese name", "Tên tiếng Việt")];
const descriptions = [f("description", "Description", "Mô tả", "textarea"), f("descriptionVI", "Vietnamese description", "Mô tả tiếng Việt", "textarea")];
const catalogFields = {
  "room-types": {
    identity: f("code", "Room category code", "Mã hạng phòng", "slug", true),
    fields: [...names, f("category", "Category", "Loại"), f("areaName", "Area", "Khu vực"), f("capacity", "Guest capacity", "Sức chứa", "number"), f("size", "Square metres", "Diện tích", "decimal"), f("imageUrl", "Image path or URL", "Đường dẫn ảnh"), ...descriptions, f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
    rate: true,
  },
  "golf-courses": {
    identity: f("id", "Course slug", "Mã đường dẫn sân", "slug", true),
    fields: [...names, f("category", "Course type", "Loại sân"), f("holes", "Holes", "Số hố", "number", true), f("roundMinutes", "Round duration (minutes)", "Thời lượng vòng chơi (phút)", "number"), f("par", "Par", "Par", "number"), f("yardage", "Yardage", "Chiều dài sân", "number"), f("imageUrl", "Image path or URL", "Đường dẫn ảnh"), ...descriptions, f("isNightGolf", "Night Golf", "Golf ban đêm", "boolean"), f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
    rate: true,
  },
  "wellness-services": {
    fields: [...names, f("category", "Category", "Nhóm liệu trình"), f("durationMinutes", "Duration (minutes)", "Thời lượng (phút)", "number"), f("iconKey", "Icon key", "Mã biểu tượng"), ...descriptions, f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
    rate: true,
  },
  "dining-areas": {
    fields: [...names, f("subtitle", "Subtitle", "Dòng giới thiệu"), f("subtitleVI", "Vietnamese subtitle", "Dòng giới thiệu tiếng Việt"), f("minPartySize", "Minimum party", "Số khách tối thiểu", "number"), f("maxPartySize", "Maximum party", "Số khách tối đa", "number"), f("iconKey", "Icon key", "Mã biểu tượng"), ...descriptions, f("priceAmount", "Price", "Giá", "decimal"), f("priceCurrency", "Currency", "Tiền tệ"), f("pricingUnit", "Price unit", "Đơn vị giá", "select:per_person,per_table"), f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
  },
  "leisure-experiences": {
    identity: f("code", "Experience code", "Mã trải nghiệm", "slug", true),
    fields: [...names, f("category", "Category", "Nhóm"), f("durationMinutes", "Duration (minutes)", "Thời lượng (phút)", "number"), f("imageUrl", "Image path or URL", "Đường dẫn ảnh"), ...descriptions, f("priceAmount", "Price", "Giá", "decimal"), f("priceCurrency", "Currency", "Tiền tệ"), f("pricingUnit", "Price unit", "Đơn vị giá", "select:per_person,per_charter"), f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
  },
  "academy-programs": {
    identity: f("id", "Programme slug", "Mã chương trình", "slug", true),
    fields: [...names, ...descriptions, f("priceAmount", "Price", "Giá", "decimal"), f("priceCurrency", "Currency", "Tiền tệ"), f("pricingUnit", "Price unit", "Đơn vị giá", "select:per_learner_session"), f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
  },
  "golf-addons": {
    identity: f("id", "Add-on slug", "Mã dịch vụ thêm", "slug", true),
    fields: [...names, f("priceAmount", "Price", "Giá", "decimal"), f("priceCurrency", "Currency", "Tiền tệ"), f("pricingUnit", "Price unit", "Đơn vị giá", "select:per_player,per_cart,per_set"), f("isActive", "Visible to guests", "Hiển thị cho khách", "boolean")],
  },
};

async function saveCatalog(path, method, body) {
  const response = await fetch(path, { method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Could not save changes.");
  return data;
}

function CatalogField({ field, value, onChange, language }) {
  const label = language === "vi" ? field.vi : field.en;
  const inputClass = "min-h-10 w-full border border-[#1B2B21]/20 bg-white px-3 py-2 text-sm text-[#1B2B21] outline-none focus:border-[#A18456]";
  if (field.kind === "boolean") return <label className="flex items-center gap-3 text-xs text-[#555B54]"><input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} className="accent-[#1B2B21]" />{label}</label>;
  return <label className="grid gap-2 text-xs text-[#555B54]">{label}
    {field.kind === "textarea" ? <textarea rows="3" value={value ?? ""} onChange={(event) => onChange(event.target.value)} className={inputClass} />
      : field.kind.startsWith("select:") ? <select value={value ?? ""} onChange={(event) => onChange(event.target.value)} className={inputClass}><option value="">—</option>{field.kind.slice(7).split(",").map((unit) => <option key={unit} value={unit}>{unit.replaceAll("_", " ")}</option>)}</select>
        : <input type={field.kind === "number" || field.kind === "decimal" ? "number" : "text"} min={field.kind === "number" ? 1 : field.kind === "decimal" ? 0 : undefined} step={field.kind === "decimal" ? "0.01" : undefined} pattern={field.kind === "slug" ? "[a-z0-9]+(-[a-z0-9]+)*" : undefined} required={field.required} value={value ?? ""} onChange={(event) => onChange(event.target.value)} className={inputClass} />}
  </label>;
}

function CatalogForm({ resource, config, item, reload, language }) {
  const [draft, setDraft] = useState(() => Object.fromEntries([
    ...(item ? [] : config.identity ? [config.identity] : []), ...config.fields,
  ].map((entry) => [entry.key, entry.kind === "boolean"
    ? Boolean(item?.[entry.key] ?? (entry.key === "isActive")) : item?.[entry.key] ?? ""])));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const fields = [...(item || !config.identity ? [] : [config.identity]), ...config.fields];
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError(false); setMessage("");
    try {
      const path = `/api/admin/catalog/${resource}${item ? `/${encodeURIComponent(item.id)}` : ""}`;
      await saveCatalog(path, item ? "PATCH" : "POST", draft);
      setMessage(language === "vi" ? "Thay đổi đã được cập nhật." : "Changes updated.");
      reload();
    } catch (caught) { setError(true); setMessage(caught.message); }
    finally { setBusy(false); }
  };
  return <form onSubmit={submit} className="mt-4 grid gap-4 border-t border-[#1B2B21]/10 pt-5 sm:grid-cols-2 xl:grid-cols-3">
    {fields.map((entry) => <CatalogField key={entry.key} field={entry} value={draft[entry.key]} onChange={(value) => setDraft((current) => ({ ...current, [entry.key]: value }))} language={language} />)}
    <div className="flex items-end"><button type="submit" disabled={busy} className="min-h-10 bg-[#1B2B21] px-6 text-xs uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:opacity-50">{language === "vi" ? "Lưu danh mục" : "Save catalog"}</button></div>
    {message && <p role={error ? "alert" : "status"} className={`inline-flex items-center gap-2 self-end border px-3.5 py-2 text-xs ${error ? "border-[#8A4038]/30 bg-[#F6ECEA] text-[#8A4038]" : "border-[#A18456]/40 bg-[#F3F0E8] text-[#1B2B21]"}`}><span className="material-symbols-outlined text-sm">{error ? "error_outline" : "check_circle"}</span>{message}</p>}
  </form>;
}

function RateForm({ resource, item, reload, language }) {
  const [draft, setDraft] = useState({ startsOn: "", endsOn: "", amount: "", currency: item.rateCurrency || "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(false); setMessage("");
    try {
      await saveCatalog(`/api/admin/catalog/${resource}/${encodeURIComponent(item.id)}/rates`, "POST", draft);
      setMessage(language === "vi" ? "Đã lưu mức giá và ngày hiệu lực." : "Rate and effective dates saved.");
      setDraft((current) => ({ ...current, amount: "" })); reload();
    } catch (caught) { setError(true); setMessage(caught.message); }
    finally { setBusy(false); }
  };
  const label = (en, vi) => language === "vi" ? vi : en;
  return <form onSubmit={submit} className="mt-5 border-t border-[#1B2B21]/10 pt-5">
    <p className="text-xs text-[#777B73]">{label("Current rate", "Giá hiện tại")}: {item.rateAmount == null ? "—" : `${item.rateAmount} ${item.rateCurrency}`} {item.rateStartsOn && `(${item.rateStartsOn} – ${item.rateEndsOn})`}</p>
    <p className="mt-2 text-[11px] text-[#777B73]">{label("New rates cannot overlap scheduled rates. An older rate closes the day before the new one starts.", "Giá mới không được chồng lịch giá đã lên. Giá cũ kết thúc trước ngày giá mới bắt đầu.")}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_0.8fr_0.6fr_auto] xl:items-end">
      {[["startsOn", "date", label("Start date", "Ngày bắt đầu")], ["endsOn", "date", label("End date", "Ngày kết thúc")], ["amount", "number", label("Amount", "Giá tiền")], ["currency", "text", label("Currency", "Tiền tệ")]].map(([key, type, title]) => <label key={key} className="grid gap-2 text-xs text-[#555B54]">{title}<input required type={type} min={key === "amount" ? 0 : undefined} step={key === "amount" ? "0.01" : undefined} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} className="min-h-10 w-full border border-[#1B2B21]/20 bg-white px-3 text-sm" /></label>)}
      <button disabled={busy} type="submit" className="min-h-10 border border-[#1B2B21] px-4 text-[10px] uppercase tracking-widest transition hover:bg-[#1B2B21] hover:text-white disabled:opacity-50">{label("Add rate", "Thêm giá")}</button>
    </div>
    {message && <p role={error ? "alert" : "status"} className={`mt-3 inline-flex items-center gap-2 border px-3.5 py-2 text-xs ${error ? "border-[#8A4038]/30 bg-[#F6ECEA] text-[#8A4038]" : "border-[#A18456]/40 bg-[#F3F0E8] text-[#1B2B21]"}`}><span className="material-symbols-outlined text-sm">{error ? "error_outline" : "check_circle"}</span>{message}</p>}
  </form>;
}

export default function AdminCatalogManager({ resource, title, titleVI, onChanged }) {
  const { language } = useLanguage();
  const config = catalogFields[resource];
  const { items, status, reload } = useCatalog(resource, "/api/admin/catalog");
  const refresh = () => { reload(); onChanged?.(); };
  if (!config) return null;
  return <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{language === "vi" ? "Danh mục dịch vụ" : "Service catalog"}</p><h2 className="mt-2 font-display text-2xl">{language === "vi" ? titleVI : title}</h2></div><span className="text-xs text-[#777B73]">{status === "ready" ? items.length : "—"} {language === "vi" ? "mục" : "entries"}</span></div>
    <p className="mt-2 text-xs text-[#777B73]">{language === "vi" ? "Thay đổi đã lưu sẽ xuất hiện ở trang khách. Ẩn dịch vụ để ngừng nhận yêu cầu mới; lịch sử đặt chỗ được giữ lại." : "Saved changes appear on guest pages. Hide an entry to stop new requests; booking history remains intact."}</p>
    {status === "loading" && <p role="status" className="mt-5 text-sm">{language === "vi" ? "Đang tải..." : "Loading..."}</p>}
    {status === "error" && <p role="alert" className="mt-5 text-sm text-[#8A4038]">{language === "vi" ? "Không tải được danh mục." : "Could not load catalog."}</p>}
    {status === "ready" && <div className="mt-5 space-y-3">
      {items.map((item) => <details key={item.id} className="border border-[#1B2B21]/10 p-4 open:bg-[#F3F0E8]/45"><summary className="cursor-pointer list-none font-display text-lg marker:hidden">{language === "vi" ? item.nameVI || item.name : item.name}<span className="ml-3 align-middle font-sans text-[10px] uppercase tracking-widest text-[#806637]">{item.isActive ? (language === "vi" ? "Hiển thị" : "Visible") : (language === "vi" ? "Đã ẩn" : "Hidden")}</span></summary><CatalogForm key={JSON.stringify(item)} resource={resource} config={config} item={item} reload={refresh} language={language} />{config.rate && <RateForm key={`rate-${item.id}-${item.rateAmount}`} resource={resource} item={item} reload={refresh} language={language} />}</details>)}
      <details className="border border-[#A18456]/35 p-4"><summary className="cursor-pointer text-xs uppercase tracking-widest text-[#806637]">+ {language === "vi" ? "Thêm mục mới" : "Add new entry"}</summary><CatalogForm resource={resource} config={config} reload={refresh} language={language} /></details>
    </div>}
  </section>;
}
