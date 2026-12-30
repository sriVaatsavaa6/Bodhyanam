import {
  collection,
  onSnapshot,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import {
  escapeHtml,
  fetchServerUserProfile,
  getCachedProfile,
  getTimeGreeting,
  renderNavbar,
  showToast,
  updateOwnProfile,
  watchAuth,
} from "../auth.js";
import {
  DEFAULT_PLATFORM_SETTINGS,
  getPlatformSettings,
  recordAttendance,
  registerStudentForClass,
} from "../streak-service.js";
import {
  describeSchedule,
  formatCountdown,
  getRelevantOccurrence,
  getSessionWindowState,
  normalizeMeetLink,
} from "../schedule-utils.js";
import { buildGoogleCalendarUrl, downloadIcsFile } from "../calendar-utils.js";
import {
  createNotificationEngine,
  isNotifSoundEnabled,
  playNotificationChime,
  setNotifSoundEnabled,
} from "../notifications.js";
import { getAvatarStyle, getInitials, icons } from "../icons.js";
import { initAppleTabs } from "../apple-tabs.js";

const MOOD_NOTES = {
  calm: "Staying calm today — a gentle 4-4 breath session will keep that stillness.",
  focused: "Great energy for deep focus — lock in your streak on the next live session.",
  energized: "Channel that energy into mindful breathwork and clarity.",
  sleepy: "Feeling tired? A short guided reset helps restore alertness naturally.",
};

function initMoodCheckIn() {
  const todayKey = `bodhyanam_mood_${new Date().toISOString().slice(0, 10)}`;
  const saved = localStorage.getItem(todayKey) || "";
  const noteEl = document.getElementById("mood-note");
  const barEl = document.querySelector(".mnc-hero-mood-glass");
  if (!barEl) return;

  // Already checked in today -> keep the banner clean & compact until tomorrow
  if (saved) {
    barEl.classList.add("hidden");
    return;
  }

  let dismissTimer = null;

  const applyMood = (m) => {
    document.querySelectorAll(".mood-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.mood === m);
    });
    if (noteEl && m && MOOD_NOTES[m]) {
      noteEl.textContent = MOOD_NOTES[m];
    }
  };

  document.querySelectorAll(".mood-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.mood;
      localStorage.setItem(todayKey, m);
      applyMood(m);
      playNotificationChime(false);

      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => {
        barEl.classList.add("is-dismissing");
        setTimeout(() => barEl.classList.add("hidden"), 440);
      }, 3200);
    });
  });
}
initMoodCheckIn();

const BADGE_META = {
  first_breath: { title: "First Breath", desc: "Joined Divine Peace and claimed your +100 Welcome XP." },
  "3_day_spark": { title: "3-Day Spark", desc: "Maintained 3 consecutive days of guided meditation." },
  "7_day_warrior": { title: "7-Day Warrior", desc: "Completed a full 7-day mindfulness streak." },
  "14_day_zen": { title: "14-Day Zen", desc: "Sustained 14 days of daily practice." },
  "21_day_master": { title: "21-Day Master", desc: "Built a lasting 21-day meditation habit." },
  series_finisher: { title: "Series Finisher", desc: "Completed a full recurring meditation series." },
};

renderNavbar("navbar-root", null, "dashboard");
const cachedStudent = getCachedProfile();
if (cachedStudent?.name) {
  const gEl = document.getElementById("dash-greeting");
  if (gEl) gEl.textContent = getTimeGreeting(cachedStudent.name);
}
initAppleTabs({ containerId: "student-tabs", defaultTab: "all" });

let currentProfile = null;
let classes = [];
let registrations = {};
let settings = DEFAULT_PLATFORM_SETTINGS;
let notifOpen = false;
let notifications = [];

const notifEngine = createNotificationEngine({
  onUpdate(list) {
    notifications = list;
    renderHeaderAndBell();
    renderPreClassBanner();
  },
});

