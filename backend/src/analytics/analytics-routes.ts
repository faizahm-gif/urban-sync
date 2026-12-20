import { Router } from "express";
import { requireSignIn } from "../account/session.js";
import { can } from "../account/roles.js";
import type { IncidentRepository } from "../incident/incident-repository.js";
import { reportStatuses, type IncidentStatus } from "../incident/incident-schema.js";
import { handle } from "../lib/http-error.js";

/** The dashboard's report stages (supabase.md section 8). Each IncidentStatus belongs to exactly one. */
const stageOf: Record<IncidentStatus, "pending" | "verified" | "inProgress" | "resolved" | "rejected" | "closed"> = {
  submitted: "pending",
  triaged: "verified",
  underReview: "verified",
  assigned: "verified",
  actionInProgress: "inProgress",
  resolved: "resolved",
  rejected: "rejected",
  duplicate: "rejected",
  closed: "closed",
};

const RECENT_LIMIT = 10;

/** GET /analytics/summary: report numbers for the dashboard. Row level security scopes them to what the user may see. */
export function analyticsRouter(incidents: IncidentRepository | null): Router {
  const router = Router();
  router.get(
    "/analytics/summary",
    requireSignIn,
    handle(async (request, response) => {
      if (!incidents) {
        response.status(503).json({ message: "Reports aren't available yet: the database isn't configured (DATABASE_URL is not set)." });
        return;
      }
      const actor = request.user!;
      const [counts, recent] = await Promise.all([incidents.countByStatus(actor), incidents.list(actor, RECENT_LIMIT)]);
      const byStatus = Object.fromEntries(reportStatuses.map((status) => [status, counts[status] ?? 0])) as Record<IncidentStatus, number>;
      const byStage = { pending: 0, verified: 0, inProgress: 0, resolved: 0, rejected: 0, closed: 0 };
      for (const status of reportStatuses) byStage[stageOf[status]] += byStatus[status];
      response.json({
        scope: can(actor, "incident.readAll") ? "all" : "own",
        reports: { total: Object.values(byStatus).reduce((sum, count) => sum + count, 0), byStage, byStatus },
        recent,
      });
    }),
  );
  return router;
}
