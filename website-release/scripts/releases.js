(function () {
  const REPO = "abouhoraira2006/petrosim-lab";
  const LIST_API_URL = `https://api.github.com/repos/${REPO}/releases`;
  const ARCHIVE_URL = `https://github.com/${REPO}/releases`;

  const labels = {
    en: {
      download: "Download for Windows",
      winSmart: "Download Windows Smart Installer",
      winNsis: "Windows Offline Setup (.exe)",
      linuxAppImage: "Linux AppImage",
      linuxDeb: "Linux (.deb)",
      checking: "Checking latest release...",
      unavailable: "Release details temporarily unavailable",
      released: "Released",
      emptyReleases: "No published releases found yet.",
      archiveLink: "View Release Archive",
      fallbackNotes: [
        "Desktop 3D petroleum engineering suite for drilling, IWCF well control, and well completion.",
        "Portable .wdr project persistence with offline execution."
      ]
    },
    ar: {
      download: "تنزيل لنظام Windows",
      winSmart: "تنزيل مثبّت Windows الذكي",
      winNsis: "حزمة Windows الكاملة (.exe)",
      linuxAppImage: "حزمة Linux (AppImage)",
      linuxDeb: "حزمة Linux (.deb)",
      checking: "جاري التحقق من أحدث إصدار...",
      unavailable: "تفاصيل الإصدار غير متوفرة مؤقتاً",
      released: "تاريخ الإصدار",
      emptyReleases: "لا توجد إصدارات منشورة حالياً.",
      archiveLink: "عرض أرشيف الإصدارات",
      fallbackNotes: [
        "منصة مكتبية ثلاثية الأبعاد لمحاكاة الحفر والسيطرة على الآبار (IWCF) وإتمام الآبار.",
        "حفظ محلي متكامل عبر ملفات .wdr مع تشغيل كامل دون إنترنت."
      ]
    },
    fr: {
      download: "Télécharger pour Windows",
      winSmart: "Télécharger l'installateur Windows",
      winNsis: "Installateur hors-ligne (.exe)",
      linuxAppImage: "Linux AppImage",
      linuxDeb: "Linux (.deb)",
      checking: "Vérification de la dernière version...",
      unavailable: "Détails de version temporairement indisponibles",
      released: "Publié le",
      emptyReleases: "Aucune version publiée pour le moment.",
      archiveLink: "Voir l'archive des versions",
      fallbackNotes: [
        "Suite desktop 3D pour le forage, le contrôle de puits IWCF et la complétion.",
        "Persistance portable .wdr avec exécution hors-ligne."
      ]
    }
  };

  let cachedReleases = [];

  function currentLang() {
    const l = document.documentElement.lang;
    return labels[l] ? l : "en";
  }

  function formatMb(bytes) {
    if (!bytes || bytes <= 0) return "";
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function pickAssets(release) {
    const assets = Array.isArray(release?.assets) ? release.assets : [];
    return {
      smartExe: assets.find((a) => /Smart-Installer.*\.exe$/i.test(a.name)),
      nsisExe: assets.find((a) => /-setup\.exe$/i.test(a.name)),
      appImage: assets.find((a) => /\.AppImage$/i.test(a.name)),
      debPkg: assets.find((a) => /\.deb$/i.test(a.name))
    };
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
          .replace(/\([^)]*\.[a-z0-9]{1,5}[^)]*\)/gi, "")
          .replace(/\s{2,}/g, " ")
          .trim()
      )
      .filter((line) => line.length > 12 && !/sha256|checksum|build-action/i.test(line));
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

  function renderReleasesList(lang) {
    const listEl = document.getElementById("dl-releases-list");
    if (!listEl) return;

    const l = labels[lang];
    if (!cachedReleases.length) {
      listEl.innerHTML = `<p class="dl-meta">${l.emptyReleases} <a href="${ARCHIVE_URL}" target="_blank" rel="noopener noreferrer">${l.archiveLink}</a></p>`;
      return;
    }

    listEl.innerHTML = cachedReleases
      .map((rel) => {
        const tag = rel.tag_name || "Release";
        const dateStr = rel.published_at
          ? new Date(rel.published_at).toLocaleDateString(lang, {
              year: "numeric",
              month: "short",
              day: "numeric"
            })
          : "";
        const { smartExe, nsisExe, appImage, debPkg } = pickAssets(rel);
        const btns = [];
        if (smartExe) {
          btns.push(`<a href="${smartExe.browser_download_url}" download class="btn btn-primary">${l.winSmart} (${formatMb(smartExe.size)})</a>`);
        }
        if (nsisExe) {
          btns.push(`<a href="${nsisExe.browser_download_url}" download class="btn btn-ghost">${l.winNsis} (${formatMb(nsisExe.size)})</a>`);
        }
        if (appImage) {
          btns.push(`<a href="${appImage.browser_download_url}" download class="btn btn-ghost">${l.linuxAppImage}</a>`);
        }
        if (debPkg) {
          btns.push(`<a href="${debPkg.browser_download_url}" download class="btn btn-ghost">${l.linuxDeb}</a>`);
        }
        return `
          <div class="dl-release-row">
            <div class="dl-release-info">
              <span class="dl-release-tag mono">${tag}</span>
              ${dateStr ? `<span class="dl-release-date">${l.released}: ${dateStr}</span>` : ""}
            </div>
            <div class="dl-release-btns">${btns.join("")}</div>
          </div>`;
      })
      .join("");
  }

  function renderDownloadPage(lang) {
    const winBtn = document.getElementById("dl-win-primary");
    const winLabel = document.getElementById("dl-win-label");
    const winSize = document.getElementById("dl-win-size");
    const secRow = document.getElementById("dl-secondary-row");
    const badgeEl = document.getElementById("dl-version-badge");
    const metaEl = document.getElementById("dl-release-meta");
    const notesList = document.getElementById("dl-notes-list");
    const fallbackWrap = document.getElementById("dl-fallback-wrap");

    if (!winBtn || !winLabel || !winSize || !secRow || !badgeEl || !metaEl || !notesList) return;

    const latest = cachedReleases[0] || null;
    const l = labels[lang];
    const tag = latest?.tag_name || "";
    const notes = getNotesForTag(tag, latest?.body, lang);
    notesList.innerHTML = notes.map((item) => `<li>${item}</li>`).join("");

    if (!latest) {
      badgeEl.textContent = "PetroSim Lab";
      metaEl.textContent = l.unavailable;
      winLabel.textContent = l.download;
      winSize.textContent = "";
      winBtn.setAttribute("href", ARCHIVE_URL);
      winBtn.removeAttribute("download");
      secRow.innerHTML = "";
      if (fallbackWrap) fallbackWrap.hidden = false;
      renderReleasesList(lang);
      return;
    }

    if (fallbackWrap) fallbackWrap.hidden = true;
    badgeEl.textContent = tag || "Latest";
    if (latest.published_at) {
      const dateStr = new Date(latest.published_at).toLocaleDateString(lang, {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      metaEl.textContent = `${l.released}: ${dateStr}`;
    } else {
      metaEl.textContent = "";
    }

    const { smartExe, nsisExe, appImage, debPkg } = pickAssets(latest);
    const mainAsset = smartExe || nsisExe;
    winLabel.textContent = smartExe ? l.winSmart : l.download;
    winSize.textContent = mainAsset ? formatMb(mainAsset.size) : "";
    if (mainAsset) {
      winBtn.setAttribute("href", mainAsset.browser_download_url);
      winBtn.setAttribute("download", "");
    } else {
      winBtn.setAttribute("href", ARCHIVE_URL);
      winBtn.removeAttribute("download");
    }

    const secondary = [];
    if (smartExe && nsisExe) {
      secondary.push(`<a href="${nsisExe.browser_download_url}" download class="btn btn-ghost">${l.winNsis} (${formatMb(nsisExe.size)})</a>`);
    }
    if (appImage) {
      secondary.push(`<a href="${appImage.browser_download_url}" download class="btn btn-ghost">${l.linuxAppImage} (${formatMb(appImage.size)})</a>`);
    }
    if (debPkg) {
      secondary.push(`<a href="${debPkg.browser_download_url}" download class="btn btn-ghost">${l.linuxDeb} (${formatMb(debPkg.size)})</a>`);
    }
    secRow.innerHTML = secondary.join("");

    renderReleasesList(lang);
  }

  function render() {
    const lang = currentLang();
    renderDownloadPage(lang);
  }

  async function loadReleases() {
    const metaEl = document.getElementById("dl-release-meta");
    if (metaEl) metaEl.textContent = labels[currentLang()].checking;

    try {
      const res = await fetch(LIST_API_URL, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      cachedReleases = Array.isArray(data) ? data.filter((r) => !r.draft) : [];
    } catch {
      cachedReleases = [];
    }
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    void loadReleases();
  });
  window.addEventListener("petrosim:lang", render);
})();
