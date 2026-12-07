// Products and managers are edited in the admin panel (/admin-biorost/).
// This module only shapes the JSON into what the components expect.
import products from "../content/products.json";
import people from "../content/managers.json";
import { CATEGORIES } from "./validate";

export const items = products.map((p) => ({
  ...p,
  // Products added in the editor have no id; the title is used in links instead.
  id: p.id || p.title,
  type: p.type.join(" "),
}));

export const types = CATEGORIES;

export const managers = people.map((m) => ({
  ...m,
  contact: [m.email, ...m.phones.map((p) => p.replace(/\s/g, ""))].join(" "),
}));
