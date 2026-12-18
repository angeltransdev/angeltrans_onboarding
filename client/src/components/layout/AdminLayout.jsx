import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowRightLeft, Boxes, Building2, ContactRound, FolderOpen, LayoutDashboard, LogOut, Menu, ReceiptText, ShieldCheck, UserPlus, UserRoundMinus, UsersRound, X } from "lucide-react";
import logo from "../../assets/logo-light.png";
import { useAuth } from "../../context/AuthContext";

const GROUPS = [
  { items: [{ to: "/hr/dashboard", icon: LayoutDashboard, label: "Dashboard" }] },
  { title: "People", items: [
    { to: "/hr/employees", icon: UsersRound, label: "Employees" },
    { to: "/hr/send-onboarding", icon: UserPlus, label: "Send onboarding" },
    { to: "/hr/terminations", icon: UserRoundMinus, label: "Terminations" },
    { to: "/hr/documents", icon: FolderOpen, label: "Documents" },
  ] },
  { title: "Operations", items: [{ to: "/hr/assets", icon: Boxes, label: "Assets" }] },
  { title: "Billing", items: [
    { to: "/hr/invoice/customers", icon: ContactRound, label: "Customers" },
    { to: "/hr/invoice/invoices", icon: ReceiptText, label: "Invoices" },
  ] },
  { title: "Settings", items: [
    { to: "/hr/admins", icon: ShieldCheck, label: "Admins" },
    { to: "/hr/settings", icon: Building2, label: "Company" },
  ] },
];
const footerLink = "flex min-h-[2.5rem] w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-ink-soft hover:text-white";

export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-float">Skip to content</a>;
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const closeButton = useRef(null);
  const close = () => { setOpen(false); menuButton.current?.focus(); };

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = e => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="min-h-screen lg:pl-60">
      <SkipLink />
      <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 bg-ink px-2 text-white lg:hidden">
        <button ref={menuButton} type="button" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-ink-soft"><Menu size={22} aria-hidden="true" /></button>
        <img src={logo} alt="Angel Trans LLC" className="h-9" />
      </header>
      {open && <div className="fixed inset-0 z-30 bg-ink/60 lg:hidden" onClick={close} aria-hidden="true" />}
      <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink text-white transition-[transform,visibility] duration-200 lg:visible lg:w-60 lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <img src={logo} alt="Angel Trans LLC" className="h-[4.5rem]" />
          <button ref={closeButton} type="button" aria-label="Close navigation" onClick={close} className="-mr-2 flex h-11 w-11 items-center justify-center self-start rounded-lg text-ink-muted hover:bg-ink-soft hover:text-white lg:hidden"><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {GROUPS.map((g, i) => (
            <div key={g.title || i}>
              {g.title && <p className="px-3 pb-1 text-caption font-medium text-ink-muted">{g.title}</p>}
              <ul className="space-y-0.5">
                {g.items.map(({ to, icon: Icon, label }) => (
                  <li key={to}><NavLink to={to} onClick={() => setOpen(false)}
                    className={({ isActive }) => `flex min-h-[2.5rem] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${isActive ? "bg-brand text-white" : "text-[#d5dde2] hover:bg-ink-soft hover:text-white"}`}>
                    <Icon size={18} strokeWidth={1.9} aria-hidden="true" />{label}</NavLink></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-ink-line p-3">
          <div className="px-3 pb-2 pt-1">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="text-caption text-ink-muted">{user?.role === "owner" ? "Owner" : "HR admin"}</p>
          </div>
          {user?.role === "employee" && <NavLink to="/onboarding" className={footerLink}><ArrowRightLeft size={17} aria-hidden="true" />Employee portal</NavLink>}
          <button type="button" className={footerLink} onClick={() => { logout(); navigate("/login"); }}><LogOut size={17} aria-hidden="true" />Sign out</button>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[76rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><Outlet /></main>
    </div>
  );
}
