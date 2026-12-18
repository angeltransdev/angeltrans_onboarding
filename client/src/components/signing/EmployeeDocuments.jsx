import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Download, FileCheck2, RotateCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { fileSafe, saveBlob } from "../../utils/download";
import api from "../../services/api";
import { Button } from "../ui/Button";
import { Alert, Panel } from "../ui/Display";
import { Modal } from "../ui/Modal";
import { ErrorState, Skeleton } from "../ui/States";
import { errorMessage } from "../ui/Toast";

const day = d => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function Row({ icon: Icon, title, status, children }) {
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex items-start gap-3">
        <Icon size={20} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        <div><h3 className="text-card">{title}</h3><p className="text-sm text-muted">{status}</p></div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** The signed packet and the handbook. Asks the server to prepare the PDF if it isn't ready yet. */
export function EmployeeDocuments() {
  const { user } = useAuth();
  const [docs, setDocs] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [askHandbook, setAskHandbook] = useState(false);
  const alive = useRef(true);
  const timer = useRef(null);

  const prepare = useCallback((force = false) => {
    setPreparing(true); setError("");
    setDocs(d => d && { ...d, packet: { ...d.packet, ready: false } });
    const stop = msg => { if (alive.current) { setPreparing(false); setError(msg); } };
    const ask = async (attempt, body) => {
      if (!alive.current) return;
      const again = () => {
        if (attempt < 20) timer.current = setTimeout(() => ask(attempt + 1, {}), 3000);
        else stop("Your PDF is taking longer than expected. Please try again in a few minutes.");
      };
      try {
        const { data } = await api.post("/employee/generate-pdf", body, { timeout: 15000 });
        if (!alive.current) return;
        // After a forced request, the first answer only confirms that it started.
        if (data?.ready && !body.force) { setPreparing(false); setDocs(d => d && { ...d, packet: { ...d.packet, ready: true } }); }
        else again();
      } catch (err) {
        const status = err.response?.status;
        if (status === 400 || status >= 500) stop(await errorMessage(err, "Your PDF could not be prepared. Please contact HR."));
        else again();
      }
    };
    ask(0, force ? { force: true } : {});
  }, []);

  const load = useCallback(() => {
    setLoadError("");
    api.get("/employee/documents").then(({ data }) => {
      if (!alive.current) return;
      setDocs(data);
      if (!data.packet?.ready) prepare();
    }).catch(async err => {
      const msg = await errorMessage(err, "Your documents could not be loaded.");
      if (alive.current) setLoadError(msg);
    });
  }, [prepare]);

  useEffect(() => {
    alive.current = true;
    load();
    return () => { alive.current = false; clearTimeout(timer.current); };
  }, [load]);

  const downloadPacket = async () => {
    setBusy("packet"); setError("");
    try {
      const res = await api.get("/employee/download-packet", { responseType: "blob", timeout: 30000 });
      saveBlob(res.data, `${fileSafe(user?.name)}_Onboarding_Packet.pdf`);
    } catch (err) {
      const msg = await errorMessage(err, "The download failed. Please try again.");
      if (/expired/i.test(msg)) prepare(true); else setError(msg);
    } finally { setBusy(""); }
  };

  const downloadHandbook = async () => {
    setAskHandbook(false); setBusy("handbook"); setError("");
    try {
      const res = await api.post("/employee/acknowledge-handbook", {}, { responseType: "blob", timeout: 30000 });
      saveBlob(res.data, `${fileSafe(user?.name)}_Employee_Handbook.pdf`);
      setDocs(d => d && { ...d, handbook: { ...d.handbook, acknowledged: true, acknowledgedAt: new Date().toISOString() } });
    } catch (err) { setError(await errorMessage(err, "The download failed. Please contact HR.")); }
    finally { setBusy(""); }
  };

  const { packet, handbook } = docs || {};
  return (
    <Panel title="Your documents" flush>
      {loadError ? <ErrorState message={loadError} onRetry={load} /> : !docs ? <Skeleton rows={2} /> : (
        <div className="divide-y divide-line">
          {error && <div className="p-4 sm:px-5"><Alert>{error}</Alert></div>}
          <Row icon={FileCheck2} title="Signed onboarding packet"
            status={packet?.ready ? (packet.dateCompleted ? `Completed ${day(packet.dateCompleted)}` : "Ready to download") : preparing ? "Preparing your PDF. This can take a minute." : "Not ready yet"}>
            {packet?.ready && <Button variant="ghost" size="sm" icon={RotateCw} onClick={() => prepare(true)}>Create again</Button>}
            {packet?.ready || preparing
              ? <Button size="sm" icon={Download} loading={preparing || busy === "packet"} onClick={downloadPacket}>{preparing ? "Preparing" : "Download PDF"}</Button>
              : <Button size="sm" variant="secondary" icon={RotateCw} onClick={() => prepare()}>Prepare PDF</Button>}
          </Row>
          {docs.employmentClassification !== "1099" && (
            <Row icon={BookOpen} title="Employee handbook"
              status={!handbook?.available ? "Not available yet. Please check back or contact HR."
                : handbook.acknowledged ? `Received${handbook.acknowledgedAt ? ` ${day(handbook.acknowledgedAt)}` : ""}` : "Download it to confirm you received it"}>
              {handbook?.available && (
                <Button size="sm" variant={handbook.acknowledged ? "secondary" : "primary"} icon={Download} loading={busy === "handbook"}
                  onClick={() => handbook.acknowledged ? downloadHandbook() : setAskHandbook(true)}>
                  {handbook.acknowledged ? "Download again" : "Download"}
                </Button>
              )}
            </Row>
          )}
        </div>
      )}
      {askHandbook && (
        <Modal title="Confirm you received the handbook" width="max-w-md" onClose={() => setAskHandbook(false)}
          footer={<><Button variant="secondary" onClick={() => setAskHandbook(false)}>Cancel</Button><Button icon={Download} onClick={downloadHandbook}>Confirm and download</Button></>}>
          <p>By downloading this handbook, you confirm receipt and acknowledgement of the <strong>Angel Trans LLC Employee Handbook</strong>. This will be recorded with your name and the date.</p>
        </Modal>
      )}
    </Panel>
  );
}
