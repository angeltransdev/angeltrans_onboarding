import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Badge, PageHeader, Panel, StatusBadge } from "../../components/ui/Display";
import { SearchInput, Select } from "../../components/ui/Field";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useRouteSuccessToast } from "../../components/ui/Toast";
import { shortDay } from "../../utils/dates";
import api from "../../services/api";
import { InvoiceActions } from "./InvoiceActions";
import { money } from "./shared";

const sum = list => list.reduce((t, i) => t + Number(i.totalCents), 0);
const today = () => new Date().toLocaleDateString("en-CA");
const awaiting = i => ["Approved", "Sent"].includes(i.status);

export default function InvoiceList() {
  const location = useLocation();
  const [invoices, setInvoices] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  useRouteSuccessToast();
  const load = useCallback(() => {
    setError("");
    return api.get("/invoices").then(r => setInvoices(r.data))
      .catch(async err => { setInvoices(null); setError(await errorMessage(err, "Invoices could not be loaded.")); });
  }, []);
  useEffect(() => { load(); }, [load, location.key]);

  const all = invoices || [];
  const overdue = i => awaiting(i) && i.dueDate < today();
  const open = all.filter(awaiting);
  const late = all.filter(overdue);
  const groups = [["Drafts", all.filter(i => i.status === "Draft"), "Draft"], ["Awaiting payment", open, "Awaiting payment"], ["Overdue", late, "Overdue"], ["Paid", all.filter(i => i.status === "Paid"), "Paid"]];
  const matches = i => !status || (status === "Viewed" ? !!i.viewedAt : status === "Awaiting payment" ? awaiting(i) : status === "Overdue" ? overdue(i) : i.status === status);
  const query = search.trim().toLowerCase();
  const shown = all.filter(i => matches(i) && `${i.number} ${i.customer.name}`.toLowerCase().includes(query));

  const columns = [
    { key: "number", header: "Invoice", sortable: true, primary: true, sortValue: i => Number(i.number) || i.number, render: i => <div><Link to={`/hr/invoice/invoices/${i.id}`} className="font-semibold tabular-nums underline-offset-4 hover:underline">#{i.number}</Link><p className="text-caption text-muted">{i.customer.name}</p></div> },
    { key: "status", header: "Status", sortable: true, render: i => <span className="inline-flex flex-wrap justify-end gap-1.5 md:justify-start"><StatusBadge status={i.status} />{overdue(i) && <Badge tone="danger">Overdue</Badge>}{i.viewedAt && i.status !== "Paid" && <Badge>Viewed</Badge>}</span> },
    { key: "invoiceDate", header: "Issued", sortable: true, className: "whitespace-nowrap tabular-nums", render: i => shortDay(i.invoiceDate) },
    { key: "dueDate", header: "Due", sortable: true, className: "whitespace-nowrap tabular-nums", render: i => shortDay(i.dueDate) },
    { key: "totalCents", header: "Total", sortable: true, align: "right", sortValue: i => Number(i.totalCents), className: "font-semibold tabular-nums", render: i => money(i.totalCents) },
    { key: "actions", actions: "corner", align: "right", render: i => <InvoiceActions invoice={i} compact onChanged={load} /> },
  ];
  const create = <Button to="/hr/invoice/invoices/new" icon={Plus}>Create invoice</Button>;
  return (
    <>
      <PageHeader title="Invoices" actions={create} />
      {error ? <Panel><ErrorState message={error} onRetry={load} /></Panel> : (
        <div className="space-y-6">
          <Panel flush className="overflow-hidden">
            <ul className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
              {groups.map(([label, list, key]) => (
                <li key={label} className="bg-white"><button type="button" aria-pressed={status === key} onClick={() => setStatus(s => s === key ? "" : key)} className={`block h-full w-full px-4 py-4 text-left outline-offset-[-2px] sm:px-5 ${status === key ? "bg-subtle" : "hover:bg-subtle/70"}`}>
                  <span className="block text-sm text-muted">{label}</span>
                  <span className={`mt-1 block font-heading text-title-sm tabular-nums ${key === "Overdue" && list.length ? "text-danger" : ""}`}>{invoices ? money(sum(list)) : "–"}</span>
                  <span className="block text-caption text-muted">{invoices ? `${list.length} ${list.length === 1 ? "invoice" : "invoices"}` : " "}</span>
                </button></li>
              ))}
            </ul>
          </Panel>
          <Panel flush className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:px-5">
              <SearchInput label="Search by number or customer" value={search} onChange={e => setSearch(e.target.value)} className="sm:w-80" />
              <Select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)} className="sm:w-48"><option value="">All statuses</option>{["Draft", "Approved", "Sent", "Awaiting payment", "Overdue", "Viewed", "Paid"].map(s => <option key={s}>{s}</option>)}</Select>
              {invoices && <p className="text-sm text-muted sm:ml-auto" aria-live="polite">{shown.length} {shown.length === 1 ? "invoice" : "invoices"}</p>}
            </div>
            {!invoices ? <Skeleton rows={6} />
              : !all.length ? <EmptyState icon={FileText} title="No invoices yet" message="Create an invoice and you can follow it here until it is paid." action={create} />
              : !shown.length ? <EmptyState icon={FileText} title="No invoices match" message="Try a different search or status." action={<Button variant="secondary" onClick={() => { setSearch(""); setStatus(""); }}>Clear filters</Button>} />
              : <DataTable key={status + query} caption="Invoices" columns={columns} rows={shown} noun="invoices" />}
            <p className="border-t border-line px-4 py-3 text-caption text-muted sm:px-5">Viewed means the customer opened the latest secure link. Opening the PDF or the email isn't tracked.</p>
          </Panel>
        </div>
      )}
    </>
  );
}
