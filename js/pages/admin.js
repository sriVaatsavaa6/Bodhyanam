import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { escapeHtml, getCachedProfile, getTimeGreeting, renderNavbar, showToast, watchAuth } from "../auth.js";
import { getPlatformSettings } from "../streak-service.js";
import { describeSchedule, normalizeMeetLink } from "../schedule-utils.js";
import { icons } from "../icons.js";
import { initAppleTabs } from "../apple-tabs.js";

let currentProfile = null;
let users = [];
let usersById = new Map();
let roles = [];
let classes = [];

renderNavbar("navbar-root", null, "admin");
const cachedAdmin = getCachedProfile();
if (cachedAdmin?.name) {
  const ag = document.getElementById("admin-greeting");
  if (ag) ag.textContent = getTimeGreeting(cachedAdmin.name);
}
const initialHashTab = window.location.hash.replace("#", "") || "overview";
const adminTabs = initAppleTabs({
  containerId: "admin-tabs",
  defaultTab: ["overview", "roles", "users", "classes"].includes(initialHashTab)
    ? initialHashTab
    : "overview",
  onChange(tab) {
    history.replaceState(null, "", `#${tab}`);
  },
});

function renderKpis() {
  const students = users.filter((u) => u.role === "student");
  document.getElementById("kpi-students").textContent = String(students.length);
  document.getElementById("kpi-staff").textContent = String(roles.length);
  document.getElementById("kpi-classes").textContent = String(classes.length);
  const topStreak = Math.max(0, ...students.map((s) => s.currentStreak || 0));
  document.getElementById("kpi-top-streak").textContent = `${topStreak}d`;
}

function renderRoles() {
  document.getElementById("roles-heading").textContent = `Authorized Emails (${roles.length})`;
  const list = document.getElementById("roles-list");
  if (roles.length === 0) {
    list.innerHTML = `<div class="text-sm text-muted text-center" style="padding:1.5rem;">No authorized roles yet.</div>`;
    return;
  }
  list.innerHTML = roles
    .map(
      (r) => `
      <div class="flex items-center justify-between gap-2" style="padding:0.75rem 1rem;border-bottom:1px solid var(--border);background:var(--surface);">
        <div>
          <div class="font-bold text-sm">${escapeHtml(r.email)}</div>
          <div class="text-xs text-muted">Added by ${escapeHtml(r.addedBy || "system")}</div>
        </div>
        <div class="flex items-center gap-2">
          <span class="badge ${r.role === "admin" ? "badge-dark" : "badge-indigo"}" style="text-transform:uppercase;">${escapeHtml(r.role)}</span>
          <button data-revoke="${escapeHtml(r.email)}" class="btn btn-danger-soft btn-sm">Revoke</button>
        </div>
      </div>`
    )
    .join("");
}

function renderUsers() {
  const q = document.getElementById("user-search").value.trim().toLowerCase();
  const filtered = users.filter(
    (u) =>
      String(u.name || "").toLowerCase().includes(q) ||
      String(u.email || "").toLowerCase().includes(q) ||
      String(u.usn || "").toLowerCase().includes(q)
  );
  const tbody = document.getElementById("users-tbody");
  tbody.innerHTML = filtered
    .map(
      (u) => `
      <tr>
        <td>
          <div class="font-bold">${escapeHtml(u.name)}</div>
          <div class="text-xs text-muted">${escapeHtml(u.email)}</div>
        </td>
        <td class="text-xs">
          <div class="font-mono font-bold">${escapeHtml(u.usn || "—")}</div>
          <div class="text-muted">${escapeHtml(u.mobile || "—")}</div>
        </td>
        <td>
          <span class="badge badge-slate" style="text-transform:uppercase;">${escapeHtml(u.role)}</span>
          ${u.status === "suspended" ? `<span class="badge badge-danger">Suspended</span>` : ""}
        </td>
        <td class="font-bold" style="color:#d97706;">${u.currentStreak || 0}d</td>
        <td class="font-bold">${u.xp || 0}</td>
        <td style="text-align:right;white-space:nowrap;">
          <button data-user-act="xp-plus" data-uid="${u.uid}" class="btn btn-outline btn-sm">+50 XP</button>
          <button data-user-act="xp-minus" data-uid="${u.uid}" class="btn btn-outline btn-sm">-50 XP</button>
          <button data-user-act="toggle-suspend" data-uid="${u.uid}" class="btn btn-outline btn-sm">${u.status === "suspended" ? "Activate" : "Suspend"}</button>
          <button data-user-act="delete" data-uid="${u.uid}" class="btn btn-danger-soft btn-sm" title="Delete">${icons.trash(14)}</button>
        </td>
      </tr>`
    )
    .join("");
}

