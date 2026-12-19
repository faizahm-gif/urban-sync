import { useId, useState, type ChangeEvent } from "react";
import { MAX_PHOTOS, photoProblem, type ReportPhoto } from "./waste-report";

type PhotoFieldProps = {
  photos: ReportPhoto[];
  onChange: (photos: ReportPhoto[]) => void;
};

/** Optional JPG or PNG photos with previews. Each preview is a local object URL; photos upload after the report saves. */
export function PhotoField({ photos, onChange }: PhotoFieldProps) {
  const inputId = useId();
  const [problems, setProblems] = useState<string[]>([]);

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // Lets the same file be chosen again after removing it.
    const nextProblems: string[] = [];
    const added: ReportPhoto[] = [];
    for (const file of files) {
      const problem = photoProblem(file);
      if (problem) nextProblems.push(problem);
      else if (photos.length + added.length >= MAX_PHOTOS) nextProblems.push(`Only ${MAX_PHOTOS} photos can be attached.`);
      else added.push({ name: file.name, url: URL.createObjectURL(file), file });
    }
    setProblems([...new Set(nextProblems)]);
    if (added.length > 0) onChange([...photos, ...added]);
  }

  function remove(photo: ReportPhoto) {
    URL.revokeObjectURL(photo.url);
    onChange(photos.filter((candidate) => candidate !== photo));
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-ink-muted">
        Photographs <span className="text-ink-muted/70">(optional, JPG or PNG, up to {MAX_PHOTOS})</span>
      </label>
      <input
        id={inputId}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        multiple
        onChange={handleFiles}
        disabled={photos.length >= MAX_PHOTOS}
        className="text-sm text-ink-muted file:mr-3 file:rounded-full file:border file:border-molten-400/50 file:bg-molten-900/60 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink hover:file:shadow-glow disabled:opacity-60"
      />
      {problems.map((problem) => (
        <p key={problem} role="alert" className="text-sm text-danger">
          {problem}
        </p>
      ))}
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((photo) => (
            <li key={photo.url} className="relative overflow-hidden rounded-xl border border-molten-400/40">
              <img src={photo.url} alt={`Preview of ${photo.name}`} className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(photo)}
                aria-label={`Remove ${photo.name}`}
                className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-molten-950/85 text-molten-300 hover:shadow-glow"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
