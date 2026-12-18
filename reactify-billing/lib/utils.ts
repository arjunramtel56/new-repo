export { cn } from "cn"

// Only http(s) links and site-relative paths are safe to show as an image.
// Refuse other schemes such as javascript: or data:.
export function safeImageUrl(value: string | null | undefined): string | null {
  const url = value?.trim()
  if (!url) return null
  if (url.startsWith("/") && !url.startsWith("//")) return url
  if (url.startsWith("https://") || url.startsWith("http://")) return url
  return null
}