function renderCoachFilterDropdown() {
  const sel = document.getElementById("admin-coach-filter");
  if (!sel) return;
  const current = sel.value || "all";
  const coaches = Array.from(
    new Map(
      classes.map((c) => [c.coachEmail || c.coachName || "Unknown", c.coachName || c.coachEmail || "Unknown"])
    ).entries()
  );
  sel.innerHTML = [
    `<option value="all">All Coaches (${classes.length})</option>`,
    ...coaches.map(
      ([key, label]) =>
        `<option value="${escapeHtml(key)}" ${current === key ? "selected" : ""}>${escapeHtml(label)}</option>`
    ),
  ].join("");
}

function renderClasses() {
  const list = document.getElementById("admin-classes-list");
  const coachFilter = document.getElementById("admin-coach-filter")?.value || "all";
  const q = (document.getElementById("admin-class-search")?.value || "").trim().toLowerCase();

  const filtered = classes.filter((cls) => {
    const coachKey = cls.coachEmail || cls.coachName || "Unknown";
    if (coachFilter !== "all" && coachKey !== coachFilter) return false;
    if (!q) return true;
    return (
      String(cls.title || "").toLowerCase().includes(q) ||
      String(cls.coachName || "").toLowerCase().includes(q) ||
      String(cls.coachEmail || "").toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="text-sm text-muted text-center" style="padding:1.75rem;">No matching coach events found.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (cls) => `
      <div class="flex items-center justify-between flex-wrap gap-3" style="padding:1rem 0;border-bottom:1px solid var(--border);">
        <div>
          <div class="flex flex-wrap gap-1 mb-1">
            <span class="badge badge-indigo">${escapeHtml(describeSchedule(cls))}</span>
            <span class="badge ${
              cls.status === "cancelled"
                ? "badge-danger"
                : cls.status === "completed"
                ? "badge-amber"
                : "badge-emerald"
            }" style="text-transform:capitalize;">${escapeHtml(cls.status || "scheduled")}</span>
          </div>
          <div class="font-bold" style="font-size:1rem;">${escapeHtml(cls.title)}</div>
          <div class="text-xs text-muted mt-1">
            Coach: <strong>${escapeHtml(cls.coachName || "Unknown")}</strong>${
              cls.coachEmail ? ` (${escapeHtml(cls.coachEmail)})` : ""
            } &middot; ${escapeHtml(cls.startDate || "")} at ${escapeHtml(cls.startTime || "")} (${cls.durationMinutes || 30}m)
            &middot; <a href="${escapeHtml(cls.meetLink || "#")}" target="_blank" rel="noopener" style="color:var(--sage);font-weight:600;">Google Meet</a>
            ${cls.password ? ` &middot; Pass: <span class="font-mono">${escapeHtml(cls.password)}</span>` : ""}
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button data-cls-act="edit" data-id="${cls.id}" class="btn btn-primary btn-sm">Edit Details</button>
          <button data-cls-act="toggle-cancel" data-id="${cls.id}" class="btn btn-outline btn-sm">${
            cls.status === "cancelled" ? "Reactivate" : "Cancel"
          }</button>
          <button data-cls-act="delete" data-id="${cls.id}" class="btn btn-danger-soft btn-sm" title="Delete">${icons.trash(14)}</button>
        </div>
      </div>`
    )
    .join("");
}

const editModal = document.getElementById("admin-edit-modal");
const editTypeSel = document.getElementById("edit-cls-type");
const editDaysWrap = document.getElementById("edit-total-days-wrap");
const editSpecificWrap = document.getElementById("edit-specific-dates-wrap");

function syncEditModalTypeUi() {
  const t = editTypeSel.value;
  editDaysWrap.classList.toggle("hidden", t === "once" || t === "specific_dates");
  editSpecificWrap.classList.toggle("hidden", t !== "specific_dates");
}
editTypeSel.addEventListener("change", syncEditModalTypeUi);

function openAdminEditModal(cls) {
  document.getElementById("edit-cls-id").value = cls.id;
  document.getElementById("edit-event-coach-meta").textContent = `Created by Coach ${cls.coachName || "Unknown"}${
    cls.coachEmail ? ` (${cls.coachEmail})` : ""
  }`;
  document.getElementById("edit-cls-title").value = cls.title || "";
  document.getElementById("edit-cls-desc").value = cls.description || "";
  const mode =
    cls.scheduleType ||
    (!cls.isRecurring ? "once" : cls.recurrencePattern === "weekdays" ? "custom_weekdays" : "daily");
  editTypeSel.value = mode;
  document.getElementById("edit-cls-status").value = cls.status || "scheduled";
  document.getElementById("edit-cls-date").value = cls.startDate || "";
  document.getElementById("edit-cls-time").value = cls.startTime || "07:00";
  document.getElementById("edit-cls-duration").value = cls.durationMinutes || 30;
  document.getElementById("edit-cls-days").value = cls.totalDays || 1;
  document.getElementById("edit-cls-specific").value = Array.isArray(cls.specificDates)
    ? cls.specificDates.join(", ")
    : "";
  document.getElementById("edit-cls-meet").value = cls.meetLink || "";
  document.getElementById("edit-cls-pass").value = cls.password || "";
  syncEditModalTypeUi();
  editModal.classList.remove("hidden");
}

function closeAdminEditModal() {
  editModal.classList.add("hidden");
}

document.getElementById("close-admin-edit-btn").addEventListener("click", closeAdminEditModal);
document.getElementById("cancel-admin-edit-btn").addEventListener("click", closeAdminEditModal);
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeAdminEditModal();
});

