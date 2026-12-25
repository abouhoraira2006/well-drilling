(function () {
  document.addEventListener("DOMContentLoaded", () => {
    // Accessible Lightbox
    const lightbox = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightbox-img");
    const lbCaption = document.getElementById("lightbox-caption");
    const lbPrev = document.getElementById("lightbox-prev");
    const lbNext = document.getElementById("lightbox-next");
    const lbClose = document.getElementById("lightbox-close");
    const zoomBtn = document.getElementById("showcase-zoom-btn");

    const galleryItems = Array.from(document.querySelectorAll(".gallery-card[data-lb-src], .split-media img[data-lb-src]"));
    let currentIdx = 0;

    function openSource(src, capKey, fallbackCap) {
      if (!lightbox || !lbImg || !lbCaption || !src) return;
      const capEl = capKey ? document.querySelector(`[data-i18n="${capKey}"]`) : null;
      const caption = capEl ? capEl.textContent || fallbackCap : fallbackCap;
      lbImg.setAttribute("src", src);
      lbImg.setAttribute("alt", caption || "");
      lbCaption.textContent = caption || "";
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    }

    function openAt(idx) {
      if (galleryItems.length === 0) return;
      currentIdx = (idx + galleryItems.length) % galleryItems.length;
      const el = galleryItems[currentIdx];
      openSource(
        el.getAttribute("data-lb-src") || el.getAttribute("src") || "",
        el.getAttribute("data-lb-key"),
        el.getAttribute("alt") || ""
      );
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
    }

    galleryItems.forEach((el, idx) => {
      el.addEventListener("click", () => openAt(idx));
    });

    const stageImage = document.getElementById("stage-image");
    const stageVideo = document.getElementById("stage-video");
    [stageImage, stageVideo, zoomBtn].forEach((trigger) => {
      if (!trigger) return;
      trigger.addEventListener("click", () => {
        const activeMedia = stageVideo && !stageVideo.hidden ? stageVideo : stageImage;
        if (!activeMedia) return;
        openSource(
          activeMedia.getAttribute("data-lb-src") || activeMedia.getAttribute("src") || "",
          activeMedia.getAttribute("data-lb-key"),
          activeMedia.getAttribute("alt") || ""
        );
      });
    });

    if (lbPrev) lbPrev.addEventListener("click", () => openAt(currentIdx - 1));
    if (lbNext) lbNext.addEventListener("click", () => openAt(currentIdx + 1));
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (!lightbox || !lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") openAt(currentIdx - 1);
      if (e.key === "ArrowRight") openAt(currentIdx + 1);
    });

    // Mobile drawer toggle
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const next = !drawer.classList.contains("open");
        drawer.classList.toggle("open", next);
        menuBtn.setAttribute("aria-expanded", String(next));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  });
})();
