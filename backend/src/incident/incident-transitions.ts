import { can, type Actor } from "../account/roles.js";
import type { IncidentStatus } from "./incident-schema.js";

/** Which status a report may move to from each status (AGENTS.md section 7). */
export const incidentTransitions: Record<IncidentStatus, readonly IncidentStatus[]> = {
  submitted: ["triaged", "rejected", "duplicate"],
  triaged: ["underReview", "rejected", "duplicate"],
  underReview: ["assigned", "rejected", "duplicate"],
  assigned: ["actionInProgress"],
  actionInProgress: ["resolved", "assigned"],
  resolved: ["closed", "actionInProgress"],
  rejected: ["closed"],
  duplicate: ["closed"],
  closed: [],
};

/** The statuses this actor may move a report to from `from`: none unless their role may change status at all. */
export function allowedTransitions(actor: Actor, from: IncidentStatus): readonly IncidentStatus[] {
  return can(actor, "incident.changeStatus") ? incidentTransitions[from] : [];
}
