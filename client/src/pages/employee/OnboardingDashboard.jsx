import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, HeartPulse } from "lucide-react";
import { EmployeeDocuments } from "../../components/signing/EmployeeDocuments";
import { Button } from "../../components/ui/Button";
import { Badge, PageHeader, Panel, RouteProgress } from "../../components/ui/Display";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const Stop = ({ section: s, number, isNext, last }) => {
  const done = s.status === "Completed";
  const line = "absolute left-[2.1875rem] w-0.5 sm:left-[2.4375rem]";
  return (
    <li className="relative">
      {!last && <span aria-hidden="true" className={`${line} bottom-0 top-1/2 ${done ? "bg-success/50" : "bg-line"}`} />}
      {number > 1 && <span aria-hidden="true" className={`${line} top-0 h-1/2 ${done || isNext ? "bg-success/50" : "bg-line"}`} />}
      <Link to={`/onboarding/section/${s.id}`} className="group relative flex min-h-[3.5rem] items-center gap-4 px-5 py-2.5 hover:bg-subtle/70 sm:px-6">
        <span className={`z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-caption font-semibold tabular-nums ${done ? "bg-success text-white" : isNext ? "bg-brand text-white" : "border border-field/60 bg-white text-muted"}`}>
          {done ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : number}
        </span>
        <span className={`min-w-0 flex-1 text-body ${isNext ? "font-semibold" : done ? "text-muted" : "font-medium"}`}>{s.title}</span>
        {s.status === "In Progress" && <Badge tone="warning">In progress</Badge>}
        {done && <span className="text-sm text-muted max-sm:sr-only">Signed</span>}
        <ChevronRight size={18} className="shrink-0 text-field group-hover:text-fg" aria-hidden="true" />
      </Link>
    </li>
  );
};

export default function OnboardingDashboard() {
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    Promise.all([
      api.get("/employee/sections"),
      api.get("/employee/emergency-contact").catch(() => ({ data: null })),
    ]).then(([s, c]) => { setSections(s.data); setContact(c.data); })
      .catch(async err => setLoadError(await errorMessage(err, "Your onboarding progress could not be loaded.")))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const completed = sections.filter(s => s.status === "Completed").length;
  const allDone = sections.length > 0 && completed === sections.length;
  const next = sections.find(s => s.status === "In Progress") || sections.find(s => s.status !== "Completed");
  const contactDone = !!contact?.submitted;
  const firstName = user?.name?.split(" ")[0];

  return (
    <>
      <PageHeader title={firstName ? `Welcome, ${firstName}` : "Welcome"} description={loading || loadError ? undefined
        : allDone ? "Your onboarding is complete. Your signed documents are below."
        : completed === 0 ? "Read and sign each section to finish your onboarding. You can stop and come back at any time."
        : "Pick up where you left off. Everything you've signed is saved."} />
      {loading ? <Panel><Skeleton rows={8} className="" /></Panel>
        : loadError ? <Panel><ErrorState message={loadError} onRetry={load} /></Panel>
        : sections.length === 0 ? <Panel><EmptyState title="Nothing to sign yet" message="HR hasn't assigned any sections to you. If you expected some, please contact HR." /></Panel>
        : (
        <div className="space-y-6">
          <Panel>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-card">{completed} of {sections.length} sections signed</p>
              <p className="text-sm tabular-nums text-muted">{Math.round(completed / sections.length * 100)}%</p>
            </div>
            <div className="mt-3"><RouteProgress stops={sections} currentId={next?.id} label="Onboarding progress" /></div>
            {next && (
              <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="text-sm text-muted">Next, section {sections.indexOf(next) + 1}</p><p className="font-heading text-section">{next.title}</p></div>
                <Button to={`/onboarding/section/${next.id}`} iconRight={ArrowRight} className="shrink-0">{completed === 0 && next.status !== "In Progress" ? "Start" : "Continue"}</Button>
              </div>
            )}
          </Panel>
          {allDone && <EmployeeDocuments />}
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <Panel className="lg:order-2">
              <div className="flex items-center gap-2">
                <HeartPulse size={18} className="text-muted" aria-hidden="true" /><h2 className="text-card">Emergency contact</h2>
                <Badge tone={contactDone ? "success" : "warning"} className="ml-auto">{contactDone ? "On file" : "Required"}</Badge>
              </div>
              <p className="mt-2 text-sm text-muted">{contactDone ? "You can update who we call at any time." : "Tell us who to call if something happens at work."}</p>
              <Button to="/onboarding/emergency-contact" variant="secondary" size="sm" className="mt-4 w-full">{contactDone ? "Review or update" : "Add emergency contact"}</Button>
            </Panel>
            <Panel title="Your sections" flush className="overflow-hidden lg:order-1">
              <ol className="py-2">{sections.map((s, i) => <Stop key={s.id} section={s} number={i + 1} isNext={s.id === next?.id} last={i === sections.length - 1} />)}</ol>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
