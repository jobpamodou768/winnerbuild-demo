const CACHE = "winnerbuild-v03-action-feedback-r39";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./winnerbuild-action-receipts.js", "./winnerbuild-action-feedback.js", "./winnerbuild-v03-project-management.js", "./winnerbuild-academy.js", "./winnerbuild-academy-training.js", "./winnerbuild-v03-estimating.js", "./winnerbuild-v03-clients-contracts.js", "./winnerbuild-v03-workforce.js", "./winnerbuild-v03-project-schedule.js", "./winnerbuild-v03-project-delivery-controls.js", "./winnerbuild-v03-procurement-assets.js", "./winnerbuild-v03-c109-supplier-evaluation.js", "./winnerbuild-v03-reports.js", "./winnerbuild-v03-finance.js", "./winnerbuild-v03-calculator-centre.js", "./winnerbuild-v03-setting-out.js", "./winnerbuild-v03-precision-centre.js", "./winnerbuild-v03-technical-workflow.js", "./winnerbuild-v03-drawing-studio.js", "./winnerbuild-v03-plan-reader.js", "./winnerbuild-v03-drawing-editor.js", "./winnerbuild-v03-trade-plan-package.js", "./winnerbuild-v03-coordinated-starter-plans.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(FILES.map((file) => cache.add(file).catch(() => null)))));
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
  ));
  self.clients.claim();
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request).then((cached) =>
    cached || caches.match("./index.html")
  )));
});