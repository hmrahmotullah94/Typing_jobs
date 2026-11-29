(() => {
    const INSTALLED_FLAG_KEY = "rah_pwa_installed";

    function isStandaloneDisplay() {
        return (
            window.matchMedia("(display-mode: standalone)").matches ||
            window.matchMedia("(display-mode: fullscreen)").matches ||
            window.navigator.standalone === true ||
            localStorage.getItem(INSTALLED_FLAG_KEY) === "1"
        );
    }

    function hideInstallUi() {
        const bar = document.getElementById("pwaBar");
        const btn = document.getElementById("installButton");
        if (btn) {
            btn.disabled = true;
            btn.style.setProperty("display", "none", "important");
        }
        if (bar) {
            bar.setAttribute("hidden", "");
            bar.style.setProperty("display", "none", "important");
        }
    }

    function showInstallUi(statusText) {
        if (isStandaloneDisplay()) {
            hideInstallUi();
            return;
        }
        const bar = document.getElementById("pwaBar");
        const statusEl = document.getElementById("pwaStatus");
        if (bar) {
            bar.removeAttribute("hidden");
            bar.style.removeProperty("display");
        }
        if (statusEl && statusText) {
            statusEl.textContent = statusText;
        }
    }

    function updateOnlineStatusText() {
        const statusEl = document.getElementById("pwaStatus");
        if (!statusEl || isStandaloneDisplay()) return;

        if (window.__deferredPwaPrompt) {
            statusEl.textContent = "ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন";
        } else if (!navigator.onLine) {
            statusEl.textContent = "অফলাইন মোড: লোকাল লেসন ও সম্পাদকীয় ক্যাশ সক্রিয়";
        } else {
            statusEl.textContent = "ব্রাউজার মেনু থেকে 'Add to Home Screen' বা 'Install App' ব্যবহার করুন";
        }
    }

    async function handleInstallClick() {
        const btn = document.getElementById("installButton");
        const statusEl = document.getElementById("pwaStatus");
        const deferredPrompt = window.__deferredPwaPrompt;

        if (!deferredPrompt) {
            if (statusEl) {
                statusEl.textContent = "ব্রাউজারের মেনু (⋮ / Share) থেকে 'অ্যাপ ইনস্টল / Add to Home Screen' চাপুন।";
            }
            return;
        }

        if (btn) btn.disabled = true;

        try {
            deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            window.__deferredPwaPrompt = null;

            if (choice && choice.outcome === "accepted") {
                localStorage.setItem(INSTALLED_FLAG_KEY, "1");
                if (statusEl) statusEl.textContent = "অ্যাপ ইনস্টল হচ্ছে...";
                setTimeout(hideInstallUi, 600);
            } else {
                if (btn) btn.disabled = false;
                if (statusEl) statusEl.textContent = "ইনস্টল বাতিল করা হয়েছে; চাইলে পরে আবার চেষ্টা করতে পারেন।";
            }
        } catch (err) {
            window.__deferredPwaPrompt = null;
            if (btn) btn.disabled = false;
            if (statusEl) statusEl.textContent = "ইনস্টল প্রম্পট খোলা যায়নি; ব্রাউজার মেনু ব্যবহার করুন।";
        }
    }

    function registerServiceWorker() {
        if (!("serviceWorker" in navigator)) return;

        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./sw.js").then((reg) => {
                if (reg.waiting) {
                    reg.waiting.postMessage({ type: "SKIP_WAITING" });
                }
            }).catch(() => {
                // sw.js না থাকলে বা অফলাইন পরিবেশে সমস্যা হলে অ্যাপ স্বাভাবিক চলবে
            });
        });
    }

    function initPwaController() {
        const installBtn = document.getElementById("installButton");

        if (isStandaloneDisplay()) {
            hideInstallUi();
        } else {
            showInstallUi();
            updateOnlineStatusText();
        }

        if (installBtn) {
            installBtn.addEventListener("click", handleInstallClick);
        }

        window.addEventListener("pwa-prompt-ready", () => {
            if (!isStandaloneDisplay()) {
                showInstallUi("ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন");
            }
        });

        window.addEventListener("appinstalled", () => {
            localStorage.setItem(INSTALLED_FLAG_KEY, "1");
            window.__deferredPwaPrompt = null;
            hideInstallUi();
        });

        window.addEventListener("pwa-installed-done", hideInstallUi);
        window.addEventListener("online", updateOnlineStatusText);
        window.addEventListener("offline", updateOnlineStatusText);

        registerServiceWorker();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initPwaController, { once: true });
    } else {
        initPwaController();
    }
})();
