import { useState } from "react";
import { useLanguage } from "../../context/LanguageContext";

export default function AdminResourceEditor({ path, fields, values, onSaved }) {
  const { ui } = useLanguage();
  const [draft, setDraft] = useState(values);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = fields.some((field) => draft[field.name] !== values[field.name]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(path, {
        method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fields.map((field) => [field.name, field.parse ? field.parse(draft[field.name]) : draft[field.name]]))),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not update resource.");
      onSaved();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setSaving(false);
    }
  };

  return <form onSubmit={save} className="flex flex-wrap items-center gap-2">
    {fields.map((field) => <label key={field.name} className="grid gap-1 text-[9px] uppercase tracking-widest text-[#806637]">{ui(field.label)}
      <select aria-label={ui(field.label)} value={draft[field.name]} onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))} className="min-h-9 border border-[#1B2B21]/20 bg-white px-2 text-xs normal-case tracking-normal text-[#1B2B21]">
        {field.options.map(([value, label]) => <option key={value} value={value}>{ui(label)}</option>)}
      </select>
    </label>)}
    <button type="submit" disabled={!changed || saving} className="min-h-9 self-end border border-[#1B2B21]/30 px-3 text-[9px] uppercase tracking-widest text-[#1B2B21] transition hover:bg-[#1B2B21] hover:text-[#FBFAF6] disabled:cursor-not-allowed disabled:opacity-40">{ui(saving ? "Saving…" : "Save")}</button>
    {error && <p role="alert" className="w-full text-xs text-[#8A4038]">{ui(error)}</p>}
  </form>;
}
