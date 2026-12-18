import { Field, Input, MoneyInput, RadioCards, Select, Textarea } from "../../components/ui/Field";
import { Alert, Panel } from "../../components/ui/Display";

export const EMPTY_EMPLOYMENT = {
  jobTitle: "", employmentType: "Full-Time", employmentClassification: "W2",
  startDate: "", hourlyRate: "", overtimeRate: "", manager: "", department: "",
  sickLeaveOption: "1", sickLeaveExemptReason: "", hasEmergencyDeclaration: "no", emergencyDeclarationDetails: "",
};

const SICK_LEAVE = [
  ["1", "Accrues paid sick leave only pursuant to the minimum requirements stated in Labor Code §245 et seq. with no other employer policy providing additional or different terms."],
  ["2", "Accrues paid sick leave pursuant to the employer's policy that satisfies or exceeds the accrual, carryover, and use requirements of Labor Code §246."],
  ["3", "Employer provides no less than 40 hours (or 5 days) of paid sick leave at the beginning of each 12-month period."],
  ["4", "The employee is exempt or partially exempt from paid sick leave by Labor Code §245.5."],
].map(([value, description]) => ({ value, label: `Option ${value}`, description }));
const DECLARATION = [
  { value: "no", label: "No declaration", description: "There is no applicable state or federal emergency or disaster declaration." },
  { value: "yes", label: "A declaration applies", description: "There is an applicable emergency or disaster declaration that may affect the employee's health and safety." },
];

/** Job, pay and wage-notice panels, shared by Send onboarding and the employee record. */
export function EmploymentFields({ form, set }) {
  const bind = k => ({ value: form[k] ?? "", onChange: e => set(k, e.target.value) });
  return (
    <>
      <Panel title="Job">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Job title" required><Select {...bind("jobTitle")}>
            <option value="">Select a position</option>
            {["NEMT Driver", "EMT", "Dispatcher", "Office Staff", "Other"].map(o => <option key={o}>{o}</option>)}
          </Select></Field>
          <Field label="Department"><Select {...bind("department")}>
            <option value="">Select a department</option>
            {["Operations", "Dispatch", "Administration", "EMT"].map(o => <option key={o}>{o}</option>)}
          </Select></Field>
          <Field label="Employment type" required><Select {...bind("employmentType")}><option>Full-Time</option><option>Part-Time</option></Select></Field>
          <Field label="Classification" required><Select {...bind("employmentClassification")}>
            <option value="W2">W-2 employee</option><option value="1099">1099 independent contractor</option>
          </Select></Field>
          {form.employmentClassification === "1099" && <Alert tone="info" className="sm:col-span-2">The Independent Contractor Agreement will be added to this person's packet for them to sign.</Alert>}
          <Field label="Direct manager"><Input {...bind("manager")} /></Field>
        </div>
      </Panel>
      <Panel title="Pay" description="Filled into the packet for the employee, who can read but not change it.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Start date" required><Input type="date" {...bind("startDate")} /></Field>
          <Field label="Hourly rate" required><MoneyInput suffix="per hour" {...bind("hourlyRate")} /></Field>
          <Field label="Overtime rate" required><MoneyInput suffix="per hour" {...bind("overtimeRate")} /></Field>
        </div>
      </Panel>
      <Panel title="Wage notice" description="California Labor Code 2810.5 requires HR to choose these before the employee gets the packet.">
        <div className="space-y-6">
          <RadioCards legend="Paid sick leave" name="sickLeaveOption" value={form.sickLeaveOption ?? "1"} onChange={v => set("sickLeaveOption", v)} options={SICK_LEAVE} />
          {form.sickLeaveOption === "4" && <Field label="Exemption and subsection" required><Input placeholder="§245.5(a)(1), construction industry employee" {...bind("sickLeaveExemptReason")} /></Field>}
          <RadioCards legend="Emergency or disaster declaration" name="hasEmergencyDeclaration" value={form.hasEmergencyDeclaration ?? "no"} onChange={v => set("hasEmergencyDeclaration", v)} options={DECLARATION} />
          {form.hasEmergencyDeclaration === "yes" && <Field label="Describe the declaration and how it may affect health or safety" required><Textarea {...bind("emergencyDeclarationDetails")} /></Field>}
        </div>
      </Panel>
    </>
  );
}