document.getElementById("admin-edit-event-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("edit-cls-id").value;
  if (!id) return;
  const mode = editTypeSel.value;
  const parsedSpecific = document
    .getElementById("edit-cls-specific")
    .value.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .sort();

  const totalDays =
    mode === "once"
      ? 1
      : mode === "specific_dates"
      ? Math.max(1, parsedSpecific.length)
      : Math.max(1, Number(document.getElementById("edit-cls-days").value) || 1);

  const updates = {
    title: document.getElementById("edit-cls-title").value.trim(),
    description: document.getElementById("edit-cls-desc").value.trim(),
    scheduleType: mode,
    isRecurring: mode !== "once",
    totalDays,
    recurrencePattern:
      mode === "daily" ? "daily" : mode === "custom_weekdays" ? "weekdays" : "none",
    specificDates: mode === "specific_dates" ? parsedSpecific : [],
    status: document.getElementById("edit-cls-status").value,
    startDate:
      mode === "specific_dates" && parsedSpecific.length > 0
        ? parsedSpecific[0]
        : document.getElementById("edit-cls-date").value,
    startTime: document.getElementById("edit-cls-time").value,
    durationMinutes: Number(document.getElementById("edit-cls-duration").value) || 30,
    meetLink: normalizeMeetLink(document.getElementById("edit-cls-meet").value),
    password: document.getElementById("edit-cls-pass").value.trim(),
  };

  await updateDoc(doc(db, "meditation_classes", id), updates);
  closeAdminEditModal();
  showToast(`Updated event "${updates.title}".`);
});

document.getElementById("admin-coach-filter").addEventListener("change", renderClasses);
let classSearchTimer = null;
document.getElementById("admin-class-search").addEventListener("input", () => {
  clearTimeout(classSearchTimer);
  classSearchTimer = setTimeout(renderClasses, 150);
});

document.getElementById("settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await setDoc(doc(db, "settings", "platform"), {
    welcomeXp: Number(document.getElementById("set-welcome-xp").value) || 100,
    dailyAttendanceXp: Number(document.getElementById("set-daily-xp").value) || 50,
    streakBonusXp: Number(document.getElementById("set-bonus-xp").value) || 25,
    joinUnlockMinutes: Number(document.getElementById("set-unlock-min").value) || 5,
  });
  showToast("Platform XP & unlock window settings updated.");
});

document.getElementById("reset-lb-btn").addEventListener("click", async () => {
  if (!confirm("Reset all students' XP and current streaks to 0 for a new season?")) return;
  const batch = writeBatch(db);
  users
    .filter((u) => u.role === "student")
    .forEach((u) => batch.update(doc(db, "users", u.uid), { xp: 0, currentStreak: 0 }));
  await batch.commit();
  showToast("Student leaderboard XP & streaks have been reset.");
});

