"use client";

import Link from "next/link";
import { useActionState } from "react";

import { saveProjectAction, type FormState } from "@/app/admin/actions";
import type { CmsProject } from "@/lib/cms/types";

import { GalleryField, ImageField } from "./image-field";
import { Checkbox, Field, FormNotice, PageHeader, SubmitButton, buttonGhost, card, fieldClass } from "./ui";

const initialState: FormState = { ok: false };

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} space-y-5 p-5 sm:p-6`}>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-sm text-neutral-950/55">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function ProjectEditor({ project }: { project: CmsProject | null }) {
  const [state, formAction] = useActionState(saveProjectAction, initialState);
  const errors = state.errors ?? {};

  return (
    <form action={formAction} className="space-y-6">
      <PageHeader
        title={project ? project.title : "New project"}
        description="Shown on the Work page; the cover, title, category and year also appear on the home page when “Home” is on."
        action={
          <Link href="/admin/projects" className={buttonGhost}>
            Back to projects
          </Link>
        }
      />
      {project ? <input type="hidden" name="id" value={project.id} /> : null}

      <Section title="Basics">
        <ImageField
          name="image"
          label="Cover picture"
          defaultValue={project?.image}
          error={errors.image}
          aspect="aspect-[4/3]"
          hint="Used for the home page tile and the Work page card. Landscape pictures work best."
        />
        <Field label="Title" error={errors.title}>
          <input name="title" maxLength={120} required defaultValue={project?.title} className={fieldClass} />
        </Field>
        <Field label="Subtitle" hint="One line under the title.">
          <input name="subtitle" maxLength={200} defaultValue={project?.subtitle} className={fieldClass} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Category" hint="e.g. Web App & SaaS">
            <input name="category" maxLength={80} defaultValue={project?.category} className={fieldClass} />
          </Field>
          <Field label="Year">
            <input name="year" maxLength={10} defaultValue={project?.year} inputMode="numeric" className={fieldClass} />
          </Field>
          <Field label="Client">
            <input name="client" maxLength={120} defaultValue={project?.client} className={fieldClass} />
          </Field>
        </div>
        <Field label="Our role" hint="e.g. Design & full-stack development">
          <input name="role" maxLength={160} defaultValue={project?.role} className={fieldClass} />
        </Field>
        <div className="flex flex-wrap gap-6">
          <Checkbox name="published" label="Show on the website" defaultChecked={project?.published ?? true} />
          <Checkbox name="showOnHome" label="Show on the home page (Selected work)" defaultChecked={project?.showOnHome ?? false} />
        </div>
      </Section>

      <Section title="Story" description="Shown when the project is opened on the Work page.">
        <Field label="Overview">
          <textarea name="overview" rows={3} maxLength={1500} defaultValue={project?.overview} className={`${fieldClass} resize-y`} />
        </Field>
        <Field label="Challenge">
          <textarea name="challenge" rows={3} maxLength={1500} defaultValue={project?.challenge} className={`${fieldClass} resize-y`} />
        </Field>
        <Field label="Solution">
          <textarea name="solution" rows={3} maxLength={1500} defaultValue={project?.solution} className={`${fieldClass} resize-y`} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Services" hint="One per line.">
            <textarea
              name="services"
              rows={4}
              defaultValue={project?.services.join("\n")}
              className={`${fieldClass} resize-y`}
            />
          </Field>
          <Field label="Results" hint="One per line as Label: Value, e.g. Uptime: 99.99%">
            <textarea
              name="metrics"
              rows={4}
              defaultValue={project?.metrics.map((metric) => `${metric.label}: ${metric.value}`).join("\n")}
              className={`${fieldClass} resize-y`}
            />
          </Field>
        </div>
      </Section>

      <Section title="Gallery" description="Pictures shown in the opened project. Without any, the cover is used.">
        <GalleryField name="gallery" label="Gallery pictures" defaultValue={project?.gallery ?? []} error={errors.gallery} />
      </Section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-4 border-t border-neutral-950/10 bg-[#f4f4f2]/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <SubmitButton>{project ? "Save changes" : "Add project"}</SubmitButton>
        <FormNotice state={state} />
      </div>
    </form>
  );
}
