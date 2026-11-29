(function () {
  function getBar() {
    return document.getElementById("pwaBar");
  }

  function getBtn() {
    return document.getElementById("installButton");
  }

  function getStatus() {
    return document.getElementById("pwaStatus");
  }

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true ||
      localStorage.getItem("rah_pwa_installed") === "1"
    );
  }

  function hideInstallUI() {
    window.__deferredPwaPrompt = null;
    const btn = getBtn();
    const bar = getBar();

    if (btn) {
      btn.style.setProperty("display", "none", "important");
      btn.disabled = true;
      btn.remove();
    }
    if (bar) {
      bar.setAttribute("hidden", "");
      bar.style.setProperty("display", "none", "important");
      bar.remove();
    }
  }

  function syncInstallUI(customMsg) {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }

    const bar = getBar();
    const btn = getBtn();
    const status = getStatus();
    if (!bar || !btn) return;

    bar.removeAttribute("hidden");
    bar.style.setProperty("display", "flex", "important");
    btn.style.setProperty("display", "inline-block", "important");
    btn.disabled = false;

    if (status && customMsg) {
      status.textContent = customMsg;
    } else if (status) {
      status.textContent = window.__deferredPwaPrompt
        ? "এক ক্লিকে অ্যাপটি ইনস্টল করুন"
        : "ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন";
    }
  }

  async function triggerInstall() {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }

    const promptEvent = window.__deferredPwaPrompt;
    const btn = getBtn();
    const status = getStatus();

    if (!promptEvent) {
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (status) {
        status.textContent = isIOS
          ? "Safari-এর Share বাটনে ট্যাপ করে 'Add to Home Screen' দিন।"
          : "ব্রাউজার মেনু (⋮) থেকে 'Install app' বা 'Add to Home screen' দিন।";
      }
      return;
    }

    if (btn) btn.disabled = true;

    try {
      promptEvent.prompt();
      const choiceResult = await promptEvent.userChoice;
      if (choiceResult && choiceResult.outcome === "accepted") {
        localStorage.setItem("rah_pwa_installed", "1");
        hideInstallUI();
      } else {
        window.__deferredPwaPrompt = null;
        if (btn) btn.disabled = false;
        if (status) {
          status.textContent = "ইনস্টল বাতিল হয়েছে। পেজ রিফ্রেশ করলে আবার প্রম্পট আসতে পারে।";
        }
      }
    } catch (err) {
      window.__deferredPwaPrompt = null;
      if (btn) btn.disabled = false;
    }
  }

  function bindEvents() {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }

    const btn = getBtn();
    if (btn && !btn.dataset.pwaBound) {
      btn.dataset.pwaBound = "1";
      btn.addEventListener("click", triggerInstall);
    }

    syncInstallUI();
  }

  window.addEventListener("pwa-prompt-ready", () => {
    syncInstallUI("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
  });

  window.addEventListener("beforeinstallprompt", (e) => {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }
    e.preventDefault();
    window.__deferredPwaPrompt = e;
    syncInstallUI("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
  });

  window.addEventListener("appinstalled", () => {
    localStorage.setItem("rah_pwa_installed", "1");
    hideInstallUI();
    if (typeof showToast === "function") {
      showToast("অ্যাপটি সফলভাবে ইনস্টল হয়েছে!");
    }
  });

  window.addEventListener("pwa-installed-done", hideInstallUI);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEvents);
  } else {
    bindEvents();
  }
  window.addEventListener("load", bindEvents);

  // Service Worker Registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        const reg = await navigator.serviceWorker.register("./sw.js", {
          scope: "./"
        });

        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", () => {
            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              newWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      } catch (err) {
        console.warn("Service Worker registration failed:", err);
      }
    });
  }
})();
