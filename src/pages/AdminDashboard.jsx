import Translate from "../components/Translate";
import { Link } from "react-router-dom";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const tiles = [
  ["Customer accounts", "customers", "people", "/admin/customers"],
  ["Pending service requests", "pendingRequests", "calendar_month", "/admin/reservations"],
  ["Physical rooms", "rooms", "hotel", "/admin/hotel"],
  ["Open Tee Times", "openTeeTimes", "golf_course", "/admin/golf"],
  ["Open support tickets", "openTickets", "support_agent", "/admin/customers"],
  ["New inquiries", "newInquiries", "mail", "/admin/customers"],
];

function AdminDashboard() {
  const { ui } = useLanguage();
  const { items: summary, status } = useCatalog("summary", "/api/admin/data");
  const { items: reservations, status: bookingsStatus } = useCatalog("reservations", "/api/admin/data");
  return <AdminLayout title="Operations Overview" subtitle="Current resort activity recorded in the database.">
    <div className="space-y-7">
      <div><p className="text-[10px] uppercase tracking-[0.2em] text-[#9A8060]">FRANCI.T HILLS / OPERATIONS</p><h2 className="mt-2 font-display text-3xl"><Translate>Today at the estate</Translate></h2><p className="mt-2 text-xs text-[#777B73]"><Translate>Counts reflect saved records. Inventory and schedules appear only after they are configured.</Translate></p></div>
      {status === "error" && <p role="alert"><Translate>Could not load current operations.</Translate></p>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{tiles.map(([label, key, icon, href]) => <Link key={key} to={href} className="group border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 transition hover:-translate-y-1 hover:border-[#A18456]/60 hover:shadow-md"><div className="flex items-center justify-between"><p className="text-[9px] uppercase tracking-[0.18em] text-[#9A8060]">{ui(label)}</p><span className="material-symbols-outlined text-xl text-[#A18456]">{icon}</span></div><p className="mt-5 font-display text-4xl">{status === "ready" ? summary[key] : "—"}</p></Link>)}</section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl"><Translate>Recent requests</Translate></h2><Link to="/admin/reservations" className="border-b border-[#1B2B21] text-[10px] uppercase tracking-widest"><Translate>View all</Translate></Link></div>
        {bookingsStatus === "error" && <p role="alert" className="mt-4"><Translate>Could not load requests.</Translate></p>}
        {bookingsStatus === "ready" && !reservations.length && <p className="mt-4 text-sm text-[#777B73]"><Translate>No service requests yet.</Translate></p>}
        {reservations.slice(0, 6).map((item) => <div key={`${item.type}-${item.id}`} className="mt-4 grid gap-2 border-t border-[#1B2B21]/10 pt-4 text-sm sm:grid-cols-4"><span>{item.guest}</span><span>{ui(item.service)}</span><span className="capitalize">{ui(item.type)}</span><span className="capitalize">{ui(item.status)}</span></div>)}
      </section>
    </div>
  </AdminLayout>;
}

export default AdminDashboard;
