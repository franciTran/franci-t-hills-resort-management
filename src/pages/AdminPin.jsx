import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import BrandMark from "../components/BrandMark";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function AdminPin() {
  const { isAuthenticated, isLoading, gate, adminUser, setPin, unlock, logout } = useAdminAuth();
  const { language } = useLanguage();
  const vi = language === "vi";
  const navigate = useNavigate();
  const [pin, setPinValue] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (gate?.pinConfigured && gate?.unlocked) return <Navigate to="/admin" replace />;

  const setup = !gate?.pinConfigured;
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (setup && /^(\d)\1{5}$/.test(pin)) {
      setError(vi ? "Không dùng 6 số giống nhau. Hãy chọn 6 chữ số khác nhau một chút." : "Do not use six identical digits. Choose a less repetitive PIN.");
      return;
    }
    if (setup && pin !== confirmation) {
      setError(vi ? "Hai lần nhập PIN chưa trùng nhau." : "The PINs do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await (setup ? setPin(pin) : unlock(pin));
      if (result.success) navigate("/admin", { replace: true });
      else setError(result.code === "PIN_WEAK" ? (vi ? "PIN phải có 6 chữ số và không được gồm 6 số giống nhau." : "Use six digits that are not all identical.") : result.message || (vi ? "Không thể xác nhận PIN." : "Could not verify PIN."));
    } catch {
      setError(vi ? "Không thể kết nối hệ thống." : "Could not connect to the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-auth-screen flex min-h-screen items-center justify-center px-5 py-10 text-[#1B2B21]">
      <section className="admin-auth-card w-full max-w-[440px] rounded-[30px] border border-white/70 bg-[#FAF9F4]/70 p-7 shadow-[0_22px_65px_rgba(18,39,26,0.16)] backdrop-blur-2xl sm:p-10">
        <div className="flex items-center gap-3 border-b border-[#1B2B21]/10 pb-6">
          <BrandMark className="h-11 w-11" />
          <div>
            <p className="font-display text-lg">Franci.T Hills</p>
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#9A8054]">{vi ? "Bảo vệ khu quản trị" : "Administrator security"}</p>
          </div>
        </div>
        <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-[#A18456]">{adminUser?.name}</p>
        <h1 className="mt-3 font-display text-3xl">{setup ? (vi ? "Tạo mã PIN quản trị" : "Create your admin PIN") : (vi ? "Nhập mã PIN" : "Enter your PIN")}</h1>
        <p className="mt-3 text-sm leading-6 text-[#626D63]">
          {setup ? (vi ? "Tạo PIN gồm 6 chữ số. Bạn sẽ dùng mã này mỗi khi quay lại khu quản trị từ website." : "Create a six-digit PIN for future entries to the admin workspace.") : (vi ? "Xác nhận PIN để quay lại khu quản trị." : "Verify your PIN to return to the admin workspace.")}
        </p>
        <form className="mt-8 space-y-4" onSubmit={submit}>
          <div>
            <label htmlFor="admin-pin" className="mb-2 block text-[10px] uppercase tracking-[0.14em]">{vi ? "Mã PIN 6 chữ số" : "Six-digit PIN"}</label>
            <input id="admin-pin" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required autoFocus value={pin} onChange={(event) => setPinValue(event.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full rounded-2xl border border-[#1B2B21]/15 bg-white/65 px-5 py-4 text-center text-2xl tracking-[0.45em] outline-none transition focus:border-[#A18456] focus:ring-4 focus:ring-[#B49A62]/15" />
          </div>
          {setup && <div>
            <label htmlFor="admin-pin-confirm" className="mb-2 block text-[10px] uppercase tracking-[0.14em]">{vi ? "Nhập lại PIN" : "Confirm PIN"}</label>
            <input id="admin-pin-confirm" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required value={confirmation} onChange={(event) => setConfirmation(event.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full rounded-2xl border border-[#1B2B21]/15 bg-white/65 px-5 py-4 text-center text-2xl tracking-[0.45em] outline-none transition focus:border-[#A18456] focus:ring-4 focus:ring-[#B49A62]/15" />
          </div>}
          {setup && <p className="text-xs leading-5 text-[#626D63]">{vi ? "Chọn 6 số không giống hệt nhau, ví dụ tránh 111111 hoặc 000000." : "Choose six digits that are not all identical; avoid 111111 or 000000."}</p>}
          {error && <p role="alert" className="rounded-xl bg-red-900/8 px-4 py-3 text-sm text-red-800">{error}</p>}
          <button disabled={busy || pin.length !== 6 || (setup && confirmation.length !== 6)} type="submit" className="w-full rounded-2xl bg-[#1B2B21] px-5 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#304735] disabled:cursor-not-allowed disabled:opacity-50">{busy ? (vi ? "Đang xác nhận..." : "Verifying...") : setup ? (vi ? "Lưu PIN và vào quản trị" : "Save PIN and enter") : (vi ? "Mở khu quản trị" : "Unlock admin")}</button>
        </form>
        <div className="mt-6 flex items-center justify-between text-xs text-[#626D63]">
          <Link to="/" className="hover:text-[#1B2B21]">{vi ? "← Về website" : "← Back to website"}</Link>
          <button type="button" onClick={async () => { await logout(); navigate("/admin/login", { replace: true }); }} className="hover:text-[#1B2B21]">{vi ? "Đăng nhập lại" : "Sign in again"}</button>
        </div>
      </section>
    </main>
  );
}
