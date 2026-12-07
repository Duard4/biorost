// The build writes its commit into /version.json; seeing ours there means the
// new site is online. Gives up after "minutes".
export async function waitForSite(commit, { minutes = 12, every = 20000, get = fetch } = {}) {
  const until = Date.now() + minutes * 60000;
  while (Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, every));
    try {
      const response = await get(`/version.json?t=${Date.now()}`, { cache: "no-store" });
      if ((await response.json()).commit === commit) return true;
    } catch {
      // Not there yet, or no connection for a moment.
    }
  }
  return false;
}
