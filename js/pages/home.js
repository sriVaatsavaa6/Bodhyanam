import {
  collection,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { escapeHtml, signInWithGoogleStudent, watchAuth } from "../auth.js";
import {
  describeSchedule,
  formatCountdown,
  getRelevantOccurrence,
  getSessionWindowState,
} from "../schedule-utils.js";
import { updateThemeButtons, wireThemeToggles } from "../theme.js";

updateThemeButtons();
wireThemeToggles();

// Mobile drawer toggle
const menuBtn = document.getElementById("home-menu-btn");
const mobileDrawer = document.getElementById("home-mobile-drawer");
if (menuBtn && mobileDrawer) {
  menuBtn.addEventListener("click", () => mobileDrawer.classList.toggle("hidden"));
  mobileDrawer.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => mobileDrawer.classList.add("hidden"))
  );
}

let currentUser = null;
let currentProfile = null;
let liveClasses = [];

const errBox = document.getElementById("home-error");
const navPrimaryBtn = document.getElementById("nav-primary-btn");
const heroBtn = document.getElementById("hero-google-btn");
const heroLabel = document.getElementById("hero-google-label");
const ctaBtn = document.getElementById("cta-google-btn");
const ctaLabel = document.getElementById("cta-google-label");

function getPortalTarget(profile) {
  if (!profile) return null;
  if (profile.role === "admin") return "admin.html";
  if (profile.role === "coach") return "coach.html";
  return "dashboard.html";
}