function renderBellHtml() {
  const unread = notifications.filter((n) => !n.read).length;
  const soundOn = isNotifSoundEnabled();
  return `
    <div class="notif-wrap">
      <button id="pp-bell-btn" class="notif-btn" title="5-Minute Class Notifications">
        ${icons.bell(17)}${unread > 0 ? `<span class="notif-count">${unread}</span>` : ""}
      </button>
      <div id="pp-bell-dropdown" class="notif-dropdown ${notifOpen ? "" : "hidden"}">
        <div class="flex items-center justify-between gap-2" style="padding-bottom:0.65rem;border-bottom:1px solid var(--border);">
          <strong class="text-sm">Pre-Class Reminders</strong>
          <div class="flex gap-1">
            <button id="pp-sound-toggle" type="button" class="btn btn-outline btn-sm">${soundOn ? "Sound On" : "Muted"}</button>
            <button id="pp-sound-test" type="button" class="btn btn-outline btn-sm">Test Chime</button>
          </div>
        </div>
        ${
          "Notification" in window && Notification.permission === "default"
            ? `<div class="mt-2"><button id="pp-bell-perm" class="btn btn-primary btn-full btn-sm">Enable Browser Push Alerts</button></div>`
            : ""
        }
        <div class="mt-2" style="max-height:260px;overflow-y:auto;">
          ${
            notifications.length === 0
              ? `<p class="text-xs text-muted text-center" style="padding:1rem 0;">A gentle chime and alert will play here 5 minutes before any registered meditation starts.</p>`
              : notifications
                  .map(
                    (n) => `
                  <div style="padding:0.7rem;border-radius:0.65rem;background:var(--sage-soft);border:1px solid var(--border);margin-bottom:0.5rem;" class="text-xs">
                    <div class="font-bold">${escapeHtml(n.title)}</div>
                    <div class="mt-1 text-muted">${escapeHtml(n.message)}</div>
                    <a href="${escapeHtml(n.meetLink)}" target="_blank" rel="noopener" style="color:var(--sage);font-weight:700;display:inline-block;margin-top:0.35rem;">Open Google Meet &rarr;</a>
                  </div>`
                  )
                  .join("")
          }
        </div>
      </div>
    </div>
  `;
}

function renderHeaderAndBell() {
  renderNavbar("navbar-root", currentProfile, "dashboard", renderBellHtml());
  const bellBtn = document.getElementById("pp-bell-btn");
  if (bellBtn) {
    bellBtn.addEventListener("click", () => {
      notifOpen = !notifOpen;
      if (notifOpen) notifEngine.markAllRead();
      renderHeaderAndBell();
    });
  }
  const soundToggle = document.getElementById("pp-sound-toggle");
  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      const next = !isNotifSoundEnabled();
      setNotifSoundEnabled(next);
      if (next) playNotificationChime(true);
      renderHeaderAndBell();
    });
  }
  const soundTest = document.getElementById("pp-sound-test");
  if (soundTest) {
    soundTest.addEventListener("click", () => {
      playNotificationChime(true);
      showToast("Meditation reminder chime played.");
    });
  }
  const permBtn = document.getElementById("pp-bell-perm");
  if (permBtn) {
    permBtn.addEventListener("click", async () => {
      await notifEngine.requestPermission();
      updatePushButton();
      renderHeaderAndBell();
    });
  }
}

function renderPreClassBanner() {
  const banner = document.getElementById("preclass-alert");
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) {
    banner.classList.add("hidden");
    return;
  }
  const top = unread[0];
  banner.classList.remove("hidden");
  banner.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-2">
      <div class="text-sm flex items-center gap-2">${icons.bell(16)} <span><strong>${escapeHtml(top.title)}:</strong> ${escapeHtml(top.message)}</span></div>
      <button id="banner-join-btn" class="btn btn-sm" style="background:#fff;color:#065f46;font-weight:700;">Join Google Meet Now</button>
    </div>
  `;
  document.getElementById("banner-join-btn").addEventListener("click", () => {
    const cls = classes.find((c) => c.id === top.classId);
    if (cls) handleJoinMeet(cls, top.dayIndex);
    notifEngine.markAllRead();
  });
}

function updatePushButton() {
  const btn = document.getElementById("enable-push-btn");
  if ("Notification" in window && Notification.permission === "default") {
    btn.classList.remove("hidden");
  } else {
    btn.classList.add("hidden");
  }
}

document.getElementById("enable-push-btn").addEventListener("click", async () => {
  await notifEngine.requestPermission();
  updatePushButton();
});

function renderWelcomeBanner() {
  const xp = sessionStorage.getItem("BODHYANAM_welcome_xp");
  const el = document.getElementById("welcome-banner");
  if (!xp || !currentProfile) return;
  el.classList.remove("hidden");
  el.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div>
        <div style="font-size:1.2rem;font-weight:500;" class="font-serif">Welcome to Divine Peace, ${escapeHtml(currentProfile.name)} — +${escapeHtml(xp)} Welcome XP Credited</div>
        <div class="text-sm mt-1" style="color:#cbd5e1;">You've unlocked your <strong>First Breath</strong> badge. Register for a meditation series below to begin your daily streak!</div>
      </div>
      <button id="dismiss-welcome-btn" class="btn btn-sm" style="background:rgba(255,255,255,0.18);color:#fff;">Dismiss</button>
    </div>
  `;
  document.getElementById("dismiss-welcome-btn").addEventListener("click", () => {
    sessionStorage.removeItem("BODHYANAM_welcome_xp");
    el.classList.add("hidden");
  });
}

