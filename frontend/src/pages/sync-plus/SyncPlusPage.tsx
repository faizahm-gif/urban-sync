import { useState } from "react";
import { Link } from "react-router";
import { syncPlusPage } from "../../app/navigation";
import { buttonClasses } from "../../components/Button";

type BillingCycle = "monthly" | "annual";

type Plan = {
  name: string;
  audience: string;
  /** Rupees per month, by billing cycle. `null` means the price is agreed case by case. */
  monthlyPrice: Record<BillingCycle, number> | null;
  features: string[];
  cta: { label: string; to: string };
  highlight?: boolean;
};

const plans: Plan[] = [
  {
    name: "Community",
    audience: "For residents who spot debris and dust near home.",
    monthlyPrice: { monthly: 0, annual: 0 },
    features: [
      "Report debris with a photo and location",
      "AI waste category suggestion on every photo",
      "Follow the status of your own reports",
      "Interactive map and dust heatmap",
    ],
    cta: { label: "Report an issue", to: "/report" },
  },
  {
    name: "Sync+ Team",
    audience: "For contractors and recyclers who move material every week.",
    monthlyPrice: { monthly: 4999, annual: 3999 },
    features: [
      "Material passports with QR codes for every batch",
      "Ranked matches to verified recovery facilities",
      "Cleanup tasks with completion evidence",
      "Site-level analytics and exports",
      "Priority review of your classifications",
    ],
    cta: { label: "Talk to us about Team", to: "/contact" },
    highlight: true,
  },
  {
    name: "Sync+ City",
    audience: "For GHMC circles and zones running city-wide operations.",
    monthlyPrice: null,
    features: [
      "Every role, with server-checked permissions and audit logs",
      "3D twin with live dust-control equipment",
      "Hotspot risk bands and equipment recommendations",
      "Inspection reports and facility allocation",
      "Onboarding and support for field teams",
    ],
    cta: { label: "Contact the team", to: "/contact" },
  },
];

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Sync+ page: the plans on offer, with a monthly or annual billing switch. */
export function SyncPlusPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const isAnnual = billingCycle === "annual";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-16">
      <header className="mx-auto max-w-3xl text-center motion-safe:animate-rise">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Plans and pricing</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{syncPlusPage.label}</h1>
        <p className="mt-5 text-lg text-ink-muted">{syncPlusPage.description}</p>

        <div className="mt-8 flex items-center justify-center gap-4 text-sm">
          <span className={isAnnual ? "text-ink-muted" : "font-semibold text-ink"}>Monthly</span>
          <button
            type="button"
            role="switch"
            aria-checked={isAnnual}
            aria-label="Bill annually"
            onClick={() => setBillingCycle(isAnnual ? "monthly" : "annual")}
            className="relative h-8 w-14 rounded-full border border-molten-400/50 bg-molten-900/70 p-1 transition hover:shadow-glow"
          >
            <span
              aria-hidden="true"
              className={`block size-6 rounded-full bg-linear-to-br from-molten-500 to-molten-300 shadow-glow transition-transform ${isAnnual ? "translate-x-6" : ""}`}
            />
          </button>
          <span className={`flex items-center gap-2 ${isAnnual ? "font-semibold text-ink" : "text-ink-muted"}`}>
            Annual
            <span className="rounded-full border border-molten-300/40 bg-molten-900/60 px-2 py-0.5 text-[10px] font-semibold text-molten-300">
              Save 20%
            </span>
          </span>
        </div>
      </header>

      <ul className="grid items-start gap-8 lg:grid-cols-3">
        {plans.map((plan, index) => (
          <PlanCard key={plan.name} plan={plan} billingCycle={billingCycle} index={index} />
        ))}
      </ul>

      <p role="note" className="text-center text-sm text-ink-muted">
        Demo pricing: these plans are illustrative and nothing is billed. Prices exclude GST.
      </p>
    </div>
  );
}

function PlanCard({ plan, billingCycle, index }: { plan: Plan; billingCycle: BillingCycle; index: number }) {
  const price = plan.monthlyPrice?.[billingCycle];
  const isPaid = price !== undefined && price > 0;

  return (
    <li
      style={{ animationDelay: `${150 + index * 100}ms` }}
      className={`relative flex h-full flex-col rounded-3xl border p-8 backdrop-blur-md transition motion-safe:animate-rise motion-safe:[animation-fill-mode:backwards] ${
        plan.highlight
          ? "border-molten-300/70 bg-linear-to-b from-molten-900/80 to-molten-950/80 shadow-glow-strong lg:-mt-4"
          : "border-molten-400/30 bg-molten-950/60 hover:border-molten-400/60 hover:shadow-glow"
      }`}
    >
      {plan.highlight && (
        <p className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-linear-to-r from-molten-600 to-molten-300 px-4 py-1 text-xs font-bold tracking-wider whitespace-nowrap text-molten-950 uppercase shadow-glow">
          Most popular
        </p>
      )}

      <h2 className={`text-xl font-semibold ${plan.highlight ? "text-molten-300" : "text-ink"}`}>{plan.name}</h2>
      <p className="mt-2 text-sm text-ink-muted">{plan.audience}</p>

      <p className="mt-6 flex items-baseline gap-1">
        <span className="text-4xl font-bold tracking-tight text-ink">
          {price === undefined ? "Custom" : price === 0 ? "Free" : rupees.format(price)}
        </span>
        {isPaid && (
          <span className="text-sm text-ink-muted">
            /month
            {billingCycle === "annual" && <span className="block text-xs text-molten-300">billed annually</span>}
          </span>
        )}
      </p>

      <ul className="mt-6 mb-8 flex flex-1 flex-col gap-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-ink-muted">
            <CheckIcon />
            {feature}
          </li>
        ))}
      </ul>

      <Link to={plan.cta.to} className={`${buttonClasses(plan.highlight ? "primary" : "ghost")} w-full`}>
        {plan.cta.label}
      </Link>
    </li>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-0.5 size-4 shrink-0 text-molten-400">
      <path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
