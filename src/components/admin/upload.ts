/**
 * Browser-side picture upload: resizes to at most `maxSide` pixels on the long
 * side and re-encodes as WebP (JPEG where the browser can't make WebP), so
 * phone photos of 10 MB+ arrive as a few hundred KB, well within Vercel's
 * request limit. GIFs are sent as they are, to keep their animation.
 */

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

async function shrink(file: File, maxSide: number): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await encode("image/webp", 0.86);
  // Browsers that can't encode WebP hand back a PNG instead. Keep PNGs as PNG
  // there (logos need their transparency), everything else becomes JPEG.
  if (webp && webp.type === "image/webp") return webp;
  const fallbackType = file.type === "image/png" ? "image/png" : "image/jpeg";
  return (await encode(fallbackType, 0.88)) ?? file;
}

export async function uploadPicture(file: File, maxSide = 2400): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a picture (JPG, PNG, WebP, AVIF or GIF).");
  const body = await shrink(file, maxSide).catch(() => file);
  if (body.size > MAX_UPLOAD_BYTES) throw new Error("That picture is too large, even after resizing (4 MB at most).");

  const form = new FormData();
  form.append("file", body, file.name);
  const response = await fetch("/api/admin/upload", { method: "POST", body: form });
  const result = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !result.url) throw new Error(result.error ?? "The upload failed. Try again.");
  return result.url;
}

/** Width / height of a picture, so pages can reserve its exact shape. */
export function pictureRatio(src: string): Promise<number> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1.6);
    image.onerror = () => resolve(1.6);
    image.src = src;
  });
}
