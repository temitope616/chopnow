"use client";

import { useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useEffect } from "react";
import { toast } from "sonner";
import type { ActionResult } from "../server/action";

type ServerAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

const FieldErrorsContext = createContext<Record<string, string[] | undefined>>({});

/**
 * Form bound to an admin Server Action. Shows a toast with the result,
 * exposes field errors to <FieldMessage>, and follows `redirectTo`.
 */
export function ActionForm({
  action,
  children,
  className,
  successMessage = "Saved",
  resetOnSuccess = false,
}: {
  action: ServerAction;
  children: React.ReactNode | ((pending: boolean) => React.ReactNode);
  className?: string;
  successMessage?: string;
  resetOnSuccess?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? successMessage);
      if (state.redirectTo) router.push(state.redirectTo);
    } else {
      toast.error(state.error);
    }
  }, [state, router, successMessage]);

  const fieldErrors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <FieldErrorsContext value={fieldErrors}>
      <form
        action={formAction}
        className={className}
        key={resetOnSuccess && state?.ok ? JSON.stringify(state) : undefined}
      >
        {typeof children === "function" ? children(pending) : children}
      </form>
    </FieldErrorsContext>
  );
}

/** Inline error for one field of the enclosing ActionForm. */
export function FieldMessage({ name }: { name: string }) {
  const message = useContext(FieldErrorsContext)[name]?.[0];
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export function useFieldInvalid(name: string): boolean {
  return Boolean(useContext(FieldErrorsContext)[name]?.length);
}
