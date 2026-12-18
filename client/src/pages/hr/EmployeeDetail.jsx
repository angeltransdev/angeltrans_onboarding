import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Download, Eye, FileDown, Lock, Pencil, RotateCcw, Send } from "lucide-react";
import { DocumentContent } from "../../components/signing/DocumentContent";
import { Button, IconButton } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Alert, Badge, Facts, PageHeader, Panel, RouteProgress, StatusBadge, TabPanel, Tabs } from "../../components/ui/Display";
import { Field, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { shortDate, shortDay } from "../../utils/dates";
import { fileSafe, saveBlob } from "../../utils/download";
import api from "../../services/api";
import { EMPTY_EMPLOYMENT, EmploymentFields } from "./EmploymentFields";

const TABS = [["progress", "Sections"], ["info", "Details"], ["emergency", "Emergency contacts"], ["log", "Activity"]];

function EmergencyContacts({ employeeId }) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setData(undefined); setError("");
    api.get(`/hr/employees/${employeeId}/emergency-contact`).then(r => setData(r.data))
      .catch(async err => { setError(await errorMessage(err, "Emergency contacts could not be loaded.")); setData(null); });
  }, [employeeId]);
  useEffect(() => { load(); }, [load]);

  if (data === undefined) return <Panel><Skeleton className="" /></Panel>;
  if (error) return <Panel><ErrorState message={error} onRetry={load} /></Panel>;
  if (!data) return <Panel><EmptyState title="No emergency contact on file" message="This employee has not filled in the emergency contact form yet." /></Panel>;

  const phone = p => p && <a className="link" href={`tel:${p}`}>{p}</a>;
  const contact = (title, c) => (
    <section className="border-t border-line pt-5">
      <h3 className="mb-3 text-card">{title}</h3>
      {c?.name ? <Facts items={[["Name", c.name], c.relationship !== undefined && ["Relationship", c.relationship], ["Phone", phone(c.phone)], c.altPhone !== undefined && ["Alternate phone", phone(c.altPhone)], ["Address", c.address]]} />
        : <p className="text-muted">Not provided</p>}
    </section>
  );
  const dates = [data.signatureDate && `Signed ${shortDay(data.signatureDate)}`, data.updatedAt && `updated ${shortDate(data.updatedAt)}`].filter(Boolean).join(", ");
  return (
    <div className="space-y-5">
      <Panel title="Medical information">
        <p className="flex items-center gap-1.5 text-sm text-muted"><Lock size={15} aria-hidden="true" />Confidential. Use only in an emergency. Opening this tab is recorded in the activity log.</p>
        <p className="mt-3 font-medium">{data.medical.hasRestrictions ? (data.medical.detail || "Yes, no details given") : "No emergency procedures or medication restrictions reported."}</p>
      </Panel>
      <Panel title="Contacts" description={dates} actions={<Badge tone={data.submitted ? "success" : "warning"}>{data.submitted ? "Submitted" : "Draft, not submitted"}</Badge>}>
        <div className="space-y-5">
          {contact("Primary contact", data.primary)}
          {contact("Secondary contact", data.secondary)}
          {contact("Physician", data.physician)}
          <section className="border-t border-line pt-5"><h3 className="mb-3 text-card">Employee</h3><Facts items={[["Phone", phone(data.employee.phone)], ["Address", data.employee.address]]} /></section>
        </div>
      </Panel>
    </div>
  );
}

