import { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";

function CustomerPoints() {
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/points", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Points unavailable"); return response.json(); })
      .then((rows) => { setHistory(rows); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, []);

  return <CustomerLayout title="Loyalty Points" subtitle="Your membership points and transaction history.">
    <div className="space-y-7">
      <section className="customer-depth-hero p-7 text-white md:p-10">
        <p className="text-[10px] uppercase tracking-[0.28em] text-white/60">FRANCI.T HILLS / LOYALTY</p>
        <p className="mt-8 text-sm text-white/65">{isVI ? "Điểm thưởng hiện có" : "Available points"}</p>
        <h2 className="mt-2 font-display text-5xl md:text-6xl">{Number(customer?.points || 0).toLocaleString(isVI ? "vi-VN" : "en-US")}</h2>
        <div className="mt-8 border-t border-white/15 pt-5 text-sm">{customer?.membership || (isVI ? "Chưa có hạng thành viên" : "No membership tier assigned")}</div>
      </section>
      <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
        <div className="border-b border-[#1B2B21]/10 px-6 py-5"><h2 className="font-display text-xl">{isVI ? "Lịch sử điểm thưởng" : "Points history"}</h2></div>
        {status === "loading" && <p className="p-6 text-sm">{isVI ? "Đang tải…" : "Loading…"}</p>}
        {status === "error" && <p role="alert" className="p-6 text-sm">{isVI ? "Không thể tải lịch sử điểm." : "Could not load points history."}</p>}
        {status === "ready" && !history.length && <p className="p-6 text-sm text-[#777B73]">{isVI ? "Chưa có giao dịch điểm thưởng." : "No points transactions yet."}</p>}
        {history.map((item) => <div key={item.id} className="flex justify-between gap-4 border-b border-[#1B2B21]/10 px-6 py-4 text-sm">
          <div><p>{item.reason}</p><time className="text-xs text-[#777B73]">{new Date(item.createdAt).toLocaleDateString(isVI ? "vi-VN" : "en-US")}</time></div>
          <strong className="font-display text-lg">{item.pointsDelta > 0 ? "+" : ""}{item.pointsDelta}</strong>
        </div>)}
      </section>
      <p className="text-xs text-[#777B73]">{isVI ? "Điểm được cộng từ các khoản thanh toán hợp lệ theo quy định đang được resort cấu hình. Tính năng đổi điểm chưa được mở." : "Eligible paid transactions earn points under the resort's configured rules. Point redemption is not available yet."}</p>
    </div>
  </CustomerLayout>;
}

export default CustomerPoints;
