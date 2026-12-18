import { cloneElement, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import useCatalog from "../hooks/useCatalog";
import formatCurrency from "../utils/formatCurrency";


function CustomerGolfAcademy() {
  const { items: programs, status } = useCatalog("academy");
  const { customer } = useCustomerAuth();
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";
  const [programId, setProgramId] = useState("");
  const [level, setLevel] = useState("beginner");
  const [format, setFormat] = useState("private");
  const [participants, setParticipants] = useState("1");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSlot, setSubmittedSlot] = useState("");

  useEffect(() => { if (programs.length && !programId) setProgramId(programs[0].id); }, [programs, programId]);

  const selectedProgram = programs.find((program) => program.id === programId);
  const text = (english, vietnamese) => (isVI ? vietnamese : english);
  const lastStartMinutes = 20 * 60 - Number(selectedProgram?.durationMinutes || 0);
  const lastStartTime = `${String(Math.floor(lastStartMinutes / 60)).padStart(2, "0")}:${String(lastStartMinutes % 60).padStart(2, "0")}`;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedProgram) { setMessage(text("Program is unavailable.", "Chương trình không khả dụng.")); return; }
    if (new Date(`${date}T${time}:00+07:00`).getTime() <= Date.now()) {
      setMessage(text("Choose a future lesson time.", "Hãy chọn giờ học trong tương lai."));
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/customer/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ type: "academy", programId, date, time, skillLevel: level, lessonFormat: format, participants: Number(participants), notes }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setSubmittedSlot(`${programId}|${date}|${time}`);
      setMessage(result.existing
        ? text(`Request #${result.id} already exists for this lesson time.`, `Yêu cầu #${result.id} đã tồn tại cho giờ học này; không tạo thêm.`)
        : result.status === "confirmed"
          ? text(`Lesson #${result.id} confirmed with ${result.instructor}.`, `Buổi học #${result.id} đã xác nhận với ${result.instructor}.`)
          : text(`Request #${result.id} saved; awaiting confirmation.`, `Đã lưu yêu cầu #${result.id}; đang chờ xác nhận.`));
    } catch (error) { setMessage(error.message || text("Could not save request.", "Không lưu được yêu cầu.")); }
    finally { setIsSubmitting(false); }
  }

  return (
    <CustomerLayout
      title={text("Golf Academy", "Học viện Golf")}
      subtitle={text("Explore lesson programmes and request a session tailored to you.", "Khám phá chương trình học và gửi yêu cầu buổi học phù hợp với bạn.")}
    >
      <div className="space-y-7">
        <section className="customer-depth-hero relative overflow-hidden p-7 text-[#F8F6F0] md:p-10">
          <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_80%_30%,rgba(199,173,131,0.3),transparent_54%)] lg:block" />
          <div className="relative max-w-2xl">
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#D1C7A8]">FRANCI.T HILLS · GOLF ACADEMY</p>
            <h2 className="mt-4 font-display text-3xl leading-tight md:text-4xl">{text("Refine every stroke.", "Tinh chỉnh từng cú đánh.")}</h2>
            <p className="mt-3 max-w-xl text-xs leading-6 text-white/75">
              {text("From first foundations to on-course strategy, shape a learning journey around your goals.", "Từ những nền tảng đầu tiên đến chiến thuật trên sân, xây dựng hành trình học phù hợp với mục tiêu của bạn.")}
            </p>
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{text("Lesson programmes", "Chương trình học")}</p>
              <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">{text("What would you like to improve?", "Bạn muốn cải thiện điều gì?")}</h2>
            </div>
            <p className="max-w-sm text-xs leading-5 text-[#777B73]">{text("Choose a focus so Golf Operations can prepare the right lesson.", "Chọn một mục tiêu để Golf Operations chuẩn bị buổi học phù hợp.")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {status !== "ready" && <p role={status === "error" ? "alert" : "status"} className="text-xs text-[#777B73]">{status === "error" ? "Could not load programs." : "Loading programs…"}</p>}
            {programs.map((program) => {
              const isSelected = programId === program.id;
              return (
                <button key={program.id} type="button" aria-pressed={isSelected} onClick={() => setProgramId(program.id)} className={`min-h-48 border p-5 text-left transition-all duration-300 ${isSelected ? "border-[#1B2B21] bg-[#1B2B21] text-[#F8F6F0] shadow-[0_12px_28px_rgba(27,43,33,0.14)]" : "border-[#1B2B21]/10 bg-[#FBFAF6] text-[#1B2B21] hover:-translate-y-1 hover:border-[#9A8060]"}`}>
                  <span className={`material-symbols-outlined text-2xl ${isSelected ? "text-[#D1C7A8]" : "text-[#9A8060]"}`}>sports_golf</span>
                  <h3 className="mt-7 font-display text-xl">{isVI ? program.nameVI || program.name : program.name}</h3>
                  <p className={`mt-2 text-xs leading-5 ${isSelected ? "text-white/70" : "text-[#777B73]"}`}>{isVI ? program.descriptionVI || program.description : program.description}</p>
                  {program.durationMinutes && <p className={`mt-3 text-xs ${isSelected ? "text-white/70" : "text-[#777B73]"}`}>{program.durationMinutes} {text("min per lesson", "phút mỗi buổi")}</p>}
                  {formatCurrency(program.priceAmount, program.priceCurrency) && <p className="mt-4 font-display text-lg">{text("Guide price", "Giá tham khảo")} {formatCurrency(program.priceAmount, program.priceCurrency)} / {text("learner · lesson", "người · buổi")}</p>}
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-4 border-y border-[#1B2B21]/10 py-5 md:grid-cols-3 md:py-6">
          {[
            ["01", text("Choose your focus", "Chọn mục tiêu"), text("Tell us which part of your game matters most.", "Cho biết kỹ năng bạn muốn cải thiện.")],
            ["02", text("Share your preferred time", "Gửi thời gian mong muốn"), text("Select a date and time that work for your schedule.", "Chọn ngày và khung giờ phù hợp với lịch trình.")],
            ["03", text("Receive confirmation", "Nhận xác nhận"), text("An available instructor is assigned immediately and the lesson is confirmed.", "Hệ thống xếp giảng viên còn trống và xác nhận buổi học ngay.")],
          ].map(([number, title, body]) => (
            <article key={number} className="border-l border-[#9A8060]/50 px-5 py-2">
              <p className="text-[9px] tracking-[0.2em] text-[#9A8060]">{number}</p>
              <h3 className="mt-2 font-display text-lg text-[#1B2B21]">{title}</h3>
              <p className="mt-2 text-xs leading-5 text-[#777B73]">{body}</p>
            </article>
          ))}
        </section>

        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5 md:px-7 md:py-6">
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{text("Lesson request", "Yêu cầu buổi học")}</p>
            <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">{text("Plan your lesson with the Academy", "Lên lịch cùng Golf Academy")}</h2>
          </div>
          <form onSubmit={handleSubmit} className="grid gap-5 p-5 md:grid-cols-2 md:p-7">
            <Field label={text("Lesson focus", "Mục tiêu buổi học")}><select value={programId} onChange={(event) => setProgramId(event.target.value)}>{programs.map((program) => <option key={program.id} value={program.id}>{isVI ? program.nameVI || program.name : program.name}</option>)}</select></Field>
            <Field label={text("Current level", "Trình độ hiện tại")}><select value={level} onChange={(event) => setLevel(event.target.value)}><option value="beginner">{text("Beginner", "Mới bắt đầu")}</option><option value="developing">{text("Developing player", "Đang phát triển")}</option><option value="experienced">{text("Experienced player", "Đã có kinh nghiệm")}</option></select></Field>
            <Field label={text("Lesson format", "Hình thức học")}><select value={format} onChange={(event) => setFormat(event.target.value)}><option value="private">{text("Private lesson", "Buổi học cá nhân")}</option><option value="shared">{text("Shared lesson", "Buổi học cùng người thân/bạn bè")}</option><option value="advice">{text("Let the Academy advise", "Để Học viện tư vấn")}</option></select></Field>
            <Field label={text("Number of learners", "Số người học")}><select value={participants} onChange={(event) => setParticipants(event.target.value)}>{[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} {text(count === 1 ? "learner" : "learners", "người")}</option>)}</select></Field>
            <Field label={text("Preferred date", "Ngày mong muốn")}><input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} /></Field>
            <Field label={text("Preferred time", "Thời gian mong muốn")}><input required type="time" min="07:00" max={lastStartTime} value={time} onChange={(event) => setTime(event.target.value)} /></Field>
            <p className="-mt-3 text-xs text-[#777B73] md:col-span-2">{text("Lessons run from 07:00 and finish by 20:00.", "Buổi học bắt đầu từ 07:00 và kết thúc trước 20:00.")}</p>
            <ReadOnlyField label={text("Member", "Thành viên")} value={customer?.name || text("Member", "Thành viên")} />
            <ReadOnlyField label={text("Contact email", "Email liên hệ")} value={customer?.email || "—"} />
            <label className="text-xs text-[#555B54] md:col-span-2">{text("Lesson notes", "Ghi chú cho buổi học")}
              <textarea rows="5" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={text("For example: goals, current experience or any special requests...", "Ví dụ: mục tiêu, kinh nghiệm hiện tại hoặc yêu cầu đặc biệt...")} className="academy-input mt-2 resize-y leading-6" />
            </label>
            <div className="md:col-span-2"><button type="submit" disabled={isSubmitting || submittedSlot === `${programId}|${date}|${time}`} className="bg-[#1B2B21] px-6 py-4 text-[10px] uppercase tracking-[0.15em] text-[#F8F6F0] transition hover:bg-[#304735] disabled:cursor-not-allowed disabled:opacity-50">{text("Send lesson request", "Gửi yêu cầu buổi học")}</button>{message && <p role="status" className="mt-4 text-xs text-[#6E6045]">{message}</p>}</div>
          </form>
        </section>

        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="border-b border-[#1B2B21]/10 px-5 py-5 md:px-7 md:py-6"><p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">{text("My activity", "Hoạt động của tôi")}</p><h2 className="mt-2 font-display text-2xl text-[#1B2B21]">{text("My lesson requests", "Yêu cầu buổi học của tôi")}</h2></div>
          <div className="p-8 text-center md:p-10"><p className="font-display text-xl text-[#1B2B21]">{text("See your saved lesson requests", "Xem yêu cầu buổi học đã lưu")}</p><Link to="/account/reservations" className="mt-3 inline-block border-b border-[#1B2B21] pb-1 text-xs text-[#1B2B21]">{text("View reservations", "Xem lịch sử đặt chỗ")}</Link></div>
        </section>
      </div>
    </CustomerLayout>
  );
}

function Field({ label, children }) {
  return (
    <label className="text-xs text-[#555B54]">
      {label}
      {cloneElement(children, { className: "academy-input mt-2" })}
    </label>
  );
}

function ReadOnlyField({ label, value }) {
  return <div className="text-xs text-[#555B54]">{label}<p className="mt-2 truncate border border-[#1B2B21]/10 bg-[#F3F0E8] px-3 py-3 text-[#1B2B21]">{value}</p></div>;
}

export default CustomerGolfAcademy;
