/* WSA PWA registration */
(function () {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .then(function (registration) {
        console.info("WSA PWA service worker registered.", registration.scope);
      })
      .catch(function (error) {
        console.warn("WSA PWA service worker registration failed:", error);
      });
  });
})();
