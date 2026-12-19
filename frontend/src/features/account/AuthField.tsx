import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export const authLinkClasses = "font-semibold text-molten-300 hover:text-molten-400";

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  hint?: string;
  error?: string;
};

/** Labelled input with a leading icon, an optional control at the right and a validation message, in the molten style. */
export function AuthField({ label, icon, trailing, hint, error, "aria-describedby": extraDescribedBy, ...inputProps }: AuthFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [extraDescribedBy, hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-semibold text-ink-muted">
        {label}
      </label>
      <div
        className={`flex items-center gap-2 rounded-[10px] border bg-molten-950/80 px-3 text-molten-400 transition-shadow focus-within:border-molten-300 focus-within:shadow-glow ${
          error ? "border-danger/70" : "border-molten-400/40"
        }`}
      >
        {icon}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none"
          {...inputProps}
        />
        {trailing}
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-ink-muted/80">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
