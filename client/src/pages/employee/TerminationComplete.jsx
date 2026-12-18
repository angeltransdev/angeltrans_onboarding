import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, Download } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/Display";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import { fileSafe, saveBlob } from "../../utils/download";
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
      saveBlob(new Blob([res.data], { type: "application/pdf" }), `${fileSafe(user?.name)}_Separation_Documents.pdf`);
    } catch (err) {
      toast.error(await errorMessage(err, "Your PDF is still being prepared. Please try again in a minute."));
    } finally { setDownloading(false); }
  };

  return (
    <div className="mx-auto max-w-2xl py-4 sm:py-8">
      <BadgeCheck size={44} strokeWidth={1.6} className="mb-4 text-success" aria-hidden="true" />
      <PageHeader title="Separation documents complete" description="Thank you. Your documents are signed and have been sent to HR. A copy has been emailed to you. You can also download it here and keep it for your records." />
      <div className="flex flex-wrap gap-3">
        <Button icon={Download} loading={downloading} onClick={handleDownload}>{downloading ? "Downloading" : "Download my copy"}</Button>
        <Button variant="secondary" onClick={() => { logout(); navigate("/login"); }}>Sign out</Button>
      </div>
    </div>
  );
}
