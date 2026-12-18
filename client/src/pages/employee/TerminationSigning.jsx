import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, PenLine } from "lucide-react";
import { DocumentContent } from "../../components/signing/DocumentContent";
import { JumpToSignature, SignatureField } from "../../components/signing/SignatureField";
import { Button } from "../../components/ui/Button";
import { Alert, Facts, PageHeader, Panel, RouteProgress } from "../../components/ui/Display";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

export default function TerminationSigning() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [signature, setSignature] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    api.get("/employee/termination-packet")
      .then(r => {
        setSections(r.data);
        // Resume at the first section that has not been signed yet.
        const firstOpen = r.data.findIndex(s => !s.signature);
        if (firstOpen === -1 && r.data.length) navigate("/termination/complete", { replace: true });
        setCurrentIdx(Math.max(firstOpen, 0));
      })
      .catch(async err => {
        if (err.response?.status === 404) setSections([]); // the server answers 404 when there is nothing to sign
        else setLoadError(await errorMessage(err, "Your separation documents could not be loaded."));
      })
      .finally(() => setLoading(false));
  }, [navigate]);
  useEffect(() => { load(); }, [load]);

  const total = sections.length;
  const current = sections[currentIdx];
  const isLast = currentIdx === total - 1;

  const handleSign = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!signature.trim()) { setFormError("Please type your full name to sign."); document.getElementById("signature")?.focus(); return; }
    setSubmitting(true);
    try {
      await api.post(`/employee/termination-packet/${current.id}/sign`, { signature: signature.trim(), printedName: user?.name || "" });
      if (isLast) navigate("/termination/complete");
      else { setCurrentIdx(i => i + 1); setSignature(""); window.scrollTo(0, 0); document.getElementById("main")?.focus({ preventScroll: true }); }
    } catch (err) {
      setFormError(await errorMessage(err, "Your signature could not be saved. Please try again."));
    } finally { setSubmitting(false); }
  };

  if (loading || loadError || !total) return (
    <>
      <PageHeader title="Separation documents" />
      <Panel>
        {loading ? <Skeleton rows={8} className="" /> : loadError ? <ErrorState message={loadError} onRetry={load} />
          : <EmptyState icon={FileText} title="No documents to sign" message="There are no separation documents waiting for you. If you expected some, please contact HR." />}
      </Panel>
    </>
  );
  return (
    <>
      <div className="mb-5"><RouteProgress label="Separation documents progress" currentId={current.id} stops={sections.map((s, i) => ({ ...s, status: i < currentIdx ? "Completed" : "" }))} /></div>
      <PageHeader title={current.title} description="Separation documents" meta={<span className="text-sm text-muted">Document {currentIdx + 1} of {total}</span>} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel as="article" className="sm:px-5 sm:py-4"><DocumentContent content={current.content} title={current.title} /></Panel>
        <div id="sign" className="scroll-mt-4 lg:sticky lg:top-6">
          <Panel title="Your signature">
            <Facts columns="" items={[["Full name on file", user?.name]]} />
            <form onSubmit={handleSign} noValidate className="mt-5 space-y-4 border-t border-line pt-5">
              <SignatureField value={signature} onChange={setSignature} />
              <Alert>{formError}</Alert>
              <Button type="submit" icon={PenLine} loading={submitting} className="w-full">{submitting ? "Signing" : isLast ? "Sign and finish" : "Sign and continue"}</Button>
            </form>
          </Panel>
        </div>
      </div>
      <JumpToSignature />
    </>
  );
}
