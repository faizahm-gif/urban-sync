/**
 * Account types, roles and who may do what (AGENTS.md sections 2 and 6).
 * Every permission check in the backend goes through `can`, so this table is the one place to read or change access.
 */

export const accountTypes = ["civilian", "ghmc", "partner"] as const;
export type AccountType = (typeof accountTypes)[number];

export const userRoles = [
  "resident",
  "sanitaryInspector",
  "coordinator",
  "siteManager",
  "fieldOperator",
  "analyst",
  "contractor",
  "recycler",
] as const;
export type UserRole = (typeof userRoles)[number];

/** Which account type each role belongs to. A role is only valid with its own account type. */
export const roleAccountType: Record<UserRole, AccountType> = {
  resident: "civilian",
  sanitaryInspector: "ghmc",
  coordinator: "ghmc",
  siteManager: "ghmc",
  fieldOperator: "ghmc",
  analyst: "ghmc",
  contractor: "partner",
  recycler: "partner",
};

export const accountStatuses = ["active", "pendingApproval", "rejected"] as const;
export type AccountStatus = (typeof accountStatuses)[number];

/** Civilians can sign in straight away. Staff and partners carry more access, so an admin approves them first. */
export function initialStatus(accountType: AccountType): AccountStatus {
  return accountType === "civilian" ? "active" : "pendingApproval";
}

export type Actor = { userId: string; role: UserRole; isAdmin: boolean };

const roleActions = {
  "incident.create": ["resident", "sanitaryInspector", "coordinator", "siteManager", "fieldOperator", "contractor"],
  "incident.readAll": ["sanitaryInspector", "coordinator", "siteManager", "fieldOperator", "analyst"],
  "incident.changeStatus": ["sanitaryInspector", "coordinator"],
  "classification.review": ["sanitaryInspector", "coordinator"],
  "inspection.create": ["sanitaryInspector"],
  "inspection.read": ["sanitaryInspector", "coordinator", "analyst"],
  "batch.create": ["contractor", "siteManager"],
  "match.confirm": ["recycler", "coordinator"],
  "batch.recordOutcome": ["recycler"],
  "equipment.switch": ["coordinator", "fieldOperator"],
  "analytics.read": ["sanitaryInspector", "coordinator", "analyst"],
} as const satisfies Record<string, readonly UserRole[]>;

export type Action = keyof typeof roleActions | "user.manage";

/** True when the actor may perform the action. `user.manage` is for admins only, whatever their role. */
export function can(actor: Actor, action: Action): boolean {
  if (action === "user.manage") return actor.isAdmin;
  return (roleActions[action] as readonly UserRole[]).includes(actor.role);
}
