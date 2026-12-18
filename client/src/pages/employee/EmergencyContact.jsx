import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SignatureField } from "../../components/signing/SignatureField";
import { Button } from "../../components/ui/Button";
import { Alert, Facts, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, Textarea } from "../../components/ui/Field";
import { ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

// Form field -> column returned by the API
const COLUMNS = {
  employeeAddress: "employee_address", employeePhone: "employee_phone", medicalRestrictionsDetail: "medical_restrictions_detail",
  primaryName: "primary_name", primaryRelationship: "primary_relationship", primaryAddress: "primary_address", primaryPhone: "primary_phone", primaryAltPhone: "primary_alt_phone",
  secondaryName: "secondary_name", secondaryRelationship: "secondary_relationship", secondaryAddress: "secondary_address", secondaryPhone: "secondary_phone", secondaryAltPhone: "secondary_alt_phone",
  doctorName: "doctor_name", doctorAddress: "doctor_address", doctorPhone: "doctor_phone", employeeSignature: "employee_signature",
};
const fromApi = (d = {}) => ({
  ...Object.fromEntries(Object.entries(COLUMNS).map(([k, c]) => [k, d[c] || ""])),
  hasMedicalRestrictions: !!d.has_medical_restrictions,
});
const REQUIRED = [["primaryName", "Enter the contact's name."], ["primaryRelationship", "Enter how they are related to you."], ["primaryPhone", "Enter a phone number we can reach them on."], ["employeeSignature", "Type your full name to sign."]];

export default function EmergencyContact() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(fromApi());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState({});

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    api.get("/employee/emergency-contact")
      .then(r => { if (r.data) { setForm(fromApi(r.data)); setSubmitted(!!r.data.submitted); } })
      // Showing an empty form here would invite someone to overwrite what they already gave us.
      .catch(async err => setLoadError(await errorMessage(err, "Your saved information could not be loaded.")))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setMissing(m => ({ ...m, [k]: undefined })); };
  const bind = k => ({ id: k, value: form[k], onChange: e => set(k, e.target.value) });
  const phone = k => ({ ...bind(k), type: "tel", placeholder: "(555) 000-0000" });

  const handleSave = async () => {
    setSaving(true); setError("");
    try { await api.post("/employee/emergency-contact/save", form); toast.success("Progress saved."); }
    catch (err) { setError(await errorMessage(err, "Your changes could not be saved. Please try again.")); }
    finally { setSaving(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const gaps = REQUIRED.filter(([k]) => !form[k]?.trim());
    setMissing(Object.fromEntries(gaps));
    if (gaps.length) { document.getElementById(gaps[0][0])?.focus(); return; }
    setSubmitting(true);
    try {
      await api.post("/employee/emergency-contact/submit", form);
      toast.success(submitted ? "Emergency contact updated." : "Emergency contact saved.");
      navigate("/onboarding");
    } catch (err) { setError(await errorMessage(err, "Your form could not be submitted. Please try again.")); }
    finally { setSubmitting(false); }
  };

  const contactFields = (prefix, required) => (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Full name" required={required} error={missing[`${prefix}Name`]}><Input {...bind(`${prefix}Name`)} /></Field>
      <Field label="Relationship" required={required} error={missing[`${prefix}Relationship`]}><Input placeholder="Spouse, parent, sibling" {...bind(`${prefix}Relationship`)} /></Field>
      <Field label="Phone number" required={required} error={missing[`${prefix}Phone`]}><Input {...phone(`${prefix}Phone`)} /></Field>
      <Field label="Alternate phone"><Input {...phone(`${prefix}AltPhone`)} /></Field>
      <Field label="Address" className="sm:col-span-2"><Input placeholder="Street, city, state, ZIP" {...bind(`${prefix}Address`)} /></Field>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Emergency contact" back={{ to: "/onboarding", label: "Dashboard" }} description="This is kept on file and used only in an emergency." />
      {loading ? <Panel><Skeleton rows={8} className="" /></Panel> : loadError ? <Panel><ErrorState message={loadError} onRetry={load} /></Panel> : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {submitted && <Alert tone="success">This form is on file. To change something, edit it, sign again and submit.</Alert>}
          <Panel title="About you">
            <Facts items={[["Name", user?.name]]} className="mb-5" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Phone number"><Input autoComplete="tel" {...phone("employeePhone")} /></Field>
              <Field label="Address" className="sm:col-span-2"><Input autoComplete="street-address" placeholder="Street, city, state, ZIP" {...bind("employeeAddress")} /></Field>
            </div>
          </Panel>
          <Panel title="Primary contact" description="The first person we will call.">{contactFields("primary", true)}</Panel>
          <Panel title="Secondary contact" description="Optional. Who we call if we can't reach the first person.">{contactFields("secondary", false)}</Panel>
          <Panel title="Medical information">
            <fieldset>
              <legend className="text-body">In a medical emergency, are there any procedures or medication restrictions that emergency personnel should know about?</legend>
              <div className="mt-2 flex flex-wrap gap-x-8">
                {[[false, "No"], [true, "Yes"]].map(([v, l]) => (
                  <label key={l} className="flex min-h-[2.75rem] cursor-pointer items-center gap-2.5"><input type="radio" name="medical" className="choice" checked={form.hasMedicalRestrictions === v} onChange={() => set("hasMedicalRestrictions", v)} />{l}</label>
                ))}
              </div>
            </fieldset>
            {form.hasMedicalRestrictions && <Field label="Please explain" className="mt-3"><Textarea {...bind("medicalRestrictionsDetail")} /></Field>}
          </Panel>
          <Panel title="Physician" description="Optional.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Doctor's name"><Input {...bind("doctorName")} /></Field>
              <Field label="Phone number"><Input {...phone("doctorPhone")} /></Field>
              <Field label="Address" className="sm:col-span-2"><Input placeholder="Practice address" {...bind("doctorAddress")} /></Field>
            </div>
          </Panel>
          <Panel title="Authorization">
            <p className="mb-5 max-w-[70ch] font-doc text-doc">I have voluntarily provided the above contact information and authorize Angel Trans LLC and its representatives to contact any of the above individuals on my behalf in the event of an emergency.</p>
            <div className="max-w-md"><SignatureField id="employeeSignature" when="submit" value={form.employeeSignature} onChange={v => set("employeeSignature", v)} error={missing.employeeSignature} /></div>
          </Panel>
          <Alert>{error}</Alert>
          <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
            <Button type="submit" loading={submitting} disabled={saving}>{submitted ? "Update and submit" : "Submit"}</Button>
            <Button variant="secondary" loading={saving} disabled={submitting} onClick={handleSave}>Save and finish later</Button>
          </div>
        </form>
      )}
    </div>
  );
}
