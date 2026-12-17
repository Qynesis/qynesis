import { getSession } from "@/lib/cms/auth";
import { IMAGE_TYPES, ReadOnlyStorageError, saveMedia } from "@/lib/cms/store";

/**
 * Picture upload for the admin panel. The browser resizes pictures to WebP
 * before sending, so they stay well under Vercel's 4.5 MB request limit.
 */

const MAX_BYTES = 4 * 1024 * 1024;

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Looks at the first bytes to make sure the file is the format it claims to be. */
function matchesFormat(head: Buffer, extension: string): boolean {
  if (head.length < 12) return false;
  const ascii = (from: number, to: number) => head.subarray(from, to).toString("latin1");
  switch (extension) {
    case "jpg":
      return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case "png":
      return head.readUInt32BE(0) === 0x89504e47;
    case "gif":
      return ascii(0, 4) === "GIF8";
    case "webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "avif":
      return ascii(4, 8) === "ftyp" && ["avif", "avis", "mif1", "msf1"].includes(ascii(8, 12));
    default:
      return false;
  }
}

export async function POST(request: Request) {
  if (!(await getSession())) return fail(401, "You are signed out. Sign in and try again.");

  // The session cookie is SameSite=Lax; this is a second line against CSRF
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return fail(403, "Cross-site upload refused.");

  if (Number(request.headers.get("content-length")) > MAX_BYTES + 64 * 1024) {
    return fail(413, "That picture is too large (4 MB at most).");
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return fail(400, "The upload did not arrive. Try again.");
  }
  if (!(file instanceof File)) return fail(400, "Choose a picture to upload.");

  const extension = Object.keys(IMAGE_TYPES).find((key) => IMAGE_TYPES[key] === file.type);
  if (!extension) return fail(415, "Upload a JPG, PNG, WebP, AVIF or GIF picture.");
  if (file.size > MAX_BYTES) return fail(413, "That picture is too large (4 MB at most).");

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!matchesFormat(bytes, extension)) return fail(415, "That file is not a valid picture.");

  try {
    return Response.json({ url: await saveMedia(extension, bytes) });
  } catch (error) {
    if (error instanceof ReadOnlyStorageError) return fail(503, error.message);
    console.error("[upload] failed", error);
    return fail(500, "The picture could not be saved. Try again.");
  }
}
