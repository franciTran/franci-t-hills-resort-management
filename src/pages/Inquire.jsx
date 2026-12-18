import Translate from "../components/Translate";

import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import { useLanguage } from "../context/LanguageContext";
import { publicContactDefaults } from "../data/publicContactDefaults";

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  inquiryType: "",
  preferredDate: "",
  message: "",
};

function Inquire() {
  const { text, ui } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contact, setContact] = useState({ contactPhone: "", contactEmail: "", cards: publicContactDefaults });

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/property/contact", { cache: "no-store" });
        if (!response.ok) throw new Error("Contact information unavailable");
        const data = await response.json();
        if (active) setContact(data);
      } catch {
        // Keep the existing content visible if the resort API is temporarily unavailable.
      }
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setSubmitted(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/inquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!response.ok) throw new Error((await response.json()).message);
      setSubmitted(true);
      setForm(initialForm);
    } catch (cause) {
      setError(ui(cause.message || "Could not send your inquiry."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Navbar />

      <main className="resort-public inquire-page">
        <div className="inquire-layout">
          {/* LEFT: RESORT IMAGE */}
          <Reveal className="inquire-image-reveal">
            <div className="inquire-image">
              <img
                src="/images/resort-contact.jpg"
                alt="Franci.T Hills Golf & Resort"
              />

              <div className="inquire-image-caption">
                <span>FRANCI.T HILLS</span>
                <p><Translate>A considered escape into nature.</Translate></p>
              </div>
            </div>
          </Reveal>

          {/* RIGHT: INTRODUCTION AND FORM */}
          <div className="inquire-main">
            <Reveal>
              <section className="inquire-hero">
                <p className="inquire-eyebrow">
                  <Translate>PERSONALIZED HOSPITALITY</Translate>
                </p>

                <h1><Translate>We'd love to hear from you.</Translate></h1>

                <p className="inquire-intro">
                  {text("Let us help you plan an exceptional stay at Franci.T Hills Golf & Resort.", "Hãy để chúng tôi giúp bạn lên kế hoạch cho kỳ nghỉ tại Franci.T Hills Golf & Resort.")}
                </p>
              </section>
            </Reveal>

            <Reveal delay={150}>
              <section className="inquire-content">
                

                <form
                  className="inquire-form"
                  onSubmit={handleSubmit}
                >
                  <div className="inquire-form-intro">
                    <p className="inquire-eyebrow">
                      <Translate>YOUR EXPERIENCE</Translate>
                    </p>

                    <h3><Translate>How may we assist you?</Translate></h3>

                    <p><Translate>Fields marked with * are required.</Translate></p>
                  </div>

                  <div className="inquire-fields">
                    <label className="inquire-field">
                      <span><Translate>FIRST NAME *</Translate></span>
                      <input
                        type="text"
                        name="firstName"
                        autoComplete="given-name"
                        placeholder={text("Your first name", "Tên của bạn")}
                        value={form.firstName}
                        onChange={handleChange}
                        required
                      />
                    </label>

                    <label className="inquire-field">
                      <span><Translate>LAST NAME *</Translate></span>
                      <input
                        type="text"
                        name="lastName"
                        autoComplete="family-name"
                        placeholder={text("Your last name", "Họ của bạn")}
                        value={form.lastName}
                        onChange={handleChange}
                        required
                      />
                    </label>

                    <label className="inquire-field">
                      <span><Translate>EMAIL ADDRESS *</Translate></span>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={handleChange}
                        required
                      />
                    </label>

                    <label className="inquire-field">
                      <span><Translate>PHONE NUMBER</Translate></span>
                      <input
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        placeholder={text("Your phone number (optional)", "Số điện thoại của bạn (không bắt buộc)")}
                        value={form.phone}
                        onChange={handleChange}
                      />
                    </label>

                    <label className="inquire-field">
                      <span><Translate>INQUIRY TYPE *</Translate></span>
                      <select
                        name="inquiryType"
                        value={form.inquiryType}
                        onChange={handleChange}
                        required
                      >
                        <option value="">
                          {text("Select an experience", "Chọn trải nghiệm")}
                        </option>
                        <option value="Accommodation">
                          {text("Accommodation", "Lưu trú")}
                        </option>
                        <option value="Golf">Golf</option>
                        <option value="Wellness">
                          {text("Wellness & Spa", "Chăm sóc sức khỏe & Spa")}
                        </option>
                        <option value="Dining">{text("Dining", "Ẩm thực")}</option>
                        <option value="Events">
                          {text("Events & Celebrations", "Sự kiện & Lễ kỷ niệm")}
                        </option>
                        <option value="Other">
                          {text("Other inquiries", "Yêu cầu khác")}
                        </option>
                      </select>
                    </label>

                    <label className="inquire-field">
                      <span><Translate>PREFERRED DATE</Translate></span>
                      <input
                        type="date"
                        name="preferredDate"
                        value={form.preferredDate}
                        onChange={handleChange}
                      />
                    </label>

                    <label className="inquire-field inquire-field-full">
                      <span><Translate>YOUR MESSAGE *</Translate></span>
                      <textarea
                        name="message"
                        rows="5"
                        placeholder={text("Tell us a little about your plans...", "Chia sẻ kế hoạch của bạn...")}
                        value={form.message}
                        onChange={handleChange}
                        required
                      />
                    </label>
                  </div>

                  <div className="inquire-form-footer">
                    <p>
                      {text("Our team will be happy to help you explore the possibilities.", "Đội ngũ của chúng tôi sẵn sàng giúp bạn tìm trải nghiệm phù hợp.")}
                    </p>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inquire-submit"
                    >
                      {text(isSubmitting ? "SENDING…" : "SEND INQUIRY", isSubmitting ? "ĐANG GỬI…" : "GỬI YÊU CẦU")}
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>

                  {submitted && (
                    <p className="inquire-success" role="status">
                      <Translate>Thank you. Your inquiry has been saved for our team to review.</Translate>
                    </p>
                  )}
                  {error && <p role="alert" className="inquire-success">{error}</p>}
                </form>
              </section>
            </Reveal>
          </div>
        </div>
        {/* DIRECT CONCIERGE & RESORT INFO */}
        <section className="px-5 pb-16 md:px-16">
          <div className="grid gap-5 border-t border-[#1B2B21]/10 pt-10 md:grid-cols-3">
            <article className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-7">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {text("LOCATION & ARRIVAL", "VỊ TRÍ & DI CHUYỂN")}
              </p>
              <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">
                {text(contact.cards.locationTitleEn, contact.cards.locationTitleVi)}
              </h2>
              <p className="mt-3 text-xs leading-6 text-[#62675F]">
                {text(contact.cards.locationDescriptionEn, contact.cards.locationDescriptionVi)}
              </p>
            </article>

            <article className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-7">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {text("CONCIERGE DESK", "LỄ TÂN & CONCIERGE 24/7")}
              </p>
              <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">
                {contact.contactPhone || contact.contactEmail || text("Contact us using the form", "Liên hệ qua biểu mẫu")}
              </h2>
              <p className="mt-3 text-xs leading-6 text-[#62675F]">
                {text(contact.cards.conciergeDescriptionEn, contact.cards.conciergeDescriptionVi)}
              </p>
            </article>

            <article className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-7">
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#A18456]">
                {text("OPERATING HOURS", "GIỜ PHỤC VỤ")}
              </p>
              <h2 className="mt-2 font-display text-2xl text-[#1B2B21]">
                {contact.cards.operatingHours}
              </h2>
              <p className="mt-3 text-xs leading-6 text-[#62675F]">
                {text(contact.cards.hoursDescriptionEn, contact.cards.hoursDescriptionVi)}
              </p>
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Inquire;
