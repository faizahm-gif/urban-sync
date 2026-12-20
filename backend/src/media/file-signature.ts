/** The photo types the app accepts, with the file signature (magic bytes) each must start with. */
export const imageSignatures = {
  "image/jpeg": (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b: Buffer) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
} as const;

export type ImageType = keyof typeof imageSignatures;
export const imageTypes = Object.keys(imageSignatures) as ImageType[];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const imageExtensions: Record<ImageType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** The image type when the Content-Type is one we accept and the bytes really start with its signature, else null. */
export function checkedImageType(contentTypeHeader: string | undefined, body: unknown): ImageType | null {
  const contentType = contentTypeHeader?.split(";")[0].trim() ?? "";
  if (!Buffer.isBuffer(body) || !(contentType in imageSignatures)) return null;
  const type = contentType as ImageType;
  return imageSignatures[type](body) ? type : null;
}
