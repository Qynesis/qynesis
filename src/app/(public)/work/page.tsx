import React from "react";
import ProjectShowcase from "@/components/ProjectShowcase/ProjectShowcase";
import { getWorkProjects } from "@/lib/cms/content";

// Static page, re-rendered when projects are saved in the admin panel
export const revalidate = 3600;

export const metadata = {
  title: "Selected Work — Qynesis",
  description: "Spatial interactive project showcase and digital experience portfolio.",
};

export default async function WorkPage() {
  const projects = await getWorkProjects();
  if (projects.length === 0) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center px-6 pt-24 text-center">
        <p className="max-w-md text-lg text-white/70">New work is on its way. Check back soon.</p>
      </section>
    );
  }
  return <ProjectShowcase projects={projects} />;
}
