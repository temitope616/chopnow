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
import { safeNext } from "../safe-next";

export function LoginForm() {
  const uid = useId();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setPending(true);
    setError(null);
    setUnverifiedEmail(null);
    const { error } = await authClient.signIn.email({ email, password });
    setPending(false);
    if (error) {
      if (error.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(email);
        setError("Please confirm your email first. We've sent you a new link.");
      } else {
        setError(error.message || "Email or password is incorrect.");
      }
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function resend() {
    if (!unverifiedEmail) return;
    await authClient.sendVerificationEmail({ email: unverifiedEmail, callbackURL: next });
    toast.success("Verification email sent");
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${uid}-email`}>Email</FieldLabel>
          <Input id={`${uid}-email`} name="email" type="email" autoComplete="email" required />
        </Field>
        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor={`${uid}-password`}>Password</FieldLabel>
            <Link href="/forgot-password" className="text-sm text-muted-foreground hover:text-foreground">
              Forgot password?
            </Link>
          </div>
          <Input id={`${uid}-password`} name="password" type="password" autoComplete="current-password" required />
        </Field>
        {error && (
          <div role="alert" className="text-sm text-destructive">
            <FieldError>{error}</FieldError>
            {unverifiedEmail && (
              <button type="button" onClick={resend} className="mt-1 underline">
                Resend verification email
              </button>
            )}
          </div>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />} Log in
        </Button>
      </FieldGroup>
    </form>
  );
}
