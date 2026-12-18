import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, FileClock, Pencil, Plus, Truck } from "lucide-react";
import { Button, IconButton } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Alert, Badge, Facts, PageHeader, Panel, StatusBadge } from "../../components/ui/Display";
import { Field, Input, SearchInput, Select, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { shortDay } from "../../utils/dates";
import api from "../../services/api";

const CATEGORIES = ["Vehicle", "Mobile Device", "Ambulance Equipment", "Other"];
const STATUSES = ["Available", "In Use", "Maintenance", "Retired"];
const RECORD_TYPES = ["Registration", "Insurance", "Permit", "Inspection", "Certification", "Maintenance", "Other"];
const SUGGESTED = {
  "Vehicle": ["Registration", "Insurance", "Permit", "Inspection", "Maintenance"],
  "Mobile Device": ["Insurance", "Certification", "Maintenance"],
  "Ambulance Equipment": ["Inspection", "Certification", "Permit", "Maintenance"],
  "Other": ["Insurance", "Permit", "Inspection", "Certification", "Maintenance"],
};
const EMPTY_ASSET = { name: "", category: "Vehicle", identifier: "", location: "", status: "Available", vin: "", licensePlate: "", serialNumber: "", notes: "" };
const EMPTY_RECORD = { title: "", category: "", dueDate: "", documentUrl: "", notes: "", status: "Open" };

const dueLabel = days => days < 0 ? `${-days} ${days === -1 ? "day" : "days"} overdue` : days === 0 ? "Due today" : `Due in ${days} ${days === 1 ? "day" : "days"}`;
const DueBadge = ({ days }) => <Badge tone={days < 0 ? "danger" : "warning"}>{dueLabel(days)}</Badge>;

/** Shared save behaviour for both dialogs: stays open with the error if the server says no. */
function useSave(save, onSaved, fallback) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { onSaved((await save()).data); }
    catch (err) { setError(await errorMessage(err, fallback)); setBusy(false); }
  };
  return { busy, error, submit };
}

function AssetModal({ asset, onClose, onSaved }) {
  const [form, setForm] = useState(asset);
  const { busy, error, submit } = useSave(() => form.id ? api.put(`/assets/${form.id}`, form) : api.post("/assets", form), onSaved, "The asset could not be saved.");
  const bind = k => ({ value: form[k] || "", onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) });
  return (
    <Modal title={form.id ? "Edit asset" : "Add an asset"} description={form.id ? undefined : "You can add its documents and due dates after saving."} width="max-w-2xl" onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form="asset-form" loading={busy}>Save asset</Button></>}>
      <form id="asset-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <Alert className="sm:col-span-2">{error}</Alert>
        <Field label="Asset name" required className="sm:col-span-2"><Input data-autofocus maxLength={255} {...bind("name")} /></Field>
        <Field label="Category" required><Select {...bind("category")}>{CATEGORIES.map(v => <option key={v}>{v}</option>)}</Select></Field>
        <Field label="Status" required><Select {...bind("status")}>{STATUSES.map(v => <option key={v}>{v}</option>)}</Select></Field>
        <Field label="Asset identifier" hint="Your own number for it."><Input maxLength={255} {...bind("identifier")} /></Field>
        <Field label="Location"><Input maxLength={255} {...bind("location")} /></Field>
        {form.category === "Vehicle" && <>
          <Field label="VIN"><Input maxLength={100} {...bind("vin")} /></Field>
          <Field label="License plate"><Input maxLength={100} {...bind("licensePlate")} /></Field>
        </>}
        <Field label="Serial number"><Input maxLength={255} {...bind("serialNumber")} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea maxLength={10000} {...bind("notes")} /></Field>
        {form.category !== "Vehicle" && (form.vin || form.licensePlate) && <p className="text-sm text-muted sm:col-span-2">The VIN and license plate are kept. Choose Vehicle to see or change them.</p>}
      </form>
    </Modal>
  );
}

