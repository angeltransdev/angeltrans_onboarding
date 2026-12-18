import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { HRSidebar } from "../../components/layout/HRSidebar";
import { useToast, errorMessage } from "../../components/ui/Toast";
import { ErrorState, EmptyState, Spinner } from "../../components/ui/States";
import api from "../../services/api";

const STATUS_BADGE = {
  Active: "badge-completed",
  Onboarding: "badge-progress",
  "Termination Pending": "badge-progress",
  Terminated: "badge-terminated",
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }) : "";

function Field({ label, value }) {
  return (
    <div>
      <p className="text-label-md text-secondary mb-1">{label}</p>
      <p className="text-body-md font-semibold text-on-surface break-words">{value || "—"}</p>
    </div>
  );
}

function EmergencyContactPanel({ employeeId }) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setData(undefined); setError("");
    api.get(`/hr/employees/${employeeId}/emergency-contact`)
      .then(r => setData(r.data))
      .catch(async err => { setError(await errorMessage(err, "Emergency contacts could not be loaded.")); setData(null); });
  }, [employeeId]);
  useEffect(() => { load(); }, [load]);

  if (data === undefined) return <div className="card"><Spinner /></div>;
  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return (
    <div className="card">
      <EmptyState icon="emergency" title="No emergency contact on file"
        message="This employee has not filled in the emergency contact form yet." />
    </div>
  );

  const contact = (title, c) => (
    <div className="p-4 rounded-xl bg-surface-container-low">
      <h3 className="font-headline font-semibold text-label-lg text-on-surface mb-3">{title}</h3>
      {c?.name ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Name" value={c.name} />
          {c.relationship !== undefined && <Field label="Relationship" value={c.relationship} />}
          <Field label="Phone" value={c.phone && <a className="text-primary hover:underline" href={`tel:${c.phone}`}>{c.phone}</a>} />
          {c.altPhone !== undefined && <Field label="Alternate phone" value={c.altPhone} />}
          <div className="sm:col-span-2"><Field label="Address" value={c.address} /></div>
        </div>
      ) : <p className="text-body-md text-secondary">Not provided</p>}
    </div>
  );

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {data.submitted
          ? <span className="badge-completed"><span className="material-symbols-outlined text-base" aria-hidden="true">check_circle</span>Submitted</span>
          : <span className="badge-progress">Draft, not submitted</span>}
        <p className="text-label-md text-secondary">
          {data.signatureDate ? `Signed ${fmtDate(data.signatureDate)}` : ""}{data.updatedAt ? ` · Updated ${new Date(data.updatedAt).toLocaleDateString()}` : ""}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Employee phone" value={data.employee.phone} />
        <Field label="Employee address" value={data.employee.address} />
      </div>
      {contact("Primary emergency contact", data.primary)}
      {contact("Secondary emergency contact", data.secondary)}
      {contact("Physician", data.physician)}
      <div className="p-4 rounded-xl border border-outline-variant">
        <div className="flex items-center gap-2 mb-2">
          <span className="material-symbols-outlined text-secondary text-xl" aria-hidden="true">lock</span>
          <h3 className="font-headline font-semibold text-label-lg text-on-surface">Medical information (confidential)</h3>
        </div>
        <p className="text-body-md text-on-surface">
          {data.medical.hasRestrictions ? (data.medical.detail || "Yes, no details given") : "No emergency procedures or medication restrictions reported."}
        </p>
        <p className="text-label-sm text-secondary mt-2">Use only in an emergency. Each time this tab is opened, it is recorded in the activity log.</p>
      </div>
    </div>
  );
}

