import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SearchBox } from "@/features/search/search-box";
import { cn } from "@/lib/utils";

/* Plain GET-form controls: work without JavaScript and keep filters in the URL. */

const control =
  "h-11 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SearchInput({
  name = "q",
  defaultValue,
  placeholder,
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
}) {
  return <SearchBox name={name} defaultValue={defaultValue} placeholder={placeholder} />;
}

export function SelectControl({
  name,
  label,
  value,
  options,
  className,
}: {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("grid gap-1 text-xs font-medium text-muted-foreground", className)}>
      {label}
      <select name={name} defaultValue={value ?? ""} className={cn(control, "text-foreground")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NairaInput({ name, label, value }: { name: string; label: string; value?: number }) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input
        name={name}
        inputMode="numeric"
        pattern="[0-9,]*"
        defaultValue={value !== undefined ? String(value / 100) : ""}
        placeholder="₦"
        className={cn(control, "w-full text-foreground sm:w-28")}
      />
    </label>
  );
}

export function FilterActions({ resetHref }: { resetHref: string }) {
  return (
    <div className="flex items-end gap-2">
      <Button type="submit">Apply</Button>
      <Button type="button" variant="ghost" asChild>
        <Link href={resetHref}>Reset</Link>
      </Button>
    </div>
  );
}
