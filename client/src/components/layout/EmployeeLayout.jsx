import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowRightLeft, LogOut } from "lucide-react";
import logo from "../../assets/logo-light.png";
import { useAuth } from "../../context/AuthContext";
import { SkipLink } from "./AdminLayout";

const item = "flex min-h-[2.75rem] items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#d5dde2] hover:bg-ink-soft hover:text-white";

export function EmployeeLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="no-print bg-ink text-white">
        <div className="mx-auto flex h-16 max-w-[70rem] items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={pathname.startsWith("/termination") ? "/termination" : "/onboarding"} className="rounded"><img src={logo} alt="Angel Trans LLC home" className="h-11" /></Link>
          <div className="flex items-center gap-1">
            <p className="mr-2 hidden text-sm text-ink-muted sm:block">{user?.name}</p>
            {user?.isHrAdmin && <Link to="/hr/dashboard" className={item}><ArrowRightLeft size={17} aria-hidden="true" />HR portal</Link>}
            <button type="button" className={item} onClick={() => { logout(); navigate("/login"); }}><LogOut size={17} aria-hidden="true" />Sign out</button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[70rem] px-4 py-6 sm:px-6 sm:py-8"><Outlet /></main>
    </div>
  );
}
