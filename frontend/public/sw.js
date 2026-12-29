// Keeps the app opening without a connection. Every deployment registers this file with its own
// version (?v=), which gets its own cache, so files of two versions never mix.
const PREFIX = "quickpad-";
const CACHE = PREFIX + new URL(self.location.href).searchParams.get("v");
const OFFLINE_PAGE = "/~offline";
const LOGO = "/icon.svg";

self.addEventListener("install", (event) => event.waitUntil(saveOfflinePage()));

self.addEventListener("activate", (event) =>
  event.waitUntil(
    Promise.all([
      removeOldCaches(),
      self.registration.navigationPreload?.enable(),
      self.clients.claim(),
    ]),
  ),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Pages always come from the network. Notes themselves are never stored here.
  if (request.mode === "navigate") event.respondWith(openPage(event));
  // Static file names change with their content, and the logo is saved again with each version.
  else if (url.pathname.startsWith("/_next/static/") || url.pathname === LOGO)
    event.respondWith(staticFile(request));
});

async function saveOfflinePage() {
  const cache = await caches.open(CACHE);
  const page = await fetch(OFFLINE_PAGE, { cache: "reload" });
  if (!page.ok) throw new Error("The offline page did not load");
  const html = await page.clone().text();
  const files = new Set(html.match(/static\/[\w./~%-]+\.(?:js|css|woff2)/g));
  await cache.addAll([LOGO, ...[...files].map((file) => `/_next/${file}`)]);
  await cache.put(OFFLINE_PAGE, page);
}

async function removeOldCaches() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)),
  );
}

async function openPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    return (await caches.match(OFFLINE_PAGE)) ?? Response.error();
  }
}

async function staticFile(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) void cache.put(request, response.clone());
  return response;
}
