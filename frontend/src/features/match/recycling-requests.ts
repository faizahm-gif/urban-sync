import type { WasteCategory } from "../classification/api";

/**
 * Items people offer for recycling. DEMO ONLY: requests stay in the browser and nothing is sent.
 * The centres and the example requests are sample data. Real matching is P08 (AGENTS.md section 12).
 */

export type RecyclingUnit = "kg" | "tonnes" | "bags" | "pieces";

export type RecyclingCentre = { name: string; area: string; accepts: string };

/** Which centre takes each category. E-waste only ever goes to an e-waste centre (AGENTS.md section 7). */
export const centreFor: Record<WasteCategory, RecyclingCentre> = {
  concreteRubble: { name: "Jeedimetla C&D recycling plant", area: "Jeedimetla", accepts: "Concrete, rubble and masonry" },
  brickCeramic: { name: "Fathullaguda C&D plant", area: "Fathullaguda", accepts: "Bricks, tiles and ceramics" },
  mixedCd: { name: "Jeedimetla C&D recycling plant", area: "Jeedimetla", accepts: "Mixed construction debris for sorting" },
  metal: { name: "Balanagar metal recovery unit", area: "Balanagar", accepts: "Steel, iron, aluminium and copper" },
  wood: { name: "Kondapur recovery yard", area: "Kondapur", accepts: "Timber, doors, frames and boards" },
  plastic: { name: "Patancheru plastic recycler", area: "Patancheru", accepts: "Pipes, sheets, bottles and packaging" },
  eWaste: { name: "Medchal e-waste collection centre", area: "Medchal", accepts: "Wiring, fittings, electronics and batteries" },
  unknown: { name: "Jeedimetla C&D recycling plant", area: "Jeedimetla", accepts: "Items sorted on arrival" },
};

export type RecyclingStatus = "submitted" | "pickupScheduled" | "recycled";

export const statusLabels: Record<RecyclingStatus, string> = {
  submitted: "Submitted",
  pickupScheduled: "Pickup scheduled",
  recycled: "Recycled",
};

export type RecyclingRequest = {
  id: string;
  title: string;
  category: WasteCategory;
  quantity: number;
  unit: RecyclingUnit;
  pickupArea: string;
  /** ISO date (yyyy-mm-dd) the owner can hand it over from. */
  availableFrom: string;
  notes: string;
  /** Object URL of the uploaded photo, or null for no photo. */
  photoUrl: string | null;
  status: RecyclingStatus;
  createdAt: string;
};

export type NewRecyclingRequest = Omit<RecyclingRequest, "id" | "status" | "createdAt">;

export type FormErrors = Partial<Record<"title" | "quantity" | "pickupArea" | "availableFrom", string>>;

/** Checks a new request. Returns an empty object when it's fine. */
export function validateRequest(
  request: Pick<NewRecyclingRequest, "title" | "pickupArea" | "availableFrom"> & { quantity: string },
  today: string,
): FormErrors {
  const errors: FormErrors = {};
  if (!request.title.trim()) errors.title = "Say what the item is, for example “Old window frames”.";
  const quantity = Number(request.quantity);
  if (!request.quantity.trim() || !Number.isFinite(quantity) || quantity <= 0) errors.quantity = "Enter an amount above zero.";
  if (!request.pickupArea.trim()) errors.pickupArea = "Enter the area to collect from, for example “Ameerpet”.";
  if (!request.availableFrom) errors.availableFrom = "Choose a date.";
  else if (request.availableFrom < today) errors.availableFrom = "Choose today or a later date.";
  return errors;
}

/** Example requests so the list isn't empty on first visit. Sample data. */
export const exampleRequests: RecyclingRequest[] = [
  {
    id: "demo-1",
    title: "Broken ceramic floor tiles",
    category: "brickCeramic",
    quantity: 12,
    unit: "bags",
    pickupArea: "Kukatpally",
    availableFrom: "2026-12-20",
    notes: "Bagged, ground floor, lorry can reach the gate.",
    photoUrl: null,
    status: "pickupScheduled",
    createdAt: "2026-12-17T09:30:00+05:30",
  },
  {
    id: "demo-2",
    title: "Old aluminium window frames",
    category: "metal",
    quantity: 85,
    unit: "kg",
    pickupArea: "Ameerpet",
    availableFrom: "2026-12-18",
    notes: "Glass already removed.",
    photoUrl: null,
    status: "recycled",
    createdAt: "2026-12-12T16:10:00+05:30",
  },
  {
    id: "demo-3",
    title: "Electrical wiring and switch boards",
    category: "eWaste",
    quantity: 2,
    unit: "bags",
    pickupArea: "Secunderabad",
    availableFrom: "2026-12-21",
    notes: "",
    photoUrl: null,
    status: "submitted",
    createdAt: "2026-12-19T11:00:00+05:30",
  },
];
