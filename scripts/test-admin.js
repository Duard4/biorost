import { waitForSite } from "../src/admin/deploy.js";
import { safeUrl } from "../src/admin/html.js";
import { validate } from "../src/js/validate.js";
import { where, previewLink } from "../src/admin/where.js";
// Publishing logic against a fake GitHub. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FILES } from "../src/admin/files.js";
import { client, publish } from "../src/admin/github.js";
import { changes } from "../src/admin/diff.js";
import { refusal, LIMITS } from "../src/admin/image.js";
import { COLORS, readability } from "../src/js/theme.js";

const content = () =>
  Object.fromEntries(Object.entries(FILES).map(([k, p]) => [k, JSON.parse(fs.readFileSync(p, "utf8"))]));

function fakeGitHub(live, { refStatus = 200 } = {}) {
  const writes = [];
  const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });
  const fetcher = async (url, { method = "GET", body } = {}) => {
    const path = url.split(/\/repos\/[^/]+\/[^/]+\//)[1];
    if (method !== "GET") writes.push({ method, path, body: JSON.parse(body) });
    if (method === "PATCH") return reply({}, refStatus);
    if (path.startsWith("git/ref/")) return reply({ object: { sha: "head" } });
    if (path.startsWith("contents/")) {
      const file = path.slice("contents/".length).split("?")[0];
      const name = Object.keys(FILES).find((n) => FILES[n] === file);
      return reply({ content: Buffer.from(JSON.stringify(live[name])).toString("base64") });
    }
    if (path === "git/commits/head") return reply({ tree: { sha: "tree" } });
    return reply({ sha: `new-${writes.length}` });
  };
  return { api: client("fake", fetcher), writes };
}

test("sends only the changed section and the photos it uses, without force", async () => {
  const base = content();
  const data = structuredClone(base);
  data.products[0].title = "Нова назва";
  data.products[0].frontImage = "/assets/products/u-1.webp";
  const images = { "/assets/products/u-1.webp": new Blob(["x"]), "/assets/products/unused.webp": new Blob(["y"]) };
  const { api, writes } = fakeGitHub(base);
  await publish(api, { base, data, images });
  const tree = writes.find((w) => w.path === "git/trees").body.tree.map((f) => f.path);
  assert.deepEqual(tree, ["src/content/products.json", "public/assets/products/u-1.webp"]);
  assert.equal(writes.at(-1).path, "git/refs/heads/master");
  assert.equal(writes.at(-1).body.force, false);
});

test("sends nothing when the same section changed on the site", async () => {
  const base = content();
  const data = structuredClone(base);
  data.contacts.email = "mine@example.com";
  const live = structuredClone(base);
  live.contacts.email = "theirs@example.com";
  const { api, writes } = fakeGitHub(live);
  await assert.rejects(publish(api, { base, data, images: {} }), { sections: ["contacts"] });
  assert.equal(writes.length, 0);
});

test("keeps a change made on the site in another section", async () => {
  const base = content();
  const data = structuredClone(base);
  data.contacts.email = "mine@example.com";
  const live = structuredClone(base);
  live.news[0].title = "Змінено на сайті";
  const { api, writes } = fakeGitHub(live);
  const result = await publish(api, { base, data, images: {} });
  assert.equal(result.content.news[0].title, "Змінено на сайті");
  assert.deepEqual(writes.find((w) => w.path === "git/trees").body.tree.map((f) => f.path), ["src/content/contacts.json"]);
});

test("reports a push that happened in between", async () => {
  const base = content();
  const data = structuredClone(base);
  data.contacts.email = "mine@example.com";
  const { api } = fakeGitHub(base, { refStatus: 422 });
  await assert.rejects(publish(api, { base, data, images: {} }), { status: 422 });
});

test("lists additions, removals and edits", () => {
  const base = content();
  const data = structuredClone(base);
  const [gone] = data.products.splice(1, 1);
  data.contacts.phone = "+380 00 000 00 00";
  data.maps.crops[0].stages[0].products[0].rate = "99 л";
  const text = changes(base, data).map((c) => c.text);
  assert.equal(text.length, 3);
  assert.ok(text[0].includes(`видалено «${gone.title}»`));
  assert.ok(text.some((t) => t.includes("99 л")));
});

