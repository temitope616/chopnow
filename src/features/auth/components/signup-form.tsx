"use client";

import { MailCheck } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function SignupForm() {
  const uid = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (name.length < 2) return setError("Enter your full name.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    setPending(true);
    setError(null);
    const { error } = await authClient.signUp.email({ name, email, password, callbackURL: "/" });
    setPending(false);
    if (error) {
      setError(
        error.code?.startsWith("USER_ALREADY_EXISTS")
          ? "An account with this email already exists. Try logging in."
          : error.message || "We couldn't create your account. Please try again.",
      );
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h2 className="mt-4 font-sans text-lg font-semibold tracking-normal">Check your inbox</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a confirmation link to <strong className="text-foreground">{sentTo}</strong>. Open it to finish
          setting up your account.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${uid}-name`}>Full name</FieldLabel>
          <Input id={`${uid}-name`} name="name" autoComplete="name" required />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-email`}>Email</FieldLabel>
          <Input id={`${uid}-email`} name="email" type="email" autoComplete="email" required />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-password`}>Password</FieldLabel>
          <Input
            id={`${uid}-password`}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <FieldDescription>At least 8 characters.</FieldDescription>
        </Field>
        {error && <FieldError role="alert">{error}</FieldError>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />} Create account
        </Button>
      </FieldGroup>
    </form>
  );
}
