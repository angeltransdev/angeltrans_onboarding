import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Alert, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, Select, Textarea } from "../../components/ui/Field";
import { useConfirm } from "../../components/ui/Modal";
import { errorMessage } from "../../components/ui/Toast";
import api from "../../services/api";

const REASONS = ["Resignation", "Layoff", "Performance", "Misconduct", "End of Contract", "Other"];
const PACKET = ["Termination Notice", "Termination Certification (Exhibit C — CIIA)", "Final Wage Acknowledgement"];

export default function InitiateTermination() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [employees, setEmployees] = useState([]);
  const [listError, setListError] = useState("");
  const [form, setForm] = useState({ employeeId: "", reason: "", effectiveDate: "", finalPayDate: "", comments: "" });
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bind = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) });

  const load = useCallback(() => {
    setListError("");
    api.get("/hr/employees?status=Active,Onboarding").then(r => setEmployees(r.data))
      .catch(async err => setListError(await errorMessage(err, "The employee list could not be loaded.")));
  }, []);
  useEffect(() => { load(); }, [load]);
  const selected = employees.find(e => String(e.id) === form.employeeId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const ok = await confirm({
      tone: "danger", title: `Send termination packet to ${selected?.name}?`, confirmLabel: "Send packet", cancelLabel: "Go back",
      message: "They will be locked out of the onboarding portal immediately. This can't be undone.",
    });
    if (!ok) return;
    setLoading(true);
    try {
      await api.post("/hr/initiate-termination", form);
      navigate("/hr/terminations", { state: { success: `Termination packet sent to ${selected?.name}.` } });
    } catch (err) {
      setError(await errorMessage(err, "The termination packet could not be sent."));
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Start a termination" back={{ to: "/hr/terminations", label: "Terminations" }} description="Sends the employee their separation documents to sign." />
      <form onSubmit={handleSubmit} className="space-y-5">
        {listError && <Alert action={<Button size="sm" variant="secondary" onClick={load}>Try again</Button>}>{listError}</Alert>}
        <Panel title="Details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Employee" required><Select {...bind("employeeId")}>
              <option value="">Select an employee</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}{e.jobTitle ? `, ${e.jobTitle}` : ""}</option>)}
            </Select></Field>
            <Field label="Reason" required><Select {...bind("reason")}><option value="">Select a reason</option>{REASONS.map(r => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Effective date" required><Input type="date" {...bind("effectiveDate")} /></Field>
            <Field label="Final pay date" required><Input type="date" {...bind("finalPayDate")} /></Field>
            <Field label="Comments" optional className="sm:col-span-2"><Textarea rows={4} {...bind("comments")} /></Field>
          </div>
        </Panel>
        <Panel title="What they will sign">
          <ul className="space-y-2">{PACKET.map(d => <li key={d} className="flex items-center gap-2.5"><FileText size={17} className="shrink-0 text-muted" aria-hidden="true" />{d}</li>)}</ul>
        </Panel>
        <Panel>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" required className="choice mt-0.5" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
            <span>I confirm this information is correct and I want to send the termination packet to <strong>{selected?.name || "this employee"}</strong>.</span>
          </label>
        </Panel>
        <Alert>{error}</Alert>
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
          <Button type="submit" variant="danger" loading={loading}>{loading ? "Sending" : "Send termination packet"}</Button>
          <Button variant="secondary" to="/hr/terminations">Cancel</Button>
        </div>
      </form>
    </div>
  );
}
