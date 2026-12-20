import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { interpretPrompt } from "./interpret-prompt";
import { fetchPlaceSuggestions, type PlaceSuggestion } from "./place-suggestions";

const EXAMPLES = ["Hospitals and parks near Ameerpet", "Construction sites in Kukatpally", "Metro stations near Hitech City"];
const SUGGEST_AFTER_CHARACTERS = 3;
const SUGGEST_DELAY_MS = 250;

type PromptBarProps = {
  initialValue: string;
  reply: string | null;
  isBusy: boolean;
  onSubmit: (prompt: string) => void;
  /** A place picked from the suggestions: the completed request and where the place is. */
  onPickPlace: (prompt: string, place: PlaceSuggestion) => void;
  onDismissReply: () => void;
};

/** The part of a request to suggest places for: "parks near Ameer" → "Ameer". */
function placePart(text: string): string {
  return interpretPrompt(text).place ?? "";
}

/** Replaces the place part of a request with the picked name, keeping the rest ("parks near Ameerpet"). */
function completeRequest(text: string, typedPlace: string, pickedName: string): string {
  const index = text.lastIndexOf(typedPlace);
  return typedPlace && index >= 0 ? `${text.slice(0, index)}${pickedName}${text.slice(index + typedPlace.length)}` : pickedName;
}

/**
 * Floating request bar over the map. While typing it suggests Hyderabad place names in a dropdown
 * (an ARIA combobox: arrow keys move, Enter picks, Escape closes). The assistant's reply sits below.
 */
export function PromptBar({ initialValue, reply, isBusy, onSubmit, onPickPlace, onDismissReply }: PromptBarProps) {
  const [value, setValue] = useState(initialValue);
  const [isListOpen, setIsListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debouncedPlace, setDebouncedPlace] = useState("");
  const inputId = useId();
  const listId = useId();

  const typedPlace = placePart(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedPlace(typedPlace), SUGGEST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typedPlace]);

  const wantsSuggestions = isListOpen && debouncedPlace.length >= SUGGEST_AFTER_CHARACTERS;
  const suggestionsQuery = useQuery({
    queryKey: ["place-suggestions", debouncedPlace],
    queryFn: ({ signal }) => fetchPlaceSuggestions(debouncedPlace, signal),
    enabled: wantsSuggestions,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const suggestions = wantsSuggestions ? (suggestionsQuery.data ?? []) : [];
  const showList = wantsSuggestions && (suggestions.length > 0 || suggestionsQuery.isError || !suggestionsQuery.isFetching);

  function close() {
    setIsListOpen(false);
    setActiveIndex(-1);
  }

  function pick(suggestion: PlaceSuggestion) {
    const completed = completeRequest(value, typedPlace, suggestion.title);
    setValue(completed);
    close();
    onPickPlace(completed, suggestion);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (showList && activeIndex >= 0 && suggestions[activeIndex]) {
      pick(suggestions[activeIndex]);
      return;
    }
    close();
    if (value.trim()) onSubmit(value.trim());
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setIsListOpen(true);
    if (suggestions.length === 0) return;
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActiveIndex((current) => (current + step + suggestions.length) % suggestions.length);
  }

  function runExample(example: string) {
    setValue(example);
    onSubmit(example);
  }

  const activeOptionId = showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

  return (
    <div className="pointer-events-auto relative flex w-full max-w-2xl flex-col gap-2">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="flex items-center gap-2 rounded-full border border-molten-400/60 bg-molten-950/90 p-1.5 pl-5 shadow-glow-strong backdrop-blur-md focus-within:border-molten-300"
      >
        <label htmlFor={inputId} className="sr-only">
          Ask the map
        </label>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-molten-300" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
          <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
        </svg>
        <input
          id={inputId}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeOptionId}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setIsListOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          onBlur={close}
          placeholder="Ask for places, e.g. schools and parks near Ameerpet"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isBusy}
          className="shrink-0 rounded-full bg-linear-to-r from-molten-700 via-molten-500 to-molten-400 px-4 py-2 text-sm font-semibold text-molten-950 transition hover:shadow-glow disabled:opacity-60"
        >
          {isBusy ? "Searching…" : "Show on map"}
        </button>
      </form>

      <ul
        id={listId}
        role="listbox"
        aria-label="Matching places in Hyderabad"
        hidden={!showList}
        className="absolute inset-x-3 top-full z-30 mt-1 overflow-hidden rounded-2xl border border-molten-400/40 bg-molten-950/95 py-1 shadow-glow backdrop-blur-md"
      >
        {suggestionsQuery.isError ? (
          <li className="px-4 py-2 text-sm text-ink-muted">Place suggestions aren't available right now. Press Enter to search.</li>
        ) : suggestions.length === 0 ? (
          <li className="px-4 py-2 text-sm text-ink-muted">No matching places in Hyderabad. Check the spelling, or press Enter to search.</li>
        ) : (
          suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // Pick on mouse down so the input's blur doesn't close the list first.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(suggestion);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`cursor-pointer px-4 py-2 ${index === activeIndex ? "bg-molten-900" : ""}`}
            >
              <span className="block text-sm font-medium text-ink">{suggestion.title}</span>
              {suggestion.context && <span className="block text-xs text-ink-muted">{suggestion.context}</span>}
            </li>
          ))
        )}
      </ul>

      {!showList &&
        (reply ? (
          <div className="flex items-start gap-3 rounded-2xl border border-molten-400/30 bg-molten-950/90 px-4 py-3 backdrop-blur-md">
            <p role="status" className="flex-1 text-sm text-ink">
              {reply}
            </p>
            <button type="button" onClick={onDismissReply} aria-label="Dismiss reply" className="text-ink-muted hover:text-molten-300">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        ) : (
          <ul aria-label="Example requests" className="hidden flex-wrap justify-center gap-2 sm:flex">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => runExample(example)}
                  className="rounded-full border border-molten-400/30 bg-molten-950/80 px-3 py-1.5 text-xs text-ink-muted backdrop-blur-md hover:border-molten-300 hover:text-molten-300"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
