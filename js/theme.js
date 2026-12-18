const THEME_KEY = "bodhyanam_theme";

const SUN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

export function getTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  updateThemeButtons(theme);
}

export function initTheme() {
  const current = getTheme();
  document.documentElement.setAttribute("data-theme", current);
  return current;
}

export function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  return next;
}

export function updateThemeButtons(theme = getTheme()) {
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const isDark = theme === "dark";
    btn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    btn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
  });
}

export function themeToggleHtml() {
  const isDark = getTheme() === "dark";
  return `<button type="button" data-theme-toggle class="theme-toggle-btn" aria-label="${
    isDark ? "Switch to light mode" : "Switch to dark mode"
  }" title="${isDark ? "Switch to light mode" : "Switch to dark mode"}">${
    isDark ? SUN_SVG : MOON_SVG
  }</button>`;
}

export function wireThemeToggles() {
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    if (btn.dataset.themeWired) return;
    btn.dataset.themeWired = "1";
    btn.addEventListener("click", () => toggleTheme());
  });
}

// Apply immediately on module load to prevent flash
initTheme();
