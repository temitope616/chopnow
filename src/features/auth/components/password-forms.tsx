"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const uid = useId();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setPending(true);
    await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    // Same message whether or not the account exists, so emails can't be probed.
    setSent(true);
  }

  if (sent) {
    return (
      <p className="text-sm text-muted-foreground">
        If an account exists for that email, a reset link is on its way. The link expires in 1 hour.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${uid}-email`}>Email</FieldLabel>
          <Input id={`${uid}-email`} name="email" type="email" autoComplete="email" required />
        </Field>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />} Send reset link
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ResetPasswordForm() {
  const uid = useId();
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") ? "This reset link is invalid or has expired." : null,
  );

  if (!token) {
    return (
      <p className="text-sm text-muted-foreground">
        {error ?? "This reset link is incomplete."}{" "}
        <Link href="/forgot-password" className="text-foreground underline">
          Request a new one
        </Link>
        .
      </p>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newPassword = String(form.get("password") ?? "");
    if (newPassword.length < 8) return setError("Use at least 8 characters.");
    if (newPassword !== form.get("confirm")) return setError("The passwords don't match.");
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setPending(false);
    if (error) return setError(error.message || "This reset link is invalid or has expired.");
    toast.success("Password updated. Please log in.");
    router.replace("/login");
  }

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${uid}-password`}>New password</FieldLabel>
          <Input id={`${uid}-password`} name="password" type="password" autoComplete="new-password" required />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-confirm`}>Confirm new password</FieldLabel>
          <Input id={`${uid}-confirm`} name="confirm" type="password" autoComplete="new-password" required />
        </Field>
        {error && <FieldError role="alert">{error}</FieldError>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />} Update password
        </Button>
      </FieldGroup>
    </form>
  );
}
