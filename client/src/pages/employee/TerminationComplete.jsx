import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EmployeeNav } from "../../components/layout/EmployeeNav";
import { useAuth } from "../../context/AuthContext";
import { useToast, errorMessage } from "../../components/ui/Toast";
import api from "../../services/api";

export default function TerminationComplete() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await api.get("/employee/termination-packet/download", { responseType: "blob", timeout: 30000 });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(user?.name || "employee").replace(/[^a-zA-Z0-9]/g, "_")}_Separation_Documents.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(await errorMessage(err, "Your PDF is still being prepared. Please try again in a minute."));
    } finally { setDownloading(false); }
  };

  return (
    <div className="min-h-screen bg-surface"><EmployeeNav />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
        <div className="w-20 h-20 bg-success-container rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="material-symbols-outlined text-success" style={{ fontSize: 40 }} aria-hidden="true">task_alt</span>
        </div>
        <h1 className="font-headline font-bold text-headline-md text-on-surface mb-3">Separation Documents Complete</h1>
        <p className="text-secondary text-body-lg mb-6">Thank you. Your documents have been signed and sent to HR.</p>
        <div className="card bg-surface-container-low border-0 mb-8 text-left">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-secondary text-2xl" aria-hidden="true">mark_email_read</span>
            <p className="text-on-surface text-body-md">A copy has been emailed to you and to HR. You can also download it below. Please keep it for your records.</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={handleDownload} disabled={downloading} className="btn-primary flex items-center justify-center gap-2">
            {downloading
              ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <span className="material-symbols-outlined text-xl" aria-hidden="true">download</span>}
            {downloading ? "Downloading..." : "Download My Copy (PDF)"}
          </button>
          <button onClick={() => { logout(); navigate("/login"); }} className="btn-secondary flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-xl" aria-hidden="true">logout</span>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
