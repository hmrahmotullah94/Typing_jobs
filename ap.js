(function () {
  function isRunningAsInstalledApp() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  function removeInstallBar() {
    window.__deferredPwaPrompt = null;
    const btn = document.getElementById("installButton");
    const bar = document.getElementById("pwaBar");
    if (btn) btn.remove();
    if (bar) bar.remove();
  }

  function refreshBarMessage(text) {
    if (isRunningAsInstalledApp()) {
      removeInstallBar();
      return;
    }
    const bar = document.getElementById("pwaBar");
    const btn = document.getElementById("installButton");
    const status = document.getElementById("pwaStatus");
    if (bar) {
      bar.hidden = false;
      bar.style.display = "flex";
    }
    if (btn) {
      btn.hidden = false;
      btn.style.display = "inline-block";
      btn.disabled = false;
    }
    if (status && text) {
      status.textContent = text;
    }
  }

  async function handleInstallClick() {
    if (isRunningAsInstalledApp()) {
      removeInstallBar();
      return;
    }

    const promptEvt = window.__deferredPwaPrompt;
    const btn = document.getElementById("installButton");
    const status = document.getElementById("pwaStatus");

    if (promptEvt && typeof promptEvt.prompt === "function") {
      if (btn) btn.disabled = true;
      try {
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice && choice.outcome === "accepted") {
          removeInstallBar();
        } else {
          window.__deferredPwaPrompt = null;
          if (btn) btn.disabled = false;
          if (status) {
            status.textContent = "ইনস্টল বাতিল হয়েছে। চাইলে ⋮ মেনু থেকেও ইনস্টল করতে পারেন।";
          }
        }
      } catch (e) {
        window.__deferredPwaPrompt = null;
        if (btn) btn.disabled = false;
      }
      return;
    }

    // beforeinstallprompt না এলেও বাটন ডেড থাকবে না — সমাধান দেখাবে
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (status) {
      status.textContent = isIOS
        ? "Safari-এর Share বাটন থেকে 'Add to Home Screen' চাপুন।"
        : "এই সেশনে অটো-প্রম্পট আসেনি; উপরের ⋮ মেনু থেকে 'Install app' চাপুন।";
    }
    if (typeof showToast === "function") {
      showToast("উপরের ⋮ (থ্রি ডট) মেনু থেকে 'Install app' সিলেক্ট করুন।");
    }
  }

  function initInstallButton() {
    localStorage.removeItem("rah_pwa_installed");

    if (isRunningAsInstalledApp()) {
      removeInstallBar();
      return;
    }

    const btn = document.getElementById("installButton");
    if (btn && !btn.dataset.boundClick) {
      btn.dataset.boundClick = "1";
      btn.addEventListener("click", handleInstallClick);
    }

    refreshBarMessage(
      window.__deferredPwaPrompt
        ? "ইনস্টল করতে বাটন চাপুন"
        : "অ্যাপ ইনস্টল করতে বাটন বা ⋮ মেনু ব্যবহার করুন"
    );
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    if (isRunningAsInstalledApp()) {
      removeInstallBar();
      return;
    }
    e.preventDefault();
    window.__deferredPwaPrompt = e;
    refreshBarMessage("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
  });

  window.addEventListener("pwa-prompt-ready", function () {
    if (!isRunningAsInstalledApp()) {
      refreshBarMessage("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
    }
  });

  window.addEventListener("appinstalled", function () {
    removeInstallBar();
  });

  const standaloneMedia = window.matchMedia("(display-mode: standalone)");
  if (standaloneMedia && standaloneMedia.addEventListener) {
    standaloneMedia.addEventListener("change", function (ev) {
      if (ev.matches) removeInstallBar();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initInstallButton);
  } else {
    initInstallButton();
  }
  window.addEventListener("load", initInstallButton);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }
})();
