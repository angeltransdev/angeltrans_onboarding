import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Display";
import { Field, Input, PasswordInput } from "../../components/ui/Field";
import { errorMessage } from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === "employee" ? "/onboarding" : "/hr/dashboard");
    } catch (err) {
      setError(await errorMessage(err, "Invalid email or password."));
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Sign in" description="Use the email your invitation was sent to." back={false}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert>{error}</Alert>
        <Field label="Email address"><Input type="email" required autoComplete="username" value={form.email} onChange={set("email")} /></Field>
        <Field label="Password" action={<Link to="/forgot-password" className="link text-sm">Forgot password?</Link>}>
          <PasswordInput required autoComplete="current-password" value={form.password} onChange={set("password")} />
        </Field>
        <Button type="submit" loading={loading} className="w-full">{loading ? "Signing in" : "Sign in"}</Button>
      </form>
    </AuthLayout>
  );
}