function RecordModal({ asset, record, onClose, onSaved }) {
  const [form, setForm] = useState(record);
  const url = `/assets/${asset.id}/records`;
  const { busy, error, submit } = useSave(() => form.id ? api.put(`${url}/${form.id}`, form) : api.post(url, form), onSaved, "The record could not be saved.");
  const bind = k => ({ value: form[k] || "", onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) });
  const suggested = SUGGESTED[asset.category] || SUGGESTED.Other;
  return (
    <Modal title={form.id ? "Edit document or due date" : "Add a document or due date"} description={asset.name} width="max-w-2xl" onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form="record-form" loading={busy}>Save record</Button></>}>
      <form id="record-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <Alert className="sm:col-span-2">{error}</Alert>
        <Field label="Type" required><Select data-autofocus {...bind("category")}>
          <option value="">Select a type</option>
          <optgroup label={`Suggested for ${asset.category}`}>{suggested.map(v => <option key={v}>{v}</option>)}</optgroup>
          <optgroup label="Other types">{RECORD_TYPES.filter(v => !suggested.includes(v)).map(v => <option key={v}>{v}</option>)}</optgroup>
        </Select></Field>
        <Field label="Name" required><Input maxLength={255} placeholder={asset.category === "Vehicle" ? "Vehicle insurance" : "Inspection certificate"} {...bind("title")} /></Field>
        <Field label="Due or expiration date" required hint="For a renewal, change this date and keep the record open."><Input type="date" {...bind("dueDate")} /></Field>
        <Field label="Status" required hint="Resolved records don't send reminders."><Select {...bind("status")}><option>Open</option><option>Resolved</option></Select></Field>
        <Field label="Document link" hint="A Google Drive or Docs link. Google controls who can open it; no file is uploaded here." className="sm:col-span-2"><Input type="url" maxLength={2048} placeholder="https://drive.google.com/..." {...bind("documentUrl")} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea rows={2} maxLength={10000} {...bind("notes")} /></Field>
      </form>
    </Modal>
  );
}

function AssetDetail({ asset, due, onBack, onEdit, onChanged }) {
  const toast = useToast();
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");
  const [record, setRecord] = useState(null);
  const load = useCallback(() => {
    let active = true;
    setError("");
    api.get(`/assets/${asset.id}/records`).then(r => { if (active) setRecords(r.data); })
      .catch(async err => { const m = await errorMessage(err, "Documents and due dates could not be loaded."); if (active) setError(m); });
    return () => { active = false; };
  }, [asset.id]);
  useEffect(() => load(), [load]);
  const columns = [
    { key: "title", header: "Name", primary: true, render: r => <div><p className="font-semibold">{r.title}</p>{r.notes && <p className="text-caption text-muted">{r.notes}</p>}
      {r.documentUrl && <a className="link mt-1 inline-flex items-center gap-1 text-sm" href={r.documentUrl} target="_blank" rel="noopener noreferrer">Open document<ExternalLink size={13} aria-hidden="true" /><span className="sr-only"> for {r.title} in a new tab</span></a>}</div> },
    { key: "category", header: "Type" },
    { key: "dueDate", header: "Due", className: "whitespace-nowrap tabular-nums", render: r => shortDay(r.dueDate) },
    { key: "status", header: "Status", render: r => { const d = due.find(x => x.id === r.id); return d ? <DueBadge days={d.daysUntilDue} /> : <StatusBadge status={r.status} />; } },
    { key: "actions", actions: "corner", align: "right", render: r => <IconButton icon={Pencil} label={`Edit ${r.title}`} onClick={() => setRecord(r)} /> },
  ];
  return (
    <>
      <button type="button" onClick={onBack} className="-ml-1 mb-3 inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-medium text-muted hover:text-fg"><ArrowLeft size={16} aria-hidden="true" />Assets</button>
      <PageHeader title={asset.name} meta={<StatusBadge status={asset.status} />} description={[asset.category, asset.location].filter(Boolean).join(", ")} actions={<Button variant="secondary" icon={Pencil} onClick={onEdit}>Edit asset</Button>} />
      <div className="space-y-5">
        <Panel title="Details"><Facts columns="sm:grid-cols-2 lg:grid-cols-4" items={[["Identifier", asset.identifier], (asset.category === "Vehicle" || asset.vin) && ["VIN", asset.vin], (asset.category === "Vehicle" || asset.licensePlate) && ["License plate", asset.licensePlate], ["Serial number", asset.serialNumber], asset.notes && ["Notes", asset.notes]]} /></Panel>
        <Panel flush className="overflow-hidden" title="Documents and due dates" description={asset.status === "Retired" ? "Retired assets don't send reminders." : undefined}
          actions={<Button size="sm" icon={Plus} onClick={() => setRecord({ ...EMPTY_RECORD })}>Add</Button>}>
          {error ? <ErrorState message={error} onRetry={load} /> : !records ? <Skeleton rows={3} />
            : !records.length ? <EmptyState icon={FileClock} title="Nothing tracked yet" message="Add registration, insurance, permits or inspections and you'll be reminded before they expire." />
            : <DataTable caption="Documents and due dates" columns={columns} rows={records} noun="records" />}
        </Panel>
      </div>
      {record && <RecordModal asset={asset} record={record} onClose={() => setRecord(null)} onSaved={() => { setRecord(null); toast.success("Record saved."); load(); onChanged(); }} />}
    </>
  );
}

