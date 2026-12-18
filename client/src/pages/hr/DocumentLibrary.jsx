import { useCallback, useEffect, useState } from "react";
import { Download, ExternalLink, FileText, FolderOpen } from "lucide-react";
import { Button, IconButton } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { PageHeader, Panel, TabPanel, Tabs } from "../../components/ui/Display";
import { SearchInput } from "../../components/ui/Field";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { toTime } from "../../utils/dates";
import { fileSafe, saveBlob } from "../../utils/download";
import api from "../../services/api";

const TABS = [["all", "All"], ["onboarding", "Onboarding packets"], ["termination", "Termination packets"]];

export default function DocumentLibrary() {
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [docs, setDocs] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [templateBusy, setTemplateBusy] = useState(false);

  const load = useCallback(() => {
    let active = true;
    setDocs(null); setError("");
    api.get(`/hr/documents?type=${tab}`).then(r => { if (active) setDocs(r.data); })
      .catch(async err => { const m = await errorMessage(err, "Documents could not be loaded."); if (active) setError(m); });
    return () => { active = false; };
  }, [tab]);
  useEffect(() => load(), [load]);

  const fetchPdf = async (doc) => {
    const res = await api.get(`/hr/documents/${doc.id}/download`, { responseType: "blob", timeout: 30000 });
    return new Blob([res.data], { type: "application/pdf" });
  };
  const handleView = async (doc) => {
    // Open the tab right away so pop-up blockers allow it, then load the PDF into it.
    const win = window.open("", "_blank");
    setBusyId(doc.id);
    try {
      const url = URL.createObjectURL(await fetchPdf(doc));
      if (win) win.location.href = url; else window.location.href = url;
    } catch (err) {
      if (win) win.close();
      toast.error(await errorMessage(err, "The document could not be opened."));
    } finally { setBusyId(null); }
  };
  const handleDownload = async (doc) => {
    setBusyId(doc.id);
    try { saveBlob(await fetchPdf(doc), `${fileSafe(doc.employeeName)}_${doc.type.replace(/\s+/g, "_")}.pdf`); }
    catch (err) { toast.error(await errorMessage(err, "The document could not be downloaded.")); }
    finally { setBusyId(null); }
  };
  const handleTemplate = async () => {
    setTemplateBusy(true);
    try {
      const res = await api.get("/hr/documents/blank-template", { responseType: "blob" });
      saveBlob(res.data, "Angel_Trans_Onboarding_Packet_Blank_Template.pdf");
    } catch (err) { toast.error(await errorMessage(err, "The blank template could not be generated.")); }
    finally { setTemplateBusy(false); }
  };

  const shown = (docs || []).filter(d => d.employeeName.toLowerCase().includes(search.trim().toLowerCase()));
  const columns = [
    { key: "employeeName", header: "Employee", sortable: true, primary: true, render: d => <span className="flex items-center gap-3 font-semibold"><FileText size={18} className="shrink-0 text-muted" aria-hidden="true" />{d.employeeName}</span> },
    { key: "type", header: "Document", sortable: true },
    { key: "dateCompleted", header: "Completed", sortable: true, sortValue: d => toTime(d.dateCompleted), className: "tabular-nums" },
    { key: "actions", actions: "corner", align: "right", render: d => <span className="inline-flex gap-1">
      <IconButton icon={ExternalLink} label={`Open ${d.type} for ${d.employeeName} in a new tab`} disabled={busyId === d.id} onClick={() => handleView(d)} />
      <IconButton icon={Download} label={`Download ${d.type} for ${d.employeeName}`} disabled={busyId === d.id} onClick={() => handleDownload(d)} />
    </span> },
  ];
  return (
    <>
      <PageHeader title="Documents" description="Signed onboarding and termination packets."
        actions={<Button variant="secondary" icon={Download} loading={templateBusy} onClick={handleTemplate}>{templateBusy ? "Creating" : "Blank packet"}</Button>} />
      <Panel flush className="overflow-hidden">
        <Tabs label="Document type" tabs={TABS} active={tab} onChange={setTab} className="px-2 pt-1 sm:px-3" />
        <TabPanel tab={tab}>
          <div className="border-b border-line p-4 sm:px-5"><SearchInput label="Search by employee" value={search} onChange={e => setSearch(e.target.value)} className="sm:w-80" /></div>
          {error ? <ErrorState message={error} onRetry={load} /> : !docs ? <Skeleton />
            : shown.length === 0 ? <EmptyState icon={FolderOpen} title={docs.length ? "No documents match" : "No documents yet"} message={docs.length ? "Try a different name." : "Packets appear here once an employee has signed everything."} />
            : <DataTable key={tab} caption="Signed documents" columns={columns} rows={shown} noun="documents" />}
        </TabPanel>
      </Panel>
    </>
  );
}
