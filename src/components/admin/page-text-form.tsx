"use client";

import { savePageTextAction } from "@/app/admin/actions";
import type { PageText, TextPage } from "@/lib/cms/types";

import { Field, FormNotice, SubmitButton, card, fieldClass } from "./ui";
import { useSaveForm } from "./use-save-form";

/** Heading and intro at the top of a page, folded away above its list. */
export function PageTextForm({ page, value }: { page: TextPage; value: PageText }) {
  const { state, pending, onSubmit } = useSaveForm(savePageTextAction);
  return (
    <details className={`${card} mb-5`}>
      <summary className="cursor-pointer px-5 py-4 text-sm font-semibold">Heading and intro of the page</summary>
      <form onSubmit={onSubmit} className="space-y-5 px-5 pb-5">
        <input type="hidden" name="page" value={page} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Heading" error={state.errors?.title}>
            <input name="title" maxLength={40} required defaultValue={value.title} className={fieldClass} />
          </Field>
          <Field label="Small line above it">
            <input name="eyebrow" maxLength={60} defaultValue={value.eyebrow} className={fieldClass} />
          </Field>
        </div>
        <Field label="Intro">
          <textarea name="intro" rows={3} maxLength={400} defaultValue={value.intro} className={`${fieldClass} resize-y`} />
        </Field>
        <div className="flex items-center gap-4">
          <SubmitButton saving={pending}>Save heading</SubmitButton>
          <FormNotice state={state} />
        </div>
      </form>
    </details>
  );
}