function openCalendarModal(cls) {
  const root = document.getElementById("calendar-modal-root");
  const gcalUrl = buildGoogleCalendarUrl(cls);
  root.innerHTML = `
    <div id="cal-modal-backdrop" class="modal-backdrop">
      <div class="modal-box">
        <div class="flex items-center justify-between mb-2">
          <div>
            <h3 style="margin:0;">Add to Calendar (Optional)</h3>
            <div class="text-xs text-muted">${escapeHtml(cls.title)}</div>
          </div>
          <button id="cal-modal-close" class="btn btn-outline btn-sm" aria-label="Close">✕</button>
        </div>
        <p class="text-sm text-muted">
          Optionally save this ${cls.isRecurring ? `${cls.totalDays}-day recurring ` : ""}meditation session to your calendar to receive reminders alongside Divine Peace's 5-minute pre-class notification.
        </p>
        <div class="flex-col gap-2 mt-3">
          <a href="${escapeHtml(gcalUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-full">${icons.external(15)} Add to Google Calendar</a>
          <button id="cal-modal-ics" class="btn btn-outline btn-full">${icons.download(15)} Download .ICS File (Outlook / Apple / Google)</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById("cal-modal-close").addEventListener("click", () => (root.innerHTML = ""));
  document.getElementById("cal-modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "cal-modal-backdrop") root.innerHTML = "";
  });
  document.getElementById("cal-modal-ics").addEventListener("click", () => downloadIcsFile(cls));
}

async function handleRegister(cls) {
  if (!currentProfile) return;
  try {
    await registerStudentForClass(cls, currentProfile);
    showToast(`Joined "${cls.title}"! Use "Add to Calendar" anytime if you'd like a reminder.`);
  } catch (err) {
    showToast(err?.message || "Could not join event.");
  }
}

async function handleJoinMeet(cls, dayIndex) {
  if (!currentProfile) return;
  window.open(normalizeMeetLink(cls.meetLink), "_blank", "noopener,noreferrer");
  try {
    const res = await recordAttendance({
      cls,
      dayIndex,
      studentUid: currentProfile.uid,
      studentName: currentProfile.name,
      studentUsn: currentProfile.usn,
      verifiedBy: "auto_join",
    });
    if (!res.alreadyRecorded) {
      showToast(`Attendance logged for Day ${dayIndex}! +${res.xpAwarded} XP earned • Streak is now ${res.newStreak} days!`);
    } else {
      showToast(`Welcome back to "${cls.title}" (Day ${dayIndex} already recorded).`);
    }
  } catch (err) {
    showToast(err?.message || "Joined Meet, but attendance sync failed.");
  }
}

