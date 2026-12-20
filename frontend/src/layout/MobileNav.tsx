import { useState } from "react";
import { NavLink as RouterNavLink } from "react-router";
import { navItems, type NavLink } from "../app/navigation";

/** Header navigation for narrow screens: a menu button that opens every link, grouped. */
export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-nav"
        onClick={() => setIsOpen((open) => !open)}
        className="rounded-full border border-molten-400/50 px-4 py-2 text-sm font-medium text-ink"
      >
        {isOpen ? "Close" : "Menu"}
      </button>

      {isOpen && (
        <nav id="mobile-nav" aria-label="Main" className="surface-molten absolute inset-x-4 top-full mt-2 p-4">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) =>
              item.kind === "link" ? (
                <MobileLink key={item.path} link={item} onNavigate={close} />
              ) : (
                <li key={item.label} className="mt-3">
                  <p className="px-3 text-xs font-semibold tracking-wider text-ink-muted uppercase">{item.label}</p>
                  <ul className="mt-1 flex flex-col gap-1">
                    {item.links.map((link) => (
                      <MobileLink key={link.path} link={link} onNavigate={close} />
                    ))}
                  </ul>
                </li>
              ),
            )}
          </ul>
        </nav>
      )}
    </div>
  );
}

function MobileLink({ link, onNavigate }: { link: NavLink; onNavigate: () => void }) {
  return (
    <li>
      <RouterNavLink
        to={link.path}
        onClick={onNavigate}
        className={({ isActive }) =>
          `block rounded-lg px-3 py-2 text-ink hover:bg-molten-900 ${isActive ? "text-molten-300" : ""}`
        }
      >
        {link.label}
      </RouterNavLink>
    </li>
  );
}
