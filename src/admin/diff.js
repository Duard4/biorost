// Turns "before" and "after" into the list of changes shown before publishing.
import { itemTitle, SECTIONS } from "./schema.js";
import { COLORS } from "../js/theme.js";

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const key = (item) => item.id || item.title || item.name || item.category;
const short = (v) => {
  const s = (Array.isArray(v) ? v.join(", ") : String(v ?? "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return s.length > 70 ? `${s.slice(0, 70)}…` : s || "порожньо";
};

// "at" and "value" say where the change can be seen on the site.
function walk(field, before, after, path, out, at) {
  if (same(before, after)) return;
  if (field.type === "theme") {
    for (const c of COLORS)
      if (before?.[c.key] !== after?.[c.key])
        out.push({ kind: "change", at, text: `${path.join(" › ")}: ${c.label}: ${before?.[c.key] || "стандартний"} → ${after?.[c.key] || "стандартний"}` });
  } else if (field.type === "group") {
    for (const f of field.fields) walk(f, before?.[f.name], after?.[f.name], [...path, f.label], out, [...at, f.name]);
  } else if (field.type === "list") {
    const old = new Map((before || []).map((item) => [key(item), item]));
    const kept = [];
    for (const item of after || []) {
      const prev = old.get(key(item));
      if (!prev) {
        out.push({ kind: "add", at: [...at, item], text: `${path.join(" › ")}: додано «${itemTitle(item)}»` });
        continue;
      }
      old.delete(key(item));
      kept.push(key(item));
      for (const f of field.fields) walk(f, prev[f.name], item[f.name], [...path, itemTitle(item), f.label], out, [...at, item, f.name]);
    }
    for (const item of old.values())
      out.push({ kind: "remove", at: [at[0]], text: `${path.join(" › ")}: видалено «${itemTitle(item)}»` });
    const order = (before || []).map(key).filter((k) => kept.includes(k));
    if (!same(order, kept)) out.push({ kind: "change", at, text: `${path.join(" › ")}: змінено порядок` });
  } else {
    // Long texts are cut for display; say so when the cut hides the difference.
    const a = short(before);
    const b = short(after);
    const detail = field.type === "image" ? "нове фото" : a === b ? "змінено текст" : `«${a}» → «${b}»`;
    out.push({ kind: "change", at, value: after, text: `${path.join(" › ")}: ${detail}` });
  }
}

export function changes(before, after) {
  const out = [];
  // A phone copy replaced on its own: the photo itself did not change.
  const published = JSON.stringify(Object.entries(before).filter(([name]) => name !== "small"));
  for (const [path, copy] of Object.entries(after.small || {}))
    if (before.small?.[path] !== copy && published.includes(JSON.stringify(path)))
      out.push({ kind: "change", text: `Фото для телефонів замінено: ${path.split("/").pop()}` });
  for (const section of SECTIONS) {
    const found = out.length;
    walk(section, before[section.name], after[section.name], [section.label], out, [section.name]);
    // Never report "no changes" for a section whose data differs.
    if (found === out.length && !same(before[section.name], after[section.name]))
      out.push({ kind: "change", at: [section.name], text: `${section.label}: змінено` });
  }
  return out;
}
