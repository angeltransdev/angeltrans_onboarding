import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Download, Pencil, Send, Trash2, Undo2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Menu } from "../../components/ui/Menu";
import { useConfirm } from "../../components/ui/Modal";
import { errorMessage, useToast } from "../../components/ui/Toast";
import api from "../../services/api";
import { downloadInvoice, invoiceActionMessage, invoiceConfirm } from "./actions";

/** Everything that can be done to an invoice in its current status. `compact` is the menu used in the list. */
export function InvoiceActions({ invoice, compact = false, onChanged }) {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState("");
  const { status, id } = invoice;
  const finalized = ["Approved", "Sent"].includes(status);

  const run = type => async () => {
    if (type !== "download" && !(await confirm(invoiceConfirm(invoice, type)))) return;
    setBusy(type);
    try {
      if (type === "download") await downloadInvoice(invoice);
      else if (type === "delete") {
        await api.delete(`/invoices/${id}`);
        if (!compact) { navigate("/hr/invoice/invoices", { replace: true, state: { success: `Draft invoice #${invoice.number} deleted.` } }); return; }
      } else await api.post(`/invoices/${id}/${type}`);
      if (type !== "download") { toast.success(invoiceActionMessage(type)); await onChanged(); }
    } catch (err) { toast.error(await errorMessage(err, type === "download" ? "The invoice PDF could not be downloaded." : "That didn't go through. Please try again.")); }
    setBusy("");
  };
  const edit = () => navigate(`/hr/invoice/invoices/${id}/edit`);
  const items = {
    edit: status === "Draft" && { label: "Edit draft", icon: Pencil, onSelect: edit },
    approve: status === "Draft" && { label: "Approve", icon: CheckCircle2, onSelect: run("approve") },
    paid: finalized && { label: "Mark paid", icon: CheckCircle2, onSelect: run("paid") },
    send: status !== "Paid" && { label: status === "Sent" ? "Resend email" : "Send email", icon: Send, onSelect: run("send") },
    download: { label: "Download PDF", icon: Download, onSelect: run("download") },
    draft: finalized && { label: "Return to draft", icon: Undo2, onSelect: run("return-to-draft") },
    remove: status === "Draft" && { label: "Delete draft", icon: Trash2, danger: true, onSelect: run("delete") },
  };
  if (compact) return <Menu label={`Actions for invoice ${invoice.number}`} items={Object.values(items).filter(Boolean)} loading={!!busy} />;

  const button = (key, type, variant) => items[key] && <Button key={key} variant={variant} icon={items[key].icon} loading={busy === type} disabled={!!busy} onClick={items[key].onSelect}>{items[key].label}</Button>;
  const more = [items.draft, items.remove, status === "Sent" && items.send].filter(Boolean);
  return (
    <>
      {button("download", "download", "secondary")}
      {button("edit", "edit", "secondary")}
      {status === "Draft" && button("send", "send", "secondary")}
      {button("approve", "approve", "primary")}
      {button("paid", "paid", status === "Sent" ? "primary" : "secondary")}
      {status === "Approved" && button("send", "send", "primary")}
      {more.length > 0 && <Menu label="More actions" items={more} disabled={!!busy} />}
    </>
  );
}
