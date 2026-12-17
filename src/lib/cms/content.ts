import "server-only";

import { cache } from "react";

import type { Project as ShowcaseProject } from "@/components/ProjectShowcase/types";

import { seedFor } from "./seed";
import { listItems } from "./store";
import {
  AI_MODEL_LIMIT,
  HOME_PROJECT_LIMIT,
  type AiCard,
  type CollectionKey,
  type CollectionTypes,
  type CompanyMark,
  type HomeProject,
  type StoryCard,
} from "./types";

/**
 * Reads for the public pages. Pages stay static; admin saves re-render them
 * (revalidatePath in the Server Actions). If the database cannot be reached,
 * the built-in content is shown instead of an error page.
 */

async function published<K extends CollectionKey>(key: K): Promise<CollectionTypes[K][]> {
  let items: CollectionTypes[K][];
  try {
    items = await listItems(key);
  } catch (error) {
    console.error(`[cms] could not read ${key}, showing built-in content`, error);
    items = seedFor(key);
  }
  return items.filter((item) => item.published);
}

const twoDigits = (index: number) => String(index + 1).padStart(2, "0");

export const getHomeContent = cache(async () => {
  const [projects, stories, aiModels, companies] = await Promise.all([
    published("projects"),
    published("stories"),
    published("aiModels"),
    published("companies"),
  ]);

  const homeProjects: HomeProject[] = projects
    .filter((project) => project.showOnHome)
    .slice(0, HOME_PROJECT_LIMIT)
    .map((project, index) => ({
      id: project.id,
      indexStr: twoDigits(index),
      title: project.title,
      subtitle: project.subtitle,
      category: project.category,
      year: project.year,
      image: project.image,
    }));

  const storyCards: StoryCard[] = stories.map((story) => ({
    id: story.id,
    title: story.title,
    quote: story.quote,
    clientName: story.clientName,
    role: story.role,
    badgeText: story.badgeText,
    heroText: story.heroText,
    image: story.image,
    href: story.href,
  }));

  const aiCards: AiCard[] = aiModels.slice(0, AI_MODEL_LIMIT).map((model, index) => ({
    id: twoDigits(index),
    title: model.title,
    task: model.task,
    modality: model.modality,
    image: model.image,
  }));

  const companyMarks: CompanyMark[] = companies.map(({ id, name, logo }) => ({ id, name, logo }));

  return { homeProjects, storyCards, aiCards, companyMarks };
});

/** Published projects in the shape the /work showcase expects. */
export const getWorkProjects = cache(async (): Promise<ShowcaseProject[]> => {
  const projects = await published("projects");
  return projects.map((project, index) => ({
    id: index + 1,
    title: project.title,
    subtitle: project.subtitle || undefined,
    category: project.category || undefined,
    client: project.client || undefined,
    year: project.year || undefined,
    role: project.role || undefined,
    overview: project.overview || undefined,
    challenge: project.challenge || undefined,
    solution: project.solution || undefined,
    services: project.services,
    metrics: project.metrics,
    gallery: project.gallery.length ? project.gallery : [project.image],
    image: project.image,
    // Layout fields from the old hand-placed mosaic; the showcase no longer reads them
    mosaic: { x: 0, y: 0, width: 0.2, height: 0.3 },
    depth: 1,
    horizontalFactor: 0,
  }));
});
