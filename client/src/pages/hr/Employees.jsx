import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { UserPlus, UsersRound } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Avatar, Meter, PageHeader, Panel, StatusBadge } from "../../components/ui/Display";
import { SearchInput, Select } from "../../components/ui/Field";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useRouteSuccessToast } from "../../components/ui/Toast";
import { toTime } from "../../utils/dates";
import api from "../../services/api";

export const PersonCell = ({ id, name, email }) => (
  <div className="flex min-w-0 items-center gap-3">
    <Avatar name={name} />
    <div className="min-w-0">
      <Link to={`/hr/employees/${id}`} className="font-semibold text-fg underline-offset-4 hover:underline">{name}</Link>
      <p className="text-caption text-muted [overflow-wrap:anywhere]">{email}</p>
    </div>
  </div>
);

const COLUMNS = [
  { key: "name", header: "Employee", sortable: true, primary: true, render: e => <PersonCell {...e} /> },
  { key: "jobTitle", header: "Job title", sortable: true, render: e => e.jobTitle || <span className="text-muted">Not set</span> },
  { key: "status", header: "Status", sortable: true, render: e => <StatusBadge status={e.status} /> },
  { key: "progress", header: "Onboarding", sortable: true, render: e => (
    <div className="flex w-36 items-center gap-2.5"><Meter value={e.progress} label={`${e.name}, onboarding progress`} /><span className="shrink-0 text-caption tabular-nums text-muted">{e.completedSections}/{e.totalSections}</span></div>
  ) },
  { key: "dateSent", header: "Sent", sortable: true, sortValue: e => toTime(e.dateSent), className: "tabular-nums whitespace-nowrap" },
  { key: "lastActivity", header: "Last activity", sortable: true, sortValue: e => toTime(e.lastActivity), className: "tabular-nums whitespace-nowrap" },
];

export default function Employees() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const [employees, setEmployees] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  useRouteSuccessToast();

  const load = useCallback(() => {
    setEmployees(null); setError("");
    api.get("/hr/employees").then(r => setEmployees(r.data))
      .catch(async err => setError(await errorMessage(err, "Employees could not be loaded.")));
  }, []);
  useEffect(() => { load(); }, [load]);

  const query = search.trim().toLowerCase();
  const shown = (employees || []).filter(e => (!status || e.status === status) &&
    [e.name, e.email, e.jobTitle, e.department].some(v => v?.toLowerCase().includes(query)));
  const clear = () => { setSearch(""); setParams({}, { replace: true }); };

  return (
    <>
      <PageHeader title="Employees" actions={<Button to="/hr/send-onboarding" icon={UserPlus}>Send onboarding</Button>} />
      <Panel flush className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:px-5">
          <SearchInput label="Search by name, email or job" value={search} onChange={e => setSearch(e.target.value)} className="sm:w-80" />
          <Select aria-label="Filter by status" value={status} onChange={e => setParams(e.target.value ? { status: e.target.value } : {}, { replace: true })} className="sm:w-52">
            <option value="">All statuses</option>
            {["Onboarding", "Active", "Termination Pending", "Terminated"].map(s => <option key={s}>{s}</option>)}
          </Select>
          {employees && <p className="text-sm text-muted sm:ml-auto" aria-live="polite">{shown.length} {shown.length === 1 ? "employee" : "employees"}</p>}
        </div>
        {error ? <ErrorState message={error} onRetry={load} /> : !employees ? <Skeleton rows={7} />
          : employees.length === 0 ? <EmptyState icon={UsersRound} title="No employees yet" message="Send an onboarding packet to add your first employee." action={<Button to="/hr/send-onboarding">Send onboarding</Button>} />
          : shown.length === 0 ? <EmptyState icon={UsersRound} title="No one matches" message="Try a different name or status." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
          : <DataTable key={status + query} caption="Employees" columns={COLUMNS} rows={shown} noun="employees" initialSort={{ key: "dateSent", desc: true }} />}
      </Panel>
    </>
  );
}
