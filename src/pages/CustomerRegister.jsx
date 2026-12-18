import Translate from "../components/Translate";
import BrandMark from "../components/BrandMark";

import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useLanguage } from "../context/LanguageContext";

function CustomerRegister() {
  const { text, ui } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, isAuthenticated, isLoading } = useCustomerAuth();
  const destination = location.state?.from || "/account";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  if (isLoading) return <p role="status" className="min-h-screen bg-[#F3F0E8] p-8"><Translate>Loading account…</Translate></p>;

  if (isAuthenticated) {
    return <Navigate to={destination} state={location.state} replace />;
  }

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError(text("Password must be at least 6 characters.", "Mật khẩu phải có ít nhất 6 ký tự."));
      return;
    }

    if (password !== confirmPassword) {
      setError(text("Passwords do not match.", "Mật khẩu xác nhận không khớp."));
      return;
    }

    const result = await register(name, email, password);

    if (result.success) {
      navigate(destination, { state: location.state, replace: true });
    } else {
      setError(result.message);
    }
  };

  return (
    <main className="resort-auth min-h-screen bg-[#F3F0E8] text-[#1B2B21] md:grid md:grid-cols-2">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#1B2B21] p-12 text-[#F3F0E8] md:flex">
        <Link to="/" className="flex items-center gap-3 font-display text-xl tracking-[0.12em]">
          <BrandMark variant="ivory" className="h-14 w-14" />
          FRANCI.T HILLS
        </Link>

        <div className="max-w-lg">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#C7AD83]">
            <Translate>Become a member</Translate>
          </p>

          <h1 className="mt-5 font-display text-5xl leading-tight">
            Experience
            <br />
            <Translate>more, together.</Translate>
          </h1>

          <p className="mt-5 max-w-sm text-sm leading-7 text-white/60">
            {ui("Join Franci.T Hills and discover a world of exceptional hospitality and exclusive privileges.")}
          </p>
        </div>

        <p className="text-[9px] uppercase tracking-[0.2em] text-white/40">
          Franci.T Hills Golf & Resort
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-6 py-12 md:px-12">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="text-xs text-[#777B73] hover:text-[#1B2B21]"
          >
            <Translate>← Back to website</Translate>
          </Link>

          <div className="mt-10">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#9A8054]">
              <Translate>Membership registration</Translate>
            </p>

            <h2 className="mt-3 font-display text-4xl">
              <Translate>Create account</Translate>
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#777B73]">
              <Translate>Become a member of Franci.T Hills.</Translate>
            </p>
          </div>

          <form onSubmit={handleRegister} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="customer-name"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Full name</Translate>
              </label>

              <input
                id="customer-name"
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={text("Your full name", "Họ và tên của bạn")}
                className="w-full border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm outline-none focus:border-[#1B2B21]"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Email address</Translate>
              </label>

              <input
                id="register-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="your@email.com"
                className="w-full border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm outline-none focus:border-[#1B2B21]"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Password</Translate>
              </label>

              <input
                id="register-password"
                type="password"
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={text("At least 6 characters", "Ít nhất 6 ký tự")}
                className="w-full border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm outline-none focus:border-[#1B2B21]"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Confirm password</Translate>
              </label>

              <input
                id="confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={text("Re-enter your password", "Nhập lại mật khẩu")}
                className="w-full border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm outline-none focus:border-[#1B2B21]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-900/15 bg-red-900/5 p-3 text-xs text-red-900"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-3 bg-[#1B2B21] px-5 py-4 text-[10px] uppercase tracking-[0.2em] text-white transition hover:bg-[#2B4032]"
            >
              <Translate>Create account</Translate>
              <span className="material-symbols-outlined text-base">
                arrow_forward
              </span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#777B73]">
            {ui("Already a member?")}{" "}
            <Link
              to="/login"
              state={location.state}
              className="font-medium text-[#1B2B21] underline underline-offset-4"
            >
              <Translate>Sign in</Translate>
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default CustomerRegister;
