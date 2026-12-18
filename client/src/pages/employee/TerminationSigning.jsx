import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { EmployeeNav } from "../../components/layout/EmployeeNav";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../components/ui/Toast";
import { Spinner, ErrorState, EmptyState } from "../../components/ui/States";
import api from "../../services/api";

const todayPacific = () =>
  new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" });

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
      .catch(async err => setLoadError(await errorMessage(err, "Your separation documents could not be loaded.")))
      .finally(() => setLoading(false));
  }, [navigate]);

  useEffect(() => { load(); }, [load]);

  const total = sections.length;
  const current = sections[currentIdx];
  const isLast = currentIdx === total - 1;

  const handleSign = async () => {
    setFormError("");
    if (!signature.trim()) { setFormError("Please type your full name to sign."); return; }
    setSubmitting(true);
    try {
      await api.post(`/employee/termination-packet/${current.id}/sign`, {
        signature: signature.trim(),
        printedName: user?.name || "",
      });
      if (isLast) navigate("/termination/complete");
      else { setCurrentIdx(i => i + 1); setSignature(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
    } catch (err) {
      setFormError(await errorMessage(err, "Your signature could not be saved. Please try again."));
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-surface"><EmployeeNav />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between gap-3 mb-6">
          <h1 className="font-headline font-bold text-headline-md text-on-surface">Separation Documents</h1>
          {total > 0 && (
            <span className="text-label-md text-secondary bg-surface-container px-3 py-1.5 rounded-lg whitespace-nowrap">
              Section {currentIdx + 1} of {total}
            </span>
          )}
        </div>

        {loading ? (
          <div className="card"><Spinner className="py-24" /></div>
        ) : loadError ? (
          <div className="card"><ErrorState message={loadError} onRetry={load} /></div>
        ) : total === 0 ? (
          <div className="card">
            <EmptyState icon="task" title="No documents to sign"
              message="There are no separation documents waiting for you. If you expected some, please contact HR." />
          </div>
        ) : (
          <>
            <div className="w-full h-2 bg-surface-container rounded-full mb-8 overflow-hidden" role="progressbar"
              aria-valuemin={0} aria-valuemax={total} aria-valuenow={currentIdx}>
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(currentIdx / total) * 100}%` }} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <h2 className="font-headline font-bold text-headline-sm text-on-surface mb-4">{current.title}</h2>
                <div className="text-body-md text-on-surface leading-relaxed max-h-[60vh] overflow-y-auto space-y-3">
                  {current.content?.split("\n").map((p, i) => p.trim() ? <p key={i} className="whitespace-pre-wrap">{p}</p> : null)}
                </div>
              </div>
              <div className="card self-start">
                <h3 className="font-headline font-semibold text-headline-sm text-on-surface mb-4">Your Acknowledgement</h3>
                <div className="mb-4">
                  <p className="block text-label-lg text-on-surface mb-1.5">Full Name on File</p>
                  <p className="input-field bg-surface-container-low text-secondary">{user?.name}</p>
                </div>
                <div className="mb-4">
                  <label htmlFor="term-signature" className="block text-label-lg text-on-surface mb-1.5">Signature *</label>
                  <input id="term-signature" placeholder="Type your full name"
                    className="input-field italic text-xl" style={{ fontFamily: "Georgia, serif" }}
                    value={signature} onChange={e => setSignature(e.target.value)} />
                  <p className="text-label-sm text-secondary mt-1">
                    By typing your name, you agree this is your legal electronic signature.
                  </p>
                </div>
                <div className="mb-6">
                  <p className="block text-label-lg text-on-surface mb-1.5">Date</p>
                  <p className="input-field bg-surface-container-low text-secondary">{todayPacific()}</p>
                  <p className="text-label-sm text-secondary mt-1">Recorded automatically when you sign.</p>
                </div>
                {formError && (
                  <div className="mb-4 p-3 bg-error-container rounded-lg flex items-start gap-2" role="alert">
                    <span className="material-symbols-outlined text-error text-xl" aria-hidden="true">error</span>
                    <p className="text-error text-body-md">{formError}</p>
                  </div>
                )}
                <button onClick={handleSign} disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
                  {submitting
                    ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <span className="material-symbols-outlined text-xl" aria-hidden="true">draw</span>}
                  {submitting ? "Signing..." : isLast ? "Sign & Complete" : "Sign & Continue"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
