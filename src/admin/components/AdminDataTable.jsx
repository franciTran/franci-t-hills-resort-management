import Translate from "../../components/Translate";
import useCatalog from "../../hooks/useCatalog";
import { useLanguage } from "../../context/LanguageContext";

export default function AdminDataTable({ resource, title, columns, empty, rowAction, actionLabel = "" }) {
  const { items: rows, status } = useCatalog(`list/${resource}`, "/api/admin/data");
  const { ui, language } = useLanguage();
  return <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
    <div className="flex items-center justify-between gap-4 border-b border-[#1B2B21]/10 p-5"><h2 className="font-display text-2xl">{ui(title)}</h2><span className="text-[10px] uppercase tracking-widest text-[#9A8060]">{status === "ready" ? rows.length : "—"} {ui("records")}</span></div>
    {status === "loading" && <p className="p-6 text-sm"><Translate>Loading…</Translate></p>}
    {status === "error" && <p role="alert" className="p-6 text-sm"><Translate>Could not load records.</Translate></p>}
    {status === "ready" && !rows.length && <p className="p-6 text-sm text-[#777B73]">{ui(empty || "No records yet.")}</p>}
    {rows.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-[#F3F0E8] text-[9px] uppercase tracking-[0.16em] text-[#9A8060]"><tr>{columns.map(([label]) => <th key={label} className="px-5 py-4 font-medium">{ui(label)}</th>)}{rowAction && <th className="px-5 py-4 font-medium">{actionLabel}</th>}</tr></thead><tbody className="divide-y divide-[#1B2B21]/10">{rows.map((row, index) => <tr key={row.id ?? index}>{columns.map(([label, key]) => <td key={label} className="px-5 py-4">{key.endsWith("At") || key.endsWith("On") ? row[key] ? new Date(row[key]).toLocaleString(language === "vi" ? "vi-VN" : "en-US") : "—" : typeof row[key] === "string" ? ui(row[key]) : row[key] ?? "—"}</td>)}{rowAction && <td className="px-5 py-4">{rowAction(row)}</td>}</tr>)}</tbody></table></div>}
  </section>;
}
