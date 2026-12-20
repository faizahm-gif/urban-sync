import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "ghost" | "emissive";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-linear-to-r from-molten-700 via-molten-500 to-molten-400 text-molten-950 shadow-glow hover:shadow-glow-strong",
  ghost: "border border-molten-400/50 text-ink hover:bg-molten-900/60 hover:shadow-glow",
  // Obsidian pill with a glowing golden edge: for an upsell that sits next to the primary button.
  emissive:
    "border border-molten-300/70 bg-radial-[at_50%_120%] from-molten-700/60 via-molten-900/80 to-molten-950 text-molten-300 shadow-glow hover:border-molten-300 hover:shadow-glow-strong",
};

/** Shared button look, also used for links that should look like buttons. */
export function buttonClasses(variant: ButtonVariant = "primary"): string {
  return `inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClasses(variant)} ${className}`} {...props} />;
}
