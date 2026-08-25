(() => {
  "use strict";

  const installButton = document.getElementById("installApp");
  let deferredInstallPrompt = null;

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  if (installButton && !isStandalone() && isIOS) {
    installButton.classList.remove("hidden");
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (installButton && !isStandalone()) installButton.classList.remove("hidden");
  });

  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        const prompt = deferredInstallPrompt;
        deferredInstallPrompt = null;
        await prompt.prompt();
        await prompt.userChoice.catch(() => null);
        installButton.classList.add("hidden");
        return;
      }
      if (isIOS && !isStandalone()) {
        window.alert("To install on iPhone or iPad: open this page in Safari, tap Share, then choose Add to Home Screen.");
      }
    });
  }

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (installButton) installButton.classList.add("hidden");
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      const script = document.querySelector("script[data-sw-url]");
      const serviceWorkerUrl = script?.dataset.swUrl || "service-worker.js";
      navigator.serviceWorker.register(serviceWorkerUrl, { scope: "./" }).catch((error) => {
        console.warn("PWA service worker registration failed", error);
      });
    });
  }
})();
