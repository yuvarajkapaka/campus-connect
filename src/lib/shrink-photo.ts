const SIDE = 720;

/**
 * Crops a photo to the square a polaroid shows and shrinks it, in the browser, before upload.
 * Redrawing it also drops the metadata phones embed, including where it was taken.
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const edge = Math.min(image.width, image.height);
  const side = Math.min(SIDE, edge);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = "#fff"; // JPEG has no transparency; without this, clear areas turn black.
  ctx.fillRect(0, 0, side, side);
  ctx.drawImage(image, (image.width - edge) / 2, (image.height - edge) / 2, edge, edge, 0, 0, side, side);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
