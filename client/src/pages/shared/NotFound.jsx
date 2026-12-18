import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <AuthLayout title="Page not found" back={false} description="The address may be mistyped, or the page may have moved.">
      <Button to={user?.role === "employee" ? "/onboarding" : user ? "/hr/dashboard" : "/login"}>{user ? "Go to your dashboard" : "Go to sign in"}</Button>
    </AuthLayout>
  );
}
