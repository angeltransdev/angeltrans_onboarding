import { useCallback, useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge, Facts, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, Textarea } from "../../components/ui/Field";
import { ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const WAGE_FIELDS = ["dba", "mailing_address", "payday", "workers_comp_carrier", "workers_comp_address", "workers_comp_phone", "workers_comp_policy"];

export default function CompanySettings() {
  const { user } = useAuth();
  const toast = useToast();
  const isOwner = user?.role === "owner";
  const [form, setForm] = useState({ name: "", address: "", phone: "", email: "" });
  const [wage, setWage] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState("");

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

  const bind = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) });
  const bindWage = k => ({ value: wage[k] || "", onChange: e => setWage(p => ({ ...p, [k]: e.target.value })) });
  const save = (what, url, body, ok, fail) => async (e) => {
    e.preventDefault();
    setSaving(what);
    try { await api.put(url, body, { retryOnce: true }); toast.success(ok); }
    catch (err) { toast.error(await errorMessage(err, fail)); }
    finally { setSaving(""); }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Company" description="Used in every onboarding document and in the California wage notice." />
      {loading ? <Panel><Skeleton rows={8} className="" /></Panel> : loadError ? <Panel><ErrorState message={loadError} onRetry={load} /></Panel> : (
        <div className="space-y-5">
          <Panel title="Company information" actions={!isOwner && <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Lock size={15} aria-hidden="true" />Only the owner can change this</span>}>
            {!isOwner ? <Facts items={[["Legal company name", form.name], ["HR email", form.email], ["Main office address", form.address], ["Phone number", form.phone]]} /> : (
              <form onSubmit={save("company", "/hr/settings", form, "Company information saved.", "Company information could not be saved.")} className="space-y-5">
                <Field label="Legal company name" required><Input {...bind("name")} /></Field>
                <Field label="Main office address" required><Textarea rows={2} placeholder="Street, city, state, ZIP" {...bind("address")} /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Phone number" required><Input type="tel" {...bind("phone")} /></Field>
                  <Field label="HR email" required><Input type="email" {...bind("email")} /></Field>
                </div>
                <Button type="submit" loading={saving === "company"}>{saving === "company" ? "Saving" : "Save company information"}</Button>
              </form>
            )}
          </Panel>
          <Panel title="Wage notice" description="California Labor Code 2810.5. Changes apply to notices signed from now on.">
            <form onSubmit={save("wage", "/hr/settings/wage-notice", wage, "Wage notice details saved. New and reopened wage notices will use them.", "Wage notice details could not be saved.")} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Other business names (DBA)" hint="Leave blank if none."><Input {...bindWage("dba")} /></Field>
                <Field label="Regular payday"><Input placeholder="Every other Friday" {...bindWage("payday")} /></Field>
              </div>
              <Field label="Mailing address" hint="Only if different from the main office."><Textarea rows={2} {...bindWage("mailing_address")} /></Field>
              <fieldset className="border-t border-line pt-5">
                <legend className="sr-only">Workers' compensation</legend>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <h3 className="text-card">Workers' compensation</h3>
                  <Badge tone={wage.workers_comp_carrier ? "success" : "neutral"}>{wage.workers_comp_carrier ? "Shown on notice" : "Hidden until you add a carrier"}</Badge>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Insurance carrier"><Input {...bindWage("workers_comp_carrier")} /></Field>
                  <Field label="Policy number"><Input {...bindWage("workers_comp_policy")} /></Field>
                  <Field label="Carrier phone"><Input type="tel" {...bindWage("workers_comp_phone")} /></Field>
                  <Field label="Carrier address"><Input {...bindWage("workers_comp_address")} /></Field>
                </div>
              </fieldset>
              <Button type="submit" loading={saving === "wage"}>{saving === "wage" ? "Saving" : "Save wage notice"}</Button>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
}
