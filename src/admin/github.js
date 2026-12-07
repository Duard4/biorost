// Publishing: one commit to the live branch, only with the files that changed.
import { FILES } from "./files.js";
import { same } from "./diff.js";

export const REPO = "Duard4/biorost";
export const BRANCH = "master";

export function client(token, fetcher = (...args) => fetch(...args)) {
  return async (path, options = {}) => {
    const res = await fetcher(`https://api.github.com/repos/${REPO}/${path}`, {
      ...options,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
    if (!res.ok) {
      const error = new Error(
        res.status === 401
          ? "GitHub не прийняв токен. Перевірте його."
          : res.status === 403 || res.status === 404
            ? "Токен не має доступу до репозиторію або до запису."
            : `GitHub відповів помилкою ${res.status}.`,
      );
      error.status = res.status;
      throw error;
    }
    return res.json();
  };
}

const decode = (base64) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

export async function readLive(api) {
  const head = (await api(`git/ref/heads/${BRANCH}`)).object.sha;
  const content = {};
  for (const [name, path] of Object.entries(FILES))
    content[name] = JSON.parse(decode((await api(`contents/${path}?ref=${head}`)).content));
  return { head, content };
}

// Sections edited both in the draft and on the live site since the draft began.
export const conflicts = (base, data, live) =>
  Object.keys(FILES).filter(
    // "small" is a lookup list that is merged, not a section someone writes.
    (n) => n !== "small" && !same(base[n], data[n]) && !same(base[n], live[n]) && !same(data[n], live[n]),
  );

// Live list plus what the draft added, without entries for photos no longer used.
export function mergeSmall(base, data, live) {
  const merged = { ...live.small };
  for (const [path, copy] of Object.entries(data.small || {}))
    if (base.small?.[path] !== copy) merged[path] = copy;
  const used = JSON.stringify(Object.keys(FILES).filter((n) => n !== "small").map((n) => data[n]));
  const live_ = JSON.stringify(Object.keys(FILES).filter((n) => n !== "small").map((n) => live[n]));
  return Object.fromEntries(
    Object.entries(merged).filter(([path]) => [used, live_].some((t) => t.includes(JSON.stringify(path)))),
  );
}

export const changedSections = (base, data) => Object.keys(FILES).filter((n) => !same(base[n], data[n]));

// New photos that the published content actually refers to.
export function usedImages(data, images, sections) {
  const text = JSON.stringify(sections.map((n) => data[n]));
  return Object.keys(images).filter((path) => text.includes(JSON.stringify(path)));
}

const toBase64 = async (blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

export async function publish(api, { base, data, images }) {
  const live = await readLive(api);
  const clash = conflicts(base, data, live.content);
  if (clash.length) {
    const error = new Error("conflict");
    error.sections = clash;
    error.live = live.content;
    throw error;
  }
  data = { ...data, small: mergeSmall(base, data, live.content) };
  const sections = changedSections(base, data).filter((n) => !same(data[n], live.content[n]));
  if (!sections.length) return { content: live.content };

  const post = (path, body, method = "POST") => api(path, { method, body: JSON.stringify(body) });
  const tree = sections.map((n) => ({
    path: FILES[n],
    mode: "100644",
    type: "blob",
    content: `${JSON.stringify(data[n], null, 2)}\n`,
  }));
  for (const path of usedImages(data, images, sections)) {
    const blob = await post("git/blobs", { content: await toBase64(images[path]), encoding: "base64" });
    tree.push({ path: `public${path}`, mode: "100644", type: "blob", sha: blob.sha });
  }
  const parent = await api(`git/commits/${live.head}`);
  const newTree = await post("git/trees", { base_tree: parent.tree.sha, tree });
  const commit = await post("git/commits", {
    message: `content: оновлення з адмін-панелі (${sections.join(", ")})`,
    tree: newTree.sha,
    parents: [live.head],
  });
  // force: false — if someone pushed in between, GitHub refuses instead of overwriting.
  await post(`git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, "PATCH");

  const content = { ...live.content };
  for (const n of sections) content[n] = data[n];
  return { content, commit: commit.sha };
}
