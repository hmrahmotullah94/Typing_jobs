
(function () {
  const pwaBar = document.getElementById("pwaBar");
  const installButton = document.getElementById("installButton");
  const pwaStatus = document.getElementById("pwaStatus");

  let deferredPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }
async function checkInstalledApp() {
  if (isStandaloneMode()) {
    hideInstallUI();
    return;
  }

  if ("getInstalledRelatedApps" in navigator) {
    try {
      const apps = await navigator.getInstalledRelatedApps();

      if (apps.some(app => app.platform === "webapp")) {
        hideInstallUI();
      }
    } catch (error) {
      console.warn("Install check failed:", error);
    }
  }
}

// পেজ চালু হলে পরীক্ষা
checkInstalledApp();

// Chrome থেকে ফিরে এলে আবার পরীক্ষা
window.addEventListener("focus", checkInstalledApp);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkInstalledApp();
  }
});
  function hideInstallUI() {
    deferredPrompt = null;

    if (installButton) {
      installButton.style.display = "none";
      installButton.disabled = true;
    }

    if (pwaBar) {
      pwaBar.hidden = true;
      pwaBar.style.display = "none";
    }
  }

  function showInstallUI(message) {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }

    if (!pwaBar || !installButton || !deferredPrompt) return;

    pwaBar.hidden = false;
    pwaBar.style.display = "flex";

    installButton.style.display = "inline-block";
    installButton.disabled = false;

    if (pwaStatus && message) {
      pwaStatus.textContent = message;
    }
  }

  // ১. শুরুতেই Install Button লুকিয়ে রাখুন
  hideInstallUI();

  // ২. ইনস্টল করা PWA হলে বাটন লুকিয়ে রাখুন
  if (isStandaloneMode()) {
    hideInstallUI();
  }

  // ৩. ব্রাউজার ইনস্টলেশন অনুমোদন করলে বাটন দেখান
  window.addEventListener("beforeinstallprompt", (event) => {
    if (isStandaloneMode()) {
      hideInstallUI();
      return;
    }

    event.preventDefault();
    deferredPrompt = event;

    showInstallUI("এক ক্লিকে অ্যাপটি ইনস্টল করুন");
  });

  // ৪. Install Button Click
  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (isStandaloneMode()) {
        hideInstallUI();
        return;
      }

      if (!deferredPrompt) {
        if (pwaStatus) {
          pwaStatus.textContent =
            "ব্রাউজারের থ্রি ডট মেনু থেকে Install app নির্বাচন করুন।";
        }
        return;
      }

      const promptEvent = deferredPrompt;
      deferredPrompt = null;

      installButton.disabled = true;

      try {
        await promptEvent.prompt();

        const result = await promptEvent.userChoice;

        if (result.outcome === "accepted") {
          hideInstallUI();
        } else {
          installButton.disabled = true;

          if (pwaStatus) {
            pwaStatus.textContent =
              "ইনস্টল বাতিল হয়েছে। ব্রাউজার মেনু থেকেও ইনস্টল করতে পারবেন।";
          }
        }
      } catch (error) {
        console.warn("PWA install error:", error);

        if (pwaStatus) {
          pwaStatus.textContent =
            "ইনস্টলেশন চালু করা যায়নি। ব্রাউজার মেনু ব্যবহার করুন।";
        }
      }
    });
  }

  // ৫. ইনস্টলেশন সম্পন্ন হলে UI সরিয়ে দিন
  window.addEventListener("appinstalled", () => {
    hideInstallUI();

    if (pwaStatus) {
      pwaStatus.textContent = "অ্যাপটি সফলভাবে ইনস্টল হয়েছে!";
    }

    if (typeof showToast === "function") {
      showToast("অ্যাপটি সফলভাবে ইনস্টল হয়েছে!");
    }
  });

  // ৬. Display Mode পরিবর্তন পর্যবেক্ষণ
  const displayModes = [
    "(display-mode: standalone)",
    "(display-mode: fullscreen)"
  ];

  displayModes.forEach((mode) => {
    const query = window.matchMedia(mode);

    const checkMode = () => {
      if (isStandaloneMode()) {
        hideInstallUI();
      }
    };

    if (query.addEventListener) {
      query.addEventListener("change", checkMode);
    } else {
      query.addListener(checkMode);
    }
  });

  // ৭. পেজ পুনরায় দৃশ্যমান হলে পরীক্ষা করুন
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" &&
        isStandaloneMode()) {
      hideInstallUI();
    }
  });

  // ৮. Service Worker Registration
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

              if (!isStandaloneMode() && pwaStatus) {
                pwaStatus.textContent =
                  "নতুন আপডেট ডাউনলোড হয়েছে; পেজ রিফ্রেশ করলে চালু হবে।";
              }
            }
          });
        });

        let refreshing = false;

        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => {
            if (refreshing) return;
            refreshing = true;
            window.location.reload();
          }
        );

      } catch (error) {
        console.warn("Service Worker registration failed:", error);
      }
    });
  }

})();
