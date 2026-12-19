const MAX_SIDE = 1600;

export type ResizedPhoto = { blob: Blob; width: number; height: number };

/**
 * Re-encodes a photo as a JPEG of at most 1600 px on its longest side, before upload (AGENTS.md section 11).
 * This also turns formats the server refuses, such as HEIC or AVIF, into JPEG when the browser can read them.
 */
export async function resizePhoto(file: File): Promise<ResizedPhoto> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("This browser could not re-encode the photo.");
  return { blob, width, height };
}
