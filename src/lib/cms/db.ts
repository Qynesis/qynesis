import "server-only";

import { Pool, type PoolClient } from "pg";

/**
 * Postgres (Neon) storage for the admin panel.
 *
 * Active when DATABASE_URL (or POSTGRES_URL) is set: connecting a Neon
 * database to the project in Vercel → Storage adds it automatically. Each
 * list (projects, stories …) is one JSON row in `cms_documents`; uploaded
 * pictures are rows in `cms_media`. Every change runs in a transaction that
 * locks its row, so two saves at once are applied one after the other.
 *
 * Tables are created automatically on first use.
 */

const globalForDb = globalThis as unknown as {
  qynesisPool?: Pool;
  qynesisReady?: Promise<void>;
  qynesisPoolUrl?: string;
};

export function databaseUrl(): string | undefined {
  const exact = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (exact) return exact;
  // Vercel's Storage → Connect can add a prefix (e.g. STORAGE_DATABASE_URL)
  const prefixed = Object.keys(process.env)
    .sort()
    .find((key) => /_(DATABASE_URL|POSTGRES_URL)$/.test(key) && process.env[key]);
  return prefixed ? process.env[prefixed] : undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(databaseUrl());
}

function pool(): Pool {
  const connection = databaseUrl() as string;
  // The URL changed (e.g. .env.local edited while `next dev` runs): reconnect
  if (globalForDb.qynesisPool && globalForDb.qynesisPoolUrl !== connection) {
    globalForDb.qynesisPool.end().catch(() => undefined);
    globalForDb.qynesisPool = undefined;
    globalForDb.qynesisReady = undefined;
  }
  if (!globalForDb.qynesisPool) {
    globalForDb.qynesisPoolUrl = connection;
    const url = new URL(connection);
    const noTls = url.searchParams.get("sslmode") === "disable";
    // TLS is set explicitly below with full certificate checks, whatever the
    // URL's own sslmode says
    url.searchParams.delete("sslmode");
    globalForDb.qynesisPool = new Pool({
      connectionString: url.toString(),
      ssl: noTls ? undefined : { rejectUnauthorized: true },
      max: Number(process.env.DATABASE_POOL_MAX) || 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    // Neon closes idle connections when it scales to zero; the pool reconnects
    globalForDb.qynesisPool.on("error", (error) => console.error("[db] idle client error", error.message));
  }
  return globalForDb.qynesisPool;
}

function ready(): Promise<void> {
  globalForDb.qynesisReady ??= pool()
    .query(
      `CREATE TABLE IF NOT EXISTS cms_documents (
         key        text PRIMARY KEY,
         value      jsonb NOT NULL,
         updated_at timestamptz NOT NULL DEFAULT now()
       );
       CREATE TABLE IF NOT EXISTS cms_media (
         file         text PRIMARY KEY,
         content_type text NOT NULL,
         bytes        bytea NOT NULL,
         created_at   timestamptz NOT NULL DEFAULT now()
       );`,
    )
    .then(() => undefined)
    .catch((error) => {
      globalForDb.qynesisReady = undefined; // retry on the next call
      throw error;
    });
  return globalForDb.qynesisReady;
}

/** The stored value for `key`, or null when it has never been written. */
export async function dbRead<T>(key: string): Promise<T | null> {
  await ready();
  const { rows } = await pool().query<{ value: T }>("SELECT value FROM cms_documents WHERE key = $1", [key]);
  return rows[0]?.value ?? null;
}

/**
 * Read-modify-write of one document inside a transaction that locks its row.
 * `initial` is the starting value when the document does not exist yet.
 */
export async function dbUpdate<T, R>(
  key: string,
  initial: () => T,
  mutate: (current: T) => { next: T; result: R },
): Promise<R> {
  await ready();
  const client: PoolClient = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO cms_documents (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING",
      [key, JSON.stringify(initial())],
    );
    const { rows } = await client.query<{ value: T }>("SELECT value FROM cms_documents WHERE key = $1 FOR UPDATE", [
      key,
    ]);
    const { next, result } = mutate(rows[0].value);
    await client.query("UPDATE cms_documents SET value = $2::jsonb, updated_at = now() WHERE key = $1", [
      key,
      JSON.stringify(next),
    ]);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function dbSaveMedia(file: string, contentType: string, bytes: Buffer): Promise<void> {
  await ready();
  await pool().query("INSERT INTO cms_media (file, content_type, bytes) VALUES ($1, $2, $3)", [
    file,
    contentType,
    bytes,
  ]);
}

export async function dbReadMedia(file: string): Promise<{ contentType: string; bytes: Buffer } | null> {
  await ready();
  const { rows } = await pool().query<{ content_type: string; bytes: Buffer }>(
    "SELECT content_type, bytes FROM cms_media WHERE file = $1",
    [file],
  );
  return rows[0] ? { contentType: rows[0].content_type, bytes: rows[0].bytes } : null;
}

/** Deletes pictures no list refers to any more, if older than `minAgeMs`. */
export async function dbPruneMedia(used: Set<string>, minAgeMs: number): Promise<void> {
  await ready();
  const { rows } = await pool().query<{ file: string }>(
    "SELECT file FROM cms_media WHERE created_at < now() - ($1 || ' milliseconds')::interval",
    [String(minAgeMs)],
  );
  const unused = rows.map((row) => row.file).filter((file) => !used.has(file));
  if (unused.length) await pool().query("DELETE FROM cms_media WHERE file = ANY($1)", [unused]);
}
