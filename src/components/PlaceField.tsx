import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type KeyboardEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { suggestPlaces } from "@/lib/places.functions";
import type { PlaceSuggestion } from "@/lib/places";

const MIN_CHARS = 2;

/**
 * Birth location search. Typing only searches; a place counts as chosen once the
 * visitor picks it from the list, and editing the text afterwards clears the choice.
 */
export function PlaceField({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: PlaceSuggestion | null;
  onChange: (place: PlaceSuggestion | null) => void;
  error: string | undefined;
}) {
  const suggest = useServerFn(suggestPlaces);
  const [text, setText] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const typed = text.trim();
  const searching = value === null && typed.length >= MIN_CHARS;
  const query = useQuery({
    queryKey: ["place-suggestions", debounced],
    queryFn: () => suggest({ data: { query: debounced } }),
    enabled: searching && debounced.length >= MIN_CHARS,
    staleTime: 5 * 60_000,
    retry: false,
  });

  // Results for an earlier spelling are never shown against the current text.
  const settled = searching && debounced === typed && !query.isFetching;
  const result = settled ? query.data : undefined;
  const suggestions = result?.ok ? result.suggestions : [];
  const failed = settled && (query.isError || result?.ok === false);
  const waiting = searching && !settled;
  const showList = open && searching;

  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;

  function choose(place: PlaceSuggestion) {
    onChange(place);
    setText(place.label);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!showList || suggestions.length === 0) {
      if (e.key === "ArrowDown") setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      const place = suggestions[active];
      if (place) {
        e.preventDefault();
        choose(place);
      }
    }
  }

  return (
    <div>
      <Label htmlFor={id}>Birth location</Label>
      <div className="relative mt-2">
        <Input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && suggestions[active] ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Start typing a city or town"
          maxLength={120}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
            if (value !== null) onChange(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        {showList ? (
          <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-md border border-input bg-card">
            <ul id={listId} role="listbox" aria-label="Matching locations">
              {suggestions.map((place, i) => (
                <li
                  key={place.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  // Keeps focus in the field so the list is still there for the click.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(place)}
                  className={`cursor-pointer border-b border-border px-3 py-2.5 last:border-b-0 ${
                    i === active ? "bg-gold-soft" : ""
                  }`}
                >
                  <span className="block leading-snug">{place.name}</span>
                  {place.detail ? (
                    <span className="block text-sm leading-snug text-muted-foreground">
                      {place.detail}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
            {suggestions.length === 0 ? (
              <p role="status" className="px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">
                {waiting
                  ? "Searching…"
                  : failed
                    ? "The place lookup is not responding right now. Please try again in a moment."
                    : "No matching location found. Check the spelling, or try the nearest larger town."}
              </p>
            ) : null}
          </div>
        ) : (
          <ul id={listId} role="listbox" aria-label="Matching locations" hidden />
        )}
      </div>
      <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
        {value
          ? "Location selected. Its coordinates and time zone will be used for the chart."
          : "Type the city or town, then choose it from the list."}
      </p>
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
