import { useCallback, useEffect, useState } from "react";
import { Send, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DataTable } from "../../components/ui/DataTable";
import { Alert, Avatar, PageHeader, Panel } from "../../components/ui/Display";
import { Field, Input, Select } from "../../components/ui/Field";
import { Modal, useConfirm } from "../../components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { errorMessage, useToast } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const ROLE = { owner: "Owner", employee: "Employee and HR admin", hr_admin: "HR admin" };

function InviteModal({ onClose, onDone }) {
  const [form, setForm] = useState({ name: "", email: "", role: "hr_admin" });
  const [candidate, setCandidate] = useState(null); // an employee who already has an account
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bind = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) });

  const invite = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try { await api.post("/hr/admins", form); onDone(`Invitation sent to ${form.email}.`); }
    catch (err) {
      const data = err.response?.data;
      if (err.response?.status === 409 && data?.canGrant) setCandidate({ id: data.userId, name: data.userName });
      else setError(await errorMessage(err, "The invitation could not be sent."));
      setBusy(false);
    }
  };
  const grant = async () => {
    setError(""); setBusy(true);
    try { const res = await api.post(`/hr/admins/grant/${candidate.id}`); onDone(res.data.message || `${candidate.name} now has HR access.`); }
    catch (err) { setError(await errorMessage(err, "Access could not be granted.")); setBusy(false); }
  };

  if (candidate) return (
    <Modal key="grant" title={`Give ${candidate.name} HR access?`} width="max-w-md" onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={() => setCandidate(null)}>Back</Button><Button loading={busy} onClick={grant}>Give HR access</Button></>}>
      <Alert className="mb-4">{error}</Alert>
      <p>They already have an employee account with this email. They can use both portals and keep their current password.</p>
    </Modal>
  );
  return (
    <Modal key="invite" title="Invite an admin" description="They'll get an email with a link to set their password." onClose={onClose} busy={busy}
      footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form="invite-admin" icon={Send} loading={busy}>Send invitation</Button></>}>
      <form id="invite-admin" onSubmit={invite} className="space-y-5">
        <Alert>{error}</Alert>
        <Field label="Full name" required><Input data-autofocus {...bind("name")} /></Field>
        <Field label="Email address" required><Input type="email" {...bind("email")} /></Field>
        <Field label="Role" required hint={form.role === "owner" ? "Owners can also manage admins and company information." : "HR admins can manage employees, documents, assets and billing."}>
          <Select {...bind("role")}><option value="hr_admin">HR admin</option><option value="owner">Owner</option></Select>
        </Field>
      </form>
    </Modal>
  );
}

export default function AdminManagement() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isOwner = user?.role === "owner";
  const [admins, setAdmins] = useState(null);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const load = useCallback(() => {
    setError("");
    return api.get("/hr/admins").then(r => setAdmins(r.data))
      .catch(async err => { setAdmins(null); setError(await errorMessage(err, "Admins could not be loaded.")); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const handleRemove = async (admin) => {
    if (!(await confirm({ tone: "danger", title: `Remove admin access for ${admin.name}?`, confirmLabel: "Remove access",
      message: admin.role === "employee" ? "They will keep their employee account but won't be able to open the HR portal." : "Their account will be deleted and they won't be able to sign in. To bring them back you would send a new invitation." }))) return;
    setRemovingId(admin.id);
    try { await api.delete(`/hr/admins/${admin.id}`); toast.success(`Admin access removed for ${admin.name}.`); await load(); }
    catch (err) { toast.error(await errorMessage(err, "Admin access could not be removed.")); }
    finally { setRemovingId(null); }
  };

  const columns = [
    { key: "name", header: "Name", sortable: true, primary: true, render: a => (
      <div className="flex items-center gap-3"><Avatar name={a.name} /><div className="min-w-0"><p className="font-semibold">{a.name}{String(a.id) === String(user?.id) && <span className="font-normal text-muted"> (you)</span>}</p><p className="text-caption text-muted [overflow-wrap:anywhere]">{a.email}</p></div></div>) },
    { key: "role", header: "Role", sortable: true, render: a => ROLE[a.role] || a.role },
    isOwner && { key: "actions", actions: true, align: "right", render: a => String(a.id) === String(user?.id) ? null
      : <Button size="sm" variant="danger" loading={removingId === a.id} disabled={!!removingId} onClick={() => handleRemove(a)} aria-label={`Remove admin access for ${a.name}`}>Remove</Button> },
  ].filter(Boolean);

  return (
    <>
      <PageHeader title="Admins" description={isOwner ? "People who can open the HR portal." : "People who can open the HR portal. Only the owner can add or remove admins."}
        actions={isOwner && <Button icon={UserPlus} onClick={() => setInviting(true)}>Invite admin</Button>} />
      <Panel flush className="overflow-hidden">
        {error ? <ErrorState message={error} onRetry={load} /> : !admins ? <Skeleton rows={3} />
          : admins.length === 0 ? <EmptyState icon={ShieldCheck} title="No admins found" /> : <DataTable caption="Admins" columns={columns} rows={admins} noun="admins" />}
      </Panel>
      {inviting && <InviteModal onClose={() => setInviting(false)} onDone={msg => { setInviting(false); toast.success(msg); load(); }} />}
    </>
  );
}
