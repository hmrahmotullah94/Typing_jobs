(function () {
  function isStandaloneApp() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  function setBarVisible(visible, message) {
    const bar = document.getElementById("pwaBar");
    const btn = document.getElementById("installButton");
    const status = document.getElementById("pwaStatus");

    if (!bar || !btn) return;

    if (!visible) {
      bar.hidden = true;
      bar.style.setProperty("display", "none", "important");
      btn.disabled = true;
      return;
    }

    bar.hidden = false;
    bar.style.setProperty("display", "flex", "important");
    bar.style.setProperty("opacity", "1", "important");
    bar.style.setProperty("visibility", "visible", "important");
    bar.style.setProperty("pointer-events", "auto", "important");
    bar.style.setProperty("z-index", "9999", "important");

    btn.hidden = false;
    btn.disabled = false;
    btn.style.setProperty("display", "inline-block", "important");
    btn.style.setProperty("opacity", "1", "important");
    btn.style.setProperty("visibility", "visible", "important");
    btn.style.setProperty("pointer-events", "auto", "important");

    if (status && message) {
      status.textContent = message;
    }
  }

  function showInstallGuidePopup() {
    let modal = document.getElementById("pwa-install-guide-popup");
    if (modal) modal.remove();

    modal = document.createElement("div");
    modal.id = "pwa-install-guide-popup";
    modal.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;";

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const guideText = isIOS
      ? "Safari-এর নিচের বা উপরের <b>Share</b> আইকনে ট্যাপ করে <b>\"Add to Home Screen\"</b> সিলেক্ট করুন।"
      : "ব্রাউজারের উপরের ডানদিকের <b>⋮ (থ্রি ডট)</b> মেনুতে চাপুন এবং <b>\"Install app\"</b> অথবা <b>\"Add to Home screen\"</b> সিলেক্ট করুন।";

    modal.innerHTML = `
      <div style="background:#ffffff;color:#111827;max-width:420px;width:100%;padding:20px;border-radius:14px;font-family:inherit;line-height:1.65;box-shadow:0 14px 36px rgba(0,0,0,0.4);">
        <h3 style="margin:0 0 8px;color:#1a237e;">📲 অ্যাপ ইনস্টল করুন</h3>
        <p style="margin:0 0 12px;font-size:14px;">
          এই ব্রাউজারে অটো-প্রম্পট সরাসরি না এলেও নিচের নিয়মে অ্যাপটি ইনস্টল করা যাবে:
        </p>
        <p style="margin:0 0 16px;font-size:14px;">${guideText}</p>
        <button id="pwaGuideOkBtn" type="button" style="width:100%;background:#1a237e;color:#ffffff;border:0;padding:10px 16px;border-radius:8px;font-weight:700;cursor:pointer;">ঠিক আছে</button>
      </div>
    `;

    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.id === "pwaGuideOkBtn") {
        modal.remove();
      }
    });
  }

  async function onInstallClick(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (isStandaloneApp()) {
      setBarVisible(false);
      return;
    }

    const promptEvt = window.__deferredPwaPrompt;
    const btn = document.getElementById("installButton");

    if (promptEvt && typeof promptEvt.prompt === "function") {
      if (btn) btn.disabled = true;
      try {
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice && choice.outcome === "accepted") {
          window.__deferredPwaPrompt = null;
          setBarVisible(false);
          return;
        }
      } catch (err) {}
      window.__deferredPwaPrompt = null;
      if (btn) btn.disabled = false;
    }

    showInstallGuidePopup();
  }

  function setupPwaBar() {
    localStorage.removeItem("rah_pwa_installed");

    if (isStandaloneApp()) {
      setBarVisible(false);
      return;
    }

    const btn = document.getElementById("installButton");
    if (btn && !btn.dataset.pwaClickReady) {
      btn.dataset.pwaClickReady = "1";
      btn.addEventListener("click", onInstallClick);
    }

    setBarVisible(
      true,
      window.__deferredPwaPrompt
        ? "এক ক্লিকে অ্যাপটি ইনস্টল করুন"
        : "অ্যাপ ইনস্টল করতে বাটন চাপুন"
    );
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    if (isStandaloneApp()) {
      setBarVisible(false);
      return;
    }
    e.preventDefault();
    window.__deferredPwaPrompt = e;
    setupPwaBar();
  });

  window.addEventListener("pwa-prompt-ready", function () {
    setupPwaBar();
  });

  window.addEventListener("appinstalled", function () {
    window.__deferredPwaPrompt = null;
    setBarVisible(false);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupPwaBar);
  } else {
    setupPwaBar();
  }

  window.addEventListener("load", setupPwaBar);
  setTimeout(setupPwaBar, 300);
  setTimeout(setupPwaBar, 1200);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }
})();
