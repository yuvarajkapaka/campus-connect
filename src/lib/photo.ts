/** Photos are shrunk in the browser first (see shrinkPhoto), so anything bigger than this did not come from our form. */
export const MAX_PHOTO_BYTES = 600_000;

const SIGNATURES: [mime: string, matches: (b: Buffer) => boolean][] = [
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/webp", (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"],
];

/**
 * Decodes a data: URL sent by the report form. The type is read from the bytes, never from
 * what the client claims, because it becomes the Content-Type we serve the file with.
 */
export function parsePhoto(dataUrl: unknown) {
  const match = /^data:image\/[a-z+]+;base64,([A-Za-z0-9+/]+=*)$/.exec(String(dataUrl));
  if (!match) return null;
  const data = Buffer.from(match[1], "base64");
  if (data.length < 100 || data.length > MAX_PHOTO_BYTES) return null;
  const mime = SIGNATURES.find(([, matches]) => matches(data))?.[0];
  return mime ? { mime, data } : null;
}
