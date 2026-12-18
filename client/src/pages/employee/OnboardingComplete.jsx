import { BadgeCheck } from "lucide-react";
import { EmployeeDocuments } from "../../components/signing/EmployeeDocuments";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/Display";

export default function OnboardingComplete() {
  return (
    <div className="mx-auto max-w-2xl py-4 sm:py-8">
      <BadgeCheck size={44} strokeWidth={1.6} className="mb-4 text-success" aria-hidden="true" />
      <PageHeader title="Onboarding complete" description="Thank you. You've signed every section of your onboarding packet, and it has been sent to HR. A copy will be emailed to you." />
      <EmployeeDocuments />
      <Button to="/onboarding" variant="secondary" className="mt-6">Go to your dashboard</Button>
    </div>
  );
}