async function handlePrimaryAction(triggerBtn) {
  errBox.classList.add("hidden");
  const target = getPortalTarget(currentProfile);
  if (target) {
    window.location.href = target;
    return;
  }
  if (currentUser && !currentProfile) {
    window.location.href = "register.html";
    return;
  }

  if (triggerBtn) triggerBtn.disabled = true;
  try {
    const res = await signInWithGoogleStudent();
    if (res.needsOnboarding) {
      window.location.href = "register.html";
    } else if (res.profile?.role === "admin") {
      window.location.href = "admin.html";
    } else if (res.profile?.role === "coach") {
      window.location.href = "coach.html";
    } else {
      window.location.href = "dashboard.html";
    }
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed. Please try again.";
    errBox.classList.remove("hidden");
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

navPrimaryBtn.addEventListener("click", () => handlePrimaryAction(navPrimaryBtn));
heroBtn.addEventListener("click", () => handlePrimaryAction(heroBtn));
ctaBtn.addEventListener("click", () => handlePrimaryAction(ctaBtn));

watchAuth(({ user, profile }) => {
  currentUser = user;
  currentProfile = profile;
  if (profile) {
    navPrimaryBtn.textContent =
      profile.role === "admin"
        ? "Admin Console"
        : profile.role === "coach"
        ? "Coach Studio"
        : "Join Live Event";
    heroLabel.innerHTML =
      profile.role === "student"
        ? `Open My Dashboard (${profile.currentStreak || 0}d Streak) &rarr;`
        : "Open My Portal &rarr;";
    ctaLabel.textContent = "Open Student Dashboard";
  } else {
    navPrimaryBtn.textContent = "Join Live Event";
    heroLabel.innerHTML = "Continue with Google &rarr;";
    ctaLabel.textContent = "Continue with Google";
  }
  if (hadPermissionError) {
    subscribeClasses();
  }
});

function renderUpcomingSessions(permissionError = false) {
  const now = new Date();
  const mapped = liveClasses
    .map((cls) => {
      const occ = getRelevantOccurrence(cls, now, 5);
      const state = occ ? getSessionWindowState(occ, now) : "ENDED";
      return { cls, occ, state };
    })
    .sort((a, b) => {
      const aEnded = a.state === "ENDED" ? 1 : 0;
      const bEnded = b.state === "ENDED" ? 1 : 0;
      if (aEnded !== bEnded) return aEnded - bEnded;
      const aTime = a.occ ? a.occ.start.getTime() : 0;
      const bTime = b.occ ? b.occ.start.getTime() : 0;
      return aTime - bTime;
    });

  const upcoming = mapped.filter((item) => item.occ && item.state !== "ENDED");
  const displayList = upcoming.length > 0 ? upcoming : mapped;

  const grid = document.getElementById("home-sessions-grid");
  if (permissionError && !currentProfile) {
    grid.innerHTML = `
      <div class="ref-pillar-card" style="grid-column:1/-1;text-align:center;padding:2.25rem;">
        <h3 style="margin:0 0 0.35rem;">Sign in to view live sessions</h3>
        <p class="text-sm text-muted" style="margin:0;">Click <strong>Continue with Google</strong> above to view and register for upcoming sessions (or publish the updated <code>firestore.rules</code> for public schedule viewing).</p>
      </div>
    `;
    return;
  }

  if (displayList.length === 0) {
    grid.innerHTML = `
      <div class="ref-pillar-card" style="grid-column:1/-1;text-align:center;padding:2.25rem;">
        <h3 style="margin:0 0 0.35rem;">Upcoming sessions appear here automatically</h3>
        <p class="text-sm text-muted" style="margin:0;">Sign in to your Student Dashboard to register as soon as your coach publishes the next meditation series.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = displayList
    .slice(0, 6)
    .map(({ cls, occ, state }) => `
      <div class="ref-session-card">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="badge ${state === "ACTIVE" ? "badge-emerald" : state === "ENDED" ? "badge-slate" : "badge-indigo"}">
            ${state === "ACTIVE" ? "Live / Join Open" : escapeHtml(describeSchedule(cls))}
          </span>
          <span class="text-xs text-muted">${cls.durationMinutes || 30} min</span>
        </div>
        <h3 class="ref-session-title">${escapeHtml(cls.title)}</h3>
        <p class="text-xs text-muted" style="margin:0.25rem 0 0.9rem;">
          Coach ${escapeHtml(cls.coachName || "Instructor")} &middot; ${
            occ ? occ.start.toLocaleDateString() : escapeHtml(cls.startDate || "")
          } at ${escapeHtml(cls.startTime || "")}
        </p>
        <div class="flex items-center justify-between" style="padding-top:0.75rem;border-top:1px solid var(--border);">
          <span class="text-xs font-bold" style="color:var(--sage);">
            ${
              state === "ACTIVE"
                ? "Join link active"
                : state === "ENDED"
                ? "Completed"
                : `Starts in <span data-home-countdown-ts="${occ.start.getTime()}" data-unlock-ts="${occ.unlockAt.getTime()}">${formatCountdown(occ.start, now)}</span>`
            }
          </span>
          <a href="dashboard.html" class="text-xs font-bold" style="color:var(--ink);">Register &rarr;</a>
        </div>
      </div>
    `)
    .join("");
}

let unsubClasses = null;
let hadPermissionError = false;
function subscribeClasses() {
  if (!db) {
    renderUpcomingSessions();
    return;
  }
  if (unsubClasses) {
    unsubClasses();
    unsubClasses = null;
  }
  unsubClasses = onSnapshot(
    collection(db, "meditation_classes"),
    (snap) => {
      hadPermissionError = false;
      liveClasses = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((c) => c.status !== "cancelled");
      renderUpcomingSessions(false);
    },
    () => {
      hadPermissionError = true;
      renderUpcomingSessions(true);
    }
  );
}

subscribeClasses();

// O(K) in-place 1-second countdown update (zero DOM churn)
setInterval(() => {
  if (liveClasses.length === 0) return;
  const now = new Date();
  const nowMs = now.getTime();
  let needsRerender = false;

  document.querySelectorAll("[data-home-countdown-ts]").forEach((el) => {
    const startMs = Number(el.dataset.homeCountdownTs);
    const unlockMs = Number(el.dataset.unlockTs);
    if (nowMs >= unlockMs) {
      needsRerender = true;
    } else {
      el.textContent = formatCountdown(new Date(startMs), now);
    }
  });

  if (needsRerender) renderUpcomingSessions(false);
}, 1000);
