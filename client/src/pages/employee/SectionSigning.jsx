import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, PenLine } from "lucide-react";
import { DocumentContent } from "../../components/signing/DocumentContent";
import { JumpToSignature, SignatureField, formatDay } from "../../components/signing/SignatureField";
import { Button } from "../../components/ui/Button";
import { Alert, Facts, PageHeader, Panel, RouteProgress } from "../../components/ui/Display";
import { ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import { parseDocument } from "../../utils/documentContent";
import api from "../../services/api";

const initialsOf = name => (name || "").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 3).toUpperCase();

function Acknowledgements({ items, initials, mark, locked, onToggle, onAll }) {
  const count = items.filter(a => initials[a.id]).length;
  return (
    <div className="font-sans text-body">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div><h2 className="text-section">Items to initial</h2><p className="text-sm text-muted" aria-live="polite">{count} of {items.length} initialed</p></div>
        {!locked && <Button variant="secondary" size="sm" onClick={onAll} disabled={count === items.length}>Initial all</Button>}
      </div>
      <ol className="divide-y divide-line border-y border-line">
        {items.map((item, i) => (
          <li key={item.id}>
            <button type="button" id={`ack-${item.id}`} disabled={locked} aria-pressed={!!initials[item.id]} onClick={() => onToggle(item.id)}
              className={`flex w-full items-start gap-3 px-1 py-3 text-left sm:px-2 ${locked ? "cursor-default" : "hover:bg-subtle"}`}>
              <span className="w-6 shrink-0 tabular-nums text-muted">{i + 1}.</span>
              <span className="min-w-0 flex-1">{item.text}</span>
              <span className={`flex h-9 w-14 shrink-0 items-center justify-center rounded-md border ${initials[item.id] ? "border-success bg-success-tint font-doc text-base font-semibold italic text-success" : "border-dashed border-field text-caption text-muted"}`}>
                {initials[item.id] ? mark || "✓" : "Initial"}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SectionSigning() {
  const { sectionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [section, setSection] = useState(null);
  const [stops, setStops] = useState([]);
  const [fields, setFields] = useState({});
  const [initials, setInitials] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const isSigned = section?.status === "Completed";
  const acks = section?.acknowledgements || [];
  const initialedCount = acks.filter(a => initials[a.id]).length;
  const printedName = fields.printedName || user?.name || "";

  const load = useCallback(() => {
    setLoading(true); setLoadError(""); setFormError("");
    api.get(`/employee/sections/${sectionId}`)
      .then(r => {
        setSection(r.data);
        setFields({ printedName: r.data.savedName || user?.name || "", signature: r.data.savedSignature || "" });
        setInitials(Object.fromEntries((r.data.acknowledgements || []).map(a => [a.id, r.data.status === "Completed"])));
      })
      .catch(async err => setLoadError(await errorMessage(err, "This section could not be loaded.")))
      .finally(() => setLoading(false));
    // Only feeds the progress bar, so a failure here is not worth interrupting anyone for.
    api.get("/employee/sections").then(r => setStops(r.data)).catch(() => {});
  }, [sectionId, user?.name]);
  useEffect(() => { load(); }, [load]);

  // The printed list is replaced by the live one only when both hold the same number of items.
  const listInPlace = useMemo(() => {
    const count = section?.acknowledgements?.length;
    return !!count && parseDocument(section.content, section.title).some(b => b.type === "initials" && b.items.length === count);
  }, [section]);

  const payload = () => ({ fields: { ...fields, printedName }, initials });

  const handleSave = async () => {
    setSaving(true); setFormError("");
    try {
      await api.post(`/employee/sections/${sectionId}/save`, payload());
      toast.success("Progress saved. You can come back and finish later.");
    } catch (err) { toast.error(await errorMessage(err, "Your progress could not be saved.")); }
    finally { setSaving(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (initialedCount < acks.length) {
      setFormError(`Please initial all ${acks.length} items before signing. ${acks.length - initialedCount} left.`);
      document.getElementById(`ack-${acks.find(a => !initials[a.id]).id}`)?.focus();
      return;
    }
    if (!fields.signature?.trim()) { setFormError("Please type your full name to sign."); document.getElementById("signature")?.focus(); return; }
    setSubmitting(true);
    try {
      await api.post(`/employee/sections/${sectionId}/sign`, payload());
      const [progressRes, sectionsRes] = await Promise.all([api.get("/employee/sections/progress"), api.get("/employee/sections")]);
      if (progressRes.data.allComplete) { navigate("/onboarding/complete"); return; }
      const ordered = [...sectionsRes.data].sort((a, b) => a.sectionNumber - b.sectionNumber);
      const at = ordered.findIndex(s => String(s.id) === String(sectionId));
      const next = ordered.slice(at + 1).find(s => s.status !== "Completed") || ordered.find(s => s.status !== "Completed");
      toast.success(`Signed: ${section.title}`);
      navigate(next?.id ? `/onboarding/section/${next.id}` : "/onboarding");
    } catch (err) {
      setFormError(await errorMessage(err, "Your signature could not be saved. Please try again."));
    } finally { setSubmitting(false); }
  };

  const prefilled = (section?.prefilledFields || []).map(f => [f.label, f.value]);
  const onFile = prefilled.some(([, v]) => v === printedName) ? prefilled : [...prefilled, ["Full name on file", printedName]];
  const back = { to: "/onboarding", label: "All sections" };
  if (loading || loadError) return (
    <>
      <PageHeader title={loading ? "Loading section" : "Section"} back={back} />
      <Panel>{loading ? <Skeleton rows={9} className="" /> : <ErrorState message={loadError} onRetry={load} />}</Panel>
    </>
  );

  const ackList = acks.length > 0 && (
    <Acknowledgements items={acks} initials={initials} mark={initialsOf(printedName)} locked={isSigned}
      onToggle={id => setInitials(p => ({ ...p, [id]: !p[id] }))} onAll={() => setInitials(Object.fromEntries(acks.map(a => [a.id, true])))} />
  );
  return (
    <>
      {stops.length > 0 && <div className="mb-5"><RouteProgress stops={stops} currentId={sectionId} label="Onboarding progress" /></div>}
      <PageHeader title={section.title} back={back} description={isSigned ? "You signed this section. It is kept here for your records." : undefined}
        meta={<span className="text-sm text-muted">Section {section.sectionNumber} of {section.totalSections}</span>} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel as="article" className="sm:px-5 sm:py-4">
          <DocumentContent content={section.content} title={section.title} replaceInitials={listInPlace ? ackList : undefined} />
          {ackList && !listInPlace && <div className="mt-8 border-t border-line pt-6">{ackList}</div>}
        </Panel>
        <div id="sign" className="scroll-mt-4 lg:sticky lg:top-6">
          <Panel title={isSigned ? "Signed" : "Your signature"}>
            <Facts columns="grid-cols-2" items={onFile} />
            {isSigned ? (
              <div className="mt-5 border-t border-line pt-5">
                <p className="border-b border-field pb-1 font-doc text-signature italic [overflow-wrap:anywhere]">{fields.signature}</p>
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-success"><BadgeCheck size={17} aria-hidden="true" />Signed {formatDay(section.dateSigned)}</p>
                <p className="mt-3 text-sm text-muted">Signed sections are locked. If something needs to change, contact HR and they can reopen it.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 border-t border-line pt-5">
                <SignatureField value={fields.signature} onChange={signature => setFields(p => ({ ...p, signature }))} />
                <Alert>{formError}</Alert>
                <Button type="submit" icon={PenLine} loading={submitting} disabled={saving} className="w-full">{submitting ? "Signing" : "Sign and continue"}</Button>
                <Button variant="ghost" loading={saving} disabled={submitting} onClick={handleSave} className="w-full">Save and finish later</Button>
              </form>
            )}
          </Panel>
        </div>
      </div>
      {!isSigned && <JumpToSignature />}
    </>
  );
}
