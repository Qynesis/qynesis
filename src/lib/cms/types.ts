/**
 * Content the admin panel manages. Lists are stored in display order: the
 * order in the admin is the order on the site.
 */

export interface CmsProject {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  client: string;
  year: string;
  role: string;
  overview: string;
  challenge: string;
  solution: string;
  services: string[];
  metrics: { label: string; value: string }[];
  /** Cover picture: an uploaded "/media/…" path or an https URL */
  image: string;
  gallery: string[];
  /** Shown in "Selected work" on the home page (the first 5 that are on) */
  showOnHome: boolean;
  published: boolean;
}

export interface CmsStory {
  id: string;
  /** Project / brand name under the artwork */
  title: string;
  quote: string;
  clientName: string;
  /** e.g. "Managing Director · Loftloom Living" */
  role: string;
  /** Small caps line at the top of the artwork */
  badgeText: string;
  /** Large line at the bottom of the artwork */
  heroText: string;
  /** Optional artwork picture; without one the card uses a dark gradient */
  image: string;
  /** Where "Explore project" goes */
  href: string;
  published: boolean;
}

export type AiModality = "Vision" | "Audio" | "Multimodal";
export const AI_MODALITIES: AiModality[] = ["Vision", "Audio", "Multimodal"];

export interface CmsAiModel {
  id: string;
  title: string;
  /** Task tag, e.g. "Image-to-Text · OCR" */
  task: string;
  modality: AiModality;
  image: string;
  published: boolean;
}

export interface CmsCompany {
  id: string;
  name: string;
  /** Optional logo; without one the name is shown as a wordmark */
  logo: string;
  published: boolean;
}

export interface CmsService {
  id: string;
  title: string;
  /** Page address: /services/<slug> */
  slug: string;
  /** One line beside the title on the service's page */
  tagline: string;
  /** "Overview" text on the service's page */
  description: string;
  /** Bullet list, split over two columns on the site */
  offerings: string[];
  image: string;
  published: boolean;
}

/* ---------------------------- Research ---------------------------- */

/** An uploaded picture with its own proportions (width / height), so it is never cropped */
export interface ResearchImage {
  src: string;
  caption: string;
  ratio: number;
}

export type DiagramNodeSize = "s" | "m" | "l";

/** A picture (or, without one, a text box) on the linked-pictures canvas */
export interface DiagramNode {
  id: string;
  /** Top left corner, in canvas units (the canvas is 1000 wide) */
  x: number;
  y: number;
  size: DiagramNodeSize;
  src: string;
  label: string;
  ratio: number;
}

export type DiagramArrow = "end" | "both" | "none";

/** A line linking two pictures */
export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  arrow: DiagramArrow;
}

export type ResearchBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "text"; text: string }
  | { id: string; type: "images"; images: ResearchImage[]; columns: 1 | 2 | 3 }
  | { id: string; type: "diagram"; nodes: DiagramNode[]; edges: DiagramEdge[]; caption: string }
  | { id: string; type: "quote"; text: string; by: string }
  | { id: string; type: "stats"; items: { value: string; label: string }[] };

export type ResearchBlockType = ResearchBlock["type"];

export interface CmsResearch {
  id: string;
  title: string;
  /** Page address: /research/<slug> */
  slug: string;
  summary: string;
  /** Free text, e.g. "Article" or "Paper"; used as a filter on the Research page */
  kind: string;
  tags: string[];
  author: string;
  /** YYYY-MM-DD; posts are listed newest first */
  date: string;
  /** Optional cover picture */
  image: string;
  imageRatio: number;
  /** Optional link to a paper, repository, … */
  linkUrl: string;
  linkLabel: string;
  blocks: ResearchBlock[];
  published: boolean;
}

/** Headings of pages whose lists are managed in the admin panel */
export interface PageText {
  eyebrow: string;
  title: string;
  intro: string;
}
export const TEXT_PAGES = ["services", "research"] as const;
export type TextPage = (typeof TEXT_PAGES)[number];
export type PageTexts = Record<TextPage, PageText>;

export const COLLECTIONS = ["projects", "stories", "aiModels", "companies", "services", "research"] as const;
export type CollectionKey = (typeof COLLECTIONS)[number];

export interface CollectionTypes {
  projects: CmsProject;
  stories: CmsStory;
  aiModels: CmsAiModel;
  companies: CmsCompany;
  services: CmsService;
  research: CmsResearch;
}

/** Home page shows at most this many projects in Selected work */
export const HOME_PROJECT_LIMIT = 5;
/** The AI section's grid is laid out for six cards */
export const AI_MODEL_LIMIT = 6;

/* ------------------------------------------------------------------ */
/* What the public site receives (safe to import in client components) */
/* ------------------------------------------------------------------ */

export interface HomeProject {
  id: string;
  indexStr: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  image: string;
}

export interface StoryCard {
  id: string;
  title: string;
  quote: string;
  clientName: string;
  role: string;
  badgeText: string;
  heroText: string;
  image: string;
  href: string;
}

export interface AiCard {
  /** Two-digit position, shown as "AI · 01" */
  id: string;
  title: string;
  task: string;
  modality: AiModality;
  image: string;
}

/** A research post in lists and on the map */
export interface ResearchCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  kind: string;
  tags: string[];
  /** Written out, e.g. "19 Dec 2026" */
  dateText: string;
  readMinutes: number;
  image: string;
}

export interface CompanyMark {
  id: string;
  name: string;
  logo: string;
}
