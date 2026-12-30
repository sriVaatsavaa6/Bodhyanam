import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import {
  escapeHtml,
  getCachedProfile,
  getTimeGreeting,
  renderNavbar,
  showToast,
  updateOwnProfile,
  watchAuth,
} from "../auth.js";
import { describeSchedule, getClassOccurrences, normalizeMeetLink } from "../schedule-utils.js";
import { recordAttendance } from "../streak-service.js";
import { icons } from "../icons.js";
import { initAppleTabs } from "../apple-tabs.js";

const cachedCoach = getCachedProfile();
let currentProfile = cachedCoach || null;
let classes = [];
let expandedClassId = null;
let selectedDay = 1;
let roster = [];
let unsubRoster = null;
let editingClassId = null;
let specificDates = [];
let selectedWeekdays = new Set([1, 3, 5]);

renderNavbar("navbar-root", null, "coach");
if (cachedCoach) {
  if (cachedCoach.name) {
    const cg = document.getElementById("coach-greeting");
    if (cg) cg.textContent = getTimeGreeting(cachedCoach.name);
  }
  if (cachedCoach.role === "admin") {
    const createTabBtn = document.querySelector('#coach-tabs button[data-tab="create"]');
    if (createTabBtn) {
      const lbl = createTabBtn.querySelector("span") || createTabBtn;
      lbl.textContent = "Edit Event";
      createTabBtn.classList.add("hidden");
    }
    const quickNewBtn = document.getElementById("coach-quick-new-btn");
    if (quickNewBtn) quickNewBtn.classList.add("hidden");
  }
}
const coachTabs = initAppleTabs({ containerId: "coach-tabs", defaultTab: "events" });
const quickNewEventBtn = document.getElementById("coach-quick-new-btn");
if (quickNewEventBtn) {
  quickNewEventBtn.addEventListener("click", () => {
    coachTabs.setTab("create");
  });
}

const todayStr = new Date().toISOString().slice(0, 10);
const scheduleTypeSelect = document.getElementById("cls-schedule-type");
const startDateInput = document.getElementById("cls-date");
const totalDaysInput = document.getElementById("cls-days");
const specificPicker = document.getElementById("specific-date-picker");
const blockStartDate = document.getElementById("block-start-date");
const blockTotalDays = document.getElementById("block-total-days");
const blockCustomWeekdays = document.getElementById("block-custom-weekdays");
const blockSpecificDates = document.getElementById("block-specific-dates");
const lblStartDate = document.getElementById("lbl-start-date");
const formHeading = document.getElementById("form-heading");
const publishBtn = document.getElementById("publish-class-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

startDateInput.value = todayStr;
specificPicker.value = todayStr;

function syncScheduleModeUi() {
  const mode = scheduleTypeSelect.value;
  const hideStart = mode === "specific_dates";
  const hideDays = mode === "once" || mode === "specific_dates";
  blockStartDate.classList.toggle("hidden", hideStart);
  blockTotalDays.classList.toggle("hidden", hideDays);
  startDateInput.disabled = hideStart;
  totalDaysInput.disabled = hideDays;
  blockCustomWeekdays.classList.toggle("hidden", mode !== "custom_weekdays");
  blockSpecificDates.classList.toggle("hidden", mode !== "specific_dates");
  lblStartDate.textContent = mode === "once" ? "Event Date" : "Start Date";
}

function renderWeekdayChips() {
  document.querySelectorAll("#weekday-chips .weekday-chip").forEach((btn) => {
    const dow = Number(btn.dataset.dow);
    btn.classList.toggle("active", selectedWeekdays.has(dow));
  });
}

function renderSpecificDateChips() {
  const container = document.getElementById("specific-dates-list");
  if (specificDates.length === 0) {
    container.innerHTML = `<span class="text-xs text-muted">No dates added yet — pick a date and click "+ Add Date".</span>`;
    return;
  }
  specificDates.sort();
  container.innerHTML = specificDates
    .map(
      (d) =>
        `<span class="date-chip">${escapeHtml(d)} <button type="button" data-remove-date="${escapeHtml(d)}" title="Remove">×</button></span>`
    )
    .join("");
}

scheduleTypeSelect.addEventListener("change", syncScheduleModeUi);
syncScheduleModeUi();
renderWeekdayChips();
renderSpecificDateChips();

document.getElementById("weekday-chips").addEventListener("click", (e) => {
  const btn = e.target.closest(".weekday-chip");
  if (!btn) return;
  const dow = Number(btn.dataset.dow);
  if (selectedWeekdays.has(dow) && selectedWeekdays.size > 1) {
    selectedWeekdays.delete(dow);
  } else {
    selectedWeekdays.add(dow);
  }
  renderWeekdayChips();
});

document.getElementById("add-specific-date-btn").addEventListener("click", () => {
  const val = specificPicker.value;
  if (!val) return;
  if (!specificDates.includes(val)) {
    specificDates.push(val);
    renderSpecificDateChips();
  }
});

document.getElementById("specific-dates-list").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-remove-date]");
  if (!btn) return;
  specificDates = specificDates.filter((d) => d !== btn.dataset.removeDate);
  renderSpecificDateChips();
});

