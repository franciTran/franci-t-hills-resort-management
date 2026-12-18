import Translate from "../components/Translate";
import { useState } from "react";
import AdminLayout from "../admin/components/AdminLayout";
import AdminDataTable from "../admin/components/AdminDataTable";
import AdminResourceEditor from "../admin/components/AdminResourceEditor";
import AdminCatalogManager from "../admin/components/AdminCatalogManager";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const tableFields = [{ name: "status", label: "Table status", options: [["available", "Available"], ["unavailable", "Unavailable"]] }];

export default function AdminDining() {
  const { language, ui } = useLanguage();
  const { items: areas, status, reload: reloadAreas } = useCatalog("dining");
  const { items: tables, status: tablesStatus, reload } = useCatalog("dining/tables", "/api/admin/data");
  const [areaId, setAreaId] = useState("");
  const [code, setCode] = useState("");
  const [seats, setSeats] = useState("");
  const [tableStatus, setTableStatus] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveMessage, setSaveMessage] = useState("");

  const createTable = async (event) => {
    event.preventDefault();
    setSaveStatus("saving");
    setSaveMessage("");
    try {
      const response = await fetch("/api/admin/data/dining/tables", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaId: Number(areaId), code, seats: Number(seats), status: tableStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not save table.");
      setCode("");
      setSeats("");
      setSaveStatus("saved");
      setSaveMessage("Dining table saved to the database.");
      reload();
    } catch (error) {
      setSaveStatus("error");
      setSaveMessage(error.message);
    }
  };

  return <AdminLayout title="Dining Operations" subtitle="Dining areas and requests recorded in the database.">
    <div className="space-y-6">
      <AdminCatalogManager resource="dining-areas" title="Dining areas" titleVI="Khu ẩm thực" onChanged={reloadAreas} />
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
        <h2 className="font-display text-2xl"><Translate>Physical tables</Translate></h2>
        <p className="mt-2 text-xs text-[#777B73]"><Translate>Enter verified tables and seating capacity. Adding a table does not confirm a dining request.</Translate></p>
        <form onSubmit={createTable} className="mt-5 grid gap-4 border border-[#1B2B21]/10 bg-[#F3F0E8]/55 p-5 lg:grid-cols-[1.2fr_0.8fr_0.6fr_0.8fr_auto] lg:items-end">
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Dining area</Translate>
            <select required value={areaId} onChange={(event) => setAreaId(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Select area")}</option>{areas.map((area) => <option key={area.id} value={area.id}>{language === "vi" ? area.nameVI || area.name : area.name}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Table code</Translate>
            <input required maxLength="40" value={code} onChange={(event) => setCode(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Seats</Translate>
            <input required type="number" min="1" max="65535" value={seats} onChange={(event) => setSeats(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]" />
          </label>
          <label className="grid gap-2 text-[10px] uppercase tracking-[0.14em] text-[#806637]"><Translate>Status</Translate>
            <select required value={tableStatus} onChange={(event) => setTableStatus(event.target.value)} className="min-h-11 border border-[#1B2B21]/20 bg-white px-3 text-sm normal-case tracking-normal text-[#1B2B21]"><option value="">{ui("Select status")}</option><option value="available">{ui("Available")}</option><option value="unavailable">{ui("Unavailable")}</option></select>
          </label>
          <button type="submit" disabled={saveStatus === "saving" || status !== "ready"} className="min-h-11 bg-[#1B2B21] px-5 text-[10px] uppercase tracking-widest text-[#FBFAF6] transition hover:bg-[#354C3A] disabled:cursor-not-allowed disabled:opacity-50">{ui(saveStatus === "saving" ? "Saving…" : "Add table")}</button>
        </form>
        {saveMessage && <p role={saveStatus === "error" ? "alert" : "status"} className={`mt-3 text-sm ${saveStatus === "error" ? "text-[#8A4038]" : "text-[#1B2B21]"}`}>{ui(saveMessage)}</p>}
        {tablesStatus === "loading" && <p className="mt-4 text-sm"><Translate>Loading tables…</Translate></p>}
        {tablesStatus === "error" && <p role="alert" className="mt-4 text-sm text-[#8A4038]"><Translate>Could not load tables.</Translate></p>}
        {tablesStatus === "ready" && !tables.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No physical tables have been configured yet.</Translate></p>}
        {tables.map((table) => <div key={table.id} className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B2B21]/10 py-3 text-sm">
          <div><p className="font-medium">{table.code}</p><p className="text-xs text-[#777B73]">{ui(table.area)} · {table.seats} {ui("seats")}</p></div>
          <AdminResourceEditor key={`${table.id}-${table.status}`} path={`/api/admin/data/dining/tables/${table.id}`} fields={tableFields} values={{ status: table.status }} onSaved={reload} />
        </div>)}
      </section>
      <AdminDataTable resource="dining" title="Table requests" columns={[["Guest","guest"],["Area","area"],["Party","partySize"],["Preferred time","scheduledAt"],["Status","status"]]} empty="No dining requests yet." />
    </div>
  </AdminLayout>;
}
