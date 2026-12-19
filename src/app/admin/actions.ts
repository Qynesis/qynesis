"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { changePassword, createSession, destroySession, requireAdmin, verifyCredentials } from "@/lib/cms/auth";
import { clearRateLimit, clientAddress, rateLimit } from "@/lib/cms/rate-limit";
import {
  ReadOnlyStorageError,
  deleteItem,
  findItem,
  moveItem,
  patchItem,
  pruneUnusedMedia,
  readAuthState,
  listItems,
  saveItem,
  savePageText,
} from "@/lib/cms/store";
import { AI_MODALITIES, COLLECTIONS, TEXT_PAGES, type AiModality, type CollectionKey, type TextPage } from "@/lib/cms/types";
import { imageRef, lines, linkRef, parseBlocks, ratioOf, slugify, text } from "@/lib/cms/validate";

/**
 * Every action starts with `requireAdmin()`: Server Actions are public HTTP
 * endpoints, so the check sits next to each change, not only on the pages.
 */

export interface FormState {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
}

const isId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 64;
const isCollection = (value: unknown): value is CollectionKey => COLLECTIONS.includes(value as CollectionKey);
const isDirection = (value: unknown): value is "up" | "down" => value === "up" || value === "down";

/** Re-render the public pages after a change, and tidy unused pictures. */
function contentChanged() {
  revalidatePath("/", "layout");
  after(() => pruneUnusedMedia().catch((error) => console.error("[cms] prune failed", error)));
}

function failure(error: unknown): FormState {
  if (error instanceof ReadOnlyStorageError) return { ok: false, message: error.message };
  console.error("[cms] save failed", error);
  return { ok: false, message: "Saving failed. Try again in a moment." };
}

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

export interface LoginState {
  error?: string;
  /** Refills the email field after a failed attempt (React resets the form) */
  email?: string;
}

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const key = `login:${await clientAddress()}`;
  const limit = rateLimit(key, 6, 15 * 60 * 1000);
  if (!limit.ok) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  const email = text(formData.get("email"), 200);
  try {
    if (!(await readAuthState())) return { error: new ReadOnlyStorageError().message, email };
    const password = typeof formData.get("password") === "string" ? String(formData.get("password")).slice(0, 200) : "";
    if (!(await verifyCredentials(email, password))) return { error: "That email and password do not match.", email };
    clearRateLimit(key);
    await createSession();
  } catch (error) {
    console.error("[auth] sign-in failed", error);
    return { error: "Signing in failed. Try again in a moment.", email };
  }
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

export async function changePasswordAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const current = typeof formData.get("current") === "string" ? String(formData.get("current")).slice(0, 200) : "";
  const next = typeof formData.get("next") === "string" ? String(formData.get("next")).slice(0, 200) : "";
  const repeat = typeof formData.get("repeat") === "string" ? String(formData.get("repeat")).slice(0, 200) : "";

  const errors: Record<string, string> = {};
  if (next.length < 10) errors.next = "Use at least 10 characters.";
  else if (next !== repeat) errors.repeat = "The two new passwords are different.";
  if (Object.keys(errors).length) return { ok: false, errors };

  try {
    if (!(await changePassword(current, next))) return { ok: false, errors: { current: "That is not the current password." } };
  } catch (error) {
    return failure(error);
  }
  return { ok: true, message: "Password changed. Other signed-in browsers were signed out." };
}

/* ------------------------------------------------------------------ */
/* Shared list actions                                                 */
/* ------------------------------------------------------------------ */

export async function moveItemAction(collection: CollectionKey, id: string, direction: "up" | "down"): Promise<FormState> {
  await requireAdmin();
  if (!isCollection(collection) || !isId(id) || !isDirection(direction)) return { ok: false };
  try {
    await moveItem(collection, id, direction);
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true };
}

export async function deleteItemAction(collection: CollectionKey, id: string): Promise<FormState> {
  await requireAdmin();
  if (!isCollection(collection) || !isId(id)) return { ok: false };
  try {
    await deleteItem(collection, id);
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true };
}

