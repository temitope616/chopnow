"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Clock, Search, Store, TrendingUp, UtensilsCrossed, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { popularSearches, suggest } from "./actions";

const RECENT_KEY = "chopnow-recent-searches";

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(term: string) {
  const t = term.trim();
  if (t.length < 2) return;
  const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

type Option =
  { kind: "recent" | "popular" | "meal"; label: string } | { kind: "restaurant"; label: string; slug: string };

const icons = { recent: Clock, popular: TrendingUp, meal: UtensilsCrossed, restaurant: Store };

/**
 * A search box inside a plain GET form, with suggestions: recent searches
 * (kept on this device only), popular categories and real matching meals and
 * restaurants. Without JavaScript it is still an ordinary search field.
 */
export function SearchBox({
  name = "q",
  defaultValue,
  placeholder,
  className,
  inputClassName,
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
  className?: string;
  inputClassName?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [matches, setMatches] = useState<{ meals: string[]; restaurants: { name: string; slug: string }[] }>({
    meals: [],
    restaurants: [],
  });

  // Remember every search submitted through the surrounding form.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const onSubmit = () => saveRecent(inputRef.current?.value ?? "");
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);

  // Live suggestions, debounced.
  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const t = setTimeout(() => {
      suggest(q)
        .then((r) => !cancelled && setMatches(r))
        .catch(() => {});
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [value]);

  const typing = value.trim().length >= 2;
  const options: Option[] = typing
    ? [
        ...matches.meals.map((label) => ({ kind: "meal" as const, label })),
        ...matches.restaurants.map((r) => ({ kind: "restaurant" as const, label: r.name, slug: r.slug })),
      ]
    : [
        ...recent.map((label) => ({ kind: "recent" as const, label })),
        ...popular.filter((p) => !recent.includes(p)).map((label) => ({ kind: "popular" as const, label })),
      ];

  function onFocus() {
    setRecent(readRecent());
    setOpen(true);
    if (popular.length === 0)
      popularSearches()
        .then(setPopular)
        .catch(() => {});
  }

  function choose(o: Option) {
    setOpen(false);
    if (o.kind === "restaurant") {
      saveRecent(o.label);
      router.push(`/restaurants/${o.slug}`);
      return;
    }
    setValue(o.label);
    const input = inputRef.current;
    if (!input) return;
    input.value = o.label; // the form reads the DOM value on submit
    input.form?.requestSubmit();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || options.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const show = open && options.length > 0;

  return (
    <div className={cn("relative flex-1", className)}>
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        ref={inputRef}
        type="search"
        name={name}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={onFocus}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        className={cn("pl-9", inputClassName)}
      />
      {show && (
        <div className="absolute top-full right-0 left-0 z-50 mt-1.5 animate-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg fade-in-0 slide-in-from-top-1">
          {!typing && recent.length > 0 && (
            <div className="flex items-center justify-between px-3 pt-2 text-xs text-muted-foreground">
              Recent searches
              <button
                type="button"
                className="inline-flex items-center gap-1 hover:text-foreground"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  localStorage.removeItem(RECENT_KEY);
                  setRecent([]);
                }}
              >
                <X className="size-3" aria-hidden="true" /> Clear
              </button>
            </div>
          )}
          <ul id={listId} role="listbox" className="max-h-72 overflow-y-auto p-1">
            {options.map((o, i) => {
              const Icon = icons[o.kind];
              const header = !typing && o.kind === "popular" && options[i - 1]?.kind !== "popular";
              return (
                <Fragment key={`${o.kind}-${o.label}`}>
                  {header && (
                    <li role="presentation" className="px-2 pt-2 pb-1 text-xs text-muted-foreground">
                      Popular categories
                    </li>
                  )}
                  <li
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm",
                      active === i && "bg-muted",
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{o.label}</span>
                    {o.kind === "restaurant" && (
                      <span className="ml-auto text-xs text-muted-foreground">Restaurant</span>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
