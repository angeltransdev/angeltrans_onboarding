import { StatusBadge } from "../../components/ui/Display";
import { shortDay } from "../../utils/dates";

export const money = cents => `${Number(cents) < 0 ? "-" : ""}$${(Math.abs(Number(cents)) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const dateTime = value => value ? new Date(value).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

const Label = ({ children }) => <p className="text-caption font-semibold text-muted">{children}</p>;
const ITEM_HEADS = [["Description"], ["Service date"], ["Quantity", 1], ["Rate", 1], ["Amount", 1]];

/** The invoice as the customer sees it. Also what prints. */
export function InvoiceContent({ invoice, showStatus = true }) {
  const subtotal = invoice.items.reduce((sum, item) => sum + Number(item.amountCents), 0);
  const adjustment = Number(invoice.adjustmentCents || 0);
  const facts = [["Invoice date", shortDay(invoice.invoiceDate)], ["Due date", shortDay(invoice.dueDate)], ["Payment terms", invoice.paymentTerms], ["Order number", invoice.orderNumber]].filter(([, v]) => v);
  const notes = [["Payment instructions", invoice.paymentInstructions], ["Notes", invoice.notes], ["Terms and conditions", invoice.termsConditions]].filter(([, v]) => v);
  return (
    <article className="rounded-xl border border-line bg-white p-5 shadow-panel sm:p-10 print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:justify-between">
        <div><h2 className="text-title-sm">{invoice.company?.name || "Invoice"}</h2>
          {invoice.company && <p className="mt-1 whitespace-pre-line text-sm text-muted">{[invoice.company.address, invoice.company.phone, invoice.company.email].filter(Boolean).join("\n")}</p>}</div>
        <div className="sm:text-right"><Label>Invoice</Label><p className="font-heading text-title-sm tabular-nums">#{invoice.number}</p>{showStatus && <StatusBadge status={invoice.status} className="mt-1" />}</div>
      </header>
      <div className="grid gap-6 py-6 sm:grid-cols-2">
        <div><Label>Bill to</Label><p className="mt-1 font-semibold">{invoice.customer.name}</p><p className="whitespace-pre-line text-sm text-muted [overflow-wrap:anywhere]">{[invoice.customer.address, invoice.customer.email].filter(Boolean).join("\n")}</p></div>
        <dl className="space-y-1.5 text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium tabular-nums">{v}</dd></div>)}</dl>
      </div>
      {invoice.subject && <div className="pb-6"><Label>Subject</Label><p className="mt-1">{invoice.subject}</p></div>}
      <table className="data-table" role="table">
        <caption className="sr-only">Services and charges</caption>
        <thead role="rowgroup"><tr role="row">{ITEM_HEADS.map(([h, right]) => <th key={h} role="columnheader" scope="col" className={right ? "cell-right" : ""}>{h}</th>)}</tr></thead>
        <tbody role="rowgroup">{invoice.items.map((item, i) => (
          <tr key={i} role="row">
            <td role="cell" data-primary="true" className="whitespace-pre-wrap font-medium">{item.description}</td>
            <td role="cell" data-label="Service date" className="whitespace-nowrap">{shortDay(item.serviceDate) || "—"}</td>
            <td role="cell" data-label="Quantity" className="tabular-nums cell-right">{item.quantity ?? 1}</td>
            <td role="cell" data-label="Rate" className="tabular-nums cell-right">{money(item.rateCents ?? item.amountCents)}</td>
            <td role="cell" data-label="Amount" className="font-semibold tabular-nums cell-right">{money(item.amountCents)}</td>
          </tr>))}</tbody>
      </table>
      <dl className="ml-auto mt-5 max-w-xs space-y-2 text-sm tabular-nums">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(subtotal)}</dd></div>
        {adjustment !== 0 && <div className="flex justify-between"><dt className="text-muted">Adjustment</dt><dd>{money(adjustment)}</dd></div>}
        <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="text-body font-semibold">Total (USD)</dt><dd className="font-heading text-title-sm">{money(invoice.totalCents)}</dd></div>
      </dl>
      {notes.length > 0 && <div className="mt-8 space-y-5 border-t border-line pt-6">{notes.map(([k, v]) => <div key={k}><Label>{k}</Label><p className="mt-1 whitespace-pre-wrap text-sm">{v}</p></div>)}</div>}
    </article>
  );
}
