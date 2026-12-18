/**
 * Apple-style frosted segmented control with a hardware-accelerated sliding pill indicator
 * and smooth panel cross-fade + vertical spring entrance.
 */
export function initAppleTabs({ containerId, defaultTab, onChange }) {
  const container = document.getElementById(containerId);
  if (!container) return { setTab: () => {} };

  container.classList.add("apple-segmented");

  // Create sliding indicator pill if not present
  let indicator = container.querySelector(".apple-tab-indicator");
  if (!indicator) {
    indicator = document.createElement("div");
    indicator.className = "apple-tab-indicator";
    indicator.setAttribute("aria-hidden", "true");
    container.prepend(indicator);
  }

  const buttons = Array.from(container.querySelectorAll("button[data-tab]"));
  let currentTab = defaultTab || buttons[0]?.dataset.tab || "";

  function positionIndicator(activeBtn, animate = true) {
    if (!activeBtn || !indicator) return;
    if (!animate) indicator.style.transition = "none";
    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    if (!animate) {
      // Force reflow then restore spring transition
      void indicator.offsetWidth;
      indicator.style.transition = "";
    }
  }

  function setTab(tabId, { animate = true } = {}) {
    const targetBtn = buttons.find((b) => b.dataset.tab === tabId) || buttons[0];
    if (!targetBtn) return;

    currentTab = targetBtn.dataset.tab;
    buttons.forEach((btn) => {
      const active = btn === targetBtn;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    positionIndicator(targetBtn, animate);

    // Animate matching tab panels (data-tab-panel="<id>")
    document.querySelectorAll("[data-tab-panel]").forEach((panel) => {
      const match = panel.dataset.tabPanel === currentTab;
      if (match) {
        panel.classList.remove("hidden");
        panel.classList.remove("apple-panel-enter");
        void panel.offsetWidth;
        panel.classList.add("apple-panel-enter");
      } else {
        panel.classList.add("hidden");
        panel.classList.remove("apple-panel-enter");
      }
    });

    if (typeof onChange === "function") onChange(currentTab);
  }

  container.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tab]");
    if (!btn) return;
    setTab(btn.dataset.tab, { animate: true });
  });

  // Recalculate indicator position on resize or font load
  const reposition = () => {
    const activeBtn = buttons.find((b) => b.dataset.tab === currentTab);
    positionIndicator(activeBtn, false);
  };
  window.addEventListener("resize", reposition);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(reposition);
  }

  // Initial placement after layout
  requestAnimationFrame(() => setTab(currentTab, { animate: false }));

  return {
    setTab: (id) => setTab(id, { animate: true }),
    getTab: () => currentTab,
    reposition,
  };
}