function renderProfileKpis() {
  if (!currentProfile) return;
  document.getElementById("dash-greeting").textContent = getTimeGreeting(currentProfile.name);
  document.getElementById("dash-sub").innerHTML = `USN: <span class="font-mono font-bold">${escapeHtml(currentProfile.usn)}</span> • Attend daily to grow your streak and climb the leaderboard.`;
  document.getElementById("kpi-streak").textContent = `${currentProfile.currentStreak || 0} days`;
  document.getElementById("kpi-best").textContent = `Best: ${currentProfile.longestStreak || 0} days`;
  const xpVal = Number(currentProfile.xp) || 0;
  const level = Math.floor(xpVal / 250) + 1;
  const xpInLevel = xpVal % 250;
  const pct = Math.min(1, xpInLevel / 250);
  const ring = document.getElementById("xp-ring-progress");
  const lvlEl = document.getElementById("kpi-level");
  if (lvlEl) lvlEl.textContent = String(level);
  if (ring) {
    const circ = 213.6;
    ring.style.strokeDashoffset = String(circ * (1 - pct));
  }
  document.getElementById("kpi-xp").textContent = String(xpVal);
  document.getElementById("kpi-xp-sub").textContent = `${250 - xpInLevel} XP to Level ${level + 1}`;

  // 7-day streak indicator bar based on real currentStreak
  const weekRow = document.getElementById("week-streak-row");
  if (weekRow) {
    const labels = ["M", "T", "W", "T", "F", "S", "S"];
    const litCount = Math.min(7, Number(currentProfile.currentStreak) || 0);
    weekRow.innerHTML = labels
      .map((lbl, idx) => `<div class="week-day-pill ${idx < litCount ? "done" : ""}">${lbl}</div>`)
      .join("");
  }
  document.getElementById("kpi-attended").textContent = String(currentProfile.totalSessionsAttended || 0);
  document.getElementById("kpi-registered").textContent = `${Object.keys(registrations).length} registered series`;
  const badges = currentProfile.badges || [];
  document.getElementById("kpi-badges-count").textContent = String(badges.length);
  document.getElementById("kpi-badges-list").innerHTML = badges
    .slice(0, 3)
    .map((b) => `<span class="badge badge-emerald">${escapeHtml(BADGE_META[b]?.title || b)}</span>`)
    .join("");
  document.getElementById("unlock-hint").innerHTML = `Join an event to track your streak. Meeting links unlock <strong>${settings.joinUnlockMinutes} minutes</strong> before class start (optional calendar reminder available after joining).`;

  // Render Milestones tab cards
  const milestonesGrid = document.getElementById("milestones-grid");
  if (milestonesGrid) {
    milestonesGrid.innerHTML = Object.entries(BADGE_META)
      .map(([key, meta]) => {
        const earned = badges.includes(key);
        return `
          <div class="card card-pad" style="${earned ? "border-color:var(--sage);" : "opacity:0.62;"}">
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="badge ${earned ? "badge-emerald" : "badge-slate"}">${earned ? "Unlocked" : "Locked"}</span>
            </div>
            <h3 style="margin:0 0 0.35rem;font-size:1.15rem;">${escapeHtml(meta.title)}</h3>
            <p class="text-xs text-muted" style="margin:0;">${escapeHtml(meta.desc)}</p>
          </div>`;
      })
      .join("");
  }
  // Populate Profile tab form (Name & Mobile editable; Email & USN locked)
  const pEmail = document.getElementById("prof-email");
  const pUsn = document.getElementById("prof-usn");
  const pName = document.getElementById("prof-name");
  const pMobile = document.getElementById("prof-mobile");
  if (pEmail) pEmail.value = currentProfile.email || "";
  if (pUsn) pUsn.value = currentProfile.usn || "";
  if (pName && document.activeElement !== pName) pName.value = currentProfile.name || "";
  if (pMobile && document.activeElement !== pMobile) pMobile.value = currentProfile.mobile || "";
}

const studentProfileForm = document.getElementById("student-profile-form");
if (studentProfileForm) {
  studentProfileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("student-profile-msg");
    const btn = document.getElementById("save-student-profile-btn");
    msgEl.classList.add("hidden");
    btn.disabled = true;
    btn.textContent = "Saving Changes...";
    try {
      const updated = await updateOwnProfile({
        name: document.getElementById("prof-name").value,
        mobile: document.getElementById("prof-mobile").value,
      });
      currentProfile = updated;
      renderHeaderAndBell();
      renderProfileKpis();
      msgEl.className = "alert alert-success mt-2";
      msgEl.textContent = "Profile updated successfully.";
      msgEl.classList.remove("hidden");
      showToast("Profile details updated.");
    } catch (err) {
      msgEl.className = "alert alert-error mt-2";
      msgEl.textContent = err?.message || "Could not update profile.";
      msgEl.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "Save Profile Changes";
    }
  });
}

