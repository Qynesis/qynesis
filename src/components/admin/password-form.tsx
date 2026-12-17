"use client";

import { useActionState, useRef, useEffect } from "react";

import { changePasswordAction, type FormState } from "@/app/admin/actions";

import { Field, FormNotice, SubmitButton, card, fieldClass } from "./ui";

const initialState: FormState = { ok: false };

export function PasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className={`${card} max-w-lg space-y-5 p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">Change password</h2>
      <Field label="Current password" error={state.errors?.current}>
        <input name="current" type="password" autoComplete="current-password" required className={fieldClass} />
      </Field>
      <Field label="New password" error={state.errors?.next} hint="At least 10 characters.">
        <input name="next" type="password" autoComplete="new-password" required minLength={10} className={fieldClass} />
      </Field>
      <Field label="New password again" error={state.errors?.repeat}>
        <input name="repeat" type="password" autoComplete="new-password" required minLength={10} className={fieldClass} />
      </Field>
      <div className="flex items-center gap-4">
        <SubmitButton>Change password</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}
