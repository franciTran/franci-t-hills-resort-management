import Translate from "../components/Translate";
import BrandMark from "../components/BrandMark";

import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useLanguage } from "../context/LanguageContext";

function AdminLogin() {
  const { text, ui } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading } = useAdminAuth();
  const isSwitchingAccount = Boolean(location.state?.switchAccount);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) return null;

  if (isAuthenticated && !isSwitchingAccount) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const result = await login(email, password);
    setIsSubmitting(false);

    if (result.success) {
      navigate("/admin", { replace: true });
    } else {
      setError(
        result.message ||
          "Admin authentication is not configured yet."
      );
    }
  };

  return (
    <main className="resort-auth admin-auth-screen min-h-screen text-[#1B2B21] md:grid md:grid-cols-2">
      <section className="resort-auth-visual admin-auth-visual relative hidden min-h-screen flex-col justify-between overflow-hidden p-12 text-[#F3F0E8] md:flex">
        <Link to="/" className="relative z-10 flex items-center gap-3 font-display text-xl tracking-[0.12em]">
          <BrandMark variant="ivory" className="h-14 w-14" />
          FRANCI.T HILLS
        </Link>

        <div className="relative z-10 max-w-lg">
          <div className="mb-8 flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-[#C7AD83]">
            <span className="h-px w-10 bg-[#C7AD83]/70" aria-hidden="true" />
            {text("Private resort operations", "Không gian điều hành resort")}
          </div>
          <h1 className="font-display text-4xl leading-tight lg:text-5xl">
            {text("Behind every", "Phía sau mỗi")}
            <br />
            {text("exceptional stay.", "kỳ nghỉ trọn vẹn.")}
          </h1>
          <p className="mt-6 max-w-sm text-sm leading-7 text-white/70">
            {text("A dedicated workspace for caring for every guest and every detail at Franci.T Hills.", "Không gian điều hành để chăm chút từng vị khách và từng chi tiết tại Franci.T Hills.")}
          </p>
        </div>

        <p className="relative z-10 border-t border-white/15 pt-5 text-[9px] uppercase tracking-[0.2em] text-white/55">
          Franci.T Hills <span className="mx-2 text-[#C7AD83]">/</span> {text("Management workspace", "Khu vực quản trị")}
        </p>
      </section>

      <section className="admin-auth-access flex min-h-screen items-center justify-center px-6 py-12 md:px-12">
        <div className="resort-auth-form admin-auth-card w-full max-w-md p-7 sm:p-9">
          <div className="mb-8 flex items-center gap-2 border-b border-[#1B2B21]/10 pb-5 text-[9px] font-medium uppercase tracking-[0.18em] text-[#7A815F]">
            <span className="material-symbols-outlined text-lg text-[#9A8054]" aria-hidden="true">verified_user</span>
            {text("Private access · Franci.T Hills", "Truy cập nội bộ · Franci.T Hills")}
          </div>
          <Link
            to="/"
            className="text-xs text-[#777B73] transition hover:text-[#1B2B21]"
          >
            <Translate>← Back to website</Translate>
          </Link>

          <div className="mt-9">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#9A8054]">
              {ui(isSwitchingAccount ? "Switch administrator" : "Administrator access")}
            </p>
            <h2 className="mt-3 font-display text-3xl lg:text-4xl">
              {isSwitchingAccount ? ui("Use another account") : text("Welcome, administrator.", "Chào mừng quản trị viên.")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#777B73]">
              {ui(isSwitchingAccount
                ? "Sign in with another administrator account to continue."
                : "Sign in to access the management workspace.")}
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-9 space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Email address</Translate>
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                className="w-full border border-[#1B2B21]/15 bg-white/75 px-4 py-3.5 text-sm outline-none transition focus:border-[#9A8054] focus:ring-2 focus:ring-[#9A8054]/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Password</Translate>
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={text("Enter your password", "Nhập mật khẩu")}
                className="w-full border border-[#1B2B21]/15 bg-white/75 px-4 py-3.5 text-sm outline-none transition focus:border-[#9A8054] focus:ring-2 focus:ring-[#9A8054]/15"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-900/15 bg-red-900/5 p-3 text-xs leading-5 text-red-900"
              >
                {ui(error)}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-3 bg-[#1B2B21] px-5 py-4 text-[10px] uppercase tracking-[0.2em] text-white transition hover:bg-[#2B4032] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ui(isSubmitting ? "Signing in..." : "Sign in")}
              <span className="material-symbols-outlined text-base">
                arrow_forward
              </span>
            </button>
          </form>

          <Link to="/admin/forgot-password" className="mt-4 inline-block text-xs text-[#777B73] underline underline-offset-4 transition hover:text-[#1B2B21]"><Translate>Forgot your password?</Translate></Link>

          <p className="mt-8 border-t border-[#1B2B21]/10 pt-5 text-[10px] leading-5 text-[#777B73]">
            {text("Authorized administrators only. Access must be verified before entering the management workspace.", "Chỉ quản trị viên được cấp quyền mới có thể truy cập. Hệ thống sẽ xác thực tài khoản trước khi vào khu vực quản lý.")}
          </p>
        </div>
      </section>
    </main>
  );
}

export default AdminLogin;
