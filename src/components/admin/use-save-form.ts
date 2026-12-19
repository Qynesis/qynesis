"use client";

import { startTransition, useActionState, type FormEvent } from "react";

import type { FormState } from "@/app/admin/actions";

/**
 * Runs a save action from `onSubmit` instead of the form's `action`. React
 * empties a form after its `action` has run, even when saving was refused, so
 * a missing picture would throw away everything that was typed.
 */
export function useSaveForm(action: (previous: FormState, formData: FormData) => Promise<FormState>) {
  const [state, run, pending] = useActionState(action, { ok: false });
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => run(formData));
  };
  return { state, pending, onSubmit };
}
