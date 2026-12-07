// Preview only: bring the thing the editor asked about into view and mark it.
const plain = (s) =>
  String(s || "")
    .replace(/<[^>]+>/g, " ")
    .split("{{")[0]
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .slice(0, 60);

const visible = (el) => el.getClientRects().length > 0;

// The deepest visible element that contains the text.
function byText(text, root) {
  const needle = plain(text);
  if (!needle) return null;
  let found = null;
  for (const el of root.querySelectorAll("*"))
    if (visible(el) && contains(el, needle) && (!found || found.contains(el))) found = el;
  return found;
}
const contains = (el, needle) =>
  el.textContent.replace(/\s+/g, " ").toLowerCase().includes(needle);

const waitFor = (get, tries = 60) =>
  new Promise((resolve) => {
    const look = () => {
      const result = get();
      if (result || !tries--) resolve(result);
      else setTimeout(look, 100);
    };
    look();
  });

function mark(el) {
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  const before = el.style.cssText;
  el.style.outline = "4px solid #ff9f1a";
  el.style.outlineOffset = "4px";
  setTimeout(() => (el.style.cssText = before), 4000);
}

export async function spotlight() {
  let show;
  try {
    show = JSON.parse(new URLSearchParams(location.search).get("show"));
  } catch {
    return;
  }
  if (!show) return;
  // The prerendered page is on screen before Vue takes over; wait for the live one.
  const page = await waitFor(
    () => document.querySelector("#app")?.__vue_app__ && document.querySelector(".page"),
  );
  if (!page) return;

  for (const label of show.press || []) {
    const button = [...page.querySelectorAll("button")].find((b) => plain(b.textContent) === plain(label));
    // An accordion that is already open must not be closed again.
    if (button && button.getAttribute("aria-expanded") !== "true") button.click();
  }
  // Let the page redraw, or the old tab's text would be marked.
  if (show.press) await new Promise((resolve) => setTimeout(resolve, 150));
  if (!show.selector && !show.find) return;
  const el = await waitFor(() => {
    if (show.selector) return document.querySelector(show.selector);
    const root = show.within ? document.querySelector(show.within) : document.querySelector("#app");
    return root && byText(show.find, root);
  }, 30);
  if (el) mark(el);
}