function resetForm() {
  editingClassId = null;
  formHeading.textContent = "Create Meditation Event";
  publishBtn.textContent = "Publish Meditation Event";
  cancelEditBtn.classList.add("hidden");
  document.getElementById("cls-title").value = "";
  document.getElementById("cls-desc").value = "";
  document.getElementById("cls-meet").value = "";
  document.getElementById("cls-pass").value = "";
  startDateInput.value = todayStr;
  totalDaysInput.value = 7;
  scheduleTypeSelect.value = "daily";
  specificDates = [];
  selectedWeekdays = new Set([1, 3, 5]);
  syncScheduleModeUi();
  renderWeekdayChips();
  renderSpecificDateChips();
  if (currentProfile?.role === "admin") {
    const createTabBtn = document.querySelector('#coach-tabs button[data-tab="create"]');
    if (createTabBtn) createTabBtn.classList.add("hidden");
    coachTabs.reposition();
  }
}

cancelEditBtn.addEventListener("click", resetForm);

function loadEventIntoForm(cls) {
  editingClassId = cls.id;
  formHeading.textContent = "Edit Meditation Event";
  publishBtn.textContent = "Save Event Changes";
  cancelEditBtn.classList.remove("hidden");

  document.getElementById("cls-title").value = cls.title || "";
  document.getElementById("cls-desc").value = cls.description || "";
  document.getElementById("cls-time").value = cls.startTime || "07:00";
  document.getElementById("cls-duration").value = cls.durationMinutes || 30;
  document.getElementById("cls-meet").value = cls.meetLink || "";
  document.getElementById("cls-pass").value = cls.password || "";

  const mode =
    cls.scheduleType ||
    (!cls.isRecurring ? "once" : cls.recurrencePattern === "weekdays" ? "custom_weekdays" : "daily");
  scheduleTypeSelect.value = mode;
  startDateInput.value = cls.startDate || todayStr;
  totalDaysInput.value = cls.totalDays || 7;
  specificDates = Array.isArray(cls.specificDates) ? [...cls.specificDates] : [];
  selectedWeekdays = new Set(
    Array.isArray(cls.selectedWeekdays) && cls.selectedWeekdays.length > 0
      ? cls.selectedWeekdays.map(Number)
      : [1, 2, 3, 4, 5]
  );

  syncScheduleModeUi();
  renderWeekdayChips();
  renderSpecificDateChips();
  if (currentProfile?.role === "admin") {
    const createTabBtn = document.querySelector('#coach-tabs button[data-tab="create"]');
    if (createTabBtn) createTabBtn.classList.remove("hidden");
    coachTabs.reposition();
  }
  coachTabs.setTab("create");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("schedule-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!db || !currentProfile) return;

  const mode = scheduleTypeSelect.value;
  if (mode === "specific_dates" && specificDates.length === 0) {
    showToast('Please add at least one specific date using "+ Add Date".');
    return;
  }
  if (mode !== "specific_dates" && !startDateInput.value) {
    showToast("Please select an event date.");
    return;
  }

  publishBtn.disabled = true;
  publishBtn.textContent = editingClassId ? "Saving..." : "Publishing...";
  try {
    const sortedSpecific = [...specificDates].sort();
    const isRecurring = mode !== "once";
    const totalDays =
      mode === "once"
        ? 1
        : mode === "specific_dates"
        ? sortedSpecific.length
        : Math.max(2, Number(totalDaysInput.value) || 7);

    const payload = {
      title: document.getElementById("cls-title").value.trim(),
      description: document.getElementById("cls-desc").value.trim(),
      meetLink: normalizeMeetLink(document.getElementById("cls-meet").value),
      startDate: mode === "specific_dates" ? sortedSpecific[0] : startDateInput.value,
      startTime: document.getElementById("cls-time").value,
      durationMinutes: Number(document.getElementById("cls-duration").value) || 30,
      scheduleType: mode,
      isRecurring,
      totalDays,
      recurrencePattern:
        mode === "daily" ? "daily" : mode === "custom_weekdays" ? "weekdays" : "none",
      selectedWeekdays: mode === "custom_weekdays" ? Array.from(selectedWeekdays).sort() : [],
      specificDates: mode === "specific_dates" ? sortedSpecific : [],
    };

    const pwd = document.getElementById("cls-pass").value.trim();
    payload.password = pwd;

    if (editingClassId) {
      await updateDoc(doc(db, "meditation_classes", editingClassId), payload);
      showToast(`Updated event "${payload.title}" successfully!`);
    } else if (currentProfile.role === "admin") {
      showToast("Admins can edit existing coach events, not create new ones.");
      return;
    } else {
      await addDoc(collection(db, "meditation_classes"), {
        ...payload,
        coachId: currentProfile.uid,
        coachName: currentProfile.name,
        coachEmail: currentProfile.email,
        status: "scheduled",
        celebrationTriggered: false,
        createdAt: new Date().toISOString(),
      });
      showToast(`Meditation event "${payload.title}" published!`);
    }

    resetForm();
    coachTabs.setTab("events");
  } catch (err) {
    showToast(err?.message || "Failed to save event.");
  } finally {
    publishBtn.disabled = false;
    publishBtn.textContent = editingClassId ? "Save Event Changes" : "Publish Meditation Event";
  }
});

