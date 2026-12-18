import { useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";

export default function Unauthorized() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <AuthLayout title="You don't have access to this page" back={false}
      description="Your account can't open this part of the portal. If you think that's a mistake, please contact HR.">
      <div className="flex flex-wrap gap-3">
        {user && <Button to={user.role === "employee" ? "/onboarding" : "/hr/dashboard"}>Go to your dashboard</Button>}
        <Button variant={user ? "secondary" : "primary"} onClick={() => { logout(); navigate("/login"); }}>{user ? "Sign in as someone else" : "Go to sign in"}</Button>
      </div>
    </AuthLayout>
  );
}
