import { useState } from "react";
import { buttonClasses } from "../../components/Button";
import { MaterialArt } from "./MaterialArt";
import {
  addToCart,
  cartTotal,
  findListing,
  formatCount,
  formatRupees,
  listings,
  materialKindLabels,
  removeFromCart,
  type CartLine,
  type Listing,
  type MaterialKind,
} from "./recovered-materials";

const kinds = [...new Set(listings.map((listing) => listing.kind))];

/** Recovery page: construction material recovered from demolition, sorted at recovery centres and offered for reuse. */
export function RecoveryPage() {
  const [filter, setFilter] = useState<MaterialKind | "all">("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [requested, setRequested] = useState(false);

  const shown = filter === "all" ? listings : listings.filter((listing) => listing.kind === filter);

  function add(listing: Listing, quantity: number) {
    setCart((current) => addToCart(current, listing, quantity));
    setRequested(false);
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Waste &amp; recovery</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Recovered materials</h1>
        <p className="mt-5 text-lg text-ink-muted">
          Bricks, stone, aggregate, steel and timber recovered from demolition sites across Hyderabad. Each lot is sorted and
          checked at a recovery centre, then offered for reuse instead of being dumped.
        </p>
        <p className="mt-4 inline-block rounded-lg border border-dashed border-molten-400/50 px-3 py-2 text-sm text-ink-muted">
          Demo listings: sample data, not real stock or prices.
        </p>
      </header>

      <div role="group" aria-label="Filter by material" className="flex flex-wrap gap-2">
        {(["all", ...kinds] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={filter === kind}
            onClick={() => setFilter(kind)}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${
              filter === kind
                ? "border-molten-300 bg-molten-900 text-molten-300"
                : "border-molten-400/30 text-ink-muted hover:border-molten-300 hover:text-ink"
            }`}
          >
            {kind === "all" ? "All materials" : materialKindLabels[kind]}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
        <ul aria-label="Recovered material for sale" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((listing) => (
            <ListingCard key={listing.id} listing={listing} inCart={cart.find((line) => line.listingId === listing.id)?.quantity ?? 0} onAdd={add} />
          ))}
        </ul>

        <Cart
          cart={cart}
          requested={requested}
          onRemove={(listingId) => setCart((current) => removeFromCart(current, listingId))}
          onRequest={() => setRequested(true)}
        />
      </div>
    </div>
  );
}

function ListingCard({ listing, inCart, onAdd }: { listing: Listing; inCart: number; onAdd: (listing: Listing, quantity: number) => void }) {
  const [quantity, setQuantity] = useState(listing.minOrder);
  const left = listing.available - inCart;
  const soldOut = left < listing.minOrder;
  const step = (direction: 1 | -1) =>
    setQuantity((current) => Math.min(Math.max(current + direction * listing.minOrder, listing.minOrder), Math.max(left, listing.minOrder)));
  const titleId = `listing-${listing.id}`;

  return (
    <li aria-labelledby={titleId} className="surface-molten flex flex-col overflow-hidden">
      <div className="relative h-36 border-b border-molten-400/20">
        <MaterialArt kind={listing.kind} />
        <span className="absolute top-3 left-3 rounded-full bg-molten-950/85 px-3 py-1 text-xs font-medium text-molten-300">
          {materialKindLabels[listing.kind]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 id={titleId} className="font-display text-lg leading-snug font-bold text-ink">
          {listing.title}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{listing.description}</p>

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-ink-muted">Condition</dt>
          <dd className="text-ink">{listing.condition}</dd>
          <dt className="text-ink-muted">From</dt>
          <dd className="text-ink">{listing.sourceArea}</dd>
          <dt className="text-ink-muted">Collect at</dt>
          <dd className="text-ink">{listing.recoveryCentre}</dd>
          <dt className="text-ink-muted">Available</dt>
          <dd className="text-ink">
            {formatCount(left)} {listing.unit === "sq ft" || listing.unit === "kg" ? listing.unit : `${listing.unit}s`}
          </dd>
        </dl>

        <p className="mt-4 font-display text-2xl font-bold text-molten-300">
          {formatRupees(listing.pricePerUnit)} <span className="text-sm font-normal text-ink-muted">per {listing.unit}</span>
        </p>

        <div className="mt-auto flex items-center gap-3 pt-5">
          <div className="flex items-center rounded-full border border-molten-400/40">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={soldOut || quantity <= listing.minOrder}
              aria-label={`Fewer ${listing.title}`}
              className="size-9 rounded-full text-lg text-ink hover:text-molten-300 disabled:opacity-40"
            >
              −
            </button>
            <output aria-label={`Quantity of ${listing.title}`} className="min-w-14 text-center text-sm tabular-nums text-ink">
              {formatCount(soldOut ? 0 : quantity)}
            </output>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={soldOut || quantity + listing.minOrder > left}
              aria-label={`More ${listing.title}`}
              className="size-9 rounded-full text-lg text-ink hover:text-molten-300 disabled:opacity-40"
            >
              +
            </button>
          </div>
          <button
            type="button"
            disabled={soldOut}
            onClick={() => {
              onAdd(listing, quantity);
              setQuantity(listing.minOrder);
            }}
            className={`${buttonClasses("primary")} flex-1 px-3`}
          >
            {soldOut ? "All in cart" : "Add to cart"}
          </button>
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          Minimum order {formatCount(listing.minOrder)} {listing.unit === "sq ft" || listing.unit === "kg" ? listing.unit : `${listing.unit}${listing.minOrder === 1 ? "" : "s"}`}
          {inCart > 0 && `, ${formatCount(inCart)} in your cart`}
        </p>
      </div>
    </li>
  );
}

function Cart({
  cart,
  requested,
  onRemove,
  onRequest,
}: {
  cart: CartLine[];
  requested: boolean;
  onRemove: (listingId: string) => void;
  onRequest: () => void;
}) {
  return (
    <aside aria-labelledby="cart-title" className="surface-molten p-5 lg:sticky lg:top-24">
      <h2 id="cart-title" className="font-display text-xl font-bold text-ink">
        Your cart
      </h2>

      {cart.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">Nothing here yet. Choose a quantity on a listing and add it.</p>
      ) : (
        <>
          <ul className="mt-4 flex flex-col divide-y divide-molten-400/20">
            {cart.map((line) => {
              const listing = findListing(line.listingId);
              if (!listing) return null;
              return (
                <li key={line.listingId} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{listing.title}</p>
                    <p className="text-xs text-ink-muted">
                      {formatCount(line.quantity)} × {formatRupees(listing.pricePerUnit)} per {listing.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm tabular-nums text-ink">{formatRupees(line.quantity * listing.pricePerUnit)}</p>
                    <button
                      type="button"
                      onClick={() => onRemove(line.listingId)}
                      aria-label={`Remove ${listing.title}`}
                      className="text-xs text-molten-300 underline hover:text-molten-400"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex items-baseline justify-between border-t border-molten-400/30 pt-4">
            <span className="text-sm text-ink-muted">Estimated total</span>
            <span className="font-display text-2xl font-bold text-molten-300 tabular-nums">{formatRupees(cartTotal(cart))}</span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">Before transport and GST. Collected from each recovery centre.</p>
          <button type="button" onClick={onRequest} className={`${buttonClasses("primary")} mt-4 w-full`}>
            Request purchase
          </button>
          {requested && (
            <p role="status" className="mt-3 rounded-lg bg-molten-900/70 px-3 py-2 text-sm text-ink">
              Request noted for this demo. Purchases aren't connected yet, so nothing was sent.
            </p>
          )}
        </>
      )}
    </aside>
  );
}
