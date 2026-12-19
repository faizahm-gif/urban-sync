import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { NavLink as RouterNavLink } from "react-router";
import { navItems, type NavGroup } from "../app/navigation";

const linkClasses =
  (boxed: boolean) =>
  ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition hover:text-molten-300 ${isActive ? "text-molten-300" : "text-ink"} ${boxed ? "border border-molten-300/70 px-4" : ""}`;

/** Header navigation for wide screens: plain links plus a dropdown per group. */
export function DesktopNav() {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {navItems.map((item) =>
        item.kind === "link" ? (
          <RouterNavLink
            key={item.path}
            to={item.path}
            className={linkClasses(item.boxed ?? false)}
          >
            {item.label}
          </RouterNavLink>
        ) : (
          <NavDropdown key={item.label} group={item} />
        ),
      )}
    </nav>
  );
}

function NavDropdown({ group }: { group: NavGroup }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-ink transition hover:text-molten-300 data-[state=open]:text-molten-300">
        {group.label}
        <span aria-hidden="true" className="text-xs">
          ▾
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          className="surface-molten z-50 min-w-52 p-2"
        >
          {group.links.map((link) => (
            <DropdownMenu.Item key={link.path} asChild>
              <RouterNavLink
                to={link.path}
                className="block rounded-lg px-3 py-2 text-sm text-ink outline-none data-highlighted:bg-molten-900 data-highlighted:text-molten-300"
              >
                {link.label}
              </RouterNavLink>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
