/**
 * Apple-style frosted segmented control with a hardware-accelerated sliding pill indicator
 * and smooth panel cross-fade + vertical spring entrance.
 */
export function initAppleTabs({ containerId, defaultTab, onChange }) {
  const container = document.getElementById(containerId);
  if (!container) return { setTab: () => {} };

  const isSidebar = container.classList.contains("mnc-sidebar-nav");
  const isUnderline = container.classList.contains("aw-tabs");
  let indicator = null;
  if (!isSidebar) {
    if (!isUnderline) container.classList.add("apple-segmented");
    // Create sliding indicator pill/bar if not present
    indicator = container.querySelector(".apple-tab-indicator");
    if (!indicator) {
      indicator = document.createElement("div");
      indicator.className = isUnderline ? "apple-tab-indicator aw-tab-ink" : "apple-tab-indicator";
      indicator.setAttribute("aria-hidden", "true");
      container.prepend(indicator);
    }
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

    // Show hero/KPI overview stage only on its designated primary tab
    document.querySelectorAll("[data-tab-hero]").forEach((hero) => {
      const match = hero.dataset.tabHero === currentTab;
      if (match) {
        hero.classList.remove("hidden");
        if (animate) {
          hero.classList.remove("apple-panel-enter");
          void hero.offsetWidth;
          hero.classList.add("apple-panel-enter");
        }
      } else {
        hero.classList.add("hidden");
        hero.classList.remove("apple-panel-enter");
      }
    });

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

    // If user clicked a tab while scrolled down on mobile/tablet, bring workspace cleanly into view
    if (animate && window.innerWidth <= 1020) {
      const shell = container.closest(".mnc-shell");
      if (shell) {
        const top = shell.getBoundingClientRect().top + window.scrollY - 82;
        if (window.scrollY > top + 24) {
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      }
    }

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
