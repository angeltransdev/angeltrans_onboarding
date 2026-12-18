import { saveBlob } from "../../utils/download";
import api from "../../services/api";

/** Wording for the confirm dialog shown before each invoice action. */
export function invoiceConfirm(invoice, type) {
  return {
    "return-to-draft": {
      title: `Return invoice #${invoice.number} to draft?`, confirmLabel: "Return to draft",
      message: `You'll be able to edit or delete it again. ${invoice.status === "Sent" ? "The customer's viewing link will stop working, and PDFs already emailed can't be recalled. " : ""}Copies already printed may no longer match. Current customer and company details are used when it is approved or sent again.`,
    },
    approve: { title: `Approve invoice #${invoice.number}?`, confirmLabel: "Approve invoice", message: "It will be locked against editing. You can then print it, email it or mark it paid." },
    send: {
      title: `Email invoice #${invoice.number}?`, confirmLabel: invoice.status === "Sent" ? "Resend email" : "Send email",
      message: `It will go to ${invoice.customer.email}. ${invoice.status === "Sent" ? "The link in the earlier email will stop working." : "Sending locks the invoice against editing."}`,
    },
    delete: { title: `Delete draft invoice #${invoice.number}?`, confirmLabel: "Delete draft", tone: "danger", message: "The draft and its activity history will be permanently deleted. This can't be undone." },
    paid: { title: `Mark invoice #${invoice.number} as paid?`, confirmLabel: "Mark paid", message: `This records that ${invoice.customer.name} has paid.` },
  }[type];
}

export const invoiceActionMessage = type => ({
  "return-to-draft": "Invoice returned to draft.", approve: "Invoice approved. You can now download it for printing.",
  send: "Invoice sent.", delete: "Draft invoice deleted.",
}[type] || "Invoice marked paid.");

export async function downloadInvoice(invoice) {
  const response = await api.get(`/invoices/${invoice.id}/pdf`, { responseType: "blob" });
  saveBlob(response.data, `invoice-${invoice.number}.pdf`);
}
