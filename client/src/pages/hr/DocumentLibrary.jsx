import { useState, useEffect, useCallback } from "react";
import { HRSidebar } from "../../components/layout/HRSidebar";
import { useToast, errorMessage } from "../../components/ui/Toast";
import { ErrorState } from "../../components/ui/States";
import api from "../../services/api";

export default function DocumentLibrary() {
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [templateDownloading, setTemplateDownloading] = useState(false);

  const load = useCallback(() => {
    setLoading(true); setLoadError("");
    api.get(`/hr/documents?type=${tab}`)
      .then(r => setDocs(r.data))
      .catch(async err => setLoadError(await errorMessage(err, "Documents could not be loaded.")))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const filtered = docs.filter(d =>
    d.employeeName.toLowerCase().includes(search.toLowerCase())
  );

  const fetchPdf = async (doc) => {
    const res = await api.get(`/hr/documents/${doc.id}/download`, { responseType: "blob", timeout: 30000 });
    return URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
  };

  const handleView = async (doc) => {
    // Open the tab right away so pop-up blockers allow it, then load the PDF into it.
    const win = window.open("", "_blank");
    setBusyId(doc.id);
    try {
      const url = await fetchPdf(doc);
      if (win) win.location.href = url; else window.location.href = url;
    } catch (err) {
      if (win) win.close();
      toast.error(await errorMessage(err, "The document could not be opened."));
    } finally { setBusyId(null); }
  };

  const handleDownload = async (doc) => {
    setBusyId(doc.id);
    try {
      const url = await fetchPdf(doc);
      const a = document.createElement("a"); a.href = url;
      a.download = `${doc.employeeName.replace(/[^a-zA-Z0-9]/g, "_")}_${doc.type.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(await errorMessage(err, "The document could not be downloaded."));
    } finally { setBusyId(null); }
  };

  const handleDownloadBlankTemplate = async () => {
    setTemplateDownloading(true);
    try {
      const res = await api.get(`/hr/documents/blank-template`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Angel_Trans_Onboarding_Packet_Blank_Template.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(await errorMessage(err, "The blank template could not be generated."));
    } finally {
      setTemplateDownloading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <HRSidebar />
      <main className="lg:ml-64 flex-1 p-4 lg:p-8 mt-14 lg:mt-0">
        <div className="mb-8 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline font-bold text-display-lg text-on-surface">Document Library</h1>
            <p className="text-secondary text-body-md mt-1">Access all signed onboarding and termination packets.</p>
          </div>
          <button onClick={handleDownloadBlankTemplate} disabled={templateDownloading}
            className="btn-secondary flex items-center gap-2 whitespace-nowrap">
            {templateDownloading
              ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              : <span className="material-symbols-outlined text-xl">description</span>}
            {templateDownloading ? "Generating..." : "Download Blank Template"}
          </button>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-outline-variant">
            {/* Tabs */}
            <div className="flex gap-2 mb-4 overflow-x-auto">
              {[["all","All Documents"],["onboarding","Onboarding Packets"],["termination","Termination Packets"]].map(([k,l]) => (
                <button key={k} onClick={() => setTab(k)}
                  className={`px-4 py-2 rounded-lg text-label-lg font-semibold transition-colors ${
                    tab===k ? "bg-primary text-white" : "bg-surface-container text-secondary hover:bg-surface-container-high"
                  }`}>{l}</button>
              ))}
            </div>
            {/* Search */}
            <div className="flex gap-4">
              <div className="relative flex-1 max-w-sm">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-xl">search</span>
                <input type="text" placeholder="Search documents..."
                  className="input-field pl-10" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : loadError ? (
            <ErrorState message={loadError} onRetry={load} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface-container-low">
                  <tr>
                    {["Employee","Document Type","Date Completed","Actions"].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-label-md text-secondary font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={4} className="text-center py-12 text-secondary text-body-md">No documents found</td></tr>
                  ) : filtered.map(doc => (
                    <tr key={doc.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-label-md font-bold">
                            {doc.employeeName.charAt(0)}
                          </div>
                          <span className="text-body-md font-semibold text-on-surface">{doc.employeeName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={doc.type === "Termination Packet" ? "badge-terminated" : "badge-completed"}>
                          {doc.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-body-md text-secondary">{doc.dateCompleted}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button onClick={() => handleView(doc)} disabled={busyId === doc.id}
                            aria-label={`Open ${doc.type} for ${doc.employeeName}`} title="Open in a new tab"
                            className="text-secondary hover:text-primary transition-colors disabled:opacity-50">
                            <span className="material-symbols-outlined text-xl" aria-hidden="true">visibility</span>
                          </button>
                          <button onClick={() => handleDownload(doc)} disabled={busyId === doc.id}
                            aria-label={`Download ${doc.type} for ${doc.employeeName}`} title="Download"
                            className="text-secondary hover:text-primary transition-colors disabled:opacity-50">
                            <span className="material-symbols-outlined text-xl" aria-hidden="true">download</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
