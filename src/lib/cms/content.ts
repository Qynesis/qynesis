import "server-only";

import { cache } from "react";

import type { Project as ShowcaseProject } from "@/components/ProjectShowcase/types";

import { SERVICES, type ServiceItem } from "@/data/services";

import { layoutResearchMap } from "./research-map";
import { PAGE_TEXT_DEFAULTS, seedFor } from "./seed";
import { listItems, readPageTexts } from "./store";
import {
  AI_MODEL_LIMIT,
  HOME_PROJECT_LIMIT,
  type AiCard,
  type CmsResearch,
  type CollectionKey,
  type CollectionTypes,
  type CompanyMark,
  type HomeProject,
  type PageText,
  type ResearchCard,
  type StoryCard,
  type TextPage,
} from "./types";

/**
 * Reads for the public pages. Pages stay static; admin saves re-render them
 * (revalidatePath in the Server Actions). If the database cannot be reached,
 * the built-in content is shown instead of an error page.
 */

async function readList<K extends CollectionKey>(key: K): Promise<CollectionTypes[K][]> {
  try {
    return await listItems(key);
  } catch (error) {
    console.error(`[cms] could not read ${key}, showing built-in content`, error);
    return seedFor(key);
  }
}

async function published<K extends CollectionKey>(key: K): Promise<CollectionTypes[K][]> {
  return (await readList(key)).filter((item) => item.published);
}

/** Heading, eyebrow and intro of a page whose list is managed in the admin panel. */
export const getPageText = cache(async (page: TextPage): Promise<PageText> => {
  try {
    return (await readPageTexts())[page];
  } catch (error) {
    console.error("[cms] could not read page texts, showing built-in ones", error);
    return PAGE_TEXT_DEFAULTS[page];
  }
});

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

/** Published services, numbered, with the bullet list split over two columns. */
export const getServices = cache(async (): Promise<ServiceItem[]> => {
  const services = await published("services");
  return services.map((service, index) => {
    const half = Math.ceil(service.offerings.length / 2);
    return {
      id: service.id,
      indexStr: twoDigits(index),
      title: service.title,
      slug: service.slug,
      tagline: service.tagline,
      description: service.description,
      offeringsCol1: service.offerings.slice(0, half),
      offeringsCol2: service.offerings.slice(half),
      videoSrc: SERVICES[0].videoSrc, // only shown if a service has no picture
      posterImage: service.image,
    };
  });
});

/** Service names for the contact form's dropdown (plain text: no hard spaces). */
export const getServiceNames = cache(async () =>
  (await published("services")).map((service) => service.title.replace(/\u00a0/g, " ")),
);

/* ---------------------------- Research ---------------------------- */

const wordsIn = (value: string) => value.split(/\s+/).filter(Boolean).length;

export function readMinutes(post: CmsResearch): number {
  let words = wordsIn(post.summary);
  let pictures = 0;
  for (const block of post.blocks) {
    if (block.type === "text" || block.type === "heading" || block.type === "quote") words += wordsIn(block.text);
    if (block.type === "images") pictures += block.images.length;
    if (block.type === "diagram") pictures += 2;
  }
  return Math.max(1, Math.round(words / 210 + pictures * 0.15));
}

export function researchDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(parsed);
}

export const toResearchCard = (post: CmsResearch): ResearchCard => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  summary: post.summary,
  kind: post.kind,
  tags: post.tags,
  dateText: researchDate(post.date),
  readMinutes: readMinutes(post),
  image: post.image,
});

/** Newest first; posts from the same day keep the order they were added in. */
const getResearchPosts = cache(async () =>
  (await published("research")).sort((a, b) => b.date.localeCompare(a.date)),
);

export const getResearchIndex = cache(async () => {
  const cards = (await getResearchPosts()).map(toResearchCard);
  return {
    cards,
    maps: {
      wide: layoutResearchMap(cards, { width: 1280, maxHeight: 560, postWidth: 250 }),
      narrow: layoutResearchMap(cards, { width: 390, maxHeight: 620, postWidth: 190 }),
    },
  };
});

/** A post plus the posts that share the most tags with it (then the newest). */
export const getResearchPost = cache(async (slug: string) => {
  const posts = await getResearchPosts();
  const post = posts.find((entry) => entry.slug === slug);
  if (!post) return null;
  return { post, related: relatedTo(post, posts) };
});

export function relatedTo(post: CmsResearch, posts: CmsResearch[]) {
  return posts
    .filter((entry) => entry.id !== post.id)
    .map((entry) => ({ card: toResearchCard(entry), shared: entry.tags.filter((tag) => post.tags.includes(tag)) }))
    .sort((a, b) => b.shared.length - a.shared.length)
    .slice(0, 3);
}

export const getResearchSlugs = cache(async () => (await getResearchPosts()).map((post) => post.slug));
