import { Link, Outlet } from "react-router";
import { footerLinks, syncPlusPage } from "../app/navigation";
import { buttonClasses } from "../components/Button";
import { AccountButton } from "../features/account/AccountButton";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";

/** Page frame shared by every route: header with navigation and account control, then the page. */
export function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-molten-400/20 bg-molten-950/70 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-molten text-xl font-extrabold tracking-tight">
            Urban Sync
          </Link>
          <DesktopNav />
          <div className="flex items-center gap-2">
            <MobileNav />
            {/* Hidden where the header has no room for it: the narrowest phones, and tablets showing the full link row. */}
            <div className="hidden sm:block md:hidden lg:block">
              <Link to={syncPlusPage.path} className={buttonClasses("emissive")}>
                <span className="text-molten">Try Sync+</span>
              </Link>
            </div>
            <AccountButton />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-molten-400/20 px-4 py-6 text-center text-sm text-ink-muted">
        <nav aria-label="Footer" className="mb-3 flex justify-center gap-6">
          {footerLinks.map((item) => (
            <Link key={item.path} to={item.path} className="font-semibold hover:text-molten-300">
              {item.label}
            </Link>
          ))}
        </nav>
        <p>Urban Sync · Cutting urban dust through better waste recovery in Hyderabad</p>
      </footer>
    </div>
  );
}