export async function setFlagAction(
  collection: CollectionKey,
  id: string,
  flag: "published" | "showOnHome",
  value: boolean,
): Promise<FormState> {
  await requireAdmin();
  if (!isCollection(collection) || !isId(id) || typeof value !== "boolean") return { ok: false };
  if (flag !== "published" && !(flag === "showOnHome" && collection === "projects")) return { ok: false };
  try {
    await patchItem(collection, id, { [flag]: value });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export async function saveProjectAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};

  const title = text(formData.get("title"), 120);
  if (!title) errors.title = "Give the project a title.";
  const image = imageRef(formData.get("image"));
  if (image === null) errors.image = "Use an uploaded picture or an https:// address.";
  else if (!image) errors.image = "Add a cover picture.";

  const gallery: string[] = [];
  for (const entry of formData.getAll("gallery").slice(0, 12)) {
    const ref = imageRef(entry);
    if (ref === null) errors.gallery = "Every gallery picture must be uploaded or an https:// address.";
    else if (ref) gallery.push(ref);
  }

  const metrics = lines(formData.get("metrics"), 6, 80)
    .map((line) => {
      const [label, ...rest] = line.split(":");
      return { label: label.trim(), value: rest.join(":").trim() };
    })
    .filter((metric) => metric.label && metric.value);

  if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

  try {
    const existing = id ? await findItem("projects", id) : undefined;
    await saveItem("projects", existing ? id : null, {
      title,
      subtitle: text(formData.get("subtitle"), 200),
      category: text(formData.get("category"), 80),
      client: text(formData.get("client"), 120),
      year: text(formData.get("year"), 10),
      role: text(formData.get("role"), 160),
      overview: text(formData.get("overview"), 1500),
      challenge: text(formData.get("challenge"), 1500),
      solution: text(formData.get("solution"), 1500),
      services: lines(formData.get("services"), 10, 60),
      metrics,
      image: image as string,
      gallery,
      showOnHome: formData.get("showOnHome") === "on",
      published: formData.get("published") === "on",
    });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  redirect("/admin/projects");
}

/* ------------------------------------------------------------------ */
/* Client stories                                                      */
/* ------------------------------------------------------------------ */

export async function saveStoryAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};
  const title = text(formData.get("title"), 80);
  const quote = text(formData.get("quote"), 400);
  const clientName = text(formData.get("clientName"), 80);
  if (!title) errors.title = "Add the project or brand name.";
  if (!quote) errors.quote = "Add the client's quote.";
  if (!clientName) errors.clientName = "Add the client's name.";
  const image = imageRef(formData.get("image"));
  if (image === null) errors.image = "Use an uploaded picture or an https:// address.";
  const href = linkRef(formData.get("href"));
  if (href === null) errors.href = "Use a page on this site (like /work) or an https:// address.";
  if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

  try {
    await saveItem("stories", id, {
      title,
      quote,
      clientName,
      role: text(formData.get("role"), 120),
      badgeText: text(formData.get("badgeText"), 80),
      heroText: text(formData.get("heroText"), 120),
      image: image as string,
      href: href as string,
      published: formData.get("published") === "on",
    });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true, message: "Saved." };
}

/* ------------------------------------------------------------------ */
/* AI models                                                           */
/* ------------------------------------------------------------------ */

export async function saveAiModelAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};
  const title = text(formData.get("title"), 60);
  if (!title) errors.title = "Give the model a name.";
  const modality = text(formData.get("modality"), 20) as AiModality;
  if (!AI_MODALITIES.includes(modality)) errors.modality = "Choose a type.";
  const image = imageRef(formData.get("image"));
  if (image === null) errors.image = "Use an uploaded picture or an https:// address.";
  else if (!image) errors.image = "Add a picture.";
  if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

  try {
    await saveItem("aiModels", id, {
      title,
      task: text(formData.get("task"), 80),
      modality,
      image: image as string,
      published: formData.get("published") === "on",
    });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true, message: "Saved." };
}

/* ------------------------------------------------------------------ */
/* Companies                                                           */
/* ------------------------------------------------------------------ */

export async function saveCompanyAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};
  const name = text(formData.get("name"), 60);
  if (!name) errors.name = "Add the company name.";
  const logo = imageRef(formData.get("logo"));
  if (logo === null) errors.logo = "Use an uploaded picture or an https:// address.";
  if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

  try {
    await saveItem("companies", id, { name, logo: logo as string, published: formData.get("published") === "on" });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true, message: "Saved." };
}

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */

