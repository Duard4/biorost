// The draft lives only in this browser (IndexedDB), photos included.
const open = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open("biorost-admin", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", mode);
    const req = action(tx.objectStore("kv"));
    tx.oncomplete = () => (db.close(), resolve(req.result));
    tx.onerror = tx.onabort = () => (db.close(), reject(tx.error));
  });
}

// draft = { base, data, images: { "/assets/...": Blob }, savedAt }
export const loadDraft = () => run("readonly", (s) => s.get("draft"));
export const saveDraft = (draft) => run("readwrite", (s) => s.put(draft, "draft"));
export const clearDraft = () => run("readwrite", (s) => s.delete("draft"));
