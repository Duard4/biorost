// Where on the site a piece of content is shown, for the "eye" buttons.
// trail: section name, then field names and list items down to the thing.
// Result: page to open, buttons to press there, and what to point at.
const PAGES = {
  home: "/", categories: "/", about: "/about", products: "/products",
  maps: "/maps", news: "/news", contacts: "/contacts", footer: "/",
};

export function where(trail, value) {
  const [section, ...rest] = trail;
  const items = rest.filter((s) => typeof s === "object");
  const names = rest.filter((s) => typeof s === "string");
  const [item, child] = items;
  const text = typeof value === "string" ? value : undefined;

  switch (section) {
    case "products":
      return { to: item ? `/products?product=${encodeURIComponent(item.id)}` : "/products" };
    case "news":
      return item ? { to: "/news", press: [item.title], find: item.title, within: ".article" } : { to: "/news" };
    case "maps":
      return item ? { to: "/maps", press: [item.name, child?.name].filter(Boolean), find: child?.name, within: ".maps__table" } : { to: "/maps" };
    case "managers":
      return item ? { to: "/about", find: item.name, within: ".team" } : { to: "/about", selector: ".team" };
    case "vacancies":
      return item ? { to: "/about", press: [item.title], find: item.title, within: ".vac" } : { to: "/about", selector: ".vac" };
    case "certificates":
      return { to: "/about", selector: ".cert" };
    case "images":
      return { to: "/", selector: names[0] === "story" ? ".story__media" : ".hero__media" };
    case "contacts":
      if (item) return { to: "/contacts", find: item.name || item.role, within: ".phones" };
      if (names[0] === "productionAddressFooter") return { to: "/contacts", find: text, within: "footer" };
      return { to: "/contacts", find: text };
    case "about":
      // The tab title is not on the page itself.
      if (names[0] === "title") return null;
      if (item) return { to: "/about", press: [item.category], find: item.category };
      return { to: "/about", find: names[0] === "founded" ? String(value ?? "") : text };
    case "texts":
      if (!names.length) return { to: "/" };
      return { to: PAGES[names[0]], find: text, within: names[0] === "footer" ? "footer" : undefined };
    default:
      return { to: "/" };
  }
}

export function previewLink({ to, ...show }) {
  const url = new URL(to, "https://x");
  url.searchParams.set("preview", "1");
  url.searchParams.set("show", JSON.stringify(show));
  return url.pathname + url.search;
}