test("refuses video, HEIC, other files and huge photos", () => {
  const file = (name, type, size = 1000) => ({ name, type, size });
  assert.match(refusal(file("a.mp4", "video/mp4")), /відео/);
  assert.match(refusal(file("a.heic", "")), /HEIC/);
  assert.match(refusal(file("a.pdf", "application/pdf")), /JPG/);
  assert.match(refusal(file("a.jpg", "image/jpeg", LIMITS.input + 1)), /squoosh/);
  assert.equal(refusal(file("a.jpg", "image/jpeg")), null);
});

test("default colours are readable, white on white is not", () => {
  assert.deepEqual(readability({}), []);
  assert.ok(readability({ accent: "#ffffff" }).length);
});

test("lists a colour change and a text change", () => {
  const base = content();
  const data = structuredClone(base);
  data.theme.accent = "#112233";
  data.texts.news.title = "Інший заголовок";
  const text = changes(base, data).map((c) => c.text);
  assert.equal(text.length, 2);
  assert.ok(text.some((t) => t.includes("#112233") && t.includes(COLORS[1].label)));
});

test("publishes a new photo together with its phone copy, drops unused entries", async () => {
  const base = content();
  const data = structuredClone(base);
  data.certificates.push({ id: "c3", title: "Новий", image: "/assets/content-images/u-1.webp" });
  data.small["/assets/content-images/u-1.webp"] = "/assets/content-images/u-1-sm.webp";
  data.small["/assets/content-images/abandoned.webp"] = "/assets/content-images/abandoned-sm.webp";
  const images = Object.fromEntries(
    ["u-1", "u-1-sm", "abandoned", "abandoned-sm"].map((n) => [`/assets/content-images/${n}.webp`, new Blob([n])]),
  );
  const { api, writes } = fakeGitHub(base);
  await publish(api, { base, data, images });
  const tree = writes.find((w) => w.path === "git/trees").body.tree.map((f) => f.path).sort();
  assert.deepEqual(tree, [
    "public/assets/content-images/u-1-sm.webp",
    "public/assets/content-images/u-1.webp",
    "src/content/certificates.json",
    "src/content/small.json",
  ]);
});

test("every listed change points at a place on the site", () => {
  const base = content();
  const data = structuredClone(base);
  data.products[0].title = "Інша назва";
  data.texts.footer.tagline = "Новий підпис";
  data.news.pop();
  const links = changes(base, data).map((c) => previewLink(where(c.at, c.value)));
  assert.ok(links.some((l) => l.startsWith(`/products?product=${data.products[0].id}&preview=1`)));
  assert.ok(links.some((l) => l.includes("footer")));
  assert.ok(links.some((l) => l.startsWith("/news?preview=1")));
});

test("a vacancy needs a title and a description, and no vacancies is fine", () => {
  const data = content();
  data.vacancies = [];
  assert.deepEqual(validate(data, () => true), []);
  data.vacancies = [{ id: "x", title: "Агроном", description: "", skills: [] }];
  assert.equal(validate(data, () => true).length, 1);
});

test("rejects values that would break the contacts", () => {
  const data = content();
  data.contacts.phone = "дзвоніть";
  data.contacts.email = "нема";
  data.contacts.instagram = "https://instagram.com/biorost_zp";
  data.about.founded = 0;
  data.about.text = "  ";
  assert.equal(validate(data, () => true).length, 5);
});

test("only ordinary addresses survive in article links", () => {
  for (const bad of ["javascript:alert(1)", "java\tscript:alert(1)", " JAVA\nSCRIPT:x", "data:text/html,x", "vbscript:x"])
    assert.equal(safeUrl(bad), false, bad);
  for (const good of ["https://biorost.ua", "mailto:a@b.com", "tel:+380", "/products", "#form"])
    assert.equal(safeUrl(good), true, good);
});

test("knows when the published build is online", async () => {
  const answers = [{ commit: "old" }, { commit: "new" }];
  const get = async () => ({ json: async () => answers.shift() ?? { commit: "new" } });
  assert.equal(await waitForSite("new", { every: 1, get }), true);
  assert.equal(await waitForSite("other", { every: 5, minutes: 0.001, get }), false);
});
