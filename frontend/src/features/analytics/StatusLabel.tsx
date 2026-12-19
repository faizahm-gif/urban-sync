import type { EquipmentState, IncidentStatus, RiskBand } from "./summary";
import { incidentStatusLabels } from "./summary";

type Tone = "alert" | "active" | "done" | "muted";

// Written out in full so Tailwind sees every class.
const toneClasses: Record<Tone, string> = {
  alert: "border-molten-600/60 bg-molten-700/30 text-molten-300",
  active: "border-molten-400/50 bg-molten-900/60 text-molten-400",
  done: "border-molten-300/40 bg-molten-950/60 text-ink",
  muted: "border-ink-muted/20 bg-molten-950/40 text-ink-muted",
};

/** A status pill: colour, a shape and a text label, so the state never rests on colour alone (AGENTS.md section 10). */
function Pill({ tone, icon, label }: { tone: Tone; icon: string; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${toneClasses[tone]}`}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </span>
  );
}

const incidentTone: Record<IncidentStatus, [Tone, string]> = {
  submitted: ["alert", "●"],
  triaged: ["alert", "●"],
  underReview: ["alert", "◐"],
  assigned: ["active", "◑"],
  actionInProgress: ["active", "◑"],
  resolved: ["done", "✓"],
  closed: ["done", "✓"],
  rejected: ["muted", "✕"],
  duplicate: ["muted", "⧉"],
};

export function IncidentStatusLabel({ status }: { status: IncidentStatus }) {
  const [tone, icon] = incidentTone[status];
  return <Pill tone={tone} icon={icon} label={incidentStatusLabels[status]} />;
}

const riskPills: Record<RiskBand, [Tone, string, string]> = {
  high: ["alert", "▲", "High risk"],
  medium: ["active", "◆", "Medium risk"],
  low: ["done", "▼", "Low risk"],
  insufficientData: ["muted", "?", "Insufficient data"],
};

export function RiskBandLabel({ band }: { band: RiskBand }) {
  const [tone, icon, label] = riskPills[band];
  return <Pill tone={tone} icon={icon} label={label} />;
}

const equipmentPills: Record<EquipmentState, [Tone, string, string]> = {
  on: ["alert", "◉", "Running"],
  off: ["done", "○", "Off"],
  outOfService: ["muted", "✕", "Out of service"],
};

export function EquipmentStateLabel({ state }: { state: EquipmentState }) {
  const [tone, icon, label] = equipmentPills[state];
  return <Pill tone={tone} icon={icon} label={label} />;
}
