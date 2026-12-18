import Translate from "../components/Translate";

import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useLanguage } from "../context/LanguageContext";
import BrandMark from "../components/BrandMark";

function CustomerLogin() {
  const { ui, text } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading } = useCustomerAuth();
  const destination = location.state?.from || "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) return <p role="status" className="min-h-screen bg-[#F3F0E8] p-8"><Translate>Loading account…</Translate></p>;

  if (isAuthenticated) {
    return <Navigate to={destination} state={location.state} replace />;
  }

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const result = await login(email, password);

    setIsSubmitting(false);

    if (result.success) {
      navigate(destination, { state: location.state, replace: true });
    } else {
      setError(result.message);
    }
  };

  return (
    <main className="resort-auth min-h-screen bg-[#F3F0E8] text-[#1B2B21] md:grid md:grid-cols-2">
      <section className="resort-auth-visual relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#1B2B21] p-12 text-[#F3F0E8] md:flex">
        <img
          src="/images/resort-contact.jpg"
          alt="Franci.T Hills resort landscape"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-[#102117]/85" />

        <Link
          to="/"
          className="relative z-10 flex items-center gap-3 font-display text-xl tracking-[0.12em]"
        >
          <BrandMark variant="ivory" className="h-14 w-14" />
          FRANCI.T HILLS
        </Link>

        <div
          className="relative z-10 max-w-lg"
        >
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#C7AD83]">
            <Translate>Member experience</Translate>
          </p>

          <h1 className="mt-5 font-display text-5xl leading-tight">
            <Translate>Your journey</Translate>
            <br />
            {ui("begins here.")}
          </h1>

          <p className="mt-5 max-w-sm text-sm leading-7 text-white/60">
            {ui("Discover exclusive experiences and enjoy a more personalized stay at Franci.T Hills Golf & Resort.")}
          </p>
        </div>

        <p className="relative z-10 text-[9px] uppercase tracking-[0.2em] text-white/50">
          Franci.T Hills Golf & Resort
        </p>
      </section>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F3F0E8] px-6 py-12 md:px-12">
        <div
          aria-hidden="true"
          className="absolute bottom-10 right-12 hidden items-center gap-4 text-[9px] uppercase tracking-[0.22em] text-[#9A8054] lg:flex"
        >
          <span className="h-px w-16 bg-[#9A8054]/50" />
          <span>Franci.T Hills · Member access</span>
        </div>

        <div
          className="resort-auth-form relative z-10 w-full max-w-lg border border-[#1B2B21]/10 bg-[#FBFAF6] p-8 shadow-[0_18px_60px_rgba(27,43,33,0.08)] md:p-10"
        >
          <Link
            to="/"
            className="text-xs text-[#777B73] transition hover:text-[#1B2B21]"
          >
            <Translate>← Back to website</Translate>
          </Link>

          <div className="mt-12 border-l-2 border-[#9A8054] pl-5">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#9A8054]">
              <Translate>Member access</Translate>
            </p>

            <h2 className="mt-3 font-display text-4xl">
              <Translate>Welcome back</Translate>
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#777B73]">
              <Translate>Sign in to manage your reservations and membership.</Translate>
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-10 space-y-5">
            <div>
              <label
                htmlFor="customer-email"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Email address</Translate>
              </label>

              <input
                id="customer-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="your@email.com"
                className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#9A8054] focus:ring-1 focus:ring-[#9A8054]/30"
              />
            </div>

            <div>
              <label
                htmlFor="customer-password"
                className="mb-2 block text-[10px] uppercase tracking-[0.15em]"
              >
                <Translate>Password</Translate>
              </label>

              <input
                id="customer-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={text("Enter your password", "Nhập mật khẩu")}
                className="w-full border border-[#1B2B21]/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#9A8054] focus:ring-1 focus:ring-[#9A8054]/30"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-900/15 bg-red-900/5 p-3 text-xs leading-5 text-red-900"
              >
                {error}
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

          <Link to="/forgot-password" className="mt-4 inline-block text-xs text-[#777B73] underline underline-offset-4 transition hover:text-[#1B2B21]"><Translate>Forgot your password?</Translate></Link>

          <div className="mt-7 text-center text-sm text-[#777B73]">
            {ui("Don't have an account?")}{" "}
            <Link
              to="/register"
              state={location.state}
              className="font-medium text-[#1B2B21] underline underline-offset-4"
            >
              <Translate>Create an account</Translate>
            </Link>
          </div>

          <p className="mt-8 border-t border-[#1B2B21]/10 pt-5 text-[10px] leading-5 text-[#777B73]">
            <Translate>Your membership journey at Franci.T Hills starts here.</Translate>
          </p>
        </div>
      </section>
    </main>
  );
}

export default CustomerLogin;