export default function AssetManagement() {
  const toast = useToast();
  const [assets, setAssets] = useState(null);
  const [due, setDue] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const [a, d] = await Promise.all([api.get("/assets"), api.get("/assets/due")]);
    setAssets(a.data); setDue(d.data);
  }, []);
  const load = useCallback(() => {
    setAssets(null); setError("");
    refresh().catch(async err => setError(await errorMessage(err, "Assets could not be loaded.")));
  }, [refresh]);
  useEffect(() => { load(); }, [load]);
  const refreshAfterSave = () => refresh().catch(() => toast.error("Saved, but the list could not be refreshed. Reload the page."));
  const open = id => { setSelectedId(id); window.scrollTo(0, 0); };

  const shown = useMemo(() => (assets || []).filter(a => {
    const q = search.trim().toLowerCase();
    return (!category || a.category === category) && (!status || a.status === status) &&
      (!q || [a.name, a.identifier, a.location, a.vin, a.licensePlate, a.serialNumber].some(v => v?.toLowerCase().includes(q)));
  }), [assets, search, category, status]);

  const modal = editing && <AssetModal asset={editing} onClose={() => setEditing(null)} onSaved={async saved => {
    setEditing(null); toast.success("Asset saved."); await refreshAfterSave(); open(saved.id);
  }} />;
  const selected = assets?.find(a => a.id === selectedId);
  if (selected) return <><AssetDetail key={selected.id} asset={selected} due={due} onBack={() => setSelectedId(null)} onEdit={() => setEditing({ ...selected })} onChanged={refreshAfterSave} />{modal}</>;

  const columns = [
    { key: "name", header: "Asset", sortable: true, primary: true, render: a => <div><button type="button" onClick={() => open(a.id)} className="rounded text-left font-semibold underline-offset-4 hover:underline">{a.name}</button>{a.identifier && <p className="text-caption text-muted">{a.identifier}</p>}</div> },
    { key: "category", header: "Category", sortable: true },
    { key: "location", header: "Location", sortable: true, render: a => a.location || "—" },
    { key: "status", header: "Status", sortable: true, render: a => <StatusBadge status={a.status} /> },
    { key: "nextDueDate", header: "Next due", sortable: true, className: "whitespace-nowrap tabular-nums", render: a => shortDay(a.nextDueDate) || "—" },
  ];
  const add = <Button icon={Plus} onClick={() => setEditing({ ...EMPTY_ASSET })}>Add asset</Button>;
  return (
    <>
      <PageHeader title="Assets" description="Vehicles and equipment, and when their paperwork is due." actions={add} />
      {error ? <Panel><ErrorState message={error} onRetry={load} /></Panel> : !assets ? <Panel><Skeleton rows={7} className="" /></Panel> : (
        <div className="space-y-6">
          {due.length > 0 && <Panel flush className="overflow-hidden" title="Due soon" description="Overdue, or due in the next 30 days. Retired assets are left out.">
            <ul className="divide-y divide-line">{due.map(d => (
              <li key={d.id}><button type="button" onClick={() => open(d.assetId)} className="flex min-h-[3.25rem] w-full flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2.5 text-left outline-offset-[-2px] hover:bg-subtle/70 sm:px-5">
                <span><span className="font-medium">{d.title}</span><span className="text-muted">, {d.assetName}</span></span>
                <span className="flex items-center gap-3"><span className="text-sm tabular-nums text-muted">{shortDay(d.dueDate)}</span><DueBadge days={d.daysUntilDue} /></span>
              </button></li>))}</ul>
          </Panel>}
          <Panel flush className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center sm:px-5">
              <SearchInput label="Search name, location or ID" value={search} onChange={e => setSearch(e.target.value)} className="md:w-72" />
              <div className="grid grid-cols-2 gap-3 md:flex">
                <Select aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)} className="md:w-48"><option value="">All categories</option>{CATEGORIES.map(v => <option key={v}>{v}</option>)}</Select>
                <Select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)} className="md:w-40"><option value="">All statuses</option>{STATUSES.map(v => <option key={v}>{v}</option>)}</Select>
              </div>
              <p className="text-sm text-muted md:ml-auto" aria-live="polite">{shown.length} {shown.length === 1 ? "asset" : "assets"}</p>
            </div>
            {!assets.length ? <EmptyState icon={Truck} title="No assets yet" message="Add a vehicle or piece of equipment to start tracking it." action={add} />
              : !shown.length ? <EmptyState icon={Truck} title="No assets match" message="Try a different search or filter." action={<Button variant="secondary" onClick={() => { setSearch(""); setCategory(""); setStatus(""); }}>Clear filters</Button>} />
              : <DataTable key={search + category + status} caption="Assets" columns={columns} rows={shown} noun="assets" />}
          </Panel>
        </div>
      )}
      {modal}
    </>
  );
}
