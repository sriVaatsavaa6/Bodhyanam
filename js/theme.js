const THEME_MODE_KEY = "bodhyanam_theme_mode";
const DAYPART_MODE_KEY = "bodhyanam_daypart_mode";
const LEGACY_THEME_KEY = "bodhyanam_theme";

const VALID_THEME_MODES = new Set(["auto", "light", "dark"]);
const VALID_DAYPARTS = new Set(["morning", "afternoon", "evening", "night"]);
const VALID_DAYPART_MODES = new Set(["auto", "morning", "afternoon", "evening", "night"]);

const DAYPART_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

const ICON_SUNRISE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>`;
const ICON_SUN = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const ICON_SUNSET = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>`;
const ICON_MOON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function safeGetItem(key) {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function detectDaypart(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour <= 11) return "morning";
  if (hour >= 12 && hour <= 16) return "afternoon";
  if (hour >= 17 && hour <= 20) return "evening";
  return "night";
}

export function getThemeMode() {
  const saved = safeGetItem(THEME_MODE_KEY);
  if (VALID_THEME_MODES.has(saved)) return saved;
  return "auto";
}

export function getDaypartMode() {
  const saved = safeGetItem(DAYPART_MODE_KEY);
  if (VALID_DAYPART_MODES.has(saved)) return saved;
  return "auto";
}

export function getDaypart() {
  const mode = getDaypartMode();
  return mode === "auto" ? detectDaypart() : mode;
}

export function resolveTheme(themeMode = getThemeMode(), daypart = getDaypart()) {
  if (themeMode === "light" || themeMode === "dark") return themeMode;
  return daypart === "morning" || daypart === "afternoon" ? "light" : "dark";
}

export function getTheme() {
  return resolveTheme(getThemeMode(), getDaypart());
}

export function getAtmosphereState() {
  const themeMode = getThemeMode();
  const daypartMode = getDaypartMode();
  const daypart = daypartMode === "auto" ? detectDaypart() : daypartMode;
  const theme = resolveTheme(themeMode, daypart);
  return { theme, daypart, themeMode, daypartMode };
}

function dispatchThemeChange(state) {
  if (typeof document === "undefined") return;
  const event = new CustomEvent("bodhyanam:themechange", {
    bubbles: true,
    detail: { ...state },
  });
  document.dispatchEvent(event);
}

function applyAtmosphereToDom(state, { emit = false } = {}) {
  if (typeof document === "undefined") return state;
  const root = document.documentElement;
  root.setAttribute("data-theme", state.theme);
  root.setAttribute("data-daypart", state.daypart);
  updateThemeButtons(state.theme, state.daypart);
  syncPopoverState(state);
  if (emit) {
    dispatchThemeChange(state);
  }
  return state;
}

export function setThemeMode(mode) {
  const nextMode = VALID_THEME_MODES.has(mode) ? mode : "auto";
  safeSetItem(THEME_MODE_KEY, nextMode);
  if (nextMode === "light" || nextMode === "dark") {
    safeSetItem(LEGACY_THEME_KEY, nextMode);
  }
  return applyAtmosphereToDom(getAtmosphereState(), { emit: true });
}

export function setDaypartMode(mode) {
  const nextMode = VALID_DAYPART_MODES.has(mode) ? mode : "auto";
  safeSetItem(DAYPART_MODE_KEY, nextMode);
  return applyAtmosphereToDom(getAtmosphereState(), { emit: true });
}

export function applyTheme(theme) {
  const next = theme === "dark" || theme === "light" ? theme : "auto";
  const state = setThemeMode(next);
  return state.theme;
}

export function initTheme() {
  const state = applyAtmosphereToDom(getAtmosphereState(), { emit: false });
  return state.theme;
}

export function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark";
  return applyTheme(next);
}

function iconForAtmosphere(theme, daypart) {
  if (daypart === "morning") return ICON_SUNRISE;
  if (daypart === "afternoon") return ICON_SUN;
  if (daypart === "evening") return ICON_SUNSET;
  if (daypart === "night") return ICON_MOON;
  return theme === "dark" ? ICON_MOON : ICON_SUN;
}

