import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ChevronRight, UserPlus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge, Meter, PageHeader, Panel } from "../../components/ui/Display";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useRouteSuccessToast } from "../../components/ui/Toast";
import { daysSince, toTime } from "../../utils/dates";
import api from "../../services/api";

const METRICS = [["total", "All employees", ""], ["onboarding", "Onboarding", "Onboarding"], ["active", "Active", "Active"], ["termPending", "Termination pending", "Termination Pending"], ["terminated", "Terminated", "Terminated"]];
const STALLED_DAYS = 7;

/** What HR should act on, most urgent first. */
function attention(employees, due) {
  const items = [];
  due.filter(d => d.daysUntilDue < 0).forEach(d => items.push({ key: `a${d.id}`, to: "/hr/assets", title: `${d.assetName}: ${d.title}`, tone: "danger", badge: `${-d.daysUntilDue} ${d.daysUntilDue === -1 ? "day" : "days"} overdue` }));
  employees.forEach(e => {
    const to = `/hr/employees/${e.id}`;
    if (e.status === "Termination Pending") items.push({ key: `t${e.id}`, to, title: e.name, detail: "Separation documents not signed yet", tone: "warning", badge: "Termination pending" });
    if (e.status !== "Onboarding") return;
    if (!e.jobTitle) items.push({ key: `j${e.id}`, to: `${to}?tab=info`, title: e.name, detail: "Their packet can't be created until you add job details", tone: "warning", badge: "Details missing" });
    const idle = daysSince(toTime(e.lastActivity) ? e.lastActivity : e.dateSent);
    if (idle >= STALLED_DAYS) items.push({ key: `s${e.id}`, to, title: e.name, detail: `${e.completedSections} of ${e.totalSections} sections signed`, tone: "warning", badge: `No activity for ${idle} days` });
  });
  due.filter(d => d.daysUntilDue >= 0).forEach(d => items.push({ key: `a${d.id}`, to: "/hr/assets", title: `${d.assetName}: ${d.title}`, tone: "neutral", badge: d.daysUntilDue === 0 ? "Due today" : `Due in ${d.daysUntilDue} ${d.daysUntilDue === 1 ? "day" : "days"}` }));
  return items;
}

export default function HRDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useRouteSuccessToast();

  const load = useCallback(() => {
    setData(null); setError("");
    Promise.all([api.get("/hr/stats"), api.get("/hr/employees"), api.get("/assets/due").catch(() => ({ data: [] }))])
      .then(([stats, employees, due]) => setData({ stats: stats.data, employees: employees.data, due: due.data }))
      .catch(async err => setError(await errorMessage(err, "The dashboard could not be loaded.")));
  }, []);
  useEffect(() => { load(); }, [load]);

  const items = data ? attention(data.employees, data.due) : [];
  const onboarding = data ? data.employees.filter(e => e.status === "Onboarding") : [];
  return (
    <>
      <PageHeader title="Dashboard" actions={<Button to="/hr/send-onboarding" icon={UserPlus}>Send onboarding</Button>} />
      {error ? <Panel><ErrorState message={error} onRetry={load} /></Panel> : (
        <div className="space-y-6">
          <Panel className="overflow-hidden" flush>
            <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
              {METRICS.map(([key, label, status], i) => (
                <li key={key} className={`bg-white ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}>
                  <Link to={status ? `/hr/employees?status=${encodeURIComponent(status)}` : "/hr/employees"} className="block h-full px-4 py-4 outline-offset-[-2px] hover:bg-subtle/70 sm:px-5">
                    <span className="block text-sm text-muted">{label}</span>
                    <span className="mt-1 block font-heading text-title tabular-nums">{data ? data.stats[key] : "–"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Panel title="Needs attention" flush className="overflow-hidden">
              {!data ? <Skeleton rows={4} /> : items.length === 0 ? <EmptyState icon={CheckCircle2} title="Nothing needs you right now" message="Stalled onboarding, missing details and asset due dates will show up here." /> : (
                <ul className="divide-y divide-line">
                  {items.map(it => (
                    <li key={it.key}><Link to={it.to} className="group flex min-h-[3.5rem] items-center gap-3 px-4 py-2.5 outline-offset-[-2px] hover:bg-subtle/70 sm:px-5">
                      <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                        <span className="block min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{it.title}</span>{it.detail && <span className="block text-sm text-muted">{it.detail}</span>}</span>
                        <Badge tone={it.tone} className="mt-1.5 sm:mt-0">{it.badge}</Badge>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-field group-hover:text-fg" aria-hidden="true" />
                    </Link></li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Onboarding in progress" flush className="overflow-hidden">
              {!data ? <Skeleton rows={4} /> : onboarding.length === 0 ? <EmptyState icon={UserPlus} title="No one is onboarding" message="Send an onboarding packet and you can follow their progress here." /> : (
                <ul className="divide-y divide-line">
                  {onboarding.map(e => (
                    <li key={e.id}><Link to={`/hr/employees/${e.id}`} className="block px-4 py-3 outline-offset-[-2px] hover:bg-subtle/70 sm:px-5">
                      <span className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate font-medium">{e.name}</span><span className="shrink-0 text-sm tabular-nums text-muted">{e.completedSections} of {e.totalSections}</span></span>
                      <span className="mt-2 block"><Meter value={e.progress} label={`${e.name}, onboarding progress`} /></span>
                      <span className="mt-1.5 block text-caption text-muted">{e.jobTitle || "No job title"}, sent {e.dateSent}</span>
                    </Link></li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
