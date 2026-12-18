import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert, PageHeader, Panel, StatusBadge } from "../../components/ui/Display";
import { ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useRouteSuccessToast } from "../../components/ui/Toast";
import api from "../../services/api";
import { InvoiceActions } from "./InvoiceActions";
import { dateTime, InvoiceContent } from "./shared";

const back = { to: "/hr/invoice/invoices", label: "Invoices" };

export default function InvoiceDetails() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");
  useRouteSuccessToast();
  const load = useCallback(() => {
    setError("");
    return api.get(`/invoices/${id}`).then(r => setInvoice(r.data)).catch(async err => { setInvoice(null); setError(await errorMessage(err, "The invoice could not be loaded.")); });
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (!invoice) return <><PageHeader title="Invoice" back={back} /><Panel>{error ? <ErrorState message={error} onRetry={load} /> : <Skeleton rows={8} className="" />}</Panel></>;
  return (
    <div className="max-w-4xl">
      <div className="no-print"><PageHeader back={back} title={`Invoice #${invoice.number}`} meta={<StatusBadge status={invoice.status} />} actions={<InvoiceActions invoice={invoice} onChanged={load} />} />
        {invoice.status === "Draft" && <Alert tone="info" className="mb-5">This is a preview. Approving or emailing the invoice locks it, along with the company and customer details shown here.</Alert>}
      </div>
      <InvoiceContent invoice={invoice} showStatus={false} />
      <Panel className="no-print mt-6" title="Activity" description="A view is recorded when the customer opens the secure link. Opening the PDF or the email isn't tracked.">
        {invoice.activity.length ? <ul className="divide-y divide-line">{invoice.activity.map((a, n) => <li key={n} className="flex flex-wrap justify-between gap-x-4 py-2.5 first:pt-0 last:pb-0"><span>{a.event}</span><span className="text-sm tabular-nums text-muted">{dateTime(a.createdAt)}</span></li>)}</ul> : <p className="text-muted">No activity yet.</p>}
      </Panel>
    </div>
  );
}
