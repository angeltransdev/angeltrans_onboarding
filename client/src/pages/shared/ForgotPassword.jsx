import { useState } from "react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Display";
import { Field, Input } from "../../components/ui/Field";
import { errorMessage } from "../../components/ui/Toast";
import api from "../../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(await errorMessage(err));
    } finally { setLoading(false); }
  };

  if (sent) return (
    <AuthLayout title="Check your email">
      <p className="text-body text-muted">If <strong className="font-semibold text-fg [overflow-wrap:anywhere]">{email}</strong> has an account, a link to reset your password is on its way. It can take a few minutes, so check your spam folder too.</p>
      <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>Use a different email</Button>
    </AuthLayout>
  );
  return (
    <AuthLayout title="Reset your password" description="Enter your email and we'll send you a link to choose a new password.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert>{error}</Alert>
        <Field label="Email address"><Input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></Field>
        <Button type="submit" loading={loading} className="w-full">{loading ? "Sending" : "Send reset link"}</Button>
      </form>
    </AuthLayout>
  );
}
