import { useState } from "react";
import { FileText, Printer } from "lucide-react";
import logo from "../../assets/logo-light.png";
import { Button } from "../../components/ui/Button";
import { Alert, usePageTitle } from "../../components/ui/Display";
import api from "../../services/api";
import { InvoiceContent } from "./shared";

export default function PublicInvoice() {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  usePageTitle(invoice ? `Invoice #${invoice.number}` : "Invoice");
  const view = async () => {
    setLoading(true); setError("");
    try { const r = await api.post("/invoices/view", { token: window.location.hash.slice(1) }); setInvoice(r.data); }
    catch (err) { setError(err.response?.status === 404 ? "This invoice link is invalid or no longer available. Please contact the sender." : "The invoice could not be loaded. Please try again or contact the sender."); }
    finally { setLoading(false); }
  };
  return (
    <div className="min-h-dvh bg-page print:bg-white">
      <header className="no-print bg-ink"><div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6"><img src={logo} alt="Angel Trans" className="h-9 w-auto" /></div></header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 print:p-0">
        {invoice ? (
          <>
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-title-sm">Invoice #{invoice.number}</h1><Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button></div>
            <InvoiceContent invoice={invoice} showStatus={false} />
          </>
        ) : (
          <div className="rounded-xl border border-line bg-white p-6 shadow-panel sm:p-10">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-muted"><FileText size={20} aria-hidden="true" /></span>
            <h1 className="mt-4 text-title-sm">Your invoice from Angel Trans</h1>
            <p className="mt-1 text-muted">When you open the invoice, we record that you viewed it.</p>
            <Alert className="mt-5">{error}</Alert>
            <Button className="mt-6 w-full sm:w-auto" loading={loading} onClick={view}>{loading ? "Opening" : "View invoice"}</Button>
          </div>
        )}
      </main>
    </div>
  );
}
