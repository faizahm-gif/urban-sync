import { useQuery } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";
import { Button } from "../../components/Button";
import { reverseGeocode } from "../map/places";
import { LocationField } from "./LocationField";
import { PhotoField } from "./PhotoField";
import { useWasteReports, type SavedWasteReport } from "./WasteReportsContext";
import {
  validateWasteReport,
  wasteReportCategories,
  type ReportLocation,
  type ReportPhoto,
  type WasteReportCategory,
  type WasteReportErrors,
} from "./waste-report";


const fieldClasses =
  "rounded-xl border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-ink placeholder:text-ink-muted/50 focus:border-molten-300 focus:shadow-glow focus:outline-none";

type WasteReportFormProps = {
  onSubmitted: (saved: SavedWasteReport) => void;
  onCancel: () => void;
};

/** The reporting form: category, description, location and optional photos. */
export function WasteReportForm({ onSubmitted, onCancel }: WasteReportFormProps) {
  const { addReport } = useWasteReports();
  const categoryId = useId();
  const descriptionId = useId();
  const [category, setCategory] = useState<WasteReportCategory | "">("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<ReportLocation | null>(null);
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);
  const [errors, setErrors] = useState<WasteReportErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const addressQuery = useQuery({
    queryKey: ["reverse-geocode", location?.coordinates.map((value) => value.toFixed(5))],
    queryFn: ({ signal }) => reverseGeocode(location!.coordinates, signal),
    enabled: Boolean(location),
    staleTime: Infinity,
    retry: 1,
  });
  const address = !location ? null : addressQuery.isPending ? undefined : (addressQuery.data ?? null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = validateWasteReport({ category, description, location });
    setErrors(nextErrors);
    if (!category || !location || Object.keys(nextErrors).length > 0) return;

    // Blocks a second click while the server saves the report.
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const saved = await addReport({ category, description: description.trim(), location, address: address ?? null, photos });
      for (const photo of photos) URL.revokeObjectURL(photo.url);
      onSubmitted(saved);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "The report couldn't be saved. Try again.");
      setIsSubmitting(false);
    }
  }

  function cancel() {
    for (const photo of photos) URL.revokeObjectURL(photo.url);
    onCancel();
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="report-form-title" className="surface-molten flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <h2 id="report-form-title" tabIndex={-1} className="text-molten text-2xl font-bold">
          New waste report
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Fields marked required must be filled in before you submit.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={categoryId} className="text-sm font-medium text-ink-muted">
          Waste category <span className="text-molten-300">(required)</span>
        </label>
        <select
          id={categoryId}
          value={category}
          onChange={(event) => setCategory(event.target.value as WasteReportCategory | "")}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? `${categoryId}-error` : undefined}
          className={fieldClasses}
        >
          <option value="">Choose a category</option>
          {wasteReportCategories.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p id={`${categoryId}-error`} role="alert" className="text-sm text-danger">
            {errors.category}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={descriptionId} className="text-sm font-medium text-ink-muted">
          Description <span className="text-molten-300">(required)</span>
        </label>
        <textarea
          id={descriptionId}
          rows={4}
          maxLength={1000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is dumped, roughly how much, and is it blocking the road or footpath?"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${descriptionId}-error` : undefined}
          className={`${fieldClasses} resize-y`}
        />
        {errors.description && (
          <p id={`${descriptionId}-error`} role="alert" className="text-sm text-danger">
            {errors.description}
          </p>
        )}
      </div>

      <LocationField
        value={location}
        onChange={setLocation}
        address={address}
        addressError={addressQuery.isError ? "The address couldn't be looked up; the coordinates are enough." : null}
        error={errors.location}
      />

      <PhotoField photos={photos} onChange={setPhotos} />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting…" : "Submit report"}
        </Button>
        <Button variant="ghost" onClick={cancel} disabled={isSubmitting}>
          Cancel
        </Button>
      </div>
      {submitError && (
        <p role="alert" className="text-sm text-danger">
          {submitError}
        </p>
      )}
    </form>
  );
}