document.getElementById("add-role-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const emailLower = document.getElementById("role-email-input").value.trim().toLowerCase();
  const roleType = document.getElementById("role-type-input").value;
  if (!emailLower) return;
  await setDoc(doc(db, "authorized_roles", emailLower), {
    email: emailLower,
    role: roleType,
    addedBy: currentProfile.email,
    createdAt: new Date().toISOString(),
  });
  document.getElementById("role-email-input").value = "";
  showToast(`Authorized ${emailLower} as ${roleType.toUpperCase()} in Firestore.`);
});

document.getElementById("roles-list").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-revoke]");
  if (!btn) return;
  const email = btn.dataset.revoke;
  if (email === currentProfile?.email) {
    showToast("You cannot revoke your own active admin email.");
    return;
  }
  await deleteDoc(doc(db, "authorized_roles", email));
  showToast(`Revoked role access for ${email}.`);
});

let searchTimer = null;
document.getElementById("user-search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderUsers, 150);
});

document.getElementById("users-tbody").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-user-act]");
  if (!btn) return;
  const uid = btn.dataset.uid;
  const act = btn.dataset.userAct;
  const u = usersById.get(uid);
  if (!u) return;

  if (act === "xp-plus") {
    await updateDoc(doc(db, "users", uid), { xp: increment(50) });
    showToast(`Added +50 XP to ${u.name}.`);
  } else if (act === "xp-minus") {
    await updateDoc(doc(db, "users", uid), { xp: increment(-50) });
    showToast(`Deducted -50 XP from ${u.name}.`);
  } else if (act === "toggle-suspend") {
    const next = u.status === "suspended" ? "active" : "suspended";
    await updateDoc(doc(db, "users", uid), { status: next });
    showToast(`${u.name} is now ${next}.`);
  } else if (act === "delete") {
    await deleteDoc(doc(db, "users", uid));
    showToast("User profile deleted.");
  }
});

document.getElementById("admin-classes-list").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-cls-act]");
  if (!btn) return;
  const id = btn.dataset.id;
  const cls = classes.find((c) => c.id === id);
  if (!cls) return;

  if (btn.dataset.clsAct === "edit") {
    openAdminEditModal(cls);
  } else if (btn.dataset.clsAct === "toggle-cancel") {
    const next = cls.status === "cancelled" ? "scheduled" : "cancelled";
    await updateDoc(doc(db, "meditation_classes", id), { status: next });
    showToast(`Event "${cls.title}" is now ${next}.`);
  } else if (btn.dataset.clsAct === "delete") {
    await deleteDoc(doc(db, "meditation_classes", id));
    showToast("Event deleted.");
  }
});

let subscribed = false;
watchAuth(async ({ profile, loading }) => {
  if (loading) return;
  if (!profile) {
    window.location.replace("login.html");
    return;
  }
  if (profile.role !== "admin") {
    window.location.replace(profile.role === "coach" ? "coach.html" : "dashboard.html");
    return;
  }
  currentProfile = profile;
  renderNavbar("navbar-root", profile, "admin");
  const ag = document.getElementById("admin-greeting");
  if (ag) ag.textContent = getTimeGreeting(profile.name);

  if (!subscribed && db) {
    subscribed = true;
    const s = await getPlatformSettings();
    document.getElementById("set-welcome-xp").value = s.welcomeXp;
    document.getElementById("set-daily-xp").value = s.dailyAttendanceXp;
    document.getElementById("set-bonus-xp").value = s.streakBonusXp;
    document.getElementById("set-unlock-min").value = s.joinUnlockMinutes;

    onSnapshot(collection(db, "users"), (snap) => {
      users = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      usersById = new Map(users.map((u) => [u.uid, u]));
      renderKpis();
      renderUsers();
    });
    onSnapshot(collection(db, "authorized_roles"), (snap) => {
      roles = snap.docs.map((d) => ({ email: d.id, ...d.data() }));
      renderKpis();
      renderRoles();
    });
    onSnapshot(collection(db, "meditation_classes"), (snap) => {
      classes = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      renderKpis();
      renderCoachFilterDropdown();
      renderClasses();
    });
  }
});
