// Preview mode: the real site, showing the draft saved in this browser.
// Only the person who has the draft can see it.
const KEY = "biorost-preview";

export function previewRequested() {
  const flag = new URLSearchParams(location.search).get("preview");
  if (flag === "1") sessionStorage.setItem(KEY, "1");
  if (flag === "0") sessionStorage.removeItem(KEY);
  return sessionStorage.getItem(KEY) === "1";
}

// Must run before the app modules are imported: they read the JSON once.
export async function applyDraft() {
  const [{ loadDraft }, { bundled }] = await Promise.all([
    import("../admin/store.js"),
    import("../admin/content.js"),
  ]);
  const draft = await loadDraft();
  if (!draft) return;

  const urls = {};
  for (const [path, blob] of Object.entries(draft.images))
    urls[path] = URL.createObjectURL(blob);
  const { cleanContent } = await import("../admin/html.js");
  const data = JSON.parse(JSON.stringify(cleanContent(draft.data, JSON.stringify(draft.base))), (key, value) =>
    typeof value === "string" && urls[value] ? urls[value] : value,
  );
  // The list of small copies is keyed by photo path, so the keys change too.
  if (data.small)
    data.small = Object.fromEntries(Object.entries(data.small).map(([k, v]) => [urls[k] || k, v]));

  for (const [key, target] of Object.entries(bundled)) {
    if (!data[key]) continue; // a draft saved by an older editor
    if (Array.isArray(target)) target.splice(0, target.length, ...data[key]);
    else {
      // Removed keys matter: a colour reset to default must disappear.
      for (const old of Object.keys(target)) delete target[old];
      Object.assign(target, data[key]);
    }
  }
}

export function showPreviewBar() {
  const bar = document.createElement("div");
  bar.style.cssText =
    "position:fixed;left:12px;bottom:12px;z-index:9999;display:flex;gap:12px;align-items:center;" +
    "padding:10px 16px;border-radius:99px;background:#222;color:#fff;font:600 14px system-ui;box-shadow:0 4px 20px #0005";
  bar.innerHTML =
    'Чорновик: відвідувачі цього не бачать <a href="/admin-biorost/" style="color:#ffd27a">До редактора</a>';
  // The editor is usually still open in the tab that opened this one, and it
  // refuses to run twice: going back means closing the preview.
  bar.querySelector("a").addEventListener("click", (event) => {
    if (!window.opener || window.opener.closed) return;
    event.preventDefault();
    window.close();
  });
  document.body.append(bar);
}