function Activity({ employeeId, version }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setItems(null); setError("");
    api.get(`/hr/employees/${employeeId}/activity`).then(r => setItems(r.data))
      .catch(async err => setError(await errorMessage(err, "Activity could not be loaded.")));
  }, [employeeId]);
  useEffect(() => { load(); }, [load, version]);
  if (error) return <Panel><ErrorState message={error} onRetry={load} /></Panel>;
  if (!items) return <Panel><Skeleton className="" /></Panel>;
  if (!items.length) return <Panel><EmptyState title="No activity yet" message="Sign-ins, signatures and downloads will be recorded here." /></Panel>;
  return (
    <Panel flush className="overflow-hidden">
      <ul className="divide-y divide-line">
        {items.map(a => (
          <li key={a.id} className="px-4 py-3 sm:flex sm:justify-between sm:gap-6 sm:px-5">
            <p className="min-w-0 [overflow-wrap:anywhere]">{a.description}{a.actorName && <span className="text-muted"> by {a.actorName}</span>}</p>
            <p className="mt-0.5 shrink-0 text-caption tabular-nums text-muted sm:text-right">
              {new Date(a.createdAt).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              {a.ipAddress && <span className="block">{a.ipAddress}</span>}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Details({ employee, editing, setEditing, onSaved }) {
  const id = employee.id;
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) { setForm(null); setError(""); return; }
    setForm(!employee.jobTitle ? { ...EMPTY_EMPLOYMENT } : {
      jobTitle: employee.jobTitle || "", employmentType: employee.employmentType || "Full-Time", employmentClassification: employee.employmentClassification || "W2",
      startDate: employee.startDate ? employee.startDate.split("T")[0] : "", hourlyRate: employee.hourlyRate || "", overtimeRate: employee.overtimeRate || "",
      manager: employee.manager || "", department: employee.department || "", sickLeaveOption: employee.sickLeaveOption || "1", sickLeaveExemptReason: employee.sickLeaveExemptReason || "",
      hasEmergencyDeclaration: employee.emergencyDecl ? "yes" : "no", emergencyDeclarationDetails: employee.emergencyDetails || "",
    });
    // Only when editing starts: a background refresh must not wipe what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError("");
    try { await api.put(`/hr/employees/${id}/details`, form); await onSaved(); setEditing(false); }
    catch (err) { setError(await errorMessage(err, "The details could not be saved.")); }
    finally { setSaving(false); }
  };

  if (form) return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <EmploymentFields form={form} set={(k, v) => setForm(f => ({ ...f, [k]: v }))} />
      <Alert>{error}</Alert>
      <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
        <Button type="submit" loading={saving}>{saving ? "Saving" : "Save details"}</Button>
        <Button variant="secondary" disabled={saving} onClick={() => setEditing(false)}>Cancel</Button>
      </div>
    </form>
  );
  return (
    <Panel title="Employment details" actions={employee.jobTitle && <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>}>
      <Facts columns="sm:grid-cols-2 lg:grid-cols-3" items={[
        ["Job title", employee.jobTitle], ["Department", employee.department], ["Direct manager", employee.manager],
        ["Employment type", employee.employmentType], ["Classification", employee.employmentClassification === "1099" ? "1099 independent contractor" : "W-2 employee"], ["Start date", shortDay(employee.startDate)],
        ["Hourly rate", employee.hourlyRate && `$${employee.hourlyRate} per hour`], ["Overtime rate", employee.overtimeRate && `$${employee.overtimeRate} per hour`], ["Phone number", employee.phone],
        ["Handbook", employee.handbookAcknowledged ? `Acknowledged ${shortDate(employee.handbookAcknowledgedAt) || "(date not recorded)"}` : "Not acknowledged yet"],
      ]} />
    </Panel>
  );
}

function PreviewModal({ section, employeeId, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api.get(`/hr/sections/${section.id}/preview?employeeId=${employeeId}`).then(r => setData(r.data))
      .catch(async err => setError(await errorMessage(err, "The preview could not be loaded.")));
  }, [section.id, employeeId]);
  useEffect(() => { load(); }, [load]);
  return (
    <Modal title={section.title} description="Preview only. Nothing can be signed here." width="max-w-3xl" onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {error ? <ErrorState message={error} onRetry={load} /> : !data ? <Skeleton rows={8} className="" /> : (
        <>
          <DocumentContent content={data.content} title={data.title} />
          {data.acknowledgements?.length > 0 && (
            <div className="mt-8 border-t border-line pt-5">
              <h3 className="text-card">Items the employee acknowledges</h3>
              <ol className="mt-3 space-y-3">{data.acknowledgements.map((a, i) => <li key={a.id} className="flex gap-3"><span className="min-w-[1.5rem] shrink-0 tabular-nums text-muted">{i + 1}.</span><span>{a.text}</span></li>)}</ol>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

function ReopenModal({ section, employee, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setBusy(true); setError("");
    try {
      const res = await api.post(`/hr/employees/${employee.id}/sections/${section.id}/reopen`, { reason: reason.trim() });
      onDone(res.data.message || "Section reopened.");
    } catch (err) { setError(await errorMessage(err, "The section could not be reopened.")); setBusy(false); }
  };
  return (
    <Modal title="Reopen this section?" description={section.title} width="max-w-md" onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form="reopen-form" loading={busy} disabled={!reason.trim()}>Reopen section</Button></>}>
      <form id="reopen-form" onSubmit={submit} className="space-y-4">
        <Alert>{error}</Alert>
        <p>{employee.name} will need to sign this section again. Their earlier signature and date are kept in the activity log.</p>
        <Field label="Reason" required hint="For example, the pay rate changed."><Textarea data-autofocus value={reason} onChange={e => setReason(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

export default function EmployeeDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "progress";
  const setTab = t => setParams(t === "progress" ? {} : { tab: t }, { replace: true });
  const [employee, setEmployee] = useState(null);
  const [sections, setSections] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(null);
  const [reopening, setReopening] = useState(null);
  const [version, setVersion] = useState(0); // bumps the activity log after a change

  const refreshSections = useCallback(async () => { setSections((await api.get(`/hr/employees/${id}/sections`)).data); }, [id]);
  const fetchAll = useCallback(async () => {
    setEmployee(null); setLoadError("");
    try {
      const [emp, sec] = await Promise.all([api.get(`/hr/employees/${id}`), api.get(`/hr/employees/${id}/sections`)]);
      setEmployee(emp.data); setSections(sec.data);
    } catch (err) { setLoadError(await errorMessage(err, "This employee could not be loaded.")); }
  }, [id]);
  useEffect(() => {
    fetchAll();
    // Light polling so progress updates while the employee is signing; paused when the tab is hidden.
    const interval = setInterval(() => { if (!document.hidden) refreshSections().catch(() => {}); }, 15000);
    return () => clearInterval(interval);
  }, [fetchAll, refreshSections]);

  const back = { to: "/hr/employees", label: "Employees" };
  if (loadError) return <><PageHeader title="Employee" back={back} /><Panel><ErrorState message={loadError} onRetry={fetchAll} /></Panel></>;
  if (!employee) return <><PageHeader title="Employee" back={back} /><Panel><Skeleton rows={8} className="" /></Panel></>;

  const run = (what, fail, fn) => async () => {
    setBusy(what);
    try { await fn(); } catch (err) { toast.error(await errorMessage(err, fail)); } finally { setBusy(""); }
  };
  const resend = run("resend", "The link could not be resent.", async () => {
    await api.post(`/hr/employees/${id}/resend`); toast.success(`A new sign-in link was sent to ${employee.email}.`);
  });
  const progressPdf = run("progress", "The progress PDF could not be created.", async () => {
    const res = await api.post(`/hr/employees/${id}/generate-pdf`, {}, { responseType: "blob", timeout: 60000 });
    saveBlob(res.data, `${fileSafe(employee.name)}_Onboarding_Progress.pdf`);
  });
  const signedPacket = run("packet", "The signed packet could not be downloaded.", async () => {
    try {
      const res = await api.get(`/hr/employees/${id}/download`, { responseType: "blob", timeout: 30000 });
      saveBlob(res.data, `${fileSafe(employee.name)}_Onboarding_Packet.pdf`);
    } catch (err) {
      if (err.response?.status !== 404) throw err;
      toast.error("The saved packet is missing from the server. Use Progress PDF to create a new copy with every signature.");
    }
  });

  const done = sections.filter(s => s.signed).length;
  const allSigned = sections.length > 0 && done === sections.length;
  const columns = [
    { key: "title", header: "Section", primary: true, render: s => <span className="flex gap-3"><span className="w-5 shrink-0 text-right tabular-nums text-muted">{s.position}</span><span className="font-medium">{s.title}</span></span> },
    { key: "status", header: "Status", render: s => s.signed ? <Badge tone="success" icon={CheckCircle2}>Signed</Badge> : <StatusBadge status={s.status === "In Progress" ? "In Progress" : "Not started"} /> },
    { key: "dateSigned", header: "Signed on", className: "whitespace-nowrap tabular-nums", render: s => shortDay(s.dateSigned) || null },
    { key: "actions", actions: "corner", align: "right", render: s => <span className="inline-flex gap-1">
      {s.signed && <IconButton icon={RotateCcw} label={`Reopen ${s.title} for a new signature`} onClick={() => setReopening(s)} />}
      <IconButton icon={Eye} label={`Preview ${s.title}`} onClick={() => setPreview(s)} />
    </span> },
  ];

  return (
    <>
      <PageHeader back={back} title={employee.name} meta={<StatusBadge status={employee.status} />}
        description={[employee.jobTitle, employee.department, employee.email].filter(Boolean).join(", ")}
        actions={<>
          {employee.status !== "Terminated" && <Button variant="secondary" icon={Send} loading={busy === "resend"} onClick={resend}>Resend link</Button>}
          {done > 0 && <Button variant="secondary" icon={FileDown} loading={busy === "progress"} onClick={progressPdf}>Progress PDF</Button>}
          {allSigned && <Button icon={Download} loading={busy === "packet"} onClick={signedPacket}>Signed packet</Button>}
        </>} />
      {!employee.jobTitle && !editing && (
        <Alert tone="warning" title="Employment details are missing" className="mb-5"
          action={<Button size="sm" variant="secondary" className="shrink-0" onClick={() => { setTab("info"); setEditing(true); }}>Add details</Button>}>The packet PDF can't be created until these are filled in.</Alert>
      )}
      <Panel className="mb-5">
        <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="text-card">Onboarding</h2><p className="text-sm tabular-nums text-muted">{done} of {sections.length} sections signed</p></div>
        <RouteProgress label="Onboarding progress" stops={sections.map(s => ({ ...s, status: s.signed ? "Completed" : s.status }))} />
      </Panel>
      <Tabs label="Employee record" tabs={TABS} active={tab} onChange={setTab} className="mb-5" />
      <TabPanel tab={tab}>
        {tab === "progress" && <Panel flush className="overflow-hidden">
          {sections.length ? <DataTable caption="Onboarding sections" columns={columns} rows={sections.map((s, i) => ({ ...s, position: i + 1 }))} pageSize={100} /> : <EmptyState title="No sections assigned" />}
        </Panel>}
        {tab === "info" && <Details employee={employee} editing={editing} setEditing={setEditing} onSaved={async () => {
          setEmployee((await api.get(`/hr/employees/${id}`)).data);
          await refreshSections().catch(() => {});
          toast.success("Employment details saved.");
        }} />}
        {tab === "emergency" && <EmergencyContacts employeeId={id} />}
        {tab === "log" && <Activity employeeId={id} version={version} />}
      </TabPanel>
      {preview && <PreviewModal section={preview} employeeId={id} onClose={() => setPreview(null)} />}
      {reopening && <ReopenModal section={reopening} employee={employee} onClose={() => setReopening(null)}
        onDone={msg => { setReopening(null); toast.success(msg); setVersion(v => v + 1); refreshSections().catch(() => {}); }} />}
    </>
  );
}
