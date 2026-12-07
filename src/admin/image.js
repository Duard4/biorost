// Guard rails for photos: only real images, shrunk to a sensible size.
const MB = 1024 * 1024;
export const LIMITS = {
  input: 15 * MB, // larger originals are refused outright
  output: 500 * 1024, // what may reach the site
  wideOutput: 800 * 1024, // the same for full-width photos
  side: 1600, // longest side after shrinking
  minSide: 600, // smaller than this looks blurry
};
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const HOW = "Стисніть фото на https://squoosh.app (формат WEBP або JPG, ширина до 1600 px) і завантажте ще раз.";

export const size = (bytes) =>
  bytes >= MB ? `${(bytes / MB).toFixed(1)} МБ` : `${Math.round(bytes / 1024)} КБ`;

// Returns the reason a file cannot be used, or null.
export function refusal(file) {
  if (file.type.startsWith("video/"))
    return "Це відео. На сайт можна додавати лише фото: JPG, PNG або WEBP.";
  if (/\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type))
    return "Формат HEIC (iPhone) не підтримується. Збережіть фото як JPG або перетворіть на https://squoosh.app.";
  if (!TYPES.includes(file.type)) return "Підходять лише фото JPG, PNG або WEBP.";
  if (file.size > LIMITS.input)
    return `Фото занадто важке: ${size(file.size)}, а можна до ${size(LIMITS.input)}.\n${HOW}`;
  return null;
}

const encode = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

function draw(bitmap, side, background) {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Best quality that fits the limit: first lower the quality, then the size.
async function compress(bitmap, sides, limit) {
  for (const side of sides) {
    for (const quality of [0.85, 0.78, 0.7]) {
      let blob = await encode(draw(bitmap, side), "image/webp", quality);
      // Safari cannot write WEBP and silently returns PNG.
      if (blob.type !== "image/webp")
        blob = await encode(draw(bitmap, side, "#fff"), "image/jpeg", quality);
      if (blob.size <= limit) return blob;
    }
  }
  return null;
}

// wide: full-width photos and documents. small: also make a copy of that size
// for phones. side: the file is itself the phone copy.
export async function prepare(file, { wide = false, small = 0, side = 0 } = {}) {
  const reason = refusal(file);
  if (reason) throw new Error(reason);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Файл пошкоджений або це не фото.");
  }
  const longest = Math.max(bitmap.width, bitmap.height);
  const tooSmall = longest < (side ? side * 0.6 : wide ? 1200 : LIMITS.minSide);
  const sides = side ? [side, side * 0.8] : wide ? [2000, 1600, 1300] : [LIMITS.side, 1300, 1000];
  const blob = await compress(bitmap, sides, wide ? LIMITS.wideOutput : LIMITS.output);
  if (!blob) throw new Error(`Це фото не вдалося достатньо стиснути.\n${HOW}`);
  const copy = small && longest > small ? await compress(bitmap, [small], LIMITS.output) : null;
  return {
    blob,
    copy,
    extension: blob.type === "image/webp" ? "webp" : "jpg",
    warning: tooSmall
      ? `Фото маленьке (${bitmap.width}×${bitmap.height}) і на сайті може виглядати нечітко.`
      : "",
    summary: `${size(file.size)} → ${size(blob.size)}${copy ? `, для телефонів ${size(copy.size)}` : ""}`,
  };
}
