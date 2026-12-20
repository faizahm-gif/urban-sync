type Bar = { label: string; value: number };

/**
 * A single-series horizontal bar chart. Each row is a list item with its label and value as text,
 * so screen readers and keyboard users get the numbers without the bars.
 */
export function BarList({ bars, unit, summary }: { bars: Bar[]; unit: string; summary: string }) {
  const max = Math.max(...bars.map((bar) => bar.value), 1);

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="sr-only">{summary}</figcaption>
      <ul className="flex flex-col gap-2.5">
        {bars.map((bar) => (
          <li key={bar.label} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-sm" title={`${bar.label}: ${bar.value} ${unit}`}>
            <span className="truncate text-ink-muted">{bar.label}</span>
            <span aria-hidden="true" className="h-3 overflow-hidden rounded-r bg-molten-900/50">
              <span
                className="block h-full rounded-r bg-linear-to-r from-molten-700 to-molten-400"
                style={{ width: `${(bar.value / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold text-ink tabular-nums">
              {bar.value}
              <span className="sr-only"> {unit}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
