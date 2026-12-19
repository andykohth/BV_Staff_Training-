const ASSET_PREFIX = "/__cursor/assets";

export function slideUrl(imagePath: string): string {
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://") || imagePath.startsWith("/")) {
    return imagePath;
  }
  return `${ASSET_PREFIX}/${imagePath.replace(/^\/+/, "")}`;
}

export function videoUrl(filename: string): string {
  if (filename.startsWith("http://") || filename.startsWith("https://") || filename.startsWith("/")) {
    return filename;
  }
  const clean = filename.replace(/^videos\//, "");
  return `${ASSET_PREFIX}/videos/${clean}`;
}

export function mediaApiUrl(id: string): string {
  return `/api/media/${id}`;
}
