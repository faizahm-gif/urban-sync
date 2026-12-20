import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { buttonClasses } from "../../components/Button";
import { wasteCategoryLabels, type WasteCategory } from "../classification/api";
import {
  centreFor,
  exampleRequests,
  statusLabels,
  validateRequest,
  type FormErrors,
  type RecyclingRequest,
  type RecyclingUnit,
} from "./recycling-requests";

const categories = Object.keys(wasteCategoryLabels) as WasteCategory[];
const units: RecyclingUnit[] = ["kg", "tonnes", "bags", "pieces"];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const formatDate = (iso: string) => dateFormat.format(new Date(`${iso.slice(0, 10)}T00:00:00`));

const emptyForm = () => ({
  title: "",
  category: "concreteRubble" as WasteCategory,
  quantity: "",
  unit: "bags" as RecyclingUnit,
  pickupArea: "",
  availableFrom: todayIso(),
  notes: "",
});

/** Recycling page: offer leftover construction material for recycling and see where it would go. */
export function RecyclingPage() {
  const [requests, setRequests] = useState<RecyclingRequest[]>(exampleRequests);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  // Free photo previews when the page closes.
  const requestsRef = useRef(requests);
  useEffect(() => {
    requestsRef.current = requests;
  }, [requests]);
  useEffect(
    () => () => requestsRef.current.forEach((request) => request.photoUrl && URL.revokeObjectURL(request.photoUrl)),
    [],
  );

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Waste &amp; recovery</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Recycle your leftovers</h1>
        <p className="mt-5 text-lg text-ink-muted">
          Have broken tiles, rubble, scrap metal or old wiring from building work? Upload them here. We suggest the recycling
          centre that takes that material and arrange a pickup, so it doesn't end up dumped by the road.
        </p>
        <p className="mt-4 inline-block rounded-lg border border-dashed border-molten-400/50 px-3 py-2 text-sm text-ink-muted">
          Demo: requests stay in this browser tab and nothing is sent. Centres and examples are sample data.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[24rem_1fr] lg:items-start">
        <RecyclingForm
          onSubmit={(request) => {
            setRequests((current) => [request, ...current]);
            setJustAdded(request.id);
          }}
        />

        <section aria-labelledby="requests-title">
          <h2 id="requests-title" className="font-display text-2xl font-bold text-ink">
            Recycling requests
          </h2>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                isNew={request.id === justAdded}
                onCancel={() => {
                  if (request.photoUrl) URL.revokeObjectURL(request.photoUrl);
                  setRequests((current) => current.filter((candidate) => candidate.id !== request.id));
                }}
              />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function RecyclingForm({ onSubmit }: { onSubmit: (request: RecyclingRequest) => void }) {
  const id = useId();
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const set = <K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose a photo (JPEG, PNG or WebP).");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("That photo is over 10 MB. Choose a smaller one.");
      return;
    }
    if (photo) URL.revokeObjectURL(photo.url);
    setPhotoError(null);
    setPhoto({ url: URL.createObjectURL(file), name: file.name });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateRequest(form, todayIso());
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const request: RecyclingRequest = {
      ...form,
      title: form.title.trim(),
      pickupArea: form.pickupArea.trim(),
      notes: form.notes.trim(),
      quantity: Number(form.quantity),
      photoUrl: photo?.url ?? null,
      id: `local-${Date.now()}`,
      status: "submitted",
      createdAt: new Date().toISOString(),
    };
    onSubmit(request);
    setConfirmation(`“${request.title}” added. Suggested centre: ${centreFor[request.category].name}.`);
    setForm(emptyForm());
    setPhoto(null); // The request now owns the preview URL.
  }

  const field = "mt-1.5 w-full rounded-xl border border-molten-400/40 bg-molten-950/70 px-3 py-2.5 text-ink placeholder:text-ink-muted/60 focus:border-molten-300 focus:outline-none";
  const errorText = (key: keyof FormErrors) =>
    errors[key] && (
      <p id={`${id}-${key}-error`} className="mt-1 text-sm text-danger">
        {errors[key]}
      </p>
    );
  const describedBy = (key: keyof FormErrors) => (errors[key] ? `${id}-${key}-error` : undefined);
  const centre = centreFor[form.category];

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-title`} className="surface-molten flex flex-col gap-4 p-6 lg:sticky lg:top-24">
      <h2 id={`${id}-title`} className="font-display text-xl font-bold text-ink">
        Upload an item
      </h2>

      <div>
        <span className="text-sm font-medium text-ink">Photo (optional)</span>
        {photo ? (
          <div className="mt-1.5 flex items-center gap-3">
            <img src={photo.url} alt="Preview of the item to recycle" className="size-20 rounded-xl object-cover" />
            <div className="min-w-0 text-sm">
              <p className="truncate text-ink">{photo.name}</p>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(photo.url);
                  setPhoto(null);
                }}
                className="text-molten-300 underline hover:text-molten-400"
              >
                Remove photo
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor={`${id}-photo`}
            className="mt-1.5 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-molten-400/50 px-4 py-6 text-center text-sm text-ink-muted hover:border-molten-300 hover:text-ink focus-within:outline-2 focus-within:outline-molten-300"
          >
            <span aria-hidden="true" className="text-2xl text-molten-300">
              ⇪
            </span>
            Choose a photo of the item
            <input id={`${id}-photo`} type="file" accept="image/*" onChange={choosePhoto} className="sr-only" />
          </label>
        )}
        {photoError && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {photoError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-item`} className="text-sm font-medium text-ink">
          What is it?
        </label>
        <input
          id={`${id}-item`}
          value={form.title}
          onChange={(event) => set("title", event.target.value)}
          placeholder="Old window frames"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={describedBy("title")}
          className={field}
        />
        {errorText("title")}
      </div>

      <div>
        <label htmlFor={`${id}-category`} className="text-sm font-medium text-ink">
          Material
        </label>
        <select id={`${id}-category`} value={form.category} onChange={(event) => set("category", event.target.value as WasteCategory)} className={field}>
          {categories.map((category) => (
            <option key={category} value={category}>
              {wasteCategoryLabels[category]}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-ink-muted">
          Goes to {centre.name}: {centre.accepts.toLowerCase()}.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_8rem] gap-3">
        <div>
          <label htmlFor={`${id}-quantity`} className="text-sm font-medium text-ink">
            Amount
          </label>
          <input
            id={`${id}-quantity`}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={form.quantity}
            onChange={(event) => set("quantity", event.target.value)}
            aria-invalid={Boolean(errors.quantity)}
            aria-describedby={describedBy("quantity")}
            className={field}
          />
        </div>
        <div>
          <label htmlFor={`${id}-unit`} className="text-sm font-medium text-ink">
            Unit
          </label>
          <select id={`${id}-unit`} value={form.unit} onChange={(event) => set("unit", event.target.value as RecyclingUnit)} className={field}>
            {units.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </div>
      </div>
      {errorText("quantity")}

      <div>
        <label htmlFor={`${id}-area`} className="text-sm font-medium text-ink">
          Pickup area
        </label>
        <input
          id={`${id}-area`}
          value={form.pickupArea}
          onChange={(event) => set("pickupArea", event.target.value)}
          placeholder="Ameerpet"
          aria-invalid={Boolean(errors.pickupArea)}
          aria-describedby={describedBy("pickupArea")}
          className={field}
        />
        {errorText("pickupArea")}
      </div>

      <div>
        <label htmlFor={`${id}-date`} className="text-sm font-medium text-ink">
          Ready for pickup from
        </label>
        <input
          id={`${id}-date`}
          type="date"
          min={todayIso()}
          value={form.availableFrom}
          onChange={(event) => set("availableFrom", event.target.value)}
          aria-invalid={Boolean(errors.availableFrom)}
          aria-describedby={describedBy("availableFrom")}
          className={`${field} [color-scheme:dark]`}
        />
        {errorText("availableFrom")}
      </div>

      <div>
        <label htmlFor={`${id}-notes`} className="text-sm font-medium text-ink">
          Notes for the pickup team (optional)
        </label>
        <textarea
          id={`${id}-notes`}
          rows={2}
          value={form.notes}
          onChange={(event) => set("notes", event.target.value)}
          placeholder="Bagged, near the gate"
          className={field}
        />
      </div>

      <button type="submit" className={buttonClasses("primary")}>
        Submit for recycling
      </button>
      {confirmation && (
        <p role="status" className="rounded-lg bg-molten-900/70 px-3 py-2 text-sm text-ink">
          {confirmation}
        </p>
      )}
    </form>
  );
}

const statusClasses = {
  submitted: "border-molten-400/50 text-ink-muted",
  pickupScheduled: "border-molten-400 text-molten-400",
  recycled: "border-molten-300 bg-molten-300/15 text-molten-300",
} as const;

const statusIcon = { submitted: "○", pickupScheduled: "◐", recycled: "●" } as const;

function RequestCard({ request, isNew, onCancel }: { request: RecyclingRequest; isNew: boolean; onCancel: () => void }) {
  const centre = centreFor[request.category];
  const titleId = `request-${request.id}`;
  return (
    <li aria-labelledby={titleId} className={`surface-molten flex flex-col overflow-hidden ${isNew ? "ring-2 ring-molten-300/70" : ""}`}>
      <div className="relative h-32 border-b border-molten-400/20 bg-molten-950">
        {request.photoUrl ? (
          <img src={request.photoUrl} alt={`Photo of ${request.title}`} className="h-full w-full object-cover" />
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-ink-muted">No photo</p>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-molten-950/85 px-3 py-1 text-xs font-medium text-molten-300">
          {wasteCategoryLabels[request.category]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 id={titleId} className="font-display text-lg leading-snug font-bold text-ink">
            {request.title}
          </h3>
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${statusClasses[request.status]}`}>
            <span aria-hidden="true">{statusIcon[request.status]}</span>
            {statusLabels[request.status]}
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-ink-muted">Amount</dt>
          <dd className="text-ink">
            {request.quantity} {request.unit}
          </dd>
          <dt className="text-ink-muted">Pickup</dt>
          <dd className="text-ink">
            {request.pickupArea}, from {formatDate(request.availableFrom)}
          </dd>
          <dt className="text-ink-muted">Goes to</dt>
          <dd className="text-ink">{centre.name}</dd>
        </dl>
        {request.notes && <p className="mt-3 text-sm text-ink-muted">“{request.notes}”</p>}
        {request.status === "submitted" && (
          <button type="button" onClick={onCancel} className="mt-auto self-start pt-4 text-sm text-molten-300 underline hover:text-molten-400">
            Cancel request
          </button>
        )}
      </div>
    </li>
  );
}