/** The address part of a page: what was typed, or else made from the title. Adds to `errors` when taken. */
async function pageSlug(
  collection: "services" | "research",
  id: string | null,
  typed: string,
  title: string,
  errors: Record<string, string>,
): Promise<string> {
  const slug = slugify(typed) || slugify(title);
  if (!slug) {
    if (title) errors.slug = "Add an address with English letters or numbers, e.g. my-page.";
    return "";
  }
  const taken = (await listItems(collection)).some((item) => item.slug === slug && item.id !== id);
  if (taken) errors.slug = "Another page already uses this address.";
  return slug;
}

export async function saveServiceAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};
  const title = text(formData.get("title"), 80);
  if (!title) errors.title = "Give the service a name.";
  const image = imageRef(formData.get("image"));
  if (image === null) errors.image = "Use an uploaded picture or an https:// address.";
  else if (!image) errors.image = "Add a picture.";

  try {
    const slug = await pageSlug("services", id, text(formData.get("slug"), 120), title, errors);
    if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

    await saveItem("services", id, {
      title,
      slug,
      tagline: text(formData.get("tagline"), 240),
      description: text(formData.get("description"), 2000),
      offerings: lines(formData.get("offerings"), 16, 80),
      image: image as string,
      published: formData.get("published") === "on",
    });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  redirect("/admin/services");
}

/* ------------------------------------------------------------------ */
/* Research                                                            */
/* ------------------------------------------------------------------ */

export async function saveResearchAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData.get("id"), 64) || null;
  const errors: Record<string, string> = {};
  const title = text(formData.get("title"), 160);
  if (!title) errors.title = "Give the article a title.";
  const image = imageRef(formData.get("image"));
  if (image === null) errors.image = "Use an uploaded picture or an https:// address.";
  const linkUrl = linkRef(formData.get("linkUrl"), "");
  if (linkUrl === null) errors.linkUrl = "Use a page on this site or an https:// address.";
  const date = text(formData.get("date"), 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) errors.date = "Choose a date.";
  const blocks = parseBlocks(formData.get("blocks"));
  if (!blocks) return { ok: false, message: "The article could not be read. Try again." };
  const tags = [
    ...new Map(
      text(formData.get("tags"), 400)
        .split(",")
        .map((tag) => tag.trim().slice(0, 28))
        .filter(Boolean)
        .map((tag) => [tag.toLowerCase(), tag]),
    ).values(),
  ].slice(0, 8);

  let savedId: string;
  try {
    const slug = await pageSlug("research", id, text(formData.get("slug"), 120), title, errors);
    if (Object.keys(errors).length) return { ok: false, errors, message: "Check the highlighted fields." };

    const saved = await saveItem("research", id, {
      title,
      slug,
      summary: text(formData.get("summary"), 320),
      kind: text(formData.get("kind"), 30) || "Article",
      tags,
      author: text(formData.get("author"), 80),
      date,
      image: image as string,
      imageRatio: ratioOf(Number(formData.get("imageRatio"))),
      linkUrl: linkUrl as string,
      linkLabel: text(formData.get("linkLabel"), 40),
      blocks,
      published: formData.get("published") === "on",
    });
    savedId = saved.id;
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  if (savedId !== id) redirect(`/admin/research/${savedId}`);
  return { ok: true, message: "Saved." };
}

/* ------------------------------------------------------------------ */
/* Page headings                                                       */
/* ------------------------------------------------------------------ */

export async function savePageTextAction(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const page = text(formData.get("page"), 20) as TextPage;
  if (!TEXT_PAGES.includes(page)) return { ok: false };
  const title = text(formData.get("title"), 40);
  if (!title) return { ok: false, errors: { title: "Add a heading." } };
  try {
    await savePageText(page, {
      title,
      eyebrow: text(formData.get("eyebrow"), 60),
      intro: text(formData.get("intro"), 400),
    });
  } catch (error) {
    return failure(error);
  }
  contentChanged();
  return { ok: true, message: "Saved." };
}
