import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { EmployeeNav } from "../../components/layout/EmployeeNav";
import { useAuth } from "../../context/AuthContext";
import { useToast, errorMessage } from "../../components/ui/Toast";
import { Spinner, ErrorState } from "../../components/ui/States";
import api from "../../services/api";

// Signing dates are recorded by the server in Pacific time; this is only for display.
const todayPacific = () =>
  new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" });
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }) : "";

export default function SectionSigning() {
  const { sectionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [section, setSection] = useState(null);
  const [fields, setFields] = useState({});
  const [initials, setInitials] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const isSigned = section?.status === "Completed";
  const ackCount = section?.acknowledgements?.length || 0;
  const requiresInitials = ackCount > 0;
  const initialedCount = Object.values(initials).filter(Boolean).length;
  const allInitialed = !requiresInitials || initialedCount === ackCount;

  const load = useCallback(() => {
    setLoading(true); setLoadError(""); setFormError("");
    api.get(`/employee/sections/${sectionId}`)
      .then(r => {
        setSection(r.data);
        setFields({
          printedName: r.data.savedName || user?.name || "",
          signature: r.data.savedSignature || "",
        });
        const initObj = {};
        (r.data.acknowledgements || []).forEach(a => { initObj[a.id] = r.data.status === "Completed"; });
        setInitials(initObj);
      })
      .catch(async err => setLoadError(await errorMessage(err, "This section could not be loaded.")))
      .finally(() => setLoading(false));
  }, [sectionId, user?.name]);

  useEffect(() => { load(); }, [load]);

  const handleInitialAll = () => {
    const all = {};
    Object.keys(initials).forEach(k => { all[k] = true; });
    setInitials(all);
  };

  const handleInitial = (id) => {
    if (isSigned) return;
    setInitials(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const payload = () => ({
    fields: { ...fields, printedName: fields.printedName || user?.name || "" },
    initials,
  });

  const handleSave = async () => {
    setSaving(true); setFormError("");
    try {
      await api.post(`/employee/sections/${sectionId}/save`, payload());
      toast.success("Progress saved. You can come back and finish later.");
    } catch (err) {
      toast.error(await errorMessage(err, "Your progress could not be saved."));
    } finally { setSaving(false); }
  };

  const handleSubmit = async () => {
    setFormError("");
    if (!fields.signature?.trim()) { setFormError("Please type your full name to sign."); return; }
    if (!allInitialed) { setFormError(`Please initial all ${ackCount} acknowledgement items before signing.`); return; }
    setSubmitting(true);
    try {
      await api.post(`/employee/sections/${sectionId}/sign`, payload());
      const [progressRes, sectionsRes] = await Promise.all([
        api.get("/employee/sections/progress"),
        api.get("/employee/sections"),
      ]);

      if (progressRes.data.allComplete) { navigate("/onboarding/complete"); return; }

      const ordered = [...sectionsRes.data].sort((a, b) => a.sectionNumber - b.sectionNumber);
      const currentIndex = ordered.findIndex(s => String(s.id) === String(sectionId));
      const next = ordered.slice(currentIndex + 1).find(s => s.status !== "Completed")
        || ordered.find(s => s.status !== "Completed");

      toast.success(`Signed: ${section.title}`);
      navigate(next?.id ? `/onboarding/section/${next.id}` : "/onboarding");
    } catch (err) {
      setFormError(await errorMessage(err, "Your signature could not be saved. Please try again."));
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-surface">
      <EmployeeNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 gap-3">
          <button onClick={() => navigate("/onboarding")}
            className="flex items-center gap-1.5 text-secondary hover:text-primary text-body-md transition-colors">
            <span className="material-symbols-outlined text-xl" aria-hidden="true">arrow_back</span> Back to Dashboard
          </button>
          {section && (
            <span className="text-label-md text-secondary bg-surface-container px-3 py-1.5 rounded-lg">
              Section {section.sectionNumber} of {section.totalSections}
            </span>
          )}
        </div>

        {loading ? (
          <div className="card"><Spinner className="py-24" /></div>
        ) : loadError ? (
          <div className="card"><ErrorState message={loadError} onRetry={load} /></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)] gap-6">
            {/* Policy content */}
            <div className="card">
              <h1 className="font-headline font-bold text-headline-md text-on-surface mb-2">{section.title}</h1>
              <p className="text-secondary text-body-md mb-4">
                {isSigned ? "You have signed this section. It is shown here for your records." : "Please read the policy below, then sign on the right."}
              </p>
              <div className="max-w-none text-on-surface text-body-md leading-relaxed max-h-[50vh] sm:max-h-[60vh] overflow-y-auto pr-2 space-y-3 border-t border-outline-variant pt-4">
                {section.content?.split("\n").map((para, i) =>
                  para.trim() ? <p key={i} className="whitespace-pre-wrap">{para}</p> : null
                )}
              </div>

              {/* Acknowledgement items */}
              {requiresInitials && (
                <div className="mt-6 border-t border-outline-variant pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-headline font-semibold text-headline-sm text-on-surface">Document Acknowledgements</h2>
                    {!isSigned && (
                      <button onClick={handleInitialAll} className="text-primary text-label-lg font-semibold hover:underline">
                        Initial All
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {section.acknowledgements.map((item, i) => (
                      <button type="button" key={item.id} onClick={() => handleInitial(item.id)}
                        disabled={isSigned} aria-pressed={!!initials[item.id]}
                        className={`w-full text-left flex items-start gap-3 p-3 rounded-lg transition-colors ${
                          initials[item.id] ? "bg-success-container" : "bg-surface-container hover:bg-surface-container-high"
                        } ${isSigned ? "cursor-default" : ""}`}>
                        <span className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                          initials[item.id] ? "bg-success" : "border-2 border-outline"
                        }`}>
                          {initials[item.id] && <span className="material-symbols-outlined text-white text-base" aria-hidden="true">check</span>}
                        </span>
                        <span className="flex-1 text-body-md text-on-surface">{item.text}</span>
                        <span className="text-label-sm text-secondary flex-shrink-0">{i + 1}.</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-label-sm text-secondary mt-2">{initialedCount} of {ackCount} initialed</p>
                </div>
              )}
            </div>

            {/* Signature panel */}
            <div className="card self-start lg:sticky lg:top-24">
              <h2 className="font-headline font-semibold text-headline-sm text-on-surface mb-4">
                Your Acknowledgement & Signature
              </h2>

              {section.prefilledFields?.map(f => (
                <div key={f.key} className="mb-4">
                  <p className="block text-label-lg text-on-surface mb-1.5">{f.label}</p>
                  <p className="input-field bg-surface-container-low text-secondary">{f.value}</p>
                </div>
              ))}

              <div className="mb-4">
                <p className="block text-label-lg text-on-surface mb-1.5">Full Name on File</p>
                <p className="input-field bg-surface-container-low text-secondary">{fields.printedName || user?.name || ""}</p>
              </div>

              {isSigned ? (
                <div className="p-4 rounded-xl bg-success-container">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-success text-xl" aria-hidden="true">verified</span>
                    <p className="text-label-lg font-semibold text-success">Signed</p>
                  </div>
                  <p className="text-2xl text-on-surface italic" style={{ fontFamily: "Georgia, serif" }}>{fields.signature}</p>
                  <p className="text-body-md text-on-surface mt-2">Date signed: {formatDate(section.dateSigned)}</p>
                  <p className="text-label-sm text-secondary mt-3">
                    Signed sections are locked. If something needs to change, contact HR and they can reopen it.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="signature" className="text-label-lg text-on-surface">Signature *</label>
                      {fields.signature && (
                        <button type="button" onClick={() => setFields(p => ({ ...p, signature: "" }))}
                          className="text-label-md text-primary hover:underline">Clear</button>
                      )}
                    </div>
                    <input id="signature" placeholder="Type your full name"
                      className="input-field italic text-xl text-on-surface"
                      style={{ fontFamily: "Georgia, serif" }}
                      value={fields.signature || ""}
                      onChange={e => setFields(p => ({ ...p, signature: e.target.value }))} />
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

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button onClick={handleSave} disabled={saving || submitting}
                      className="btn-secondary flex-1 flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-xl" aria-hidden="true">save</span>
                      {saving ? "Saving..." : "Save Progress"}
                    </button>
                    <button onClick={handleSubmit} disabled={submitting || saving}
                      className="btn-primary flex-1 flex items-center justify-center gap-2">
                      {submitting
                        ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        : <span className="material-symbols-outlined text-xl" aria-hidden="true">draw</span>}
                      {submitting ? "Signing..." : "Sign & Continue"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
