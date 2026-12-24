(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const tabs = document.querySelectorAll(".showcase-tab");
    const panels = document.querySelectorAll(".stage-panel");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.getAttribute("data-panel");
        if (!target) return;

        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        panels.forEach((panel) => {
          const isMatch = panel.getAttribute("data-panel") === target;
          panel.classList.toggle("active", isMatch);
          const video = panel.querySelector("video");
          if (video) {
            if (isMatch) {
              void video.play().catch(() => {});
            } else {
              video.pause();
            }
          }
        });
      });
    });
  });
})();