function watchRoster(classId) {
  if (unsubRoster) {
    unsubRoster();
    unsubRoster = null;
  }
  roster = [];
  if (!classId || !db) {
    renderClasses();
    return;
  }
  unsubRoster = onSnapshot(
    query(collection(db, "registrations"), where("classId", "==", classId)),
    (snap) => {
      roster = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderClasses();
    }
  );
}

function renderClasses() {
  document.getElementById("coach-classes-heading").textContent = `Managed Events (${classes.length})`;
  const kpiTotal = document.getElementById("coach-kpi-total");
  const kpiRecurring = document.getElementById("coach-kpi-recurring");
  const kpiActive = document.getElementById("coach-kpi-active");
  if (kpiTotal) kpiTotal.textContent = String(classes.length);
  if (kpiRecurring) kpiRecurring.textContent = String(classes.filter((c) => c.isRecurring).length);
  if (kpiActive) kpiActive.textContent = String(classes.filter((c) => c.status !== "cancelled" && c.status !== "completed").length);
  const quickNewBtn = document.getElementById("coach-quick-new-btn");
  if (quickNewBtn && currentProfile?.role === "admin") quickNewBtn.classList.add("hidden");

  const container = document.getElementById("coach-classes-list");
  if (classes.length === 0) {
    container.innerHTML =
      currentProfile?.role === "admin"
        ? `<div class="card card-pad text-center text-sm text-muted">No events published yet.</div>`
        : `<div class="card card-pad text-center text-sm text-muted">No events published yet. Switch to the <strong>Create / Edit Event</strong> tab above to schedule a one-time, recurring, or specific-dates event.</div>`;
    return;
  }

  container.innerHTML = classes
    .map((cls) => {
      const isExp = expandedClassId === cls.id;
      const occurrences = getClassOccurrences(cls);
      const dayOptions = (occurrences.length > 0
        ? occurrences
        : Array.from({ length: cls.totalDays || 1 }, (_, i) => ({ dayIndex: i + 1, dateStr: "" }))
      )
        .map(
          (o) =>
            `<option value="${o.dayIndex}" ${o.dayIndex === selectedDay ? "selected" : ""}>Day ${o.dayIndex}${
              o.dateStr ? ` (${o.dateStr})` : ""
            }</option>`
        )
        .join("");

      const statusBadge =
        cls.status === "cancelled"
          ? `<span class="badge badge-danger">Cancelled</span>`
          : cls.status === "completed"
          ? `<span class="badge badge-amber">Completed</span>`
          : `<span class="badge badge-emerald">Active</span>`;

      return `
        <div class="card card-pad">
          <div class="flex justify-between items-center flex-wrap gap-2">
            <div>
              <div class="flex flex-wrap gap-1">
                <span class="badge badge-indigo">${escapeHtml(describeSchedule(cls))}</span>
                ${statusBadge}
              </div>
              <h3 style="margin:0.5rem 0 0.2rem;font-size:1.15rem;">${escapeHtml(cls.title)}</h3>
              <div class="text-xs text-muted">
                ${
                  cls.scheduleType === "specific_dates" && cls.specificDates?.length
                    ? `Dates: ${escapeHtml(cls.specificDates.join(", "))}`
                    : `Starts ${escapeHtml(cls.startDate)}`
                } at ${escapeHtml(cls.startTime)} (${cls.durationMinutes}m) &middot;
                <a href="${escapeHtml(cls.meetLink)}" target="_blank" rel="noopener" style="color:var(--sage);font-weight:600;">Google Meet</a>
                ${cls.password ? ` &middot; Pass: <span class="font-mono">${escapeHtml(cls.password)}</span>` : ""}
              </div>
            </div>
            <div class="flex flex-wrap gap-1">
              <button data-action="edit" data-id="${cls.id}" class="btn btn-outline btn-sm">Edit</button>
              <button data-action="toggle-cancel" data-id="${cls.id}" class="btn btn-outline btn-sm">${
                cls.status === "cancelled" ? "Reactivate" : "Cancel"
              }</button>
              <button data-action="delete" data-id="${cls.id}" class="btn btn-danger-soft btn-sm" title="Delete">${icons.trash(14)}</button>
            </div>
          </div>

          <button data-action="toggle-roster" data-id="${cls.id}" class="btn btn-outline btn-full btn-sm mt-3" style="justify-content:space-between;text-align:left;white-space:normal;line-height:1.3;">
            <span class="flex items-center gap-2" style="min-width:0;">${icons.users(15)} <span>Manage Registered Students &amp; Attendance</span></span>
            <span style="flex-shrink:0;">${isExp ? icons.chevronUp(15) : icons.chevronDown(15)}</span>
          </button>

          ${
            isExp
              ? `
            <div class="mt-3" style="padding-top:0.75rem;border-top:1px solid var(--border);">
              <div class="flex items-center justify-between flex-wrap gap-2 mb-2 text-xs">
                <strong>${roster.length} Registered Students</strong>
                <div class="flex items-center gap-1">
                  <span>Verify Session:</span>
                  <select data-action="select-day" class="form-select" style="width:auto;padding:0.25rem 0.5rem;font-size:0.78rem;">
                    ${dayOptions}
                  </select>
                </div>
              </div>
              ${
                roster.length === 0
                  ? `<div class="text-xs text-muted text-center" style="padding:0.75rem;">No students have registered for this event yet.</div>`
                  : `<div style="border:1px solid var(--border);border-radius:0.65rem;overflow:hidden;">
                      ${roster
                        .map((r) => {
                          const present = (r.attendedDays || []).includes(selectedDay);
                          return `
                          <div class="flex items-center justify-between flex-wrap gap-2 text-xs" style="padding:0.65rem 0.85rem;border-bottom:1px solid var(--border);background:var(--surface);">
                            <div style="min-width:0;">
                              <strong>${escapeHtml(r.studentName)}</strong> <span class="font-mono text-muted">(${escapeHtml(r.studentUsn)})</span>
                              <div class="text-muted">Attended: ${(r.attendedDays || []).length}/${cls.totalDays || 1} sessions</div>
                            </div>
                            ${
                              present
                                ? `<span class="badge badge-emerald">Day ${selectedDay} Present</span>`
                                : `<button data-action="mark-present" data-class="${cls.id}" data-uid="${r.uid}" class="btn btn-primary btn-sm">Mark Day ${selectedDay} Present</button>`
                            }
                          </div>`;
                        })
                        .join("")}
                    </div>`
              }
            </div>`
              : ""
          }
        </div>
      `;
    })
    .join("");
}

