import { projects as SHOWCASE_PROJECTS } from "@/components/ProjectShowcase/projects";
import { AI_CAPABILITIES } from "@/data/aiModels";
import { SERVICES } from "@/data/services";

import type {
  CmsAiModel,
  CmsCompany,
  CmsProject,
  CmsResearch,
  CmsService,
  CmsStory,
  CollectionKey,
  CollectionTypes,
  PageTexts,
} from "./types";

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

const SEED_SERVICES: CmsService[] = SERVICES.map((service) => ({
  id: service.id,
  title: service.title,
  slug: service.slug,
  tagline: service.tagline,
  description: service.description,
  offerings: [...service.offeringsCol1, ...service.offeringsCol2],
  image: service.posterImage ?? "",
  published: true,
}));

const samplePicture = (id: string) => `https://images.unsplash.com/${id}?w=1200&h=900&auto=format&fit=crop&q=80`;

/** A hidden draft that shows what an article can contain; never published by itself */
const SEED_RESEARCH: CmsResearch[] = [
  {
    id: "research-sample",
    title: "Sample: from a photo to an answer",
    slug: "sample-photo-to-answer",
    summary: "A draft that uses every kind of block once. Edit it into your first article, or delete it.",
    kind: "Article",
    tags: ["Computer vision", "OCR", "Product"],
    author: "Qynesis",
    date: "2026-12-19",
    image: "",
    imageRatio: 1.6,
    linkUrl: "",
    linkLabel: "",
    published: false,
    blocks: [
      {
        id: "s1",
        type: "text",
        text: "Start with one or two paragraphs that say what you looked into and why it matters.\n\nText can be **bold** or *italic*, and can [link to a page](/services). Leave an empty line between paragraphs.",
      },
      { id: "s2", type: "heading", text: "How the pieces connect" },
      {
        id: "s3",
        type: "diagram",
        caption: "Linked pictures: drag them where you like, then draw lines between them.",
        nodes: [
          { id: "n1", x: 40, y: 60, size: "m", src: samplePicture("photo-1498050108023-c5249f4df085"), label: "Photo of a document", ratio: 4 / 3 },
          { id: "n2", x: 400, y: 120, size: "s", src: "", label: "Text model", ratio: 1 },
          { id: "n3", x: 680, y: 40, size: "m", src: samplePicture("photo-1551288049-bebda4e38f71"), label: "Structured data", ratio: 4 / 3 },
          { id: "n4", x: 390, y: 330, size: "m", src: samplePicture("photo-1517694712202-14dd9538aa97"), label: "Review by a person", ratio: 4 / 3 },
        ],
        edges: [
          { id: "e1", from: "n1", to: "n2", label: "", arrow: "end" },
          { id: "e2", from: "n2", to: "n3", label: "fields", arrow: "end" },
          { id: "e3", from: "n2", to: "n4", label: "unsure?", arrow: "both" },
        ],
      },
      { id: "s4", type: "heading", text: "What to write next" },
      {
        id: "s5",
        type: "text",
        text: "A list works well for findings:\n\n- one line per point\n- start each line with a dash\n- keep them short",
      },
      { id: "s6", type: "quote", text: "Use a quote block for the one sentence people should remember.", by: "" },
    ],
  },
];

export const PAGE_TEXT_DEFAULTS: PageTexts = {
  services: {
    eyebrow: "What we do",
    title: "Services",
    intro:
      "We partner with visionary enterprises to architect forward-thinking digital platforms, brands, and systems built to endure.",
  },
  research: {
    eyebrow: "Notes from the studio",
    title: "Research",
    intro: "What we test, measure and learn while building software and AI. Follow a topic on the map, or read from the top.",
  },
};

const SEEDS: { [K in CollectionKey]: CollectionTypes[K][] } = {
  projects: SEED_PROJECTS,
  stories: SEED_STORIES,
  aiModels: SEED_AI_MODELS,
  companies: SEED_COMPANIES,
  services: SEED_SERVICES,
  research: SEED_RESEARCH,
};

export function seedFor<K extends CollectionKey>(key: K): CollectionTypes[K][] {
  // A copy, so nothing can modify the seed itself
  return structuredClone(SEEDS[key]);
}