export function updateThemeButtons(theme = getTheme(), daypart = getDaypart()) {
  if (typeof document === "undefined") return;
  const resolvedDaypart = VALID_DAYPARTS.has(daypart) ? daypart : getDaypart();
  const label = `Theme & Atmosphere (${DAYPART_LABELS[resolvedDaypart]} · ${
    theme === "dark" ? "Dark" : "Light"
  })`;
  const icon = iconForAtmosphere(theme, resolvedDaypart);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.innerHTML = icon;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
    btn.setAttribute("aria-haspopup", "dialog");
    if (!btn.hasAttribute("aria-expanded")) {
      btn.setAttribute("aria-expanded", "false");
    }
  });
}

export function themeToggleHtml() {
  const { theme, daypart } = getAtmosphereState();
  const label = `Theme & Atmosphere (${DAYPART_LABELS[daypart]} · ${
    theme === "dark" ? "Dark" : "Light"
  })`;
  return `<button type="button" data-theme-toggle class="theme-toggle-btn" aria-label="${label}" title="${label}" aria-haspopup="dialog" aria-expanded="false">${iconForAtmosphere(
    theme,
    daypart
  )}</button>`;
}

// =========================================================
// Sleek Apple-Style Theme & Atmosphere Popover
// =========================================================
let popoverEl = null;
let activeAnchorBtn = null;
let globalPopoverListenersAttached = false;

