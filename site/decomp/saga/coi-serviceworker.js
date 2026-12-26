if (typeof window === "undefined") {
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
  self.addEventListener("fetch", event => {
    // Only browsing contexts and workers need synthetic isolation headers.
    // Leave downloads to the browser so long OBB streams do not depend on
    // the service worker lifetime. Returning without respondWith bypasses it.
    if (!["document", "worker", "sharedworker"].includes(event.request.destination)) return;
    if (event.request.cache === "only-if-cached" && event.request.mode !== "same-origin") return;
    event.respondWith(fetch(event.request).then(response => {
      if (response.status === 0) return response;
      const headers = new Headers(response.headers);
      headers.set("Cross-Origin-Embedder-Policy", "require-corp");
      headers.set("Cross-Origin-Opener-Policy", "same-origin");
      headers.set("Cross-Origin-Resource-Policy", "same-origin");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }));
  });
} else {
  window.sagaIsolationReady = new Promise((resolve, reject) => {
    const reloadKey = "saga-isolation-reload";
    if (window.crossOriginIsolated) {
      sessionStorage.removeItem(reloadKey);
      resolve();
      return;
    }
    if (!window.isSecureContext || !("serviceWorker" in navigator)) {
      reject(new Error("This build needs service workers and a secure browser window. Open the HTTPS site in a normal window; private browsing may disable service workers."));
      return;
    }
    let reloading = false;
    function reloadWhenControlled() {
      if (!navigator.serviceWorker.controller || reloading) return;
      try {
        if (sessionStorage.getItem(reloadKey)) {
          reject(new Error("Browser isolation setup failed after reloading. Allow service workers/site storage for this site, then reload in a normal browser window."));
          return;
        }
        reloading = true;
        sessionStorage.setItem(reloadKey, "1");
        location.reload();
      } catch (error) {
        reject(error);
      }
    }
    navigator.serviceWorker.addEventListener("controllerchange", reloadWhenControlled);
    navigator.serviceWorker.register("./coi-serviceworker.js").then(reloadWhenControlled, error => {
      reject(new Error(`Browser isolation setup failed: ${error.message}. Allow service workers/site storage for this site and reload.`));
    });
  });
  window.sagaIsolationReady.catch(() => {});
}
