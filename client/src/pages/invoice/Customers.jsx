import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, UsersRound } from "lucide-react";
import { Button, IconButton } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Alert, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, SearchInput, Textarea } from "../../components/ui/Field";
import { Modal, useConfirm } from "../../components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import api from "../../services/api";

const EMPTY = { name: "", email: "", address: "", phone: "" };

function CustomerModal({ customer, onClose, onSaved }) {
  const [form, setForm] = useState(customer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bind = k => ({ value: form[k] || "", onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) });
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (form.id) await api.put(`/invoices/customers/${form.id}`, form); else await api.post("/invoices/customers", form);
      onSaved(form.id ? "Customer updated." : "Customer added.");
    } catch (err) { setError(await errorMessage(err, "The customer could not be saved.")); setBusy(false); }
  };
  return (
    <Modal title={form.id ? "Edit customer" : "Add a customer"} description="These details are used when you create invoices." onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form="customer-form" loading={busy}>{form.id ? "Save changes" : "Add customer"}</Button></>}>
      <form id="customer-form" onSubmit={save} className="space-y-5">
        <Alert>{error}</Alert>
        <Field label="Customer name" required><Input data-autofocus maxLength={255} {...bind("name")} /></Field>
        <Field label="Email address" required hint="Invoices are sent here."><Input type="email" maxLength={255} {...bind("email")} /></Field>
        <Field label="Phone" optional><Input type="tel" maxLength={100} {...bind("phone")} /></Field>
        <Field label="Billing address" optional><Textarea maxLength={2000} placeholder="Street, city, state, ZIP" {...bind("address")} /></Field>
      </form>
    </Modal>
  );
}

export default function Customers() {
  const toast = useToast();
  const confirm = useConfirm();
  const [customers, setCustomers] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const load = useCallback(() => {
    setError("");
    return api.get("/invoices/customers").then(r => setCustomers(r.data))
      .catch(async err => { setCustomers(null); setError(await errorMessage(err, "Customers could not be loaded.")); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (c) => {
    if (!(await confirm({ tone: "danger", title: `Delete ${c.name}?`, message: "This customer will be permanently deleted. This can't be undone.", confirmLabel: "Delete customer" }))) return;
    setBusy(true);
    try { await api.delete(`/invoices/customers/${c.id}`); toast.success("Customer deleted."); await load(); }
    catch (err) {
      toast.error(await errorMessage(err, "The customer could not be deleted."));
      if (err.response?.status === 409) await load();
    } finally { setBusy(false); }
  };
  const query = search.trim().toLowerCase();
  const shown = (customers || []).filter(c => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(query));
  const columns = [
    { key: "name", header: "Customer", sortable: true, primary: true, render: c => <div><p className="font-semibold">{c.name}</p><p className="text-caption text-muted [overflow-wrap:anywhere]">{c.email}</p></div> },
    { key: "phone", header: "Phone", className: "tabular-nums", render: c => c.phone || "—" },
    { key: "invoiceCount", header: "Invoices", sortable: true, align: "right", className: "tabular-nums", render: c => Number.isInteger(c.invoiceCount) ? c.invoiceCount : "—" },
    { key: "actions", actions: "corner", align: "right", render: c => <span className="inline-flex gap-1">
      {c.invoiceCount === 0 && <IconButton icon={Trash2} label={`Delete ${c.name}`} disabled={busy} onClick={() => remove(c)} />}
      <IconButton icon={Pencil} label={`Edit ${c.name}`} disabled={busy} onClick={() => setEditing({ ...c })} />
    </span> },
  ];
  const add = <Button icon={Plus} onClick={() => setEditing({ ...EMPTY })}>Add customer</Button>;
  return (
    <>
      <PageHeader title="Customers" description="The people and businesses you bill. Customers with invoices can't be deleted." actions={add} />
      <Panel flush className="overflow-hidden">
        {!!customers?.length && <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:px-5"><SearchInput label="Search name, email or phone" value={search} onChange={e => setSearch(e.target.value)} className="sm:w-80" />
          <p className="text-sm text-muted sm:ml-auto" aria-live="polite">{shown.length} {shown.length === 1 ? "customer" : "customers"}</p></div>}
        {error ? <ErrorState message={error} onRetry={load} /> : !customers ? <Skeleton />
          : !customers.length ? <EmptyState icon={UsersRound} title="No customers yet" message="Add a customer so you can create an invoice for them." action={add} />
          : !shown.length ? <EmptyState icon={UsersRound} title="No customers match" message="Try a different search." action={<Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>} />
          : <DataTable caption="Customers" columns={columns} rows={shown} noun="customers" />}
      </Panel>
      {editing && <CustomerModal customer={editing} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); toast.success(msg); load(); }} />}
    </>
  );
}
