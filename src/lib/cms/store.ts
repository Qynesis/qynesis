import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import { dbPruneMedia, dbRead, dbReadMedia, dbSaveMedia, dbUpdate, isDatabaseConfigured } from "./db";
import { PAGE_TEXT_DEFAULTS, seedFor } from "./seed";
import { COLLECTIONS, type CollectionKey, type CollectionTypes, type PageText, type PageTexts, type TextPage } from "./types";

/**
 * Storage for everything the admin panel saves.
 *
 * - With a database (DATABASE_URL / POSTGRES_URL): Postgres, see db.ts.
 * - Without one, locally: JSON files and pictures in ./data (git-ignored).
 * - Without one on Vercel: read-only. The site shows the built-in content and
 *   saving explains how to connect a database (Vercel's disk is not kept).
 */

export type StorageMode = "database" | "files" | "read-only";

export function storageMode(): StorageMode {
  if (isDatabaseConfigured()) return "database";
  return process.env.VERCEL ? "read-only" : "files";
}

export class ReadOnlyStorageError extends Error {
  constructor() {
    super(
      "Saving is turned off because no database is connected. In Vercel, open the project → Storage → create a Neon database and connect it, then redeploy.",
    );
    this.name = "ReadOnlyStorageError";
  }
}

const DATA_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

/* ------------------------------------------------------------------ */
/* JSON documents                                                      */
/* ------------------------------------------------------------------ */

const locks = new Map<string, Promise<unknown>>();

/** Runs `task` after every earlier task queued for the same key. */
function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  const next = previous.then(task, task);
  locks.set(
    key,
    next.catch(() => undefined),
  );
  return next;
}

