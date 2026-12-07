import { previewRequested, applyDraft, showPreviewBar } from "./js/preview";

async function start() {
  const preview = previewRequested();
  if (preview) {
    await applyDraft();
    showPreviewBar();
  }
  await import("./app");
  if (preview) (await import("./js/spotlight")).spotlight();
}

start();
