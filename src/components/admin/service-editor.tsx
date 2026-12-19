"use client";

import Link from "next/link";

import { saveServiceAction } from "@/app/admin/actions";
import type { CmsService } from "@/lib/cms/types";

import { ImageField } from "./image-field";
import { Checkbox, Field, FormNotice, PageHeader, SubmitButton, buttonGhost, card, fieldClass } from "./ui";
import { useSaveForm } from "./use-save-form";

export function ServiceEditor({ service }: { service: CmsService | null }) {
  const { state, pending, onSubmit } = useSaveForm(saveServiceAction);
  const errors = state.errors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <PageHeader
        title={service ? service.title : "New service"}
        action={
          <Link href="/admin/services" className={buttonGhost}>
            Back to services
          </Link>
        }
      />
      {service ? <input type="hidden" name="id" value={service.id} /> : null}

      <section className={`${card} space-y-5 p-5 sm:p-6`}>
        <h2 className="text-lg font-semibold">In the services list</h2>
        <Field label="Name" error={errors.title}>
          <input name="title" maxLength={80} required defaultValue={service?.title} className={fieldClass} />
        </Field>
        <Field label="What it includes" hint="One per line. Shown as two columns; six lines look best.">
          <textarea
            name="offerings"
            rows={6}
            defaultValue={service?.offerings.join("\n")}
            className={`${fieldClass} resize-y`}
          />
        </Field>
        <ImageField
          name="image"
          label="Picture"
          defaultValue={service?.image}
          error={errors.image}
          hint="Shown in the opened service and large on the service's page. Landscape pictures work best."
        />
        <Checkbox name="published" label="Show on the website" defaultChecked={service?.published ?? true} />
      </section>

      <section className={`${card} space-y-5 p-5 sm:p-6`}>
        <div>
          <h2 className="text-lg font-semibold">On the service&rsquo;s own page</h2>
          <p className="mt-1 text-sm text-neutral-950/55">Opened with &ldquo;View service details&rdquo;.</p>
        </div>
        <Field label="Short line beside the name" hint="One sentence. Also shown on the About page.">
          <textarea name="tagline" rows={2} maxLength={240} defaultValue={service?.tagline} className={`${fieldClass} resize-y`} />
        </Field>
        <Field label="Overview">
          <textarea
            name="description"
            rows={5}
            maxLength={2000}
            defaultValue={service?.description}
            className={`${fieldClass} resize-y`}
          />
        </Field>
        <Field
          label="Page address"
          error={errors.slug}
          hint="The part after qynesis.com/services/. Leave empty to make it from the name. Changing it breaks links people already have."
        >
          <input name="slug" maxLength={120} defaultValue={service?.slug} placeholder="made-from-the-name" className={fieldClass} />
        </Field>
      </section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-4 border-t border-neutral-950/10 bg-[#f4f4f2]/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <SubmitButton saving={pending}>{service ? "Save changes" : "Add service"}</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}
