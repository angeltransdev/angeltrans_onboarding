import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Alert, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input } from "../../components/ui/Field";
import { errorMessage } from "../../components/ui/Toast";
import api from "../../services/api";
import { EMPTY_EMPLOYMENT, EmploymentFields } from "./EmploymentFields";

export default function SendOnboarding() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", ...EMPTY_EMPLOYMENT });
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const bind = k => ({ value: form[k], onChange: e => set(k, e.target.value) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await api.post("/hr/send-onboarding", form);
      navigate("/hr/dashboard", { state: { success: `Onboarding packet sent to ${form.fullName}` } });
    } catch (err) {
      setError(await errorMessage(err, "The onboarding packet could not be sent."));
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Send onboarding" description="We'll email this person a link to set a password and sign their packet." />
      <form onSubmit={handleSubmit} className="space-y-5">
        <Panel title="Person">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" required><Input {...bind("fullName")} /></Field>
            <Field label="Email address" required hint="The invitation goes here."><Input type="email" {...bind("email")} /></Field>
            <Field label="Phone number"><Input type="tel" placeholder="(916) 000-0000" {...bind("phone")} /></Field>
          </div>
        </Panel>
        <EmploymentFields form={form} set={set} />
        <Panel>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" required className="choice mt-0.5" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
            <span>I confirm the information above is correct and I want to send the onboarding packet to <strong className="[overflow-wrap:anywhere]">{form.email || "this employee"}</strong>.</span>
          </label>
        </Panel>
        <Alert>{error}</Alert>
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
          <Button type="submit" icon={Send} loading={loading}>{loading ? "Sending" : "Send onboarding packet"}</Button>
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