export default function EmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [sections, setSections] = useState([]);
  const [tab, setTab] = useState("progress");
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activity, setActivity] = useState(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [detailsForm, setDetailsForm] = useState(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [previewSection, setPreviewSection] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reopenTarget, setReopenTarget] = useState(null); // section being reopened
  const [reopenReason, setReopenReason] = useState("");
  const [reopening, setReopening] = useState(false);
  const toast = useToast();

  const refreshSections = useCallback(async () => {
    const secRes = await api.get(`/hr/employees/${id}/sections`);
    setSections(secRes.data);
  }, [id]);

  const fetchAll = useCallback(async () => {
    setLoading(true); setLoadError("");
    try {
      const [empRes, secRes] = await Promise.all([
        api.get(`/hr/employees/${id}`),
        api.get(`/hr/employees/${id}/sections`)
      ]);
      setEmployee(empRes.data);
      setSections(secRes.data);
    } catch (err) {
      setLoadError(await errorMessage(err, "This employee could not be loaded."));
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    fetchAll();
    // Light polling so progress updates while the employee is signing; paused when the tab is hidden.
    const interval = setInterval(() => {
      if (!document.hidden) refreshSections().catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchAll, refreshSections]);

  const handleReopen = async () => {
    if (!reopenReason.trim()) return;
    setReopening(true);
    try {
      const res = await api.post(`/hr/employees/${id}/sections/${reopenTarget.id}/reopen`, { reason: reopenReason.trim() });
      toast.success(res.data.message || "Section reopened.");
      setReopenTarget(null); setReopenReason("");
      setActivity(null);
      await refreshSections();
    } catch (err) {
      toast.error(await errorMessage(err, "The section could not be reopened."));
    } finally { setReopening(false); }
  };

  useEffect(() => {
    if (tab !== "log" || activity !== null) return;
    let cancelled = false;
    setActivityLoading(true);
    api.get(`/hr/employees/${id}/activity`)
      .then(res => { if (!cancelled) setActivity(res.data); })
      .catch(() => { if (!cancelled) setActivity([]); })
      .finally(() => { if (!cancelled) setActivityLoading(false); });
    return () => { cancelled = true; };
  }, [tab, id, activity]);

  const handlePreviewSection = async (sectionId) => {
    setPreviewLoading(true);
    setPreviewSection({ loading: true });
    try {
      const res = await api.get(`/hr/sections/${sectionId}/preview?employeeId=${id}`);
      setPreviewSection(res.data);
    } catch (err) {
      setPreviewSection(null);
      toast.error(await errorMessage(err, "The section preview could not be loaded."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    setDetailsError("");
    try {
      await api.put(`/hr/employees/${id}/details`, detailsForm);
      const empRes = await api.get(`/hr/employees/${id}`);
      setEmployee(empRes.data);
      setDetailsForm(null);
      await refreshSections().catch(() => {});
      toast.success("Employment details saved.");
    } catch (err) {
      setDetailsError(err.response?.data?.message || "Failed to save. Please try again.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post(`/hr/employees/${id}/resend`);
      toast.success(`A new sign-in link was sent to ${employee?.email}.`);
    } catch (err) {
      toast.error(await errorMessage(err, "The link could not be resent."));
    } finally { setResending(false); }
  };

  const handleGeneratePDF = async () => {
    setGenerating(true);
    try {
      const res = await api.post(`/hr/employees/${id}/generate-pdf`, {}, {
        responseType: "blob",
        timeout: 60000,
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(employee?.name || "employee").replace(/[^a-zA-Z0-9]/g, "_")}_Onboarding_Progress.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(await errorMessage(err, "Progress PDF generation failed."));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await api.get(`/hr/employees/${id}/download`, { responseType: "blob", timeout: 30000 });
      const url = URL.createObjectURL(res.data); // res.data is already a Blob
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `${(employee?.name || "employee").replace(/[^a-zA-Z0-9]/g,"_")}_Onboarding_Packet.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(await errorMessage(err, "The PDF is not ready. Click Generate PDF first."));
    } finally {
      setDownloading(false);
    }
  };

  if (loading || loadError) return (
    <div className="flex min-h-screen bg-surface"><HRSidebar />
      <main className="lg:ml-64 flex-1 flex items-center justify-center mt-14 lg:mt-0 p-4">
        {loading
          ? <Spinner />
          : <div className="card w-full max-w-lg"><ErrorState message={loadError} onRetry={fetchAll} /></div>}
      </main>
    </div>
  );

  const completedSectionCount = sections.filter(s => s.signed).length;
  const progress = sections.length ? Math.round(completedSectionCount / sections.length * 100) : 0;

  const sectionBadge = (s) => s.signed
    ? <span className="badge-completed"><span className="material-symbols-outlined text-base" aria-hidden="true">check_circle</span>Signed</span>
    : s.status === "In Progress"
      ? <span className="badge-progress">In Progress</span>
      : <span className="badge-notstarted">Not Started</span>;

  const sectionActions = (s) => (
    <div className="flex items-center gap-1 flex-shrink-0">
      <button onClick={() => handlePreviewSection(s.id)} aria-label={`Preview ${s.title}`} title="Preview"
        className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-colors">
        <span className="material-symbols-outlined text-xl" aria-hidden="true">visibility</span>
      </button>
      {s.signed && (
        <button onClick={() => { setReopenTarget(s); setReopenReason(""); }} aria-label={`Reopen ${s.title}`} title="Reopen for re-signing"
          className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-colors">
          <span className="material-symbols-outlined text-xl" aria-hidden="true">lock_open</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface">
      <HRSidebar />
      <main className="lg:ml-64 flex-1 p-4 lg:p-8 mt-14 lg:mt-0">
        {/* Back */}
        <button onClick={() => navigate("/hr/dashboard")}
          className="flex items-center gap-1.5 text-secondary hover:text-primary text-body-md mb-6 transition-colors">
          <span className="material-symbols-outlined text-xl">arrow_back</span> Back to Employees
        </button>

        {/* Employee header */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white font-headline font-bold text-2xl flex-shrink-0">
              {employee?.name?.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h1 className="font-headline font-bold text-headline-md text-on-surface">{employee?.name}</h1>
                <span className={STATUS_BADGE[employee?.status] || "badge-notstarted"}>
                  {employee?.status}
                </span>
              </div>
              <p className="text-secondary text-body-md">{employee?.email}</p>
              <p className="text-secondary text-body-md">{employee?.jobTitle} · {employee?.department}</p>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex-1 max-w-48 h-2 bg-surface-container rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{width:`${progress}%`}} />
                </div>
                <span className="text-label-md text-secondary">{sections.filter(s=>s.signed).length} of {sections.length} sections completed ({progress}%)</span>
              </div>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button onClick={handleResend} disabled={resending}
                className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-symbols-outlined text-xl">send</span>
                {resending ? "Sending..." : "Resend Link"}
              </button>
              <button onClick={handleGeneratePDF} disabled={generating || completedSectionCount === 0}
                title={completedSectionCount === 0 ? "Complete at least one section to download a progress PDF." : undefined}
                className="btn-secondary flex items-center gap-2 text-sm">
                {generating
                  ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  : <span className="material-symbols-outlined text-xl">picture_as_pdf</span>}
                {generating ? "Preparing..." : completedSectionCount === 0 ? "Complete a Section First" : "Download Progress PDF"}
              </button>
              <button onClick={handleDownload} disabled={downloading}
                className="btn-primary flex items-center gap-2 text-sm">
                {downloading
                  ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <span className="material-symbols-outlined text-xl">download</span>}
                {downloading ? "Downloading..." : "Download PDF"}
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-outline-variant mb-6 overflow-x-auto">
          {[["progress","Section Progress"],["info","Employee Info"],["emergency","Emergency Contacts"],["log","Activity Log"]].map(([k,l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-4 sm:px-6 py-3 text-label-lg font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                tab===k ? "border-primary text-primary" : "border-transparent text-secondary hover:text-on-surface"
              }`}>{l}</button>
          ))}
        </div>

        {tab === "progress" && (
          <div className="card p-0 overflow-hidden">
            {/* Mobile section cards */}
            <div className="sm:hidden divide-y divide-outline-variant">
              {sections.map((s, i) => (
                <div key={s.id} className="p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-body-md font-medium text-on-surface leading-snug">{i+1}. {s.title}</p>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      {sectionBadge(s)}
                      {s.dateSigned && <span className="text-label-sm text-secondary">{fmtDate(s.dateSigned)}</span>}
                    </div>
                  </div>
                  {sectionActions(s)}
                </div>
              ))}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface-container-low">
                  <tr>
                    {["#","Section","Status","Date Signed",""].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-label-md text-secondary font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {sections.map((s, i) => (
                    <tr key={s.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-6 py-4 text-label-md text-secondary font-semibold">{i+1}</td>
                      <td className="px-6 py-4 text-body-md text-on-surface">{s.title}</td>
                      <td className="px-6 py-4">{sectionBadge(s)}</td>
                      <td className="px-6 py-4 text-body-md text-secondary whitespace-nowrap">{fmtDate(s.dateSigned) || "—"}</td>
                      <td className="px-6 py-4">{sectionActions(s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "info" && (
          <div className="card">
            {!employee?.jobTitle && !detailsForm && (
              <div className="mb-6 p-4 bg-error-container rounded-xl flex items-start gap-3">
                <span className="material-symbols-outlined text-error text-xl mt-0.5">warning</span>
                <div className="flex-1">
                  <p className="text-error text-body-md font-semibold">Employment details missing</p>
                  <p className="text-error text-body-sm mt-0.5">PDF generation will fail until these are filled in.</p>
                </div>
                <button
                  onClick={() => setDetailsForm({
                    jobTitle: "", employmentType: "Full-Time", employmentClassification: "W2",
                    startDate: "", hourlyRate: "", overtimeRate: "", manager: "", department: "",
                    sickLeaveOption: "1", sickLeaveExemptReason: "",
                    hasEmergencyDeclaration: "no", emergencyDeclarationDetails: "",
                  })}
                  className="btn-primary text-sm flex items-center gap-1.5 flex-shrink-0">
                  <span className="material-symbols-outlined text-base">edit</span>
                  Fill In Details
                </button>
              </div>
            )}

            {detailsForm && (
              <form onSubmit={handleSaveDetails} className="mb-6 space-y-6">

                {/* Employee Info */}
                <div className="p-4 bg-surface-container-low rounded-xl">
                  <h3 className="font-headline font-semibold text-label-lg text-on-surface mb-4 pb-2 border-b border-outline-variant">
                    Employee Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Job Title / Position *</label>
                      <select required className="input-field" value={detailsForm.jobTitle ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, jobTitle: e.target.value }))}>
                        <option value="">Select position</option>
                        <option>NEMT Driver</option>
                        <option>EMT</option>
                        <option>Dispatcher</option>
                        <option>Office Staff</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Employment Type *</label>
                      <select required className="input-field" value={detailsForm.employmentType ?? "Full-Time"}
                        onChange={e => setDetailsForm(f => ({ ...f, employmentType: e.target.value }))}>
                        <option>Full-Time</option>
                        <option>Part-Time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Employment Classification *</label>
                      <select required className="input-field" value={detailsForm.employmentClassification ?? "W2"}
                        onChange={e => setDetailsForm(f => ({ ...f, employmentClassification: e.target.value }))}>
                        <option value="W2">W2 — Employee</option>
                        <option value="1099">1099 — Independent Contractor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Department</label>
                      <select className="input-field" value={detailsForm.department ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, department: e.target.value }))}>
                        <option value="">Select department</option>
                        <option>Operations</option>
                        <option>Dispatch</option>
                        <option>Administration</option>
                        <option>EMT</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Direct Manager</label>
                      <input placeholder="Manager name" className="input-field"
                        value={detailsForm.manager ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, manager: e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Compensation */}
                <div className="p-4 bg-surface-container-low rounded-xl">
                  <h3 className="font-headline font-semibold text-label-lg text-on-surface mb-4 pb-2 border-b border-outline-variant">
                    Compensation Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Start Date *</label>
                      <input required type="date" className="input-field"
                        value={detailsForm.startDate ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, startDate: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Hourly Rate ($/hr) *</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary">$</span>
                        <input required type="number" step="0.01" min="0" placeholder="0.00"
                          className="input-field pl-7"
                          value={detailsForm.hourlyRate ?? ""}
                          onChange={e => setDetailsForm(f => ({ ...f, hourlyRate: e.target.value }))} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-label-md text-on-surface mb-1.5">Overtime Rate ($/hr) *</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary">$</span>
                        <input required type="number" step="0.01" min="0" placeholder="0.00"
                          className="input-field pl-7"
                          value={detailsForm.overtimeRate ?? ""}
                          onChange={e => setDetailsForm(f => ({ ...f, overtimeRate: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 5 — Wage Notice */}
                <div className="p-4 bg-surface-container-low rounded-xl border-l-4 border-primary">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="material-symbols-outlined text-primary text-xl">description</span>
                    <h3 className="font-headline font-semibold text-label-lg text-on-surface">
                      Section 5 — Wage Notice (Labor Code 2810.5)
                    </h3>
                  </div>
                  <p className="text-secondary text-body-sm mb-4">Required by California law.</p>

                  <label className="block text-label-md text-on-surface mb-2 font-semibold">Paid Sick Leave Type *</label>
                  <div className="space-y-2 mb-5">
                    {[
                      { val: "1", label: "Option 1", desc: "Accrues paid sick leave only pursuant to the minimum requirements of Labor Code §245 et seq." },
                      { val: "2", label: "Option 2", desc: "Accrues paid sick leave pursuant to the employer's policy that satisfies or exceeds the requirements of Labor Code §246." },
                      { val: "3", label: "Option 3", desc: "Employer provides no less than 40 hours (or 5 days) of paid sick leave at the beginning of each 12-month period." },
                      { val: "4", label: "Option 4", desc: "The employee is exempt or partially exempt from paid sick leave by Labor Code §245.5." },
                    ].map(opt => (
                      <label key={opt.val} className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                        (detailsForm.sickLeaveOption ?? "1") === opt.val
                          ? "border-primary bg-primary/5" : "border-outline-variant hover:border-primary/40"
                      }`}>
                        <input type="radio" name="df_sickLeave" value={opt.val}
                          checked={(detailsForm.sickLeaveOption ?? "1") === opt.val}
                          onChange={e => setDetailsForm(f => ({ ...f, sickLeaveOption: e.target.value }))}
                          className="mt-0.5 accent-primary flex-shrink-0" />
                        <div>
                          <p className="text-label-md font-semibold text-on-surface">{opt.label}</p>
                          <p className="text-body-sm text-secondary mt-0.5">{opt.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  {(detailsForm.sickLeaveOption ?? "1") === "4" && (
                    <div className="mb-5">
                      <label className="block text-label-md text-on-surface mb-1.5">State exemption and subsection *</label>
                      <input required placeholder="e.g. §245.5(a)(1) — construction industry employee"
                        className="input-field"
                        value={detailsForm.sickLeaveExemptReason ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, sickLeaveExemptReason: e.target.value }))} />
                    </div>
                  )}

                  <label className="block text-label-md text-on-surface mb-2 font-semibold">Emergency or Disaster Declaration *</label>
                  <div className="space-y-2">
                    {[
                      { val: "no",  label: "No declaration",          desc: "There is no applicable state or federal emergency or disaster declaration." },
                      { val: "yes", label: "Yes — declaration applies", desc: "There is an applicable emergency or disaster declaration that may affect the employee's health and safety." },
                    ].map(opt => (
                      <label key={opt.val} className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                        (detailsForm.hasEmergencyDeclaration ?? "no") === opt.val
                          ? "border-primary bg-primary/5" : "border-outline-variant hover:border-primary/40"
                      }`}>
                        <input type="radio" name="df_emergency" value={opt.val}
                          checked={(detailsForm.hasEmergencyDeclaration ?? "no") === opt.val}
                          onChange={e => setDetailsForm(f => ({ ...f, hasEmergencyDeclaration: e.target.value }))}
                          className="mt-0.5 accent-primary flex-shrink-0" />
                        <div>
                          <p className="text-label-md font-semibold text-on-surface">{opt.label}</p>
                          <p className="text-body-sm text-secondary mt-0.5">{opt.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  {(detailsForm.hasEmergencyDeclaration ?? "no") === "yes" && (
                    <div className="mt-3">
                      <label className="block text-label-md text-on-surface mb-1.5">Describe the declaration *</label>
                      <textarea required rows={3} placeholder="e.g. Sacramento County Wildfire Emergency Declaration..."
                        className="input-field resize-none"
                        value={detailsForm.emergencyDeclarationDetails ?? ""}
                        onChange={e => setDetailsForm(f => ({ ...f, emergencyDeclarationDetails: e.target.value }))} />
                    </div>
                  )}
                </div>

                {detailsError && <p className="text-error text-body-sm">{detailsError}</p>}
                <div className="flex gap-3">
                  <button type="button" onClick={() => { setDetailsForm(null); setDetailsError(""); }}
                    className="btn-secondary text-sm">Cancel</button>
                  <button type="submit" disabled={savingDetails} className="btn-primary text-sm flex items-center gap-2">
                    {savingDetails && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    {savingDetails ? "Saving..." : "Save Details"}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                ["Full Name", employee?.name],
                ["Email", employee?.email],
                ["Phone Number", employee?.phone],
                ["Job Title", employee?.jobTitle],
                ["Employment Type", employee?.employmentType],
                ["Classification", employee?.employmentClassification === "1099" ? "1099 — Independent Contractor" : "W2 — Employee"],
                ["Start Date", employee?.startDate ? new Date(employee.startDate).toLocaleDateString() : null],
                ["Hourly Rate", employee?.hourlyRate ? `$${employee.hourlyRate}/hr` : null],
                ["Overtime Rate", employee?.overtimeRate ? `$${employee.overtimeRate}/hr` : null],
                ["Department", employee?.department],
                ["Direct Manager", employee?.manager],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-label-md text-secondary mb-1">{label}</p>
                  <p className="text-body-md font-semibold text-on-surface">{value || "—"}</p>
                </div>
              ))}
              <div className="col-span-2 pt-4 border-t border-outline-variant">
                <p className="text-label-md text-secondary mb-1">Handbook Acknowledged</p>
                {employee?.handbookAcknowledged ? (
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-success text-xl">check_circle</span>
                    <p className="text-body-md font-semibold text-success">
                      Yes — {employee.handbookAcknowledgedAt
                        ? new Date(employee.handbookAcknowledgedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
                        : "Date not recorded"}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-xl">cancel</span>
                    <p className="text-body-md font-semibold text-secondary">Not yet acknowledged</p>
                  </div>
                )}
              </div>
            </div>

            {employee?.jobTitle && (
              <div className="mt-4 pt-4 border-t border-outline-variant flex justify-end">
                <button onClick={() => setDetailsForm({
                    jobTitle: employee.jobTitle || "",
                    employmentType: employee.employmentType || "Full-Time",
                    employmentClassification: employee.employmentClassification || "W2",
                    startDate: employee.startDate ? employee.startDate.split("T")[0] : "",
                    hourlyRate: employee.hourlyRate || "",
                    overtimeRate: employee.overtimeRate || "",
                    manager: employee.manager || "",
                    department: employee.department || "",
                    sickLeaveOption: employee.sickLeaveOption || "1",
                    sickLeaveExemptReason: employee.sickLeaveExemptReason || "",
                    hasEmergencyDeclaration: employee.emergencyDecl ? "yes" : "no",
                    emergencyDeclarationDetails: employee.emergencyDetails || "",
                  })}
                  className="btn-secondary text-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">edit</span>
                  Edit Details
                </button>
              </div>
            )}
          </div>
        )}

        {tab === "log" && (
          <div className="card p-0 overflow-hidden">
            {activityLoading ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !activity?.length ? (
              <p className="text-secondary text-body-md text-center py-8">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {activity.map(a => (
                  <li key={a.id} className="px-4 sm:px-6 py-4 flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary text-xl mt-0.5">
                      {{
                        login: "login",
                        section_signed: "task_alt",
                        pdf_generated: "picture_as_pdf",
                        termination_pdf_generated: "picture_as_pdf",
                        pdf_downloaded: "download",
                        handbook_acknowledged: "menu_book",
                        link_resent: "send",
                        employee_created: "person_add",
                        section_reopened: "lock_open",
                        emergency_contact_submitted: "emergency",
                        emergency_contact_viewed: "visibility",
                      }[a.eventType] || "history"}
                    </span>
                    <div className="flex-1">
                      <p className="text-body-md text-on-surface">
                        {a.description}
                        {a.actorName && <span className="text-secondary"> — by {a.actorName}</span>}
                      </p>
                      <p className="text-label-md text-secondary mt-0.5">
                        {new Date(a.createdAt).toLocaleString("en-US", {
                          year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
                        })}
                        {a.ipAddress && ` · ${a.ipAddress}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {tab === "emergency" && <EmergencyContactPanel employeeId={id} />}

        {/* Reopen section modal */}
        {reopenTarget && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="reopen-title"
            onKeyDown={e => { if (e.key === "Escape") setReopenTarget(null); }}>
            <div className="bg-white rounded-2xl shadow-card-lg w-full max-w-md p-6">
              <div className="flex items-center gap-3 mb-3">
                <span className="material-symbols-outlined text-primary text-2xl" aria-hidden="true">lock_open</span>
                <h3 id="reopen-title" className="font-headline font-bold text-headline-sm text-on-surface">Reopen section?</h3>
              </div>
              <p className="text-body-md text-on-surface mb-1"><strong>{reopenTarget.title}</strong></p>
              <p className="text-body-md text-secondary mb-4">
                {employee?.name} will need to sign this section again. Their earlier signature and date are kept in the activity log.
              </p>
              <label htmlFor="reopen-reason" className="block text-label-lg text-on-surface mb-1.5">Reason *</label>
              <textarea id="reopen-reason" rows={3} autoFocus className="input-field resize-none"
                placeholder="e.g. Pay rate changed, wage notice needs a new signature"
                value={reopenReason} onChange={e => setReopenReason(e.target.value)} />
              <div className="flex gap-3 mt-5">
                <button onClick={() => setReopenTarget(null)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleReopen} disabled={reopening || !reopenReason.trim()} className="btn-primary flex-1">
                  {reopening ? "Reopening..." : "Reopen Section"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Section preview modal */}
        {previewSection && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto"
            onClick={e => { if (e.target === e.currentTarget) setPreviewSection(null); }}>
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-4">
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-outline-variant">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="material-symbols-outlined text-primary text-xl flex-shrink-0">article</span>
                  <h3 className="font-headline font-bold text-headline-sm text-on-surface truncate">
                    {previewSection.loading ? "Loading…" : previewSection.title}
                  </h3>
                </div>
                <button onClick={() => setPreviewSection(null)}
                  className="text-secondary hover:text-on-surface transition-colors flex-shrink-0 ml-3">
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              {previewSection.loading ? (
                <div className="flex justify-center py-16">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <>
                  {/* Policy content */}
                  <div className="p-5 max-h-[55vh] overflow-y-auto space-y-3">
                    <div className="prose prose-sm max-w-none text-on-surface text-body-md leading-relaxed">
                      {previewSection.content?.split('\n').map((para, i) =>
                        para.trim() ? <p key={i}>{para}</p> : null
                      )}
                    </div>

                    {/* Acknowledgement items */}
                    {previewSection.acknowledgements?.length > 0 && (
                      <div className="mt-6 border-t border-outline-variant pt-4">
                        <h4 className="font-headline font-semibold text-label-lg text-on-surface mb-3">
                          Document Acknowledgements
                        </h4>
                        <div className="space-y-2">
                          {previewSection.acknowledgements.map((item, i) => (
                            <div key={item.id} className="flex items-start gap-3 p-3 rounded-lg bg-surface-container">
                              <span className="text-label-sm text-secondary font-semibold flex-shrink-0 mt-0.5">{i + 1}.</span>
                              <p className="text-body-md text-on-surface">{item.text}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-4 border-t border-outline-variant flex items-center justify-between gap-3">
                    <p className="text-label-sm text-secondary">Read-only preview — no signatures collected here</p>
                    <button onClick={() => setPreviewSection(null)} className="btn-secondary text-sm">
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
