import {
  collection,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import {
  escapeHtml,
  getCachedProfile,
  getDashboardRouteForRole,
  signInUniversalGoogle,
  watchAuth,
} from "../auth.js";
import {
  describeSchedule,
  formatCountdown,
  getRelevantOccurrence,
  getSessionWindowState,
} from "../schedule-utils.js";
import { updateThemeButtons, wireThemeToggles } from "../theme.js";
import { getAvatarStyle, getInitials } from "../icons.js";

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

// =========================================================
// Auth & Navigation
// =========================================================
let currentUser = null;
let currentProfile = getCachedProfile();
let liveClasses = [];

const errBox = document.getElementById("home-error");
const navPrimaryBtn = document.getElementById("nav-primary-btn");
const mobilePrimaryBtn = document.getElementById("home-mobile-primary-btn");
const heroBtn = document.getElementById("hero-google-btn");
const heroLabel = document.getElementById("hero-google-label");
const ctaBtn = document.getElementById("cta-google-btn");
const ctaLabel = document.getElementById("cta-google-label");
const ctaTitle = document.getElementById("cta-banner-title");
const ctaSub = document.getElementById("cta-banner-sub");
const scheduleCta = document.getElementById("home-schedule-cta");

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
    const res = await signInUniversalGoogle();
    if (res.needsOnboarding) {
      window.location.href = "register.html";
    } else {
      window.location.href = getDashboardRouteForRole(res.profile?.role);
    }
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed. Please try again.";
    errBox.classList.remove("hidden");
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

// Navbar primary button goes directly to login.html when signed out, or to user's dashboard when signed in
const setNavHref = (href) => {
  if (navPrimaryBtn) navPrimaryBtn.setAttribute("href", href);
  if (mobilePrimaryBtn) mobilePrimaryBtn.setAttribute("href", href);
};

heroBtn.addEventListener("click", () => handlePrimaryAction(heroBtn));
ctaBtn.addEventListener("click", () => handlePrimaryAction(ctaBtn));

watchAuth(({ user, profile }) => {
  currentUser = user;
  currentProfile = profile;
  const isSignedIn = Boolean(profile && ["student", "coach", "admin"].includes(profile.role));
  document.querySelectorAll('[data-auth-only="leaderboard"]').forEach((el) => {
    el.classList.toggle("hidden", !isSignedIn);
  });
  if (profile) {
    const firstName = String(profile.name || "").trim().split(/\s+/)[0] || "";
    const greetingName = firstName ? `, ${firstName}` : "";

    const navBtnLabel =
      profile.role === "admin"
        ? "Admin Console"
        : profile.role === "coach"
        ? "Coach Studio"
        : "Open Dashboard";
    navPrimaryBtn.textContent = navBtnLabel;
    if (mobilePrimaryBtn) mobilePrimaryBtn.textContent = navBtnLabel;
    setNavHref(getDashboardRouteForRole(profile.role));
    heroLabel.innerHTML =
      profile.role === "admin"
        ? "Open Admin Console &rarr;"
        : profile.role === "coach"
        ? "Open Coach Studio &rarr;"
        : "Open My Dashboard &rarr;";

    if (profile.role === "admin") {
      if (ctaTitle) ctaTitle.textContent = `Welcome back${greetingName}.`;
      if (ctaSub) {
        ctaSub.textContent =
          "Oversee coach schedules, authorized staff roles, platform settings, and campus progress.";
      }
      ctaLabel.textContent = "Open Admin Console";
      if (scheduleCta) {
        scheduleCta.setAttribute("href", "admin.html");
        scheduleCta.innerHTML = "Open Admin Console &rarr;";
      }
    } else if (profile.role === "coach") {
      if (ctaTitle) ctaTitle.textContent = `Welcome back${firstName ? `, Coach ${firstName}` : ""}.`;
      if (ctaSub) {
        ctaSub.textContent =
          "Manage your meditation schedules, publish live sessions, and verify daily student attendance.";
      }
      ctaLabel.textContent = "Open Coach Studio";
      if (scheduleCta) {
        scheduleCta.setAttribute("href", "coach.html");
        scheduleCta.innerHTML = "Open Coach Studio &rarr;";
      }
    } else {
      const streak = Number(profile.currentStreak) || 0;
      const xp = Number(profile.xp) || 0;
      if (ctaTitle) {
        ctaTitle.textContent =
          streak > 0
            ? `Keep your ${streak}-day streak alive${greetingName}.`
            : `Welcome back${greetingName} — ready for today's practice?`;
      }
      if (ctaSub) {
        ctaSub.textContent =
          streak > 0
            ? `You have ${xp} XP earned so far. Join your next live session to grow your streak.`
            : `You have ${xp} XP ready. Join an upcoming live session to start your daily streak.`;
      }
      ctaLabel.textContent = "Open My Dashboard";
      if (scheduleCta) {
        scheduleCta.setAttribute("href", "dashboard.html");
        scheduleCta.innerHTML = "Open Full Dashboard &rarr;";
      }
    }
  } else {
    navPrimaryBtn.textContent = "Sign In";
    if (mobilePrimaryBtn) mobilePrimaryBtn.textContent = "Sign In";
    setNavHref("login.html");
    heroLabel.innerHTML = "Continue with Google";
    if (ctaTitle) ctaTitle.textContent = "Ready to start your streak today?";
    if (ctaSub) {
      ctaSub.textContent =
        "Sign in with Google to join live sessions and claim your +100 Welcome XP.";
    }
    ctaLabel.textContent = "Continue with Google";
    if (scheduleCta) {
      scheduleCta.setAttribute("href", "dashboard.html");
      scheduleCta.innerHTML = "Open Full Dashboard &rarr;";
    }
  }
  if (hadPermissionError) {
    subscribeClasses();
  } else if (liveClasses.length > 0) {
    renderUpcomingSessions(false);
  }
});

// =========================================================
// Live Upcoming Sessions (Firestore-Only, Zero Fake Data)
// =========================================================
const CLASSROOM_BANNERS = ["banner-emerald", "banner-cobalt", "banner-amber", "banner-coral"];

function bannerClassFor(idx) {
  if (idx === 0) return "banner-illustrated";
  return CLASSROOM_BANNERS[(idx - 1) % CLASSROOM_BANNERS.length];
}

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
      <div class="card card-pad text-center" style="grid-column:1/-1;padding:2.5rem;">
        <h3 style="margin:0 0 0.35rem;">Sign in to view live sessions</h3>
        <p class="text-sm text-muted" style="margin:0;">Click <strong>Continue with Google</strong> above to view and register for upcoming sessions.</p>
      </div>
    `;
    return;
  }

  if (displayList.length === 0) {
    grid.innerHTML = `
      <div class="card card-pad text-center" style="grid-column:1/-1;padding:2.5rem;">
        <h3 style="margin:0 0 0.35rem;">No upcoming sessions scheduled yet</h3>
        <p class="text-sm text-muted" style="margin:0;">As soon as a coach publishes a session, it will appear right here automatically.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = displayList
    .slice(0, 6)
    .map(({ cls, occ, state }, idx) => {
      const coachLabel = cls.coachName || "Instructor";
      const av = getAvatarStyle(coachLabel);
      return `
        <article class="card classroom-card card-interactive">
          <div class="classroom-banner ${bannerClassFor(idx)}">
            <div class="classroom-banner-top">
              <span class="classroom-pill ${state === "ACTIVE" ? "is-live" : ""}">
                ${state === "ACTIVE" ? "Live Now" : escapeHtml(describeSchedule(cls))}
              </span>
              <span class="classroom-pill">${cls.durationMinutes || 30} min</span>
            </div>
            <div>
              <h3 class="classroom-banner-title">${escapeHtml(cls.title)}</h3>
              <div class="classroom-banner-coach">Coach ${escapeHtml(coachLabel)}</div>
            </div>
          </div>

          <div class="classroom-avatar-seam">
            <div class="classroom-avatar" style="background:${av.bg};color:${av.color};" title="Coach ${escapeHtml(coachLabel)}">
              ${escapeHtml(getInitials(coachLabel))}
            </div>
          </div>

          <div class="classroom-body">
            <div class="text-xs text-muted">
              ${occ ? occ.start.toLocaleDateString() : escapeHtml(cls.startDate || "")} at <strong>${escapeHtml(cls.startTime || "")}</strong> &middot; Google Meet
            </div>
          </div>

          <div class="classroom-footer">
            <span class="text-xs font-bold" style="color:${state === "ACTIVE" ? "var(--mint-dark)" : "var(--primary)"};">
              ${
                state === "ACTIVE"
                  ? "Join link active"
                  : state === "ENDED"
                  ? "Completed"
                  : `Starts in <span data-home-countdown-ts="${occ.start.getTime()}" data-unlock-ts="${occ.unlockAt.getTime()}">${formatCountdown(occ.start, now)}</span>`
              }
            </span>
            ${(() => {
              const role = currentProfile?.role;
              if (role === "admin") {
                return `<a href="admin.html" class="btn btn-sm btn-outline">Manage &rarr;</a>`;
              }
              if (role === "coach") {
                return `<a href="coach.html" class="btn btn-sm ${state === "ACTIVE" ? "btn-emerald" : "btn-outline"}">Manage &rarr;</a>`;
              }
              if (state === "ENDED") {
                return `<a href="leaderboard.html?series=${encodeURIComponent(cls.id)}" class="btn btn-sm btn-outline">Results &rarr;</a>`;
              }
              return `<a href="dashboard.html" class="btn btn-sm ${state === "ACTIVE" ? "btn-emerald" : "btn-outline"}">${
                state === "ACTIVE" ? "Join" : "Join Event"
              } &rarr;</a>`;
            })()}
          </div>
        </article>
      `;
    })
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
