import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { HRSidebar } from "../../components/layout/HRSidebar";
import { useToast, useRouteSuccessToast, errorMessage } from "../../components/ui/Toast";
import { ErrorState } from "../../components/ui/States";
import api from "../../services/api";

export default function TerminatedEmployees() {
  const navigate = useNavigate();
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  useRouteSuccessToast();

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    api.get("/hr/employees?status=Terminated,Termination Pending")
      .then(r => setEmployees(r.data))
      .catch(async err => setLoadError(await errorMessage(err, "Terminated employees could not be loaded.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDownload = async (emp) => {
    setDownloadingId(emp.id);
    try {
      const res = await api.get(`/hr/employees/${emp.id}/termination/download`, { responseType: "blob", timeout: 30000 });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${emp.name.replace(/[^a-zA-Z0-9]/g, "_")}_Termination_Packet.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(await errorMessage(err, "The termination packet could not be downloaded."));
    } finally { setDownloadingId(null); }
  };

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-surface">
      <HRSidebar />
      <main className="lg:ml-64 flex-1 p-4 lg:p-8 mt-14 lg:mt-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 lg:mb-8">
          <div>
            <h1 className="font-headline font-bold text-2xl sm:text-display-lg text-on-surface">Terminated Employees</h1>
            <p className="text-secondary text-body-md mt-1">View all terminated employees</p>
          </div>
          <button onClick={() => navigate("/hr/initiate-termination")} className="btn-danger flex items-center gap-2">
            <span className="material-symbols-outlined text-xl">person_off</span>
            Initiate Termination
          </button>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-outline-variant">
            <div className="relative max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-xl">search</span>
              <input type="text" placeholder="Search terminated employees..."
                className="input-field pl-10" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : loadError ? (
            <ErrorState message={loadError} onRetry={load} />
          ) : (
            <>
              {/* Mobile card list */}
              <div className="sm:hidden divide-y divide-outline-variant">
                {filtered.length === 0 ? (
                  <p className="text-center py-8 text-secondary text-body-md">No terminated employees</p>
                ) : filtered.map(emp => (
                  <div key={emp.id}
                    className="p-4 flex items-center gap-3 cursor-pointer active:bg-surface-container-low"
                    onClick={() => navigate(`/hr/employees/${emp.id}`)}>
                    <div className="w-10 h-10 bg-error rounded-full flex items-center justify-center text-white text-label-lg font-bold flex-shrink-0">
                      {emp.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <p className="text-body-md font-semibold text-on-surface">{emp.name}</p>
                        <span className={emp.status === "Terminated" ? "badge-terminated" : "badge-progress"}>
                          {emp.status}
                        </span>
                      </div>
                      <p className="text-label-sm text-secondary truncate">{emp.email}</p>
                      {emp.terminationDate && (
                        <p className="text-label-sm text-secondary mt-0.5">Terminated: {emp.terminationDate}</p>
                      )}
                    </div>
                    <span className="material-symbols-outlined text-secondary flex-shrink-0">chevron_right</span>
                  </div>
                ))}
              </div>
              {/* Desktop table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-surface-container-low">
                    <tr>
                      {["Employee","Email","Termination Date","Reason","Status","Actions"].map(h => (
                        <th key={h} className="text-left px-6 py-3 text-label-md text-secondary font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filtered.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-12 text-secondary text-body-md">No terminated employees</td></tr>
                    ) : filtered.map(emp => (
                      <tr key={emp.id} className="hover:bg-surface-container-low transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-error rounded-full flex items-center justify-center text-white text-label-md font-bold">
                              {emp.name.charAt(0)}
                            </div>
                            <span className="text-body-md font-semibold text-on-surface">{emp.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-body-md text-secondary">{emp.email}</td>
                        <td className="px-6 py-4 text-body-md text-secondary">{emp.terminationDate || "—"}</td>
                        <td className="px-6 py-4 text-body-md text-secondary">{emp.terminationReason || "—"}</td>
                        <td className="px-6 py-4">
                          <span className={emp.status === "Terminated" ? "badge-terminated" : "badge-progress"}>
                            {emp.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <button onClick={() => navigate(`/hr/employees/${emp.id}`)}
                              aria-label={`View ${emp.name}`} title="View employee"
                              className="text-secondary hover:text-primary transition-colors">
                              <span className="material-symbols-outlined text-xl" aria-hidden="true">visibility</span>
                            </button>
                            {emp.status === "Terminated" && (
                              <button onClick={() => handleDownload(emp)} disabled={downloadingId === emp.id}
                                aria-label={`Download termination packet for ${emp.name}`} title="Download termination packet"
                                className="text-secondary hover:text-primary transition-colors disabled:opacity-50">
                                {downloadingId === emp.id
                                  ? <span className="w-4 h-4 inline-block border-2 border-current border-t-transparent rounded-full animate-spin" />
                                  : <span className="material-symbols-outlined text-xl" aria-hidden="true">download</span>}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