document.getElementById("coach-classes-list").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const cls = classes.find((c) => c.id === btn.dataset.id);

  if (action === "edit" && cls) {
    loadEventIntoForm(cls);
  } else if (action === "toggle-cancel" && cls) {
    const nextStatus = cls.status === "cancelled" ? "scheduled" : "cancelled";
    await updateDoc(doc(db, "meditation_classes", cls.id), { status: nextStatus });
    showToast(`Event "${cls.title}" is now ${nextStatus}.`);
  } else if (action === "toggle-roster") {
    const id = btn.dataset.id;
    expandedClassId = expandedClassId === id ? null : id;
    selectedDay = 1;
    watchRoster(expandedClassId);
  } else if (action === "delete") {
    await deleteDoc(doc(db, "meditation_classes", btn.dataset.id));
    if (expandedClassId === btn.dataset.id) expandedClassId = null;
    if (editingClassId === btn.dataset.id) resetForm();
    showToast("Event removed.");
  } else if (action === "mark-present") {
    const targetCls = classes.find((c) => c.id === btn.dataset.class);
    const reg = roster.find((r) => r.uid === btn.dataset.uid);
    if (!targetCls || !reg) return;
    const res = await recordAttendance({
      cls: targetCls,
      dayIndex: selectedDay,
      studentUid: reg.uid,
      studentName: reg.studentName,
      studentUsn: reg.studentUsn,
      verifiedBy: "coach",
    });
    showToast(
      res.alreadyRecorded
        ? `${reg.studentName} is already marked present for Day ${selectedDay}.`
        : `Marked ${reg.studentName} present for Day ${selectedDay} (+${res.xpAwarded} XP, streak ${res.newStreak}d).`
    );
  }
});

