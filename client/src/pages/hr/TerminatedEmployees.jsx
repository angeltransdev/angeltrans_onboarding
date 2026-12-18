import { useCallback, useEffect, useState } from "react";
import { Download, UserRoundMinus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader, Panel, StatusBadge } from "../../components/ui/Display";
import { SearchInput } from "../../components/ui/Field";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useRouteSuccessToast, useToast } from "../../components/ui/Toast";
import { toTime } from "../../utils/dates";
import { fileSafe, saveBlob } from "../../utils/download";
import api from "../../services/api";
import { PersonCell } from "./Employees";

export default function TerminatedEmployees() {
  const toast = useToast();
  const [employees, setEmployees] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  useRouteSuccessToast();

  const load = useCallback(() => {
    setEmployees(null); setError("");
    api.get("/hr/employees?status=Terminated,Termination Pending").then(r => setEmployees(r.data))
      .catch(async err => setError(await errorMessage(err, "Terminations could not be loaded.")));
  }, []);
  useEffect(() => { load(); }, [load]);

  const handleDownload = async (emp) => {
    setDownloadingId(emp.id);
    try {
      const res = await api.get(`/hr/employees/${emp.id}/termination/download`, { responseType: "blob", timeout: 30000 });
      saveBlob(res.data, `${fileSafe(emp.name)}_Termination_Packet.pdf`);
    } catch (err) { toast.error(await errorMessage(err, "The termination packet could not be downloaded.")); }
    finally { setDownloadingId(null); }
  };

  const query = search.trim().toLowerCase();
  const shown = (employees || []).filter(e => e.name.toLowerCase().includes(query) || e.email.toLowerCase().includes(query));
  const columns = [
    { key: "name", header: "Employee", sortable: true, primary: true, render: e => <PersonCell {...e} /> },
    { key: "jobTitle", header: "Job title", sortable: true, render: e => e.jobTitle || "—" },
    { key: "status", header: "Status", sortable: true, render: e => <StatusBadge status={e.status} /> },
    { key: "lastActivity", header: "Last activity", sortable: true, sortValue: e => toTime(e.lastActivity), className: "tabular-nums" },
    { key: "actions", actions: true, align: "right", render: e => e.status === "Terminated"
      ? <Button size="sm" variant="secondary" icon={Download} loading={downloadingId === e.id} onClick={() => handleDownload(e)} aria-label={`Download termination packet for ${e.name}`}>Packet</Button>
      : <span className="text-sm text-muted">Waiting for signature</span> },
  ];
  const start = <Button to="/hr/initiate-termination" variant="secondary" icon={UserRoundMinus}>Start a termination</Button>;
  return (
    <>
      <PageHeader title="Terminations" actions={start} />
      <Panel flush className="overflow-hidden">
        {!!employees?.length && <div className="border-b border-line p-4 sm:px-5"><SearchInput label="Search by name or email" value={search} onChange={e => setSearch(e.target.value)} className="sm:w-80" /></div>}
        {error ? <ErrorState message={error} onRetry={load} /> : !employees ? <Skeleton />
          : employees.length === 0 ? <EmptyState icon={UserRoundMinus} title="No terminations" message="People you start a termination for will be listed here with their signed packet." />
          : shown.length === 0 ? <EmptyState icon={UserRoundMinus} title="No one matches" message="Try a different name or email." action={<Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>} />
          : <DataTable caption="Terminations" columns={columns} rows={shown} noun="people" />}
      </Panel>
    </>
  );
}
