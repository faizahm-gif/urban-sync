/** One destination in the site navigation. Each one gets a route and a section page. */
export type NavLink = {
  kind: "link";
  label: string;
  path: string;
  description: string;
};

/** A dropdown in the header that holds related links. */
export type NavGroup = {
  kind: "group";
  label: string;
  links: NavLink[];
};

export type NavItem = NavLink | NavGroup;

const link = (label: string, path: string, description: string): NavLink => ({ kind: "link", label, path, description });

export const MAP_PATH = "/map";

/** Header navigation, in display order. Edit here to add or move a page. */
export const navItems: NavItem[] = [
  link("Dashboard", "/dashboard", "Track pollution inspections, reported dust incidents and monitoring records."),
  link("Interactive map", MAP_PATH, "See reported dumping and a heatmap of the areas with the most dust."),
  link("Report", "/report", "Report debris or dust with a photo and a location."),
  {
    kind: "group",
    label: "Waste & recovery",
    links: [
      link("Vision model", "/vision-model", "How the AI suggests a waste category from a photo, checked by a person."),
      link("Recycling", "/recycling", "Send construction waste to suitable recycling and recovery centres."),
      link("Recovery", "/recovery", "Follow recovered material from pickup to its final outcome."),
      link("3D visualisation", "/twin", "A 3D view of the study area with reports and dust-control equipment."),
    ],
  },
  {
    kind: "group",
    label: "About",
    links: [
      link("About us", "/about", "Who we are and why Urban Sync exists."),
      link("Contact us", "/contact", "Get in touch with the Urban Sync team."),
    ],
  },
];

/** Sync+ sits beside "Sign in" in the header rather than in the navigation bar. */
export const syncPlusPage: NavLink = link(
  "Sync+",
  "/sync-plus",
  "Extra tools for teams that manage debris, dust and recovery across Hyderabad.",
);

/** Every link in the navigation, groups flattened. */
export const allNavLinks: NavLink[] = navItems.flatMap((item) => (item.kind === "group" ? item.links : [item]));
