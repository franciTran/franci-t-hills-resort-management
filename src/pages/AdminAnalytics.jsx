import Translate from "../components/Translate";
import AdminLayout from "../admin/components/AdminLayout";
import useCatalog from "../hooks/useCatalog";
import { useLanguage } from "../context/LanguageContext";

const services = [
  ["stay", "Hotel", "Khách sạn"], ["golf", "Golf", "Golf"],
  ["wellness", "Wellness", "Chăm sóc sức khỏe"], ["dining", "Dining", "Ẩm thực"],
  ["leisure", "Leisure", "Giải trí"], ["academy", "Golf Academy", "Học viện Golf"],
];
const states = [
  { key: "requested", en: "Pending", vi: "Chờ xử lý", color: "#B8945B" },
  { key: "confirmed", en: "Confirmed", vi: "Đã xác nhận", color: "#315842" },
  { key: "completed", en: "Completed", vi: "Hoàn tất", color: "#8AA28B" },
  { key: "other", en: "Other", vi: "Khác", color: "#B7B9B0" },
];

function bookingState(status) {
  return status === "requested" || status === "confirmed" || status === "completed" ? status : "other";
}

function recentDays(today, count) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || "")) return [];
  const end = new Date(`${today}T12:00:00Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - count + 1 + index);
    return date.toISOString().slice(0, 10);
  });
}

function bookingsFromReservations(reservations) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const firstDay = recentDays(today, 30)[0];
  const grouped = new Map();
  for (const booking of reservations) {
    const day = String(booking.createdAt || "").slice(0, 10);
    if (day < firstDay || day > today || !services.some(([type]) => type === booking.type)) continue;
    const key = `${booking.type}|${day}|${booking.status}`;
    const entry = grouped.get(key) || { service: booking.type, day, status: booking.status, total: 0 };
    entry.total += 1;
    grouped.set(key, entry);
  }
  return { today, rows: [...grouped.values()] };
}

function totalsByCurrency(rows = []) {
  return new Map(rows.map((row) => [row.currency, Number(row.total || 0)]));
}

export default function AdminAnalytics() {
  const { ui, language } = useLanguage();
  const { items: summary, status: summaryStatus } = useCatalog("summary", "/api/admin/data");
  const { items: reservations, status: activityStatus } = useCatalog("reservations", "/api/admin/data");
  const { items: finance, status: financeStatus } = useCatalog("financial-analytics", "/api/admin/data");
  const activity = activityStatus === "ready" ? bookingsFromReservations(reservations) : {};
  const vi = language === "vi";
  const formatMoney = (amount, currency) => `${new Intl.NumberFormat(vi ? "vi-VN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(amount || 0))} ${currency}`;
  const inventoryMap = totalsByCurrency(finance?.inventoryTotals);
  const expenseMap = totalsByCurrency(finance?.expenseTotals);
  const revenueMap = totalsByCurrency(finance?.revenueTotals);
  const currencies = [...new Set([...inventoryMap.keys(), ...expenseMap.keys(), ...revenueMap.keys()])];
  const activeCurrencies = currencies.length ? currencies : ["USD"];
  const byCategory = finance?.byCategory || [];
  const maxCategory = Math.max(1, ...byCategory.map((entry) => Number(entry.total || 0)));
  const recentSpending = finance?.recentSpending || [];
  const formatSpendingDescription = (entry) => {
    const match = entry.source === "inventory" && typeof entry.description === "string"
      ? /^(.+) \(\+([0-9.]+) ([^)]+)\)$/.exec(entry.description)
      : null;
    return match ? `${ui(match[1])} (+${match[2]} ${ui(match[3])})` : ui(entry.description);
  };
  const metrics = [["Customers", "customers"], ["Physical rooms", "rooms"], ["Open Tee Times", "openTeeTimes"], ["Pending requests", "pendingRequests"], ["Open tickets", "openTickets"], ["New inquiries", "newInquiries"]];
  const rows = activity.rows || [];
  const days = recentDays(activity.today, 14);
  const daily = days.map((day) => {
    const counts = Object.fromEntries(states.map(({ key }) => [key, 0]));
    for (const row of rows) if (row.day === day) counts[bookingState(row.status)] += Number(row.total);
    return { day, counts, total: Object.values(counts).reduce((sum, value) => sum + value, 0) };
  });
  const maxDay = Math.max(1, ...daily.map(({ total }) => total));
  const serviceCounts = Object.fromEntries(services.map(([key]) => [key, 0]));
  for (const row of rows) if (row.service in serviceCounts) serviceCounts[row.service] += Number(row.total);
  const maxService = Math.max(1, ...Object.values(serviceCounts));
  const totalBookings = Object.values(serviceCounts).reduce((sum, value) => sum + value, 0);
  const chartCard = "border border-[#1B2B21]/10 bg-[#FBFAF6] p-5 sm:p-6";

  return <AdminLayout title={vi ? "Phân tích" : "Analytics"} subtitle={vi ? "Số liệu thực từ cơ sở dữ liệu vận hành." : "Verified counts from the operational database."}>
    <div className="space-y-6">
      {summaryStatus === "error" && <p role="alert"><Translate>Could not load analytics.</Translate></p>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label={vi ? "Chỉ số vận hành" : "Operational metrics"}>
        {metrics.map(([label, key]) => <article key={key} className={`${chartCard} p-6`}>
          <p className="text-[9px] uppercase tracking-widest text-[#9A8060]">{ui(label)}</p>
          <p className="mt-4 font-display text-4xl">{summaryStatus === "ready" ? summary[key] : "—"}</p>
        </article>)}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]" aria-label={vi ? "Biểu đồ đặt chỗ" : "Booking charts"}>
        <article className={chartCard}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "HOẠT ĐỘNG ĐẶT CHỖ" : "BOOKING ACTIVITY"}</p>
              <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">{vi ? "Yêu cầu trong 14 ngày" : "Requests over 14 days"}</h2>
              <p className="mt-1 text-xs text-[#777B73]">{vi ? "Theo ngày gửi yêu cầu và trạng thái hiện tại" : "By request date and current status"}</p>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#555B54]">
              {states.map((state) => <span key={state.key} className="flex items-center gap-1.5"><span className="h-2 w-2" style={{ backgroundColor: state.color }} />{vi ? state.vi : state.en}</span>)}
            </div>
          </div>
          {activityStatus === "error" ? <p role="alert" className="mt-8 text-sm text-[#9B463D]">{vi ? "Không tải được biểu đồ đặt chỗ." : "Could not load booking charts."}</p>
            : activityStatus !== "ready" ? <p className="mt-8 text-sm text-[#777B73]">{vi ? "Đang tải dữ liệu..." : "Loading data..."}</p>
              : daily.every(({ total }) => total === 0) ? <p className="mt-8 border-t border-[#1B2B21]/10 py-12 text-center text-sm text-[#777B73]">{vi ? "Chưa có yêu cầu đặt chỗ trong 14 ngày qua." : "No booking requests in the past 14 days."}</p>
                : <div className="mt-7 grid h-56 grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 sm:gap-2" role="img" aria-label={vi ? "Biểu đồ số yêu cầu đặt chỗ theo ngày và trạng thái" : "Daily booking requests by current status"}>
                  {daily.map(({ day, counts, total }) => <div key={day} className="flex h-full min-w-0 flex-col items-center" title={`${day}: ${total} ${vi ? "yêu cầu" : "requests"}`}>
                    <div className="flex w-full flex-1 flex-col items-center justify-end border-b border-[#1B2B21]/15 pb-1">
                      {total > 0 && <span className="mb-1 text-[10px] text-[#555B54]">{total}</span>}
                      <div className="flex w-full max-w-9 flex-col justify-end" style={{ height: `${total / maxDay * 85}%` }}>
                        {states.slice().reverse().map(({ key, color }) => counts[key] > 0 && <div key={key} style={{ height: `${counts[key] / total * 100}%`, backgroundColor: color }} />)}
                      </div>
                    </div>
                    <span className="mt-2 text-[9px] text-[#777B73]">{day.slice(8)}</span>
                  </div>)}
                </div>}
          {activityStatus === "ready" && totalBookings > 0 && <p className="mt-5 text-[10px] text-[#777B73]">{vi ? "Các cột là số yêu cầu, không phải doanh thu hoặc số lượt sử dụng dịch vụ." : "Bars count requests, not revenue or completed service visits."}</p>}
        </article>

        <article className={chartCard}>
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "THEO DỊCH VỤ" : "BY SERVICE"}</p>
          <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">{vi ? "30 ngày gần đây" : "Past 30 days"}</h2>
          <p className="mt-1 text-xs text-[#777B73]">{vi ? "Tổng số yêu cầu đã gửi" : "Total requests submitted"}</p>
          {activityStatus === "ready" && totalBookings === 0 ? <p className="mt-8 border-t border-[#1B2B21]/10 py-12 text-center text-sm text-[#777B73]">{vi ? "Chưa có yêu cầu đặt chỗ trong 30 ngày qua." : "No booking requests in the past 30 days."}</p>
            : activityStatus === "ready" ? <div className="mt-7 space-y-4">
              {services.map(([key, en, vietnamese]) => <div key={key}>
                <div className="mb-1.5 flex justify-between gap-2 text-xs"><span>{vi ? vietnamese : en}</span><span className="font-medium tabular-nums">{serviceCounts[key]}</span></div>
                <div className="h-2 bg-[#E9E7DF]"><div className="h-full bg-[#315842]" style={{ width: `${serviceCounts[key] / maxService * 100}%` }} /></div>
              </div>)}
              <p className="border-t border-[#1B2B21]/10 pt-4 text-xs text-[#555B54]">{vi ? "Tổng cộng" : "Total"}: <strong>{totalBookings}</strong></p>
            </div> : <p className="mt-8 text-sm text-[#777B73]">{activityStatus === "error" ? (vi ? "Không tải được dữ liệu." : "Could not load data.") : (vi ? "Đang tải dữ liệu..." : "Loading data...")}</p>}
        </article>
      </section>
      <section className="space-y-4" aria-label={vi ? "Tài chính và chi tiêu" : "Financial & spending overview"}>
        <div>
          <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "TÀI CHÍNH & CHI TIÊU" : "FINANCIAL & SPENDING"}</p>
          <h2 className="mt-1 font-display text-2xl text-[#1B2B21]">{vi ? "Tổng quan dòng tiền chi tiêu" : "Spending & cashflow overview"}</h2>
        </div>
        {financeStatus === "error" && <p role="alert" className="text-sm text-[#9B463D]">{vi ? "Không tải được dữ liệu tài chính." : "Could not load financial analytics."}</p>}
        {activeCurrencies.map((currency) => {
          const inventorySpent = inventoryMap.get(currency) || 0;
          const operatingSpent = expenseMap.get(currency) || 0;
          const totalSpent = inventorySpent + operatingSpent;
          const collected = revenueMap.get(currency) || 0;
          const net = collected - totalSpent;
          return <div key={currency} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className={chartCard}>
              <p className="text-[9px] uppercase tracking-widest text-[#9A8060]">{vi ? `Chi nhập kho (${currency})` : `Inventory receipts (${currency})`}</p>
              <p className="mt-4 font-display text-3xl text-[#1B2B21] tabular-nums">{financeStatus === "ready" ? formatMoney(inventorySpent, currency) : "—"}</p>
            </article>
            <article className={chartCard}>
              <p className="text-[9px] uppercase tracking-widest text-[#9A8060]">{vi ? `Chi phí vận hành (${currency})` : `Operating expenses (${currency})`}</p>
              <p className="mt-4 font-display text-3xl text-[#1B2B21] tabular-nums">{financeStatus === "ready" ? formatMoney(operatingSpent, currency) : "—"}</p>
            </article>
            <article className={chartCard}>
              <p className="text-[9px] uppercase tracking-widest text-[#9A8060]">{vi ? `Tổng chi tiêu (${currency})` : `Total spending (${currency})`}</p>
              <p className="mt-4 font-display text-3xl text-[#9B463D] tabular-nums">{financeStatus === "ready" ? formatMoney(totalSpent, currency) : "—"}</p>
            </article>
            <article className={chartCard}>
              <p className="text-[9px] uppercase tracking-widest text-[#9A8060]">{vi ? `Doanh thu đã thu (${currency})` : `Collected revenue (${currency})`}</p>
              <p className="mt-4 font-display text-3xl text-[#315842] tabular-nums">{financeStatus === "ready" ? formatMoney(collected, currency) : "—"}</p>
              {financeStatus === "ready" && <p className="mt-2 text-[11px] text-[#555B54] tabular-nums">{vi ? "Chênh lệch Thu – Chi" : "Net"}: <strong className={net >= 0 ? "text-[#315842]" : "text-[#9B463D]"}>{net >= 0 ? "+" : ""}{formatMoney(net, currency)}</strong></p>}
            </article>
          </div>;
        })}

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)]">
          <article className={chartCard}>
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "PHÂN BỔ CHI TIÊU" : "SPENDING BREAKDOWN"}</p>
            <h3 className="mt-2 font-display text-2xl text-[#1B2B21]">{vi ? "Theo nhóm hàng & bộ phận" : "By category & department"}</h3>
            {financeStatus !== "ready" ? <p className="mt-6 text-sm text-[#777B73]">{vi ? "Đang tải dữ liệu..." : "Loading data..."}</p>
              : !byCategory.length ? <p className="mt-6 border-t border-[#1B2B21]/10 py-10 text-center text-sm text-[#777B73]">{vi ? "Chưa có dữ liệu chi tiêu." : "No spending recorded yet."}</p>
                : <div className="mt-6 space-y-4">
                  {byCategory.map((entry) => <div key={`${entry.source}:${entry.category}:${entry.currency}`}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate">{ui(entry.category)} <span className="text-[10px] text-[#777B73]">· {entry.source === "inventory" ? (vi ? "Nhập kho" : "Inventory") : (vi ? "Chi phí" : "Expense")}</span></span>
                      <span className="font-medium tabular-nums">{formatMoney(entry.total, entry.currency)}</span>
                    </div>
                    <div className="h-2 bg-[#E9E7DF]"><div className="h-full bg-[#B8945B]" style={{ width: `${Number(entry.total || 0) / maxCategory * 100}%` }} /></div>
                  </div>)}
                </div>}
          </article>

          <article className={chartCard}>
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{vi ? "GIAO DỊCH CHI TIÊU" : "SPENDING LOG"}</p>
            <h3 className="mt-2 font-display text-2xl text-[#1B2B21]">{vi ? "Chi tiêu gần đây" : "Recent spending"}</h3>
            {financeStatus !== "ready" ? <p className="mt-6 text-sm text-[#777B73]">{vi ? "Đang tải dữ liệu..." : "Loading data..."}</p>
              : !recentSpending.length ? <p className="mt-6 border-t border-[#1B2B21]/10 py-10 text-center text-sm text-[#777B73]">{vi ? "Chưa có khoản chi nào." : "No recent spending."}</p>
                : <div className="mt-4 max-h-80 divide-y divide-[#1B2B21]/10 overflow-y-auto pr-1">
                  {recentSpending.map((entry) => <div key={`${entry.source}:${entry.id}`} className="flex items-start justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#1B2B21]">{formatSpendingDescription(entry)}</p>
                      <p className="mt-0.5 text-[11px] text-[#777B73]">{ui(entry.category)} · {entry.source === "inventory" ? (vi ? "Nhập kho" : "Inventory") : (vi ? "Chi phí" : "Expense")}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-medium text-[#9B463D]">-{formatMoney(entry.amount, entry.currency)}</p>
                      <p className="mt-0.5 text-[10px] text-[#777B73]">{new Date(entry.occurredAt).toLocaleDateString(vi ? "vi-VN" : "en-US")}</p>
                    </div>
                  </div>)}
                </div>}
          </article>
        </div>
      </section>

      <p className="text-xs text-[#777B73]">{vi ? "Số liệu tài chính được tổng hợp trực tiếp từ phiếu nhập kho có đơn giá, chi phí vận hành (không tính khoản bị từ chối) và thanh toán đã hoàn tất." : "Financial figures are aggregated directly from priced inventory receipts, non-rejected expenses, and succeeded payments."}</p>
    </div>
  </AdminLayout>;
}
