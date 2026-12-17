import "server-only";

import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { readAuthState, setPasswordHash } from "./store";

/**
 * Single-admin sign-in, built in (no environment variables to set).
 *
 * - The email is fixed below. The password starts as the built-in one, kept
 *   here only as a scrypt hash; once changed in Admin → Account, the new hash
 *   is stored with the content and replaces it.
 * - A successful sign-in sets an HMAC-signed, httpOnly cookie for 7 days. The
 *   signing key is random, created on first use and stored with the content;
 *   changing the password replaces it, which signs every session out.
 * - Every admin page, Server Action and upload checks the session itself.
 */

export const ADMIN_EMAIL = "admin@qynesis.com";
const BUILT_IN_PASSWORD_HASH =
  "scrypt$32768$8$1$PvD5JnGvZR-Zf7bGuxTQSA$GtLHqSHUUXlxK0CVaCuYwW365lBGpyk8CfkDP6vell5QTg_1cImNCy4FxvZ1Bh8mAzxAft9Ks3NeDxtKA--A8g";

const COOKIE_NAME = "qyn_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const SCRYPT = { N: 32768, r: 8, p: 1 };

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

export interface Session {
  email: string;
  expiresAt: number;
}

/** Constant-time comparison that does not leak the length of either value. */
function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, { ...SCRYPT, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64url"), hash.toString("base64url")].join("$");
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [scheme, N, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await scrypt(password, Buffer.from(salt, "base64url"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return timingSafeEqual(actual, expected);
}

/** False when nothing can be stored (Vercel without a database). */
export async function canSignIn(): Promise<boolean> {
  return (await readAuthState()) !== null;
}

export async function verifyCredentials(email: string, password: string): Promise<boolean> {
  const state = await readAuthState();
  if (!state) return false;
  // Check both, so a wrong email takes as long as a wrong password
  const emailOk = safeEqual(email.trim().toLowerCase(), ADMIN_EMAIL);
  const passwordOk = await passwordMatches(password, state.passwordHash ?? BUILT_IN_PASSWORD_HASH);
  return emailOk && passwordOk;
}

/** True while the built-in password is still in use. */
export async function usesBuiltInPassword(): Promise<boolean> {
  const state = await readAuthState();
  return !state?.passwordHash;
}

export async function createSession(): Promise<void> {
  const state = await readAuthState();
  if (!state) throw new Error("Sign-in needs storage");
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ email: ADMIN_EMAIL, expiresAt })).toString("base64url");
  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload, state.secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** The current admin session, or null. Memoised per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const state = await readAuthState();
  if (!state) return null;

  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, state.secret))) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (typeof session.email !== "string" || typeof session.expiresAt !== "number") return null;
    if (session.expiresAt < Date.now() || session.email !== ADMIN_EMAIL) return null;
    return session;
  } catch {
    return null;
  }
});

/** Use at the top of every admin page and Server Action. */
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** Checks the current password, stores the new one and signs everyone else out. */
export async function changePassword(current: string, next: string): Promise<boolean> {
  if (!(await verifyCredentials(ADMIN_EMAIL, current))) return false;
  await setPasswordHash(await hashPassword(next));
  await createSession(); // new signing key: keep this browser signed in
  return true;
}
