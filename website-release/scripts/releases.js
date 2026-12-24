(function () {
  const REPO = "abouhoraira2006/petrosim-lab";
  const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;

  const labels = {
    en: {
      download: "Download for Windows",
      winSmart: "Download Windows Smart Installer",
      winNsis: "Windows Offline Setup (.exe)",
      linuxAppImage: "Linux AppImage",
      linuxDeb: "Linux (.deb)",
      checking: "Checking latest release...",
      unavailable: "Release metadata unavailable — use archive link below",
      released: "Released",
      fallbackNotes: [
        "Desktop 3D petroleum engineering suite for drilling, IWCF well control, and well completion.",
        "Portable .wdr project persistence with offline Rust physics execution."
      ]
    },
    ar: {
      download: "تنزيل لنظام Windows",
      winSmart: "تنزيل مثبّت Windows الذكي",
      winNsis: "حزمة Windows الكاملة (.exe)",
      linuxAppImage: "حزمة Linux (AppImage)",
      linuxDeb: "حزمة Linux (.deb)",
      checking: "جاري التحقق من أحدث إصدار...",
      unavailable: "تعذر جلب تفاصيل الإصدار — استخدم رابط الأرشيف أدناه",
      released: "تاريخ الإصدار",
      fallbackNotes: [
        "منصة مكتبية ثلاثية الأبعاد لمحاكاة الحفر والسيطرة على الآبار (IWCF) وإتمام الآبار.",
        "حفظ محلي متكامل عبر ملفات .wdr مع محرك فيزيائي مكتوب بلغة Rust."
      ]
    },
    fr: {
      download: "Télécharger pour Windows",
      winSmart: "Télécharger l'installateur Windows",
      winNsis: "Installateur hors-ligne (.exe)",
      linuxAppImage: "Linux AppImage",
      linuxDeb: "Linux (.deb)",
      checking: "Vérification de la dernière version...",
      unavailable: "Détails indisponibles — utilisez le lien d'archive ci-dessous",
      released: "Publié le",
      fallbackNotes: [
        "Suite desktop 3D pour le forage, le contrôle de puits IWCF et la complétion.",
        "Persistance portable .wdr avec moteur physique Rust hors-ligne."
      ]
    }
  };

  let cachedRelease = null;

  function currentLang() {
    const l = document.documentElement.lang;
    return labels[l] ? l : "en";
  }

  function formatMb(bytes) {
    if (!bytes || bytes <= 0) return "";
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function sanitizeBodyHighlights(body) {
    if (!body || typeof body !== "string") return [];
    const cleaned = body
      .replace(/```[\s\S]*?```/g, "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[-*]\s+/.test(line))
      .map((line) =>
        line
          .replace(/^[-*]\s+/, "")
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/`[^`]+`/g, "")
          .replace(/\([^)]*\.(?:ts|tsx|vue|rs|json|yml|css)[^)]*\)/gi, "")
          .replace(/\s{2,}/g, " ")
          .trim()
      )
      .filter((line) => line.length > 12 && !/sha256|checksum|ipc|cargo|tauri-action/i.test(line));
    return cleaned.slice(0, 4);
  }

  function getNotesForTag(tag, rawBody, lang) {
    const curated = window.PETROSIM_RELEASE_NOTES || {};
    if (tag && curated[tag] && Array.isArray(curated[tag][lang])) {
      return curated[tag][lang];
    }
    const sanitized = sanitizeBodyHighlights(rawBody);
    if (sanitized.length > 0) return sanitized;
    const latestKey = Object.keys(curated)[0];
    if (latestKey && curated[latestKey][lang]) return curated[latestKey][lang];
    return labels[lang].fallbackNotes;
  }

  function renderHome(lang) {
    const primaryBtn = document.getElementById("download-primary");
    if (!primaryBtn) return;

    const baseLabel = labels[lang].download;
    if (!cachedRelease) {
      primaryBtn.textContent = baseLabel;
      primaryBtn.setAttribute("href", "./download.html");
      primaryBtn.removeAttribute("download");
      return;
    }

    const assets = Array.isArray(cachedRelease.assets) ? cachedRelease.assets : [];
    const smartExe = assets.find((a) => /Smart-Installer.*\.exe$/i.test(a.name));
    const nsisExe = assets.find((a) => /-setup\.exe$/i.test(a.name));
    const mainAsset = smartExe || nsisExe;
    const tag = cachedRelease.tag_name || "";
    const size = mainAsset ? formatMb(mainAsset.size) : "";
    const suffix = [tag, size].filter(Boolean).join(" · ");
    primaryBtn.textContent = suffix ? `${baseLabel} (${suffix})` : baseLabel;
    if (mainAsset) {
      primaryBtn.setAttribute("href", mainAsset.browser_download_url);
      primaryBtn.setAttribute("download", "");
    } else {
      primaryBtn.setAttribute("href", "./download.html");
      primaryBtn.removeAttribute("download");
    }
  }

  function renderDownloadPage(lang) {
    const winBtn = document.getElementById("dl-win-primary");
    const winLabel = document.getElementById("dl-win-label");
    const winSize = document.getElementById("dl-win-size");
    const secRow = document.getElementById("dl-secondary-row");
    const badgeEl = document.getElementById("dl-version-badge");
    const metaEl = document.getElementById("dl-release-meta");
    const fallbackWrap = document.getElementById("dl-fallback-wrap");
    const notesList = document.getElementById("dl-notes-list");

    if (!winBtn || !winLabel || !winSize || !secRow || !badgeEl || !metaEl || !notesList) return;

    const l = labels[lang];
    const tag = cachedRelease?.tag_name || "";
    const notes = getNotesForTag(tag, cachedRelease?.body, lang);
    notesList.innerHTML = notes.map((item) => `<li>${item}</li>`).join("");

    if (!cachedRelease) {
      badgeEl.textContent = "PetroSim Lab";
      metaEl.textContent = l.unavailable;
      winLabel.textContent = l.download;
      winSize.textContent = "";
      winBtn.setAttribute("href", FALLBACK_URL);
      secRow.innerHTML = "";
      if (fallbackWrap) fallbackWrap.hidden = false;
      return;
    }

    if (fallbackWrap) fallbackWrap.hidden = true;
    badgeEl.textContent = tag || "Latest";

    if (cachedRelease.published_at) {
      const dateStr = new Date(cachedRelease.published_at).toLocaleDateString(lang, {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      metaEl.textContent = `${l.released}: ${dateStr}`;
    } else {
      metaEl.textContent = "";
    }

    const assets = Array.isArray(cachedRelease.assets) ? cachedRelease.assets : [];
    const smartExe = assets.find((a) => /Smart-Installer.*\.exe$/i.test(a.name));
    const nsisExe = assets.find((a) => /-setup\.exe$/i.test(a.name));
    const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
    const debPkg = assets.find((a) => /\.deb$/i.test(a.name));

    const mainAsset = smartExe || nsisExe;
    winLabel.textContent = smartExe ? l.winSmart : l.download;
    winSize.textContent = mainAsset ? formatMb(mainAsset.size) : "";
    winBtn.setAttribute("href", mainAsset ? mainAsset.browser_download_url : FALLBACK_URL);

    const secondary = [];
    if (smartExe && nsisExe) {
      secondary.push(`<a href="${nsisExe.browser_download_url}" class="btn btn-ghost">${l.winNsis} (${formatMb(nsisExe.size)})</a>`);
    }
    if (appImage) {
      secondary.push(`<a href="${appImage.browser_download_url}" class="btn btn-ghost">${l.linuxAppImage} (${formatMb(appImage.size)})</a>`);
    }
    if (debPkg) {
      secondary.push(`<a href="${debPkg.browser_download_url}" class="btn btn-ghost">${l.linuxDeb} (${formatMb(debPkg.size)})</a>`);
    }
    secRow.innerHTML = secondary.join("");
  }

  function render() {
    const lang = currentLang();
    renderHome(lang);
    renderDownloadPage(lang);
  }

  async function loadLatestRelease() {
    const metaEl = document.getElementById("dl-release-meta");
    if (metaEl) metaEl.textContent = labels[currentLang()].checking;

    try {
      const res = await fetch(API_URL, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      cachedRelease = await res.json();
    } catch {
      cachedRelease = null;
    }
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    void loadLatestRelease();
  });
  window.addEventListener("petrosim:lang", render);
})();
