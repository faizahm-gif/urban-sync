/**
 * Recovered construction material for sale. DEMO DATA: these listings, quantities and prices are
 * made up to show the page. Real listings will come from material batches (AGENTS.md section 7).
 */

export type MaterialKind = "bricks" | "aggregate" | "sand" | "stone" | "tiles" | "pavers" | "metal" | "wood";

export const materialKindLabels: Record<MaterialKind, string> = {
  bricks: "Bricks",
  aggregate: "Aggregate",
  sand: "Sand",
  stone: "Stone",
  tiles: "Tiles",
  pavers: "Pavers",
  metal: "Metal",
  wood: "Wood",
};

export type Listing = {
  id: string;
  title: string;
  kind: MaterialKind;
  description: string;
  condition: string;
  /** Where the material came from. */
  sourceArea: string;
  /** Where it was sorted and processed, and where buyers collect it. */
  recoveryCentre: string;
  unit: string;
  /** Price in rupees for one unit. */
  pricePerUnit: number;
  available: number;
  /** Smallest order, also the step for the quantity picker. */
  minOrder: number;
};

export const listings: Listing[] = [
  {
    id: "rb-101",
    title: "Reclaimed red clay bricks",
    kind: "bricks",
    description: "Cleaned of mortar and sorted. Good for boundary walls, garden beds and non-load-bearing partitions.",
    condition: "Grade A, under 5% chipped",
    sourceArea: "Kukatpally, from a demolished school block",
    recoveryCentre: "Jeedimetla C&D recycling plant",
    unit: "brick",
    pricePerUnit: 6,
    available: 12000,
    minOrder: 500,
  },
  {
    id: "ag-204",
    title: "Recycled concrete aggregate, 20 mm",
    kind: "aggregate",
    description: "Crushed, screened and magnet-cleaned demolition concrete. For sub-base, road fill and plain concrete.",
    condition: "Washed, graded 10–20 mm",
    sourceArea: "Gachibowli flyover works",
    recoveryCentre: "Fathullaguda C&D plant",
    unit: "tonne",
    pricePerUnit: 450,
    available: 180,
    minOrder: 5,
  },
  {
    id: "sd-310",
    title: "Manufactured sand from C&D waste",
    kind: "sand",
    description: "Fine fraction from crushed concrete and masonry. For plastering mixes, blocks and bedding.",
    condition: "Sieved under 4.75 mm",
    sourceArea: "Mixed demolition, Secunderabad",
    recoveryCentre: "Jeedimetla C&D recycling plant",
    unit: "tonne",
    pricePerUnit: 600,
    available: 90,
    minOrder: 2,
  },
  {
    id: "st-415",
    title: "Salvaged Shahabad stone slabs",
    kind: "stone",
    description: "Traditional grey limestone flooring lifted whole from an old house. Ideal for courtyards and steps.",
    condition: "Whole slabs, light surface wear",
    sourceArea: "Old City, near Charminar",
    recoveryCentre: "Fathullaguda C&D plant",
    unit: "sq ft",
    pricePerUnit: 35,
    available: 420,
    minOrder: 20,
  },
  {
    id: "tl-522",
    title: "Vitrified floor tiles, mixed lot",
    kind: "tiles",
    description: "Surplus and carefully lifted tiles, 600 × 600 mm, in beige and grey. Sold as a mixed lot.",
    condition: "Unused surplus and lightly used",
    sourceArea: "Madhapur office refit",
    recoveryCentre: "Kondapur recovery yard",
    unit: "sq ft",
    pricePerUnit: 22,
    available: 650,
    minOrder: 50,
  },
  {
    id: "pv-618",
    title: "Paver blocks from recycled concrete",
    kind: "pavers",
    description: "Interlocking zig-zag pavers made with recycled aggregate. For footpaths, parking and yards.",
    condition: "New, M30 grade",
    sourceArea: "Made from Hyderabad demolition concrete",
    recoveryCentre: "Jeedimetla C&D recycling plant",
    unit: "block",
    pricePerUnit: 14,
    available: 3000,
    minOrder: 100,
  },
  {
    id: "mt-733",
    title: "TMT steel rebar offcuts",
    kind: "metal",
    description: "8–16 mm bar offcuts, sorted by diameter. For small works, stirrups and fabrication.",
    condition: "Light surface rust, straightened",
    sourceArea: "High-rise sites, Kokapet",
    recoveryCentre: "Balanagar metal recovery unit",
    unit: "kg",
    pricePerUnit: 38,
    available: 4200,
    minOrder: 100,
  },
  {
    id: "wd-840",
    title: "Reclaimed teak doors and frames",
    kind: "wood",
    description: "Solid teak panel doors with frames, hardware removed. Can be resized or refinished.",
    condition: "Sound wood, needs sanding",
    sourceArea: "Banjara Hills bungalow demolition",
    recoveryCentre: "Kondapur recovery yard",
    unit: "door",
    pricePerUnit: 3500,
    available: 24,
    minOrder: 1,
  },
];

export type CartLine = { listingId: string; quantity: number };

/** Adds a quantity to the cart, keeping each line within what's available. */
export function addToCart(cart: CartLine[], listing: Listing, quantity: number): CartLine[] {
  const existing = cart.find((line) => line.listingId === listing.id);
  const total = Math.min((existing?.quantity ?? 0) + quantity, listing.available);
  if (existing) return cart.map((line) => (line === existing ? { ...line, quantity: total } : line));
  return [...cart, { listingId: listing.id, quantity: total }];
}

export function removeFromCart(cart: CartLine[], listingId: string): CartLine[] {
  return cart.filter((line) => line.listingId !== listingId);
}

export const findListing = (id: string) => listings.find((listing) => listing.id === id);

/** Cart total in rupees. */
export function cartTotal(cart: CartLine[]): number {
  return cart.reduce((sum, line) => sum + (findListing(line.listingId)?.pricePerUnit ?? 0) * line.quantity, 0);
}

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-IN");

export const formatRupees = (value: number) => rupees.format(value);
export const formatCount = (value: number) => count.format(value);
