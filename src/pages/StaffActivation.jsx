import Translate from "../components/Translate";
import BrandMark from "../components/BrandMark";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function StaffActivation() {
  const { ui } = useLanguage();
  const [invitation] = useState(() => window.location.hash.slice(1));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [accountId, token] = invitation.split(".");

  const activate = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/staff/activate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: Number(accountId), token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not activate account.");
      window.history.replaceState(null, "", window.location.pathname);
      setMessage("Your staff account is active. Your Spa manager can now include you in the team schedule.");
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  return <main className="resort-auth flex min-h-screen items-center justify-center bg-[#F3F0E8] px-6 py-12 text-[#1B2B21]">
    <div className="w-full max-w-md border border-[#1B2B21]/10 bg-[#FBFAF6] p-8 md:p-10">
      <Link to="/" className="flex items-center gap-2 font-display text-xl"><BrandMark className="h-12 w-12" />FRANCI.T HILLS GOLF & RESORT</Link>
      <p className="mt-10 text-[10px] uppercase tracking-[0.2em] text-[#9A8054]"><Translate>Staff invitation</Translate></p>
      <h1 className="mt-3 font-display text-4xl"><Translate>Activate your account</Translate></h1>
      <p className="mt-3 text-sm leading-6 text-[#777B73]"><Translate>Create a private password of at least 12 characters.</Translate></p>
      {!accountId || !token ? <p role="alert" className="mt-8 text-sm text-[#8A4038]"><Translate>Invitation link missing.</Translate></p> :
        <form onSubmit={activate} className="mt-8 space-y-5">
          <label className="grid gap-2 text-xs"><Translate>New password</Translate><input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-white px-4 py-3 text-sm" /></label>
          <label className="grid gap-2 text-xs"><Translate>Confirm password</Translate><input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="border border-[#1B2B21]/15 bg-white px-4 py-3 text-sm" /></label>
          {error && <p role="alert" className="text-sm text-[#8A4038]">{ui(error)}</p>}
          {message && <p role="status" className="text-sm">{ui(message)}</p>}
          <button type="submit" disabled={busy || Boolean(message)} className="w-full bg-[#1B2B21] px-5 py-4 text-[10px] uppercase tracking-widest text-white transition hover:bg-[#2B4032] disabled:opacity-50">{ui(busy ? "Activating…" : "Activate account")}</button>
        </form>}
    </div>
  </main>;
}
