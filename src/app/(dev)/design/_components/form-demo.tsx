"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LAGOS_AREAS } from "@/config/service-areas";
import { nigerianPhoneSchema } from "@/lib/validation";

/** The pattern every ChopNow form follows: one Zod schema, RHF, shadcn Field. */
const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  phone: nigerianPhoneSchema,
  area: z.string().min(1, "Choose an area"),
  directions: z.string().max(200, "Keep directions under 200 characters").optional(),
});

type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export function FormDemo() {
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", phone: "", area: "", directions: "" },
  });

  const onSubmit = (values: FormOutput) => {
    toast.success("Form is valid", { description: `Phone saved as ${values.phone}` });
  };

  const { errors } = form.formState;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="max-w-md rounded-xl border bg-card p-5">
      <FieldGroup>
        <Field data-invalid={!!errors.fullName}>
          <FieldLabel htmlFor="fullName">Full name</FieldLabel>
          <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
          <FieldError errors={[errors.fullName]} />
        </Field>

        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="phone">Phone number</FieldLabel>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 123 4567"
            aria-invalid={!!errors.phone}
            {...form.register("phone")}
          />
          <FieldDescription>The rider calls this number on arrival.</FieldDescription>
          <FieldError errors={[errors.phone]} />
        </Field>

        <Field data-invalid={!!errors.area}>
          <FieldLabel htmlFor="area">Area</FieldLabel>
          <Controller
            control={form.control}
            name="area"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="area" className="w-full" aria-invalid={!!errors.area}>
                  <SelectValue placeholder="Select your area" />
                </SelectTrigger>
                <SelectContent>
                  {LAGOS_AREAS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.area]} />
        </Field>

        <Field data-invalid={!!errors.directions}>
          <FieldLabel htmlFor="directions">Additional directions (optional)</FieldLabel>
          <Textarea id="directions" placeholder="Blue gate opposite the pharmacy" {...form.register("directions")} />
          <FieldError errors={[errors.directions]} />
        </Field>

        <Button type="submit" className="w-full">
          Save address
        </Button>
      </FieldGroup>
    </form>
  );
}
