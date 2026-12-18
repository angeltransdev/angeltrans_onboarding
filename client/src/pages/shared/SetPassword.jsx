import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Circle } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Display";
import { Field, PasswordInput } from "../../components/ui/Field";
import { errorMessage } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const Rule = ({ met, children }) => {
  const Icon = met ? Check : Circle;
  return <li className={`flex items-center gap-2 ${met ? "text-success" : "text-muted"}`}><Icon size={14} strokeWidth={met ? 3 : 2} aria-hidden="true" />{children}<span className="sr-only">{met ? " (met)" : " (not met yet)"}</span></li>;
};

export default function SetPassword() {
  const [searchParams] = useSearchParams();
  const isInvite = useLocation().pathname === "/set-password";
  const navigate = useNavigate();
  const { signInWithToken } = useAuth();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [badLink, setBadLink] = useState(!token);
  const [error, setError] = useState("");
  const longEnough = password.length >= 8;
  const matches = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!longEnough) { setError("Your password needs at least 8 characters."); return; }
    if (!matches) { setError("The two passwords don't match."); return; }
    setLoading(true);
    try {
      if (isInvite) {
        const { data } = await api.post("/auth/set-password", { token, password });
        const user = signInWithToken(data.token);
        navigate(user.role === "employee" ? "/onboarding" : "/hr/dashboard", { replace: true });
        return;
      }
      await api.post("/auth/reset-password", { token, password });
      setSuccess(true);
    } catch (err) {
      const msg = await errorMessage(err, "We couldn't save your password. Please try again.");
      if (/expired|invalid/i.test(msg) && err.response) setBadLink(true); else setError(msg);
    } finally { setLoading(false); }
  };

  if (success) return (
    <AuthLayout title="Password changed" description="You can now sign in with your new password." back={false}>
      <Button to="/login" className="w-full">Go to sign in</Button>
    </AuthLayout>
  );
  if (badLink) return (
    <AuthLayout title="This link no longer works" description={isInvite
      ? "Invitation links expire and can only be used once. Ask HR to send you a new one. If you already set a password, just sign in."
      : "Reset links expire and can only be used once. Request a new one to continue."}>
      {!isInvite && <Button to="/forgot-password" className="w-full">Request a new link</Button>}
    </AuthLayout>
  );
  return (
    <AuthLayout title={isInvite ? "Create your password" : "Choose a new password"}
      description={isInvite ? "Welcome to Angel Trans. Set a password, then you can start your onboarding." : undefined}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Alert>{error}</Alert>
        <Field label="New password"><PasswordInput required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
        <Field label="Confirm password"><PasswordInput required autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></Field>
        <ul className="space-y-1.5 text-sm"><Rule met={longEnough}>At least 8 characters</Rule><Rule met={matches}>Both passwords match</Rule></ul>
        <Button type="submit" loading={loading} className="w-full">{isInvite ? "Create password and continue" : "Save new password"}</Button>
      </form>
    </AuthLayout>
  );
}
