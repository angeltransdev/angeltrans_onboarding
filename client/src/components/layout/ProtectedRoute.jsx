import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export const ProtectedRoute = ({ children, roles = [] }) => {
  const { user, loading } = useAuth();
  if (loading) return null; // reading the saved sign-in takes a single tick
  if (!user) return <Navigate to="/login" replace />;
  const hrRoles = ["hr_admin", "owner"];
  const hasAccess = !roles.length ||
    roles.includes(user.role) ||
    (user.isHrAdmin && roles.some(r => hrRoles.includes(r)));
  if (!hasAccess) return <Navigate to="/unauthorized" replace />;
  return children;
};