document.getElementById("coach-classes-list").addEventListener("change", (e) => {
  if (e.target.dataset.action === "select-day") {
    selectedDay = Number(e.target.value) || 1;
    renderClasses();
  }
});

function populateCoachProfileForm(profile) {
  const cEmail = document.getElementById("coach-prof-email");
  const cUsn = document.getElementById("coach-prof-usn");
  const cName = document.getElementById("coach-prof-name");
  const cMobile = document.getElementById("coach-prof-mobile");
  if (cEmail) cEmail.value = profile.email || "";
  if (cUsn) cUsn.value = profile.usn || String(profile.role || "COACH").toUpperCase();
  if (cName && document.activeElement !== cName) cName.value = profile.name || "";
  if (cMobile && document.activeElement !== cMobile) cMobile.value = profile.mobile || "";
}

const coachProfileForm = document.getElementById("coach-profile-form");
if (coachProfileForm) {
  coachProfileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("coach-profile-msg");
    const btn = document.getElementById("save-coach-profile-btn");
    msgEl.classList.add("hidden");
    btn.disabled = true;
    btn.textContent = "Saving Changes...";
    try {
      const updated = await updateOwnProfile({
        name: document.getElementById("coach-prof-name").value,
        mobile: document.getElementById("coach-prof-mobile").value,
      });
      currentProfile = updated;
      renderNavbar("navbar-root", updated, "coach");
      const cg = document.getElementById("coach-greeting");
      if (cg) cg.textContent = getTimeGreeting(updated.name);
      populateCoachProfileForm(updated);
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

let unsubClasses = null;
watchAuth(({ profile, loading }) => {
  if (loading) return;
  if (!profile) {
    window.location.replace("login.html");
    return;
  }
  if (profile.role !== "coach" && profile.role !== "admin") {
    window.location.replace("dashboard.html");
    return;
  }
  currentProfile = profile;
  renderNavbar("navbar-root", profile, "coach");
  const cg = document.getElementById("coach-greeting");
  if (cg) cg.textContent = getTimeGreeting(profile.name);
  populateCoachProfileForm(profile);

  // Admin can view & edit coach events in Coach View, but cannot create new events
  const createTabBtn = document.querySelector('#coach-tabs button[data-tab="create"]');
  if (createTabBtn) {
    const lbl = createTabBtn.querySelector("span") || createTabBtn;
    if (profile.role === "admin") {
      lbl.textContent = "Edit Event";
      createTabBtn.classList.add("hidden");
    } else {
      lbl.textContent = "Create / Edit Event";
      createTabBtn.classList.remove("hidden");
    }
    coachTabs.reposition();
  }

  if (!unsubClasses && db) {
    const q =
      profile.role === "admin"
        ? collection(db, "meditation_classes")
        : query(collection(db, "meditation_classes"), where("coachId", "==", profile.uid));

    unsubClasses = onSnapshot(q, (snap) => {
      classes = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      renderClasses();
    });
  }
});
