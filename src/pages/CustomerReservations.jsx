
import { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import { golfPhaseLabel } from "../utils/golfPhase";
import { academyPhaseLabel } from "../utils/academyPhase";

const typeLabels = {
  stay: ["Khách sạn", "Stay"],
  golf: ["Sân golf", "Golf"],
  wellness: ["Chăm sóc sức khỏe", "Wellness"],
  dining: ["Ẩm thực", "Dining"],
  leisure: ["Trải nghiệm giải trí", "Leisure"],
  academy: ["Học viện Golf", "Golf Academy"],
};

const statusLabels = {
  requested: ["Chờ xác nhận", "Awaiting confirmation"],
  confirmed: ["Đã xác nhận", "Confirmed"],
  cancelled: ["Đã hủy", "Cancelled"],
  completed: ["Hoàn tất", "Completed"],
};

function formatDate(value, language) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(language === "vi" ? "vi-VN" : "en-US", { timeZone: "UTC" });
}

function CustomerReservations() {
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";
  const [reservations, setReservations] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/reservations", { credentials: "same-origin", signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("Reservation history unavailable"); return response.json(); })
      .then((items) => { setReservations(items); setStatus("ready"); })
      .catch((error) => { if (error.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, []);

  return (
    <CustomerLayout
      title="My Reservations"
      subtitle="Manage your personal resort reservations."
    >
      {status !== "ready" ? (
        <p role={status === "error" ? "alert" : "status"} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-8 text-sm text-[#777B73]">
          {status === "error" ? (isVI ? "Không tải được lịch sử đặt chỗ." : "Could not load reservations.") : (isVI ? "Đang tải lịch sử đặt chỗ…" : "Loading reservations…")}
        </p>
      ) : reservations.length ? (
        <section className="grid gap-4 md:grid-cols-2">
          {reservations.map((item) => (
            <article key={`${item.type}-${item.id}`} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A8054]">{typeLabels[item.type]?.[isVI ? 0 : 1] || item.type} · #{item.id}</p>
              <h2 className="mt-3 font-display text-2xl text-[#1B2B21]">{isVI && item.service_vi ? item.service_vi : item.service}</h2>
              {item.type === "stay" && item.preferred_room_code && <p className="mt-2 text-xs text-[#62675F]">{isVI ? "Phòng mong muốn" : "Requested room"}: {item.preferred_room_code}</p>}
              <p className="mt-3 text-sm text-[#777B73]">
                {formatDate(item.preferred_date, language)}
                {item.type === "stay" && item.departure_date ? ` – ${formatDate(item.departure_date, language)}` : ""}
                {item.type === "golf" && (item.confirmedTime || item.preferredTime) ? ` · ${item.confirmedTime || item.preferredTime}` : ""}
                {item.type === "academy" && item.lessonTime ? ` · ${item.lessonTime}${item.lessonEndTime ? `–${item.lessonEndTime}` : ""}` : ""}
              </p>
              {item.type === "golf" && <p className="mt-2 text-xs text-[#62675F]">{item.playerCount} {isVI ? "người chơi" : "players"}{item.addOns ? ` · ${isVI ? "Dịch vụ đi kèm" : "Add-ons"}: ${item.addOns}` : ""}</p>}
              {item.type === "golf" && item.supplies && <p className="mt-1 text-xs text-[#62675F]">{isVI ? "Vật phẩm đi kèm" : "Supplies"}: {item.supplies}</p>}
              {item.type === "golf" && item.assignedStaff && <p className="mt-1 text-xs text-[#62675F]">{isVI ? "Nhân viên phụ trách" : "Golf employee"}: {item.assignedStaff} · {isVI ? "Dự kiến kết thúc" : "Scheduled end"}: {item.scheduledEndAt}</p>}
              {item.type === "academy" && item.instructor && <p className="mt-2 text-sm text-[#62675F]">{isVI ? "Giảng viên" : "Instructor"}: {item.instructor}</p>}
              <p className="mt-4 border-t border-[#1B2B21]/10 pt-4 text-xs uppercase tracking-[0.12em] text-[#6E6045]">{item.type === "golf" ? golfPhaseLabel(item.golfPhase || item.status, isVI) : item.type === "academy" ? academyPhaseLabel(item.academyPhase || item.status, isVI) : statusLabels[item.status]?.[isVI ? 0 : 1] || item.status}</p>
              {item.status === "cancelled" && item.status_reason && <p className="mt-2 text-sm text-[#777B73]">{isVI ? "Lý do: " : "Reason: "}{item.status_reason}</p>}
            </article>
          ))}
        </section>
      ) : <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-8 text-center md:p-14">
        <span className="material-symbols-outlined text-5xl text-[#9A8054]">
          calendar_month
        </span>

        <h2 className="mt-5 font-display text-2xl">
          {isVI ? "Bạn chưa có đặt chỗ nào" : "No reservations yet"}
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#777B73]">
          {isVI
            ? "Các đặt chỗ khách sạn, golf, wellness và nhà hàng của bạn sẽ hiển thị tại đây sau khi bạn thực hiện đặt dịch vụ."
            : "Your hotel, golf, wellness and dining reservations will appear here when you make a booking."}
        </p>

        <p className="mt-4 text-[10px] uppercase tracking-widest text-[#9A8054]">
          {isVI ? "Lịch sử đặt chỗ" : "Reservation history"}
        </p>
      </section>}
    </CustomerLayout>
  );
}

export default CustomerReservations;
