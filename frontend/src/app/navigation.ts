/** One destination in the site navigation. Each one gets a route and a section page. */
export type NavLink = {
  kind: "link";
  label: string;
  path: string;
  description: string;
  /** Draws a permanent box around the link in the desktop nav bar. */
  boxed?: boolean;
};

/** A dropdown in the header that holds related links. */
export type NavGroup = {
  kind: "group";
  label: string;
  links: NavLink[];
};

export type NavItem = NavLink | NavGroup;

const link = (label: string, path: string, description: string): NavLink => ({
  kind: "link",
  label,
  path,
  description,
});

export const MAP_PATH = "/map";

/** Header navigation, in display order. Edit here to add or move a page. */
export const navItems: NavItem[] = [
  link(
    "Interactive map",
    MAP_PATH,
    "See reported dumping and a heatmap of the areas with the most dust.",
  ),
  link(
    "Recycling",
    "/recycling",
    "Send construction waste to suitable recycling and recovery centres.",
  ),
  link(
    "Recovery",
    "/recovery",
    "Follow recovered material from pickup to its final outcome.",
  ),
  link(
    "Vision Model",
    "/vision-model",
    "How the AI suggests a waste category from a photo, checked by a person.",
  ),
  link(
    "3D visuals",
    "/twin",
    "A 3D view of the study area with reports and dust-control equipment.",
  ),
  {
    ...link(
      "Dashboard",
      "/dashboard",
      "Track pollution inspections, reported dust incidents and monitoring records.",
    ),
    boxed: true,
  },
];

/** Sync+ sits beside "Sign in" in the header rather than in the navigation bar. */
export const syncPlusPage: NavLink = link(
  "Sync+",
  "/sync-plus",
  "Extra tools for teams that manage debris, dust and recovery across Hyderabad.",
);

/** About and Contact sit in the site footer, not the navigation bar. */
export const footerLinks: NavLink[] = [
  link("About us", "/about", "Who we are and why Urban Sync exists."),
  link("Contact us", "/contact", "Get in touch with the Urban Sync team."),
];

/** Every link in the navigation, groups flattened. */
export const allNavLinks: NavLink[] = navItems.flatMap((item) =>
  item.kind === "group" ? item.links : [item],
);