const CLASSROOM_BANNERS = ["banner-emerald", "banner-cobalt", "banner-amber", "banner-coral"];

function buildClassCardsHtml(list, emptyTitle, emptySub) {
  const now = new Date();
  if (list.length === 0) {
    return `
      <div class="card card-pad text-center" style="grid-column:1/-1;padding:3rem;">
        <h3 style="margin:0;">${emptyTitle}</h3>
        <p class="text-sm text-muted mt-1">${emptySub}</p>
      </div>
    `;
  }

  return list
    .map((cls, idx) => {
      const reg = registrations[cls.id];
      const isReg = Boolean(reg);
      const occ = getRelevantOccurrence(cls, now, settings.joinUnlockMinutes);
      const state = occ ? getSessionWindowState(occ, now) : "ENDED";
      const attendedToday = occ ? reg?.attendedDays?.includes(occ.dayIndex) : false;
      const coachLabel = cls.coachName || "Instructor";
      const av = getAvatarStyle(coachLabel);
      const bannerCls = idx === 0 ? "banner-illustrated" : CLASSROOM_BANNERS[(idx - 1) % CLASSROOM_BANNERS.length];

      let actionHtml = "";
      if (!isReg) {
        actionHtml = `<button data-action="register" data-id="${cls.id}" class="btn btn-primary btn-full">${icons.check(15)} Join Event</button>`;
      } else if (state === "ACTIVE" && occ) {
        actionHtml = `<button data-action="join" data-id="${cls.id}" data-day="${occ.dayIndex}" class="btn btn-emerald animate-join-glow" style="flex:1;min-width:190px;">${icons.video(15)} ${
          attendedToday ? "Rejoin Google Meet" : "Join Google Meet Now"
        }</button>`;
      } else if (state === "LOCKED" && occ) {
        actionHtml = `<button disabled class="btn btn-locked" style="flex:1;min-width:175px;">${icons.lock(14)} <span>Unlocks in <strong data-countdown-ts="${occ.unlockAt.getTime()}" data-end-ts="${occ.end.getTime()}">${formatCountdown(
          occ.unlockAt,
          now
        )}</strong></span></button>`;
      } else {
        actionHtml = `<a href="leaderboard.html?series=${encodeURIComponent(cls.id)}" class="btn btn-amber" style="flex:1;">View Final Results</a>`;
      }

      return `
        <article class="card classroom-card card-interactive">
          <div class="classroom-banner ${bannerCls}">
            <div class="classroom-banner-top">
              <div class="flex flex-wrap gap-1">
                <span class="classroom-pill">${escapeHtml(describeSchedule(cls))}</span>
                ${state === "ACTIVE" ? `<span class="classroom-pill is-live">● LIVE / JOIN OPEN</span>` : ""}
              </div>
              ${isReg ? `<span class="classroom-pill">✓ ${reg.attendedDays?.length || 0}/${cls.totalDays}d</span>` : ""}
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
            ${cls.description ? `<p class="text-sm text-muted" style="margin:0;">${escapeHtml(cls.description)}</p>` : ""}

            <div class="classroom-meta-box">
              <div class="text-xs">
                <span class="text-muted" style="display:block;">Next Session</span>
                <strong>${
                  occ
                    ? `Day ${occ.dayIndex}/${cls.totalDays} • ${occ.start.toLocaleDateString()} ${escapeHtml(cls.startTime)}`
                    : `${escapeHtml(cls.startDate)} ${escapeHtml(cls.startTime)}`
                }</strong>
              </div>
              <div class="text-xs">
                <span class="text-muted" style="display:block;">Duration</span>
                <strong>${cls.durationMinutes} mins • Google Meet</strong>
              </div>
            </div>

            ${
              isReg && cls.password && state === "ACTIVE"
                ? `<div class="flex items-center justify-between text-xs" style="background:var(--primary-soft);border:1px solid var(--border);border-radius:0.65rem;padding:0.5rem 0.75rem;color:var(--ink);">
                    <span>Password: <strong class="font-mono">${escapeHtml(cls.password)}</strong></span>
                    <button data-action="copy-pass" data-pass="${escapeHtml(cls.password)}" class="btn btn-outline btn-sm">Copy</button>
                  </div>`
                : ""
            }
          </div>

          <div class="classroom-footer">
            ${actionHtml}
            ${isReg && state !== "ENDED" ? `<button data-action="calendar" data-id="${cls.id}" class="btn btn-outline btn-sm" title="Optional: Add to Google Calendar or download .ICS">${icons.calendar(14)} Add to Calendar</button>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderClasses() {
  const allGrid = document.getElementById("classes-grid");
  const regGrid = document.getElementById("registered-grid");
  if (allGrid) {
    allGrid.innerHTML = buildClassCardsHtml(
      classes,
      "No Meditation Classes Scheduled Yet",
      "Check back soon once your meditation coach publishes the upcoming schedule."
    );
  }
  if (regGrid) {
    const regList = classes.filter((c) => Boolean(registrations[c.id]));
    regGrid.innerHTML = buildClassCardsHtml(
      regList,
      "No Registered Sessions Yet",
      "Switch to All Sessions and click Join Event to start tracking your first meditation."
    );
  }
}

document.addEventListener("click", (e) => {
  const inGrid = e.target.closest("#classes-grid, #registered-grid");
  if (!inGrid) return;
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const cls = classes.find((c) => c.id === btn.dataset.id);

  if (action === "register" && cls) handleRegister(cls);
  if (action === "join" && cls) handleJoinMeet(cls, Number(btn.dataset.day || 1));
  if (action === "calendar" && cls) openCalendarModal(cls);
  if (action === "copy-pass") {
    navigator.clipboard.writeText(btn.dataset.pass || "");
    showToast("Meeting password copied to clipboard.");
  }
});

let unsubClasses = null;
let unsubRegs = null;

watchAuth(async ({ user, profile, loading }) => {
  if (loading) return;
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  let activeProfile = profile;
  if (!activeProfile) {
    // Verify directly against Firebase server before bouncing to register.html
    activeProfile = await fetchServerUserProfile(user.uid);
    if (!activeProfile) {
      window.location.href = "register.html";
      return;
    }
  }

  if (activeProfile.role === "admin") {
    window.location.replace("admin.html");
    return;
  }
  if (activeProfile.role === "coach") {
    window.location.replace("coach.html");
    return;
  }

  currentProfile = activeProfile;
  settings = await getPlatformSettings();
  renderHeaderAndBell();
  renderWelcomeBanner();
  renderProfileKpis();
  updatePushButton();

  if (!unsubClasses && db) {
    unsubClasses = onSnapshot(
      collection(db, "meditation_classes"),
      (snap) => {
        classes = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((c) => c.status !== "cancelled")
          .sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || "")));
        notifEngine.updateClasses(
          classes.filter((c) => Boolean(registrations[c.id])),
          settings.joinUnlockMinutes
        );
        renderClasses();
      },
      (err) => {
        showToast(`Could not load sessions: ${err?.message || "Check Firestore rules."}`);
      }
    );
  }

  if (!unsubRegs && db) {
    unsubRegs = onSnapshot(
      query(collection(db, "registrations"), where("uid", "==", activeProfile.uid)),
      (snap) => {
        const map = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          map[data.classId] = data;
        });
        registrations = map;
        notifEngine.updateClasses(
          classes.filter((c) => Boolean(registrations[c.id])),
          settings.joinUnlockMinutes
        );
        renderProfileKpis();
        renderClasses();
      }
    );
  }
});

// O(K) in-place 1-second countdown tick — avoids rebuilding DOM every second.
// Only triggers full renderClasses() when a session crosses LOCKED -> ACTIVE or ACTIVE -> ENDED.
setInterval(() => {
  if (classes.length === 0) return;
  const now = new Date();
  const nowMs = now.getTime();
  let needsFullRerender = false;

  document.querySelectorAll("[data-countdown-ts]").forEach((el) => {
    const targetMs = Number(el.dataset.countdownTs);
    if (nowMs >= targetMs) {
      needsFullRerender = true;
    } else {
      el.textContent = formatCountdown(new Date(targetMs), now);
    }
  });

  if (needsFullRerender) renderClasses();
}, 1000);

