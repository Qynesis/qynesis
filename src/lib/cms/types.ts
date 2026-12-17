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

export const COLLECTIONS = ["projects", "stories", "aiModels", "companies"] as const;
export type CollectionKey = (typeof COLLECTIONS)[number];

export interface CollectionTypes {
  projects: CmsProject;
  stories: CmsStory;
  aiModels: CmsAiModel;
  companies: CmsCompany;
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

export interface CompanyMark {
  id: string;
  name: string;
  logo: string;
}