function buildPopoverHtml(state) {
  const appearanceOpts = [
    { value: "auto", label: "Auto" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];
  const daypartOpts = [
    { value: "auto", label: "Auto" },
    { value: "morning", label: "Morning" },
    { value: "afternoon", label: "Afternoon" },
    { value: "evening", label: "Evening" },
    { value: "night", label: "Night" },
  ];

  return `
    <div class="theme-popover-header">
      <span class="theme-popover-title">Atmosphere</span>
      <span class="theme-popover-status" data-popover-status>${DAYPART_LABELS[state.daypart]} &middot; ${
    state.theme === "dark" ? "Dark" : "Light"
  }</span>
    </div>

    <div class="theme-popover-section">
      <div class="theme-popover-label">Appearance</div>
      <div class="theme-opt-group" role="group" aria-label="Appearance mode">
        ${appearanceOpts
          .map(
            (opt) =>
              `<button type="button" class="theme-opt-btn${
                state.themeMode === opt.value ? " active" : ""
              }" data-theme-mode="${opt.value}" aria-pressed="${
                state.themeMode === opt.value
              }">${opt.label}</button>`
          )
          .join("")}
      </div>
    </div>

    <div class="theme-popover-section">
      <div class="theme-popover-label">Time of Day</div>
      <div class="theme-opt-group" role="group" aria-label="Time of day">
        ${daypartOpts
          .map(
            (opt) =>
              `<button type="button" class="theme-opt-btn${
                state.daypartMode === opt.value ? " active" : ""
              }" data-daypart-mode="${opt.value}" aria-pressed="${
                state.daypartMode === opt.value
              }">${opt.label}</button>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function syncPopoverState(state = getAtmosphereState()) {
  if (!popoverEl) return;
  const statusEl = popoverEl.querySelector("[data-popover-status]");
  if (statusEl) {
    statusEl.textContent = `${DAYPART_LABELS[state.daypart]} · ${
      state.theme === "dark" ? "Dark" : "Light"
    }`;
  }
  popoverEl.querySelectorAll("[data-theme-mode]").forEach((btn) => {
    const isActive = btn.dataset.themeMode === state.themeMode;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  popoverEl.querySelectorAll("[data-daypart-mode]").forEach((btn) => {
    const isActive = btn.dataset.daypartMode === state.daypartMode;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

function ensurePopover() {
  if (typeof document === "undefined") return null;
  if (popoverEl && document.body.contains(popoverEl)) return popoverEl;

  popoverEl = document.createElement("div");
  popoverEl.id = "bodhyanam-theme-popover";
  popoverEl.className = "theme-popover hidden";
  popoverEl.setAttribute("role", "dialog");
  popoverEl.setAttribute("aria-label", "Theme and atmosphere settings");
  popoverEl.innerHTML = buildPopoverHtml(getAtmosphereState());

  popoverEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.themeMode) {
      setThemeMode(btn.dataset.themeMode);
    } else if (btn.dataset.daypartMode) {
      setDaypartMode(btn.dataset.daypartMode);
    }
  });

  document.body.appendChild(popoverEl);
  attachGlobalPopoverListeners();
  return popoverEl;
}

function positionPopover(anchorBtn) {
  if (!popoverEl || !anchorBtn || typeof window === "undefined") return;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const margin = 12;
  const rect = anchorBtn.getBoundingClientRect();

  const popRect = popoverEl.getBoundingClientRect();
  const popW = Math.min(popRect.width || 304, vw - margin * 2);
  const popH = popRect.height || 240;

  let left;
  if (vw <= 540) {
    left = Math.round((vw - popW) / 2);
  } else {
    left = Math.round(rect.right - popW);
    left = Math.max(margin, Math.min(left, vw - margin - popW));
  }

  let top = Math.round(rect.bottom + 10);
  if (top + popH > vh - margin) {
    const above = Math.round(rect.top - popH - 10);
    top = above >= margin ? above : Math.max(margin, vh - margin - popH);
  }

  popoverEl.style.position = "fixed";
  popoverEl.style.left = `${left}px`;
  popoverEl.style.right = "auto";
  popoverEl.style.top = `${top}px`;
}

function closePopover() {
  if (!popoverEl) return;
  popoverEl.classList.remove("open");
  popoverEl.classList.add("hidden");
  if (activeAnchorBtn) {
    activeAnchorBtn.setAttribute("aria-expanded", "false");
    activeAnchorBtn = null;
  }
}

function openPopover(anchorBtn) {
  const el = ensurePopover();
  if (!el) return;
  syncPopoverState(getAtmosphereState());
  if (activeAnchorBtn && activeAnchorBtn !== anchorBtn) {
    activeAnchorBtn.setAttribute("aria-expanded", "false");
  }
  activeAnchorBtn = anchorBtn;
  anchorBtn.setAttribute("aria-expanded", "true");
  el.classList.remove("hidden");
  el.classList.add("open");
  positionPopover(anchorBtn);
}

function togglePopover(anchorBtn) {
  const isOpen =
    popoverEl &&
    !popoverEl.classList.contains("hidden") &&
    activeAnchorBtn === anchorBtn;
  if (isOpen) {
    closePopover();
  } else {
    openPopover(anchorBtn);
  }
}

function attachGlobalPopoverListeners() {
  if (globalPopoverListenersAttached || typeof document === "undefined") return;
  globalPopoverListenersAttached = true;

  document.addEventListener("click", (e) => {
    if (!popoverEl || popoverEl.classList.contains("hidden")) return;
    if (popoverEl.contains(e.target)) return;
    if (e.target.closest("[data-theme-toggle]")) return;
    closePopover();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && popoverEl && !popoverEl.classList.contains("hidden")) {
      const anchor = activeAnchorBtn;
      closePopover();
      if (anchor) anchor.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (activeAnchorBtn && popoverEl && !popoverEl.classList.contains("hidden")) {
      positionPopover(activeAnchorBtn);
    }
  });
}

export function wireThemeToggles() {
  if (typeof document === "undefined") return;
  updateThemeButtons();
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    if (btn.dataset.themeWired) return;
    btn.dataset.themeWired = "1";
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePopover(btn);
    });
  });
}

// =========================================================
// Auto Circadian Re-evaluation (Every 60 Seconds)
// =========================================================
let circadianTimerId = null;

function startCircadianWatcher() {
  if (typeof window === "undefined" || circadianTimerId !== null) return;
  circadianTimerId = window.setInterval(() => {
    if (getThemeMode() !== "auto" && getDaypartMode() !== "auto") return;
    const root = document.documentElement;
    const prevTheme = root.getAttribute("data-theme");
    const prevDaypart = root.getAttribute("data-daypart");
    const nextState = getAtmosphereState();
    if (nextState.theme !== prevTheme || nextState.daypart !== prevDaypart) {
      applyAtmosphereToDom(nextState, { emit: true });
    }
  }, 60000);
}

// Apply immediately on module load to prevent flash
initTheme();
startCircadianWatcher();
