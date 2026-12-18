import { useState, useEffect, useCallback } from "react";
import { HRSidebar } from "../../components/layout/HRSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast, errorMessage } from "../../components/ui/Toast";
import { Spinner, ErrorState } from "../../components/ui/States";
import api from "../../services/api";

const WAGE_FIELDS = ["dba", "mailing_address", "payday", "workers_comp_carrier", "workers_comp_address", "workers_comp_phone", "workers_comp_policy"];

function TextField({ id, label, hint, value, onChange, disabled, required, placeholder, textarea, type = "text" }) {
  const Tag = textarea ? "textarea" : "input";
  return (
    <div>
      <label htmlFor={id} className="block text-label-lg text-on-surface mb-1.5">{label}{required && " *"}</label>
      <Tag id={id} type={textarea ? undefined : type} rows={textarea ? 2 : undefined}
        required={required} disabled={disabled} placeholder={placeholder}
        className={`input-field disabled:opacity-60 disabled:cursor-not-allowed ${textarea ? "resize-none" : ""}`}
        value={value || ""} onChange={e => onChange(e.target.value)} />
      {hint && <p className="text-label-sm text-secondary mt-1">{hint}</p>}
    </div>
  );
}

export default function CompanySettings() {
  const { user } = useAuth();
  const toast = useToast();
  const isOwner = user?.role === "owner";

  const [form, setForm] = useState({ name: "", address: "", phone: "", email: "" });
  const [wage, setWage] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingWage, setSavingWage] = useState(false);

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    api.get("/hr/settings")
      .then(r => {
        const d = r.data || {};
        setForm({ name: d.name || "", address: d.address || "", phone: d.phone || "", email: d.email || "" });
        setWage(Object.fromEntries(WAGE_FIELDS.map(k => [k, d[k] || ""])));
      })
      .catch(async err => setLoadError(await errorMessage(err, "Company settings could not be loaded.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setW = (k, v) => setWage(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/hr/settings", form, { retryOnce: true });
      toast.success("Company information saved.");
    } catch (err) {
      toast.error(await errorMessage(err, "Company information could not be saved."));
    } finally { setSaving(false); }
  };

  const handleWageSubmit = async (e) => {
    e.preventDefault();
    setSavingWage(true);
    try {
      await api.put("/hr/settings/wage-notice", wage, { retryOnce: true });
      toast.success("Wage notice details saved. New and reopened wage notices will use them.");
    } catch (err) {
      toast.error(await errorMessage(err, "Wage notice details could not be saved."));
    } finally { setSavingWage(false); }
  };

  const workersCompSet = !!wage.workers_comp_carrier;

  return (
    <div className="flex min-h-screen bg-surface">
      <HRSidebar />
      <main className="lg:ml-64 flex-1 p-4 lg:p-8 mt-14 lg:mt-0 max-w-3xl">
        <div className="mb-8">
          <h1 className="font-headline font-bold text-2xl sm:text-display-lg text-on-surface">Company Settings</h1>
          <p className="text-secondary text-body-md mt-1">
            These details are used in every onboarding document and in the California wage notice.
          </p>
        </div>

        {loading ? (
          <div className="card"><Spinner className="py-20" /></div>
        ) : loadError ? (
          <div className="card"><ErrorState message={loadError} onRetry={load} /></div>
        ) : (
          <div className="space-y-6">
            {/* Company information (owner only) */}
            <form onSubmit={handleSubmit} className="card space-y-4">
              <div className="pb-3 border-b border-outline-variant">
                <h2 className="font-headline font-semibold text-headline-sm text-on-surface">Company Information</h2>
                {!isOwner && (
                  <p className="text-body-md text-secondary mt-1 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base" aria-hidden="true">lock</span>
                    Only the Owner can change these.
                  </p>
                )}
              </div>
              <TextField id="company-name" label="Legal Company Name" required disabled={!isOwner}
                value={form.name} onChange={v => set("name", v)} placeholder="Angel Trans LLC" />
              <TextField id="company-address" label="Physical Address of Main Office" required textarea disabled={!isOwner}
                value={form.address} onChange={v => set("address", v)} placeholder="Street, city, state, ZIP" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextField id="company-phone" label="Phone Number" required disabled={!isOwner}
                  value={form.phone} onChange={v => set("phone", v)} placeholder="(916) 000-0000" />
                <TextField id="company-email" label="HR Email" type="email" required disabled={!isOwner}
                  value={form.email} onChange={v => set("email", v)} placeholder="hr@example.com" />
              </div>
              {isOwner && (
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving
                    ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <span className="material-symbols-outlined text-xl" aria-hidden="true">save</span>}
                  {saving ? "Saving..." : "Save Company Information"}
                </button>
              )}
            </form>

            {/* Wage notice details (owner and HR admins) */}
            <form onSubmit={handleWageSubmit} className="card space-y-4 border-l-4 border-l-primary">
              <div className="pb-3 border-b border-outline-variant">
                <h2 className="font-headline font-semibold text-headline-sm text-on-surface">Wage Notice Details</h2>
                <p className="text-body-md text-secondary mt-1">
                  California Labor Code 2810.5 notice (onboarding section 5). Changes apply to wage notices signed from now on.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextField id="dba" label="Other business names (DBA)" hint="Leave blank if none."
                  value={wage.dba} onChange={v => setW("dba", v)} placeholder="e.g. Angel Transport" />
                <TextField id="payday" label="Regular Payday" hint="Shown on the wage notice."
                  value={wage.payday} onChange={v => setW("payday", v)} placeholder="e.g. Every other Friday" />
              </div>
              <TextField id="mailing" label="Mailing Address" textarea hint="Only if different from the main office."
                value={wage.mailing_address} onChange={v => setW("mailing_address", v)} />

              <div className="pt-2">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-headline font-semibold text-label-lg text-on-surface">Workers' Compensation</h3>
                  {workersCompSet
                    ? <span className="badge-completed">Shown on notice</span>
                    : <span className="badge-notstarted">Hidden until filled in</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField id="wc-carrier" label="Insurance Carrier"
                    value={wage.workers_comp_carrier} onChange={v => setW("workers_comp_carrier", v)} />
                  <TextField id="wc-policy" label="Policy Number"
                    value={wage.workers_comp_policy} onChange={v => setW("workers_comp_policy", v)} />
                  <TextField id="wc-phone" label="Carrier Phone"
                    value={wage.workers_comp_phone} onChange={v => setW("workers_comp_phone", v)} />
                  <TextField id="wc-address" label="Carrier Address"
                    value={wage.workers_comp_address} onChange={v => setW("workers_comp_address", v)} />
                </div>
              </div>

              <button type="submit" disabled={savingWage} className="btn-primary flex items-center gap-2">
                {savingWage
                  ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <span className="material-symbols-outlined text-xl" aria-hidden="true">save</span>}
                {savingWage ? "Saving..." : "Save Wage Notice Details"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
