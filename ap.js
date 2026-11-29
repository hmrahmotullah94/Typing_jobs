(() => {
    const INSTALLED_KEY = "rah_pwa_installed";

    function isAppInstalled() {
        return (
            window.matchMedia("(display-mode: standalone)").matches ||
            window.matchMedia("(display-mode: fullscreen)").matches ||
            window.navigator.standalone === true ||
            localStorage.getItem(INSTALLED_KEY) === "1"
        );
    }

    function setStatus(msg) {
        const statusEl = document.getElementById("pwaStatus");
        if (statusEl) statusEl.textContent = msg;
    }

    function hideInstallBar() {
        const bar = document.getElementById("pwaBar");
        const btn = document.getElementById("installButton");
        if (btn) btn.disabled = true;
        if (bar) {
            bar.setAttribute("hidden", "");
            bar.style.display = "none";
        }
    }

    function showInstallBar() {
        const bar = document.getElementById("pwaBar");
        const btn = document.getElementById("installButton");
        if (btn) {
            btn.disabled = false;
            btn.style.display = "inline-block";
        }
        if (bar) {
            bar.removeAttribute("hidden");
            bar.style.display = "flex";
        }
    }

    async function onInstallButtonClick(e) {
        if (e) e.preventDefault();

        const promptEvent = window.__deferredPwaPrompt;
        if (!promptEvent || typeof promptEvent.prompt !== "function") {
            if (window.location.protocol === "file:") {
                setStatus("file:// দিয়ে নয়, http://localhost বা https:// লিংকে খুলে চেষ্টা করুন।");
            } else {
                setStatus("স্বয়ংক্রিয় প্রম্পট আসেনি; ব্রাউজার মেনু (⋮) থেকে 'Install app / Add to Home screen' চাপুন।");
            }
            return;
        }

        const btn = document.getElementById("installButton");
        if (btn) btn.disabled = true;

        try {
            await promptEvent.prompt();
            const outcome = promptEvent.userChoice ? await promptEvent.userChoice : { outcome: "dismissed" };
            window.__deferredPwaPrompt = null;

            if (outcome.outcome === "accepted") {
                localStorage.setItem(INSTALLED_KEY, "1");
                setStatus("অ্যাপ সফলভাবে ইনস্টল হয়েছে।");
                setTimeout(hideInstallBar, 500);
            } else {
                if (btn) btn.disabled = false;
                setStatus("ইনস্টল বাতিল করা হয়েছে। আবার চাইলে বাটনে চাপুন।");
            }
        } catch (err) {
            window.__deferredPwaPrompt = null;
            if (btn) btn.disabled = false;
            setStatus("ইনস্টল ডায়ালগ খোলা যায়নি; ব্রাউজার মেনু থেকে ইনস্টল করুন।");
        }
    }

    window.addEventListener("beforeinstallprompt", (e) => {
        if (isAppInstalled()) {
            hideInstallBar();
            return;
        }
        e.preventDefault();
        window.__deferredPwaPrompt = e;
        showInstallBar();
        setStatus("অ্যাপ ইনস্টল করার জন্য প্রস্তুত।");
    });

    window.addEventListener("appinstalled", () => {
        localStorage.setItem(INSTALLED_KEY, "1");
        window.__deferredPwaPrompt = null;
        hideInstallBar();
    });

    function init() {
        if (isAppInstalled()) {
            hideInstallBar();
            return;
        }

        showInstallBar();
        setStatus("ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন।");

        const btn = document.getElementById("installButton");
        if (btn) {
            btn.onclick = onInstallButtonClick;
        }

        if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
            navigator.serviceWorker.register("./sw.js").catch(() => {});
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
