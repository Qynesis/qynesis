/**
 * next/image may only resize pictures from hosts listed in next.config. Pictures
 * from the admin panel are already resized on upload, or can come from any https
 * address, so those are served as they are.
 */
export const isOptimizable = (src: string) =>
  src.startsWith("https://images.unsplash.com/") || (src.startsWith("/") && !src.startsWith("/media/"));
