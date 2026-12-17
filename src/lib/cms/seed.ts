import { projects as SHOWCASE_PROJECTS } from "@/components/ProjectShowcase/projects";
import { AI_CAPABILITIES } from "@/data/aiModels";

import type { CmsAiModel, CmsCompany, CmsProject, CmsStory, CollectionTypes, CollectionKey } from "./types";

/**
 * What the site shows before anything is saved in the admin panel: the
 * content that used to be hard-coded. The first save of a list stores the
 * whole list, so these only matter until then.
 */

const SEED_PROJECTS: CmsProject[] = SHOWCASE_PROJECTS.map((project, index) => ({
  id: `project-${project.id}`,
  title: project.title,
  subtitle: project.subtitle ?? "",
  category: project.category ?? "",
  client: project.client ?? "",
  year: project.year ?? "",
  role: project.role ?? "",
  overview: project.overview ?? "",
  challenge: project.challenge ?? "",
  solution: project.solution ?? "",
  services: project.services ?? [],
  metrics: project.metrics ?? [],
  image: project.image,
  gallery: project.gallery ?? [],
  showOnHome: index < 5,
  published: true,
}));

const SEED_STORIES: CmsStory[] = [
  {
    id: "story-01",
    title: "MyWorker AI",
    quote:
      "Qynesis completely redefined how our users interact with autonomous AI agents. Retention jumped 84%.",
    clientName: "Alex Rivera",
    role: "VP of Product · MyWorker AI",
    badgeText: "BOOST YOUR WORKFORCE WITH AI DIGITAL WORKERS",
    heroText: "Hi, I'm Alex.",
    image: "",
    href: "/work",
    published: true,
  },
  {
    id: "story-02",
    title: "Pulse Studio",
    quote:
      "They took our sonic identity and engineered a dark, atmospheric web ecosystem that feels alive.",
    clientName: "Elena Rostova",
    role: "Creative Director · Pulse Studio",
    badgeText: "(Enter the Sound)",
    heroText: "An Independent Music ♬ Studio Shaped by Sound ©, Built to Move Culture.",
    image: "",
    href: "/work",
    published: true,
  },
  {
    id: "story-03",
    title: "Loftloom",
    quote:
      "The cinematic elegance and precision Qynesis brought to Loftloom set an entirely new benchmark.",
    clientName: "Marcus Vance",
    role: "Managing Director · Loftloom Living",
    badgeText: "10K+ SATISFIED CUSTOMERS",
    heroText: "LIVE LIFE IN LUXURY",
    image: "",
    href: "/work",
    published: true,
  },
  {
    id: "story-04",
    title: "Aether BioTech",
    quote:
      "The level of technical rigor and bespoke art direction that Qynesis provides is simply peerless.",
    clientName: "Sophia Lin",
    role: "Head of Design · Aether Systems",
    badgeText: "NEXT-GEN COMPUTATIONAL INTELLIGENCE",
    heroText: "Decoding cellular intelligence through generative computational biology.",
    image: "",
    href: "/work",
    published: true,
  },
];

const SEED_AI_MODELS: CmsAiModel[] = AI_CAPABILITIES.map((model) => ({
  id: `ai-${model.id}`,
  title: model.title,
  task: model.task,
  modality: model.modality,
  image: model.image,
  published: true,
}));

const SEED_COMPANIES: CmsCompany[] = [
  { id: "company-smart-group", name: "Smart Group", logo: "", published: true },
];

const SEEDS: { [K in CollectionKey]: CollectionTypes[K][] } = {
  projects: SEED_PROJECTS,
  stories: SEED_STORIES,
  aiModels: SEED_AI_MODELS,
  companies: SEED_COMPANIES,
};

export function seedFor<K extends CollectionKey>(key: K): CollectionTypes[K][] {
  // A copy, so nothing can modify the seed itself
  return structuredClone(SEEDS[key]);
}
