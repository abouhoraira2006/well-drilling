(function () {
  const TOUR_STEPS = [
    { panel: "drilling", step: "bit", src: "./assets/media/drilling-bit.webp", key: "gal.1", duration: 3400 },
    { panel: "drilling", step: "floor", src: "./assets/media/drilling-rigfloor.webp", key: "gal.1", duration: 3400 },
    { panel: "drilling", step: "overview", type: "video", src: "./assets/media/drilling-3d-loop.webm", poster: "./assets/media/drilling-3d.webp", key: "gal.1", duration: 4200 },
    { panel: "iwcf", step: "kick", src: "./assets/media/iwcf-control.webp", key: "gal.2", duration: 3600 },
    { panel: "iwcf", step: "bop", src: "./assets/media/iwcf-bop-choke.webp", key: "gal.2", duration: 3600 },
    { panel: "completion", step: "2d", src: "./assets/media/completion-2d-3d.webp", key: "gal.3", duration: 3600 },
    { panel: "completion", step: "3d", src: "./assets/media/completion-3d.webp", key: "gal.4", duration: 3600 },
    { panel: "completion", step: "packer", src: "./assets/media/completion-packer-3d.webp", key: "gal.4", duration: 3600 },
    { panel: "equipment", step: "tree", src: "./assets/media/equipment-library.webp", key: "gal.5", duration: 2500 },
    { panel: "equipment", step: "bop", src: "./assets/media/equip-bop-stack.webp", key: "gal.5", duration: 2500 },
    { panel: "equipment", step: "bit", src: "./assets/media/equip-pdc-bit.webp", key: "gal.5", duration: 2500 },
    { panel: "equipment", step: "pump", src: "./assets/media/equip-mud-pump.webp", key: "gal.5", duration: 2500 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    const shell = document.getElementById("showcase-shell");
    const tabs = document.querySelectorAll(".showcase-tab");
    const pills = document.querySelectorAll(".tour-pill");
    const pillGroups = document.querySelectorAll(".tour-step-pills[data-panel]");
    const bulletGroups = document.querySelectorAll(".tab-bullets[data-panel]");
    const stageImg = document.getElementById("stage-image");
    const stageVideo = document.getElementById("stage-video");
    const autoBtn = document.getElementById("tour-toggle-btn");
    const autoLabel = document.getElementById("tour-toggle-label");
    const progressFill = document.getElementById("tour-progress-fill");
    const cursorEl = document.getElementById("tour-cursor");
    const rippleEl = document.getElementById("tour-ripple");

    if (!shell || !stageImg || !stageVideo) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentIndex = 0;
    let isAuto = !reducedMotion;
    let timerId = null;

    function updateAutoButtonUI() {
      if (!autoBtn || !autoLabel) return;
      autoBtn.classList.toggle("active", isAuto);
      autoBtn.setAttribute("aria-pressed", String(isAuto));
      const key = isAuto ? "tour.autoOn" : "tour.autoOff";
      autoLabel.setAttribute("data-i18n", key);
      const lang = document.documentElement.lang || "en";
      const fallbacks = {
        en: { "tour.autoOn": "Auto Tour", "tour.autoOff": "Paused" },
        ar: { "tour.autoOn": "جولة تلقائية", "tour.autoOff": "متوقف" },
        fr: { "tour.autoOn": "Visite Auto", "tour.autoOff": "En pause" }
      };
      autoLabel.textContent = (fallbacks[lang] || fallbacks.en)[key];
    }

    function moveCursorTo(targetEl, onArrive) {
      if (!cursorEl || !rippleEl || reducedMotion || window.innerWidth < 640 || !targetEl) {
        onArrive();
        return;
      }
      const shellRect = shell.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      if (targetRect.width === 0) {
        onArrive();
        return;
      }
      const x = targetRect.left - shellRect.left + targetRect.width * 0.5;
      const y = targetRect.top - shellRect.top + targetRect.height * 0.5;

      cursorEl.classList.add("visible");
      cursorEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;

      setTimeout(() => {
        rippleEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
        rippleEl.classList.remove("pop");
        void rippleEl.offsetWidth;
        rippleEl.classList.add("pop");
        targetEl.classList.add("tour-pulse");
        setTimeout(() => targetEl.classList.remove("tour-pulse"), 260);
        onArrive();
      }, 480);
    }

    function applyStep(idx) {
      currentIndex = (idx + TOUR_STEPS.length) % TOUR_STEPS.length;
      const item = TOUR_STEPS[currentIndex];

      tabs.forEach((t) => t.classList.toggle("active", t.getAttribute("data-panel") === item.panel));
      pillGroups.forEach((g) => {
        g.hidden = g.getAttribute("data-panel") !== item.panel;
      });
      bulletGroups.forEach((g) => {
        g.hidden = g.getAttribute("data-panel") !== item.panel;
      });
      pills.forEach((p) => {
        const match = p.getAttribute("data-panel") === item.panel && p.getAttribute("data-step") === item.step;
        p.classList.toggle("active", match);
      });

      if (item.type === "video") {
        stageImg.hidden = true;
        stageVideo.hidden = false;
        stageVideo.setAttribute("poster", item.poster || "");
        stageVideo.setAttribute("data-lb-src", item.poster || "");
        stageVideo.setAttribute("data-lb-key", item.key);
        void stageVideo.play().catch(() => {});
      } else {
        stageVideo.pause();
        stageVideo.hidden = true;
        stageImg.hidden = false;
        stageImg.classList.remove("fade-in");
        void stageImg.offsetWidth;
        stageImg.setAttribute("src", item.src);
        stageImg.setAttribute("data-lb-src", item.src);
        stageImg.setAttribute("data-lb-key", item.key);
        stageImg.classList.add("fade-in");
      }

      if (progressFill) {
        progressFill.style.transition = "none";
        progressFill.style.width = "0%";
        if (isAuto) {
          void progressFill.offsetWidth;
          progressFill.style.transition = `width ${item.duration}ms linear`;
          progressFill.style.width = "100%";
        }
      }
    }

    function scheduleNext() {
      if (timerId) clearTimeout(timerId);
      if (!isAuto) return;
      const current = TOUR_STEPS[currentIndex];
      timerId = setTimeout(() => {
        if (!isAuto) return;
        const nextIdx = (currentIndex + 1) % TOUR_STEPS.length;
        const nextItem = TOUR_STEPS[nextIdx];
        const prevItem = TOUR_STEPS[currentIndex];
        const targetSelector =
          nextItem.panel !== prevItem.panel
            ? `.showcase-tab[data-panel="${nextItem.panel}"]`
            : `.tour-pill[data-panel="${nextItem.panel}"][data-step="${nextItem.step}"]`;
        const targetEl = document.querySelector(targetSelector);
        moveCursorTo(targetEl, () => {
          applyStep(nextIdx);
          scheduleNext();
        });
      }, current.duration);
    }

    function pauseAuto() {
      isAuto = false;
      if (timerId) clearTimeout(timerId);
      if (cursorEl) cursorEl.classList.remove("visible");
      if (progressFill) {
        progressFill.style.transition = "none";
        progressFill.style.width = "0%";
      }
      updateAutoButtonUI();
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const panel = tab.getAttribute("data-panel");
        const firstIdx = TOUR_STEPS.findIndex((s) => s.panel === panel);
        pauseAuto();
        if (firstIdx >= 0) applyStep(firstIdx);
      });
    });

    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const panel = pill.getAttribute("data-panel");
        const step = pill.getAttribute("data-step");
        const foundIdx = TOUR_STEPS.findIndex((s) => s.panel === panel && s.step === step);
        pauseAuto();
        if (foundIdx >= 0) applyStep(foundIdx);
      });
    });

    if (autoBtn) {
      autoBtn.addEventListener("click", () => {
        isAuto = !isAuto;
        updateAutoButtonUI();
        if (isAuto) {
          applyStep(currentIndex);
          scheduleNext();
        } else {
          pauseAuto();
        }
      });
    }

    window.addEventListener("petrosim:lang", updateAutoButtonUI);

    updateAutoButtonUI();
    applyStep(0);
    if (isAuto) scheduleNext();
  });
})();
