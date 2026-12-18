import Translate from "../components/Translate";
import BrandMark from "../components/BrandMark";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function PasswordRecovery({ kind, reset = false }) {
  const { ui } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [token] = useState(() => window.location.hash.slice(1));
  const loginPath = kind === "admin" ? "/admin/login" : "/login";

  const submit = async (event) => {
    event.preventDefault();
    if (reset && password !== confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/password-reset/${reset ? "confirm" : "request"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { kind, token, password } : { kind, email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not process your request.");
      if (reset) window.history.replaceState(null, "", window.location.pathname);
      setMessage(reset ? "Password updated. Sign in with your new password." : result.message);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  return <main className="resort-auth min-h-screen bg-[#F3F0E8] text-[#1B2B21] md:grid md:grid-cols-2">
    <section className="hidden min-h-screen flex-col justify-between bg-[#1B2B21] p-12 text-[#F3F0E8] md:flex">
      <Link to="/" className="flex items-center gap-3 font-display text-xl tracking-[0.12em]"><BrandMark variant="ivory" className="h-14 w-14" />FRANCI.T HILLS GOLF & RESORT</Link>
      <div><p className="text-[10px] uppercase tracking-[0.3em] text-[#C7AD83]">{ui(kind === "admin" ? "Private administration" : "Member experience")}</p><h1 className="mt-5 font-display text-5xl leading-tight"><Translate>A thoughtful return.</Translate></h1><p className="mt-5 max-w-sm text-sm leading-7 text-white/60"><Translate>Restore access to your Franci.T Hills account.</Translate></p></div>
      <p className="text-[9px] uppercase tracking-[0.2em] text-white/40">Franci.T Hills Golf & Resort</p>
    </section>
    <section className="flex min-h-screen items-center justify-center px-6 py-12 md:px-12">
      <div className="w-full max-w-md">
        <Link to={loginPath} className="text-xs text-[#777B73] transition hover:text-[#1B2B21]"><Translate>← Back to sign in</Translate></Link>
        <p className="mt-14 text-[10px] uppercase tracking-[0.25em] text-[#9A8054]">{ui(kind === "admin" ? "Administrator access" : "Member access")}</p>
        <h1 className="mt-3 font-display text-4xl">{ui(reset ? "Set a new password" : "Forgot your password?")}</h1>
        <p className="mt-3 text-sm leading-6 text-[#777B73]">{ui(reset ? "Choose a new password of at least 12 characters." : "Enter your account email. If it exists, we will send a one-time reset link valid for 30 minutes.")}</p>
        {reset && !token ? <p role="alert" className="mt-8 text-sm text-[#8A4038]"><Translate>Reset link missing. Request a new link from the sign-in page.</Translate></p>
          : <form onSubmit={submit} className="mt-9 space-y-5">
            {!reset && <label className="grid gap-2 text-[10px] uppercase tracking-[0.15em]"><Translate>Email address</Translate><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm normal-case outline-none focus:border-[#1B2B21]" /></label>}
            {reset && <><label className="grid gap-2 text-[10px] uppercase tracking-[0.15em]"><Translate>New password</Translate><input required minLength="12" maxLength="128" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm normal-case outline-none focus:border-[#1B2B21]" /></label><label className="grid gap-2 text-[10px] uppercase tracking-[0.15em]"><Translate>Confirm password</Translate><input required minLength="12" maxLength="128" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-[#FBFAF6] px-4 py-3.5 text-sm normal-case outline-none focus:border-[#1B2B21]" /></label></>}
            {error && <p role="alert" className="border border-[#8A4038]/20 bg-[#8A4038]/5 p-3 text-sm text-[#8A4038]">{ui(error)}</p>}
            {message && <p role="status" className="border border-[#1B2B21]/15 bg-white p-3 text-sm">{ui(message)} {reset && <Link to={loginPath} className="underline underline-offset-4"><Translate>Sign in</Translate></Link>}</p>}
            <button type="submit" disabled={busy || Boolean(message)} className="w-full bg-[#1B2B21] px-5 py-4 text-[10px] uppercase tracking-[0.2em] text-white transition hover:bg-[#2B4032] disabled:opacity-50">{ui(busy ? "Please wait…" : reset ? "Update password" : "Send reset link")}</button>
          </form>}
      </div>
    </section>
  </main>;
}
