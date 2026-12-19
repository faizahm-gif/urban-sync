import { useMutation } from "@tanstack/react-query";
import { useEffect, useId, useState, type ChangeEvent } from "react";
import { buttonClasses } from "../../components/Button";
import { classifyPhoto, wasteCategoryLabels, type ClassificationPreview, type Detection, type WasteCategory } from "./api";
import { resizePhoto, type ResizedPhoto } from "../../lib/resize-photo";

const percent = (confidence: number) => `${Math.round(confidence * 100)}%`;

const detectableClasses = ["Brick", "Concrete", "Plastic bottle", "Reinforcement (metal)", "Timber (wood)"];

type Photo = ResizedPhoto & { url: string; name: string };

/** Vision model page: upload a photo, run the C&D waste detector on it and show what it found. Nothing is stored. */
export function VisionModelPage() {
  const inputId = useId();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const classify = useMutation({ mutationFn: classifyPhoto });

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again still fires a change
    if (!file) return;
    classify.reset();
    setReadError(null);
    try {
      const resized = await resizePhoto(file);
      setPhoto({ ...resized, url: URL.createObjectURL(resized.blob), name: file.name });
      classify.mutate(resized.blob);
    } catch {
      setPhoto(null);
      setReadError("This file couldn't be read as a photo. Try a JPEG or PNG.");
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Waste &amp; recovery</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Vision model</h1>
        <p className="mt-5 text-lg text-ink-muted">
          Upload a photo of construction and demolition waste. The detector marks each piece it recognises and suggests one
          waste category for the photo. It is a suggestion: on a real report a person confirms or changes it.
        </p>
        <p className="mt-3 text-sm text-ink-muted">
          It recognises {detectableClasses.join(", ")}. It cannot detect e-waste.
        </p>
      </header>

      <section aria-labelledby="vision-upload" className="surface-molten flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 id="vision-upload" className="text-lg font-semibold text-molten-300">
            Classify a photo
          </h2>
          <p className="mt-1 text-sm text-ink-muted">JPEG, PNG, WebP or any photo your browser can open. It is resized before upload.</p>
        </div>
        <label htmlFor={inputId} className={`${buttonClasses()} cursor-pointer focus-within:outline-2 focus-within:outline-molten-300`}>
          <span aria-hidden="true">⇪</span>
          {photo ? "Upload another photo" : "Upload a photo"}
          <input id={inputId} type="file" accept="image/*" onChange={handleFile} className="sr-only" disabled={classify.isPending} />
        </label>
      </section>

      {readError && (
        <p role="alert" className="surface-molten px-5 py-3 text-danger">
          {readError}
        </p>
      )}

      {!photo && !readError && (
        <p className="rounded-2xl border border-dashed border-molten-400/40 px-6 py-16 text-center text-ink-muted">
          No photo yet. Upload one to see what the model finds.
        </p>
      )}

      {photo && (
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <figure className="surface-molten overflow-hidden p-3">
            <div className="relative">
              <img src={photo.url} alt={`Uploaded photo: ${photo.name}`} className="block h-auto w-full rounded-xl" />
              {classify.data && <DetectionBoxes photo={photo} detections={classify.data.detections} />}
            </div>
            <figcaption className="mt-2 truncate text-xs text-ink-muted">{photo.name}</figcaption>
          </figure>

          <div className="flex flex-col gap-4">
            {classify.isPending && (
              <p role="status" className="surface-molten px-5 py-4 text-ink-muted">
                Classifying the photo… the first one can take a few seconds while the model loads.
              </p>
            )}
            {classify.isError && (
              <p role="alert" className="surface-molten px-5 py-4 text-danger">
                {classify.error.message}
              </p>
            )}
            {classify.data && <ClassificationResult result={classify.data} />}
          </div>
        </div>
      )}
    </div>
  );
}

function DetectionBoxes({ photo, detections }: { photo: Photo; detections: Detection[] }) {
  return (
    <svg
      viewBox={`0 0 ${photo.width} ${photo.height}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {detections.map((detection, index) => {
        const [x1, y1, x2, y2] = detection.box;
        const fontSize = Math.max(14, photo.width / 40);
        return (
          <g key={index}>
            <rect
              x={x1}
              y={y1}
              width={x2 - x1}
              height={y2 - y1}
              fill="none"
              strokeWidth={Math.max(2, photo.width / 300)}
              className="stroke-molten-300"
            />
            <rect x={x1} y={y1} width={fontSize * 1.8} height={fontSize * 1.4} className="fill-molten-950/80" />
            <text x={x1 + fontSize * 0.4} y={y1 + fontSize * 1.05} fontSize={fontSize} fontWeight={700} className="fill-molten-300">
              {index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

type ClassSummary = { category: WasteCategory; label: string; count: number; topConfidence: number };

function summariseClasses(detections: Detection[]): ClassSummary[] {
  const byLabel = new Map<string, ClassSummary>();
  for (const detection of detections) {
    const entry = byLabel.get(detection.label) ?? { category: detection.category, label: detection.label, count: 0, topConfidence: 0 };
    entry.count += 1;
    entry.topConfidence = Math.max(entry.topConfidence, detection.confidence);
    byLabel.set(detection.label, entry);
  }
  return [...byLabel.values()].sort((a, b) => b.topConfidence - a.topConfidence);
}

function ClassificationResult({ result }: { result: ClassificationPreview }) {
  const classes = summariseClasses(result.detections);

  return (
    <>
      <section aria-labelledby="vision-suggestion" className="surface-molten p-6">
        <h2 id="vision-suggestion" className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Suggested category
        </h2>
        <p className="mt-2 text-3xl font-bold text-molten-300">{wasteCategoryLabels[result.category]}</p>
        <p className="mt-1 text-ink">
          Confidence <strong>{percent(result.confidence)}</strong>
        </p>
        <p
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            result.needsReview ? "border-molten-600/60 bg-molten-700/30 text-molten-300" : "border-molten-300/40 bg-molten-950/60 text-ink"
          }`}
        >
          <span aria-hidden="true">{result.needsReview ? "◐" : "✓"}</span>
          {result.needsReview ? "Low confidence: would go to manual review" : "Confident enough to skip manual review"}
        </p>
        <p className="mt-4 text-xs text-ink-muted">Model {result.modelVersion} · estimated, not verified by a person</p>
      </section>

      <section aria-labelledby="vision-classes" className="surface-molten p-6">
        <h2 id="vision-classes" className="text-lg font-semibold text-molten-300">
          Detected classes
        </h2>
        {classes.length === 0 ? (
          <p className="mt-3 text-ink-muted">Nothing recognised with at least 25% confidence.</p>
        ) : (
          <>
            <ul className="mt-3 flex flex-col gap-2">
              {classes.map((entry) => (
                <li key={entry.label} className="flex items-baseline justify-between gap-3 border-b border-molten-400/20 pb-2">
                  <span>
                    <span className="font-semibold text-ink">{entry.label}</span>{" "}
                    <span className="text-sm text-ink-muted">({wasteCategoryLabels[entry.category]})</span>
                  </span>
                  <span className="text-sm whitespace-nowrap text-ink-muted">
                    {entry.count} found · up to {percent(entry.topConfidence)}
                  </span>
                </li>
              ))}
            </ul>
            <h3 className="mt-5 text-xs font-semibold tracking-wider text-ink-muted uppercase">Each detection</h3>
            <ol className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {result.detections.map((detection, index) => (
                <li key={index} className="text-ink">
                  <span className="font-semibold text-molten-300">{index + 1}.</span> {detection.label} {percent(detection.confidence)}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  );
}
