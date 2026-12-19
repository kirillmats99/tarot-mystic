export const STORY_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const STORY_IMAGE_TTL_MS = 15 * 60 * 1000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function isValidPngImage(image) {
  return Buffer.isBuffer(image) &&
    image.length >= PNG_SIGNATURE.length &&
    image.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
}
