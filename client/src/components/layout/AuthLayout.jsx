import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import logo from "../../assets/logo-light.png";
import { usePageTitle } from "../ui/Display";

/** Brand panel beside a single form. On phones the panel becomes a short header. */
export function AuthLayout({ title, description, back = true, children }) {
  usePageTitle(title);
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <header className="flex items-center justify-center bg-ink px-6 py-8 lg:py-12">
        <img src={logo} alt="Angel Trans LLC, non-emergency transportation" className="h-28 sm:h-32 lg:h-auto lg:w-full lg:max-w-sm" />
      </header>
      <main className="flex flex-1 items-start justify-center bg-white px-5 py-10 sm:items-center">
        <div className="w-full max-w-[25rem]">
          <h1 className="text-title-sm sm:text-title">{title}</h1>
          {description && <p className="mt-2 text-body text-muted">{description}</p>}
          <div className="mt-7">{children}</div>
          {back && <Link to="/login" className="link mt-7 inline-flex items-center gap-1.5 py-1 text-sm"><ArrowLeft size={16} aria-hidden="true" />Back to sign in</Link>}
        </div>
      </main>
    </div>
  );
}
