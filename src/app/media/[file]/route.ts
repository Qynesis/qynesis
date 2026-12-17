import { readMedia } from "@/lib/cms/store";

/**
 * Serves pictures uploaded in the admin panel. File names are random and never
 * reused (a new upload gets a new name), so responses are cached for a year,
 * on Vercel's CDN as well (s-maxage).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const media = await readMedia(file).catch((error) => {
    console.error("[media] read failed", file, error);
    return null;
  });
  if (!media) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": media.contentType,
      "Content-Length": String(media.bytes.length),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
