"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FieldMessage, useFieldInvalid } from "./action-form";

type Base = { name: string; label: string; hint?: string; className?: string };

/**
 * Unique element id per field instance. Pages stay mounted in the background
 * after navigation (Cache Components), so a plain id={name} could collide with
 * a hidden form and point the label at the wrong input.
 */
function useFieldId(name: string) {
  return `${name}-${useId().replace(/:/g, "")}`;
}

export function TextField({
  name,
  label,
  hint,
  className,
  ...input
}: Base & Omit<React.ComponentProps<typeof Input>, "name">) {
  const id = useFieldId(name);
  const invalid = useFieldInvalid(name);
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} aria-invalid={invalid} {...input} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldMessage name={name} />
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  className,
  ...input
}: Base & Omit<React.ComponentProps<typeof Textarea>, "name">) {
  const id = useFieldId(name);
  const invalid = useFieldInvalid(name);
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} name={name} aria-invalid={invalid} {...input} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldMessage name={name} />
    </div>
  );
}

/** Native select: works without JS, submits with FormData, accessible by default. */
export function SelectField({
  name,
  label,
  hint,
  className,
  options,
  defaultValue,
  placeholder,
}: Base & { options: { value: string; label: string }[]; defaultValue?: string; placeholder?: string }) {
  const id = useFieldId(name);
  const invalid = useFieldInvalid(name);
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        aria-invalid={invalid}
        className="h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldMessage name={name} />
    </div>
  );
}

export function CheckboxField({ name, label, hint, defaultChecked }: Base & { defaultChecked?: boolean }) {
  const id = useFieldId(name);
  return (
    <div className="flex items-start gap-3">
      <Checkbox id={id} name={name} defaultChecked={defaultChecked} className="mt-0.5" />
      <div className="grid gap-0.5">
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
  ...props
}: { pending: boolean } & React.ComponentProps<typeof Button>) {
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && <Spinner />}
      {children}
    </Button>
  );
}
