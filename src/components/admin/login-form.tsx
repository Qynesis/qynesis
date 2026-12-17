"use client";

import { useActionState } from "react";

import { login, type LoginState } from "@/app/admin/actions";

import { Field, fieldClass } from "./ui";

const initialState: LoginState = {};

export function LoginForm({ canSignIn }: { canSignIn: boolean }) {
  const [state, formAction, pending] = useActionState(login, initialState);

  if (!canSignIn) {
    return (
      <div className="rounded-xl border border-neutral-950/15 bg-[#f4f4f2] p-5 text-sm leading-relaxed">
        <p className="font-semibold">Connect a database to use the admin panel.</p>
        <p className="mt-2 text-neutral-950/70">
          Vercel doesn&apos;t keep files, so the admin panel saves into a database. In Vercel, open this project →{" "}
          <strong>Storage</strong> → create a <strong>Neon</strong> Postgres database and connect it to the project, then
          redeploy. Nothing needs to be typed in: Vercel adds the connection for you.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <Field label="Email">
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={state.email}
          className={fieldClass}
        />
      </Field>
      <Field label="Password">
        <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </Field>

      {state.error ? (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full cursor-pointer rounded-lg bg-neutral-950 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
