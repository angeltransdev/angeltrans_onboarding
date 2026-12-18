import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "../../components/ui/Button";
import { Alert, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, Select, Textarea } from "../../components/ui/Field";
import { ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage } from "../../components/ui/Toast";
import api from "../../services/api";
import { money } from "./shared";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const addDays = (value, days) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const termDays = { "Due on receipt": 0, "Net 15": 15, "Net 30": 30, "Net 60": 60 };
const newItem = () => ({ description: "", serviceDate: "", quantity: "1", rate: "" });
const empty = () => ({ customerId: "", invoiceDate: today(), dueDate: today(), paymentTerms: "Due on receipt",
  orderNumber: "", subject: "", items: [newItem()], adjustment: "0.00", notes: "", paymentInstructions: "", termsConditions: "" });
const cents = (value, signed = false) => {
  if (!(signed ? /^-?\d{1,10}(\.\d{1,2})?$/ : /^\d{1,9}(\.\d{1,2})?$/).test(value)) return null;
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = (negative ? value.slice(1) : value).split(".");
  return (negative ? -1 : 1) * (Number(whole) * 100 + Number(fraction.padEnd(2, "0")));
};
export default function InvoiceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api.get("/invoices/customers"), id ? api.get(`/invoices/${id}`) : Promise.resolve(null)])
      .then(([c, result]) => {
        setCustomers(c.data);
        if (result) {
          const i = result.data;
          if (i.status !== "Draft") { setLoadError("Only draft invoices can be edited. Return this one to draft first."); return; }
          setForm({ ...i, paymentTerms: i.paymentTerms || "Custom", adjustment: (Number(i.adjustmentCents || 0) / 100).toFixed(2),
            items: i.items.map(item => ({ description: item.description, serviceDate: item.serviceDate || "",
              quantity: String(item.quantity ?? 1), rate: (Number(item.rateCents ?? item.amountCents) / 100).toFixed(2) })) });
        }
      }).catch(async e => setLoadError(await errorMessage(e, "The invoice could not be loaded."))).finally(() => setLoading(false));
  }, [id]);
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const changeItem = (index, key, value) => setForm(f => ({ ...f, items: f.items.map((item, n) => n === index ? { ...item, [key]: value } : item) }));
  const changeTerms = value => setForm(f => ({ ...f, paymentTerms: value, dueDate: value === "Custom" ? f.dueDate : addDays(f.invoiceDate, termDays[value]) }));
  const changeInvoiceDate = value => setForm(f => ({ ...f, invoiceDate: value, dueDate: f.paymentTerms === "Custom" ? f.dueDate : addDays(value, termDays[f.paymentTerms]) }));
  const customer = customers.find(c => c.id === form.customerId);
  const subtotal = form.items.reduce((sum, item) => {
    const quantity = Number(item.quantity);
    const rate = cents(item.rate);
    return sum + (Number.isSafeInteger(quantity) && quantity > 0 && rate !== null ? quantity * rate : 0);
  }, 0);
  const adjustment = cents(form.adjustment || "0", true);
  const total = subtotal + (adjustment ?? 0);
  const save = async e => {
    e.preventDefault(); setError("");
    const items = form.items.map(item => ({ description: item.description, serviceDate: item.serviceDate,
      quantity: Number(item.quantity), rateCents: cents(item.rate) }));
    if (items.some((item, index) => !/^\d+$/.test(form.items[index].quantity) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000000)) {
      setError("Quantity must be a whole number between 1 and 1,000,000."); return;
    }
    if (items.some(item => item.rateCents === null || item.rateCents > 10000000000 || item.quantity * item.rateCents > 1000000000000)) {
      setError("Enter a valid rate with up to two decimal places. Each charge cannot exceed $10,000,000,000."); return;
    }
    if (adjustment === null || Math.abs(adjustment) > 1000000000000 || subtotal > 1000000000000 || total < 0 || total > 1000000000000) {
      setError("Enter a valid adjustment. Subtotal and total must be between $0 and $10,000,000,000."); return;
    }
    setSaving(true);
    try {
      const payload = { ...form, items, adjustmentCents: adjustment };
      const result = id ? await api.put(`/invoices/${id}`, payload) : await api.post("/invoices", payload);
      navigate(`/hr/invoice/invoices/${result.data.id}`, { state: { success: "Draft saved." } });
    } catch (err) { setError(await errorMessage(err, "The invoice could not be saved.")); }
    finally { setSaving(false); }
  };
  const bind = key => ({ value: form[key] ?? "", onChange: e => set(key, e.target.value) });
  const back = id ? { to: `/hr/invoice/invoices/${id}`, label: `Invoice${form.number ? ` #${form.number}` : ""}` } : { to: "/hr/invoice/invoices", label: "Invoices" };
  const header = <PageHeader title={id ? "Edit invoice" : "New invoice"} back={back} />;
  if (loading || loadError) return <>{header}<Panel>{loading ? <Skeleton rows={8} className="" /> : <ErrorState message={loadError} />}</Panel></>;

  return (
    <div className="max-w-5xl">
      {header}
      <form onSubmit={save} className="space-y-5">
        {!customers.length && <Alert tone="info">Add a customer before creating an invoice. <Link className="link" to="/hr/invoice/customers">Go to customers</Link></Alert>}
        <Panel title="Details">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <Field label="Customer" required><Select {...bind("customerId")}><option value="">Select a customer</option>{customers.map(c => <option value={c.id} key={c.id}>{c.name} ({c.email})</option>)}</Select></Field>
              {customer && <p className="mt-2 whitespace-pre-line text-sm text-muted">{customer.address || "No billing address on file"}</p>}
            </div>
            <Field label="Order number" optional className="sm:col-span-2"><Input maxLength={255} {...bind("orderNumber")} /></Field>
            <Field label="Invoice date" required><Input type="date" value={form.invoiceDate} onChange={e => changeInvoiceDate(e.target.value)} /></Field>
            <Field label="Payment terms"><Select value={form.paymentTerms} onChange={e => changeTerms(e.target.value)}>{["Due on receipt", "Net 15", "Net 30", "Net 60", "Custom"].map(t => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Due date" required className="sm:col-span-2 lg:col-span-1"><Input type="date" min={form.invoiceDate} value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value, paymentTerms: "Custom" }))} /></Field>
            <Field label="Subject" optional className="sm:col-span-2 lg:col-span-4"><Input maxLength={500} placeholder="What is this invoice for?" {...bind("subject")} /></Field>
          </div>
        </Panel>
        <Panel title="Services" flush>
          <ol className="divide-y divide-line">
            {form.items.map((item, index) => {
              const change = key => ({ value: item[key], onChange: e => changeItem(index, key, e.target.value) });
              return (
                <li key={index} className="grid grid-cols-2 items-end gap-x-4 gap-y-4 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_10rem_6rem_8rem_7rem_2.5rem]">
                  <Field label="Description" required className="col-span-2 lg:col-span-1"><Input maxLength={500} {...change("description")} /></Field>
                  <Field label="Service date" className="col-span-2 sm:col-span-1"><Input type="date" {...change("serviceDate")} /></Field>
                  <Field label="Quantity" required><Input type="number" min="1" max="1000000" step="1" {...change("quantity")} /></Field>
                  <Field label="Rate ($)" required><Input inputMode="decimal" placeholder="0.00" {...change("rate")} /></Field>
                  <div className="pb-2.5 lg:text-right"><p className="text-sm font-medium lg:mb-3.5">Amount</p><p className="font-semibold tabular-nums">{money((Number(item.quantity) || 0) * (cents(item.rate) || 0))}</p></div>
                  <IconButton icon={Trash2} label={`Remove line ${index + 1}`} className="mb-0.5 justify-self-end" disabled={form.items.length === 1} onClick={() => set("items", form.items.filter((_, n) => n !== index))} />
                </li>
              );
            })}
          </ol>
          <div className="flex flex-col gap-6 border-t border-line px-4 py-4 sm:flex-row sm:justify-between sm:px-5">
            <div><Button variant="secondary" size="sm" icon={Plus} disabled={form.items.length >= 100} onClick={() => set("items", [...form.items, newItem()])}>Add line</Button></div>
            <div className="w-full space-y-3 sm:max-w-xs">
              <p className="flex justify-between text-sm tabular-nums"><span className="text-muted">Subtotal</span>{money(subtotal)}</p>
              <Field label="Adjustment ($)" hint="Use a minus sign for a discount."><Input inputMode="decimal" {...bind("adjustment")} /></Field>
              <p className="flex items-baseline justify-between border-t border-line pt-3"><span className="font-semibold">Total (USD)</span><span className="font-heading text-title-sm tabular-nums" aria-live="polite">{money(total)}</span></p>
            </div>
          </div>
        </Panel>
        <Panel title="Shown at the bottom of the invoice">
          <div className="space-y-5">
            <Field label="Payment instructions" optional><Textarea maxLength={4000} placeholder="How should the customer pay?" {...bind("paymentInstructions")} /></Field>
            <Field label="Notes" optional><Textarea maxLength={4000} {...bind("notes")} /></Field>
            <Field label="Terms and conditions" optional><Textarea maxLength={4000} {...bind("termsConditions")} /></Field>
          </div>
        </Panel>
        <Alert>{error}</Alert>
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
          <Button type="submit" loading={saving} disabled={!customers.length}>{saving ? "Saving" : "Save draft"}</Button>
          <Button variant="secondary" to={back.to}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