async function readFileJson<T>(key: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, `${key}.json`), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function writeFileJson(key: string, data: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, `${key}.json`);
  const temp = `${target}.${randomUUID()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temp, target);
}

async function readDocument<T>(key: string): Promise<T | null> {
  const mode = storageMode();
  if (mode === "database") return dbRead<T>(key);
  if (mode === "files") return readFileJson<T>(key);
  return null;
}

/** Read-modify-write under a lock (a row lock in Postgres, a queue for files). */
function updateDocument<T, R>(
  key: string,
  initial: () => T,
  mutate: (current: T) => { next: T; result: R },
): Promise<R> {
  const mode = storageMode();
  if (mode === "read-only") return Promise.reject(new ReadOnlyStorageError());
  if (mode === "database") return dbUpdate(key, initial, mutate);
  return withLock(key, async () => {
    const current = (await readFileJson<T>(key)) ?? initial();
    const { next, result } = mutate(current);
    await writeFileJson(key, next);
    return result;
  });
}

/* ------------------------------------------------------------------ */
/* Lists                                                               */
/* ------------------------------------------------------------------ */

type Item<K extends CollectionKey> = CollectionTypes[K];

export async function listItems<K extends CollectionKey>(key: K): Promise<Item<K>[]> {
  return (await readDocument<Item<K>[]>(key)) ?? seedFor(key);
}

export async function findItem<K extends CollectionKey>(key: K, id: string): Promise<Item<K> | undefined> {
  return (await listItems(key)).find((item) => item.id === id);
}

/** Saves an item: replaces the one with `id`, or adds a new one at the end. */
export function saveItem<K extends CollectionKey>(
  key: K,
  id: string | null,
  input: Omit<Item<K>, "id">,
): Promise<Item<K>> {
  return updateDocument<Item<K>[], Item<K>>(
    key,
    () => seedFor(key),
    (current) => {
      if (id && current.some((item) => item.id === id)) {
        const saved = { ...input, id } as Item<K>;
        return { next: current.map((item) => (item.id === id ? saved : item)), result: saved };
      }
      const created = { ...input, id: randomUUID() } as Item<K>;
      return { next: [...current, created], result: created };
    },
  );
}

export function patchItem<K extends CollectionKey>(key: K, id: string, patch: Partial<Item<K>>): Promise<void> {
  return updateDocument<Item<K>[], void>(
    key,
    () => seedFor(key),
    (current) => ({
      next: current.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
      result: undefined,
    }),
  );
}

export function moveItem<K extends CollectionKey>(key: K, id: string, direction: "up" | "down"): Promise<void> {
  return updateDocument<Item<K>[], void>(
    key,
    () => seedFor(key),
    (current) => {
      const next = [...current];
      const index = next.findIndex((item) => item.id === id);
      const swapWith = direction === "up" ? index - 1 : index + 1;
      if (index >= 0 && swapWith >= 0 && swapWith < next.length) {
        [next[index], next[swapWith]] = [next[swapWith], next[index]];
      }
      return { next, result: undefined };
    },
  );
}

export function deleteItem<K extends CollectionKey>(key: K, id: string): Promise<void> {
  return updateDocument<Item<K>[], void>(
    key,
    () => seedFor(key),
    (current) => ({ next: current.filter((item) => item.id !== id), result: undefined }),
  );
}

/* ------------------------------------------------------------------ */
/* Page headings                                                       */
/* ------------------------------------------------------------------ */

const PAGE_TEXT_KEY = "pageTexts";

export async function readPageTexts(): Promise<PageTexts> {
  const stored = await readDocument<Partial<PageTexts>>(PAGE_TEXT_KEY);
  return { ...PAGE_TEXT_DEFAULTS, ...stored };
}

export function savePageText(page: TextPage, value: PageText): Promise<void> {
  return updateDocument<Partial<PageTexts>, void>(
    PAGE_TEXT_KEY,
    () => ({}),
    (current) => ({ next: { ...current, [page]: value }, result: undefined }),
  );
}

/* ------------------------------------------------------------------ */
/* Uploaded pictures                                                   */
/* ------------------------------------------------------------------ */

export const IMAGE_TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png",
  avif: "image/avif",
  gif: "image/gif",
};

export const MEDIA_FILE_PATTERN = /^[a-f0-9-]{36}\.(webp|jpg|png|avif|gif)$/;
export const MEDIA_PREFIX = "/media/";

export async function saveMedia(extension: string, bytes: Buffer): Promise<string> {
  const mode = storageMode();
  if (mode === "read-only") throw new ReadOnlyStorageError();
  const file = `${randomUUID()}.${extension}`;
  if (mode === "database") {
    await dbSaveMedia(file, IMAGE_TYPES[extension], bytes);
  } else {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, file), bytes);
  }
  return `${MEDIA_PREFIX}${file}`;
}

export async function readMedia(file: string): Promise<{ contentType: string; bytes: Buffer } | null> {
  if (!MEDIA_FILE_PATTERN.test(file)) return null;
  const mode = storageMode();
  if (mode === "database") return dbReadMedia(file);
  if (mode === "read-only") return null;
  try {
    const bytes = await fs.readFile(path.join(UPLOAD_DIR, file));
    return { contentType: IMAGE_TYPES[file.split(".").pop() as string], bytes };
  } catch {
    return null;
  }
}

/**
 * Removes uploaded pictures that no list uses any more (replaced or deleted).
 * Only files older than two days, so pictures uploaded into a long article that
 * has not been saved yet are not removed while it is being written.
 */
export async function pruneUnusedMedia(minAgeMs = 48 * 60 * 60 * 1000): Promise<void> {
  const mode = storageMode();
  if (mode === "read-only") return;
  const lists = await Promise.all(COLLECTIONS.map((key) => listItems(key)));
  const used = new Set<string>();
  const json = JSON.stringify(lists);
  for (const match of json.matchAll(/\/media\/([a-f0-9-]{36}\.(?:webp|jpg|png|avif|gif))/g)) used.add(match[1]);

  if (mode === "database") return dbPruneMedia(used, minAgeMs);
  let files: string[] = [];
  try {
    files = await fs.readdir(UPLOAD_DIR);
  } catch {
    return;
  }
  const cutoff = Date.now() - minAgeMs;
  await Promise.all(
    files
      .filter((file) => MEDIA_FILE_PATTERN.test(file) && !used.has(file))
      .map(async (file) => {
        const full = path.join(UPLOAD_DIR, file);
        const stat = await fs.stat(full).catch(() => null);
        if (stat && stat.mtimeMs < cutoff) await fs.unlink(full).catch(() => undefined);
      }),
  );
}

/* ------------------------------------------------------------------ */
/* Admin sign-in state                                                 */
/* ------------------------------------------------------------------ */

export interface AuthState {
  /** Signs session cookies. Replaced on password change, which signs everyone out. */
  secret: string;
  /** Set once the built-in password has been changed */
  passwordHash: string | null;
}

const AUTH_KEY = "auth";
const newAuthState = (): AuthState => ({ secret: randomBytes(48).toString("base64url"), passwordHash: null });

/** The stored sign-in state, created on first use. Null when storage is read-only. */
export async function readAuthState(): Promise<AuthState | null> {
  if (storageMode() === "read-only") return null;
  const stored = await readDocument<AuthState>(AUTH_KEY);
  if (stored) return stored;
  return updateDocument<AuthState, AuthState>(AUTH_KEY, newAuthState, (current) => ({
    next: current,
    result: current,
  }));
}

export function setPasswordHash(passwordHash: string): Promise<AuthState> {
  return updateDocument<AuthState, AuthState>(AUTH_KEY, newAuthState, () => {
    const next = { secret: randomBytes(48).toString("base64url"), passwordHash };
    return { next, result: next };
  });
}
