import {
  collection,
  onSnapshot,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { escapeHtml, fetchServerUserProfile, renderNavbar, watchAuth } from "../auth.js";
import { isSeriesCompleted } from "../schedule-utils.js";
import { openAchievementCardModal } from "../achievement-card.js";
import { getAvatarStyle, getInitials, icons } from "../icons.js";

const params = new URLSearchParams(window.location.search);
let selectedSeriesId = params.get("series") || "overall";
let currentProfile = null;
let students = [];
let classes = [];
let seriesRegs = [];
let lastRankedList = [];
let lastFinalState = null;
let unsubRegs = null;
let confettiFiredFor = null;

const seriesSelect = document.getElementById("series-select");
const shareMyRankBtn = document.getElementById("share-my-rank-btn");

function fireCelebrationConfetti() {
  if (!window.confetti) return;
  const palette = ["#0ea5e9", "#0d9488", "#f97316", "#f43f5e", "#f59e0b"];
  window.confetti({ particleCount: 85, spread: 75, origin: { x: 0.2, y: 0.6 }, colors: palette });
  window.confetti({ particleCount: 85, spread: 75, origin: { x: 0.8, y: 0.6 }, colors: palette });
}

document.getElementById("confetti-again-btn").addEventListener("click", fireCelebrationConfetti);

seriesSelect.addEventListener("change", () => {
  selectedSeriesId = seriesSelect.value;
  watchSeriesRegs();
  renderLeaderboard();
});

function watchSeriesRegs() {
  if (unsubRegs) {
    unsubRegs();
    unsubRegs = null;
  }
  seriesRegs = [];
  if (!db || selectedSeriesId === "overall") return;
  unsubRegs = onSnapshot(
    query(collection(db, "registrations"), where("classId", "==", selectedSeriesId)),
    (snap) => {
      seriesRegs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderLeaderboard();
    }
  );
}

function getRankedList() {
  if (selectedSeriesId === "overall") {
    return [...students]
      .map((s) => ({
        uid: s.uid,
        name: s.name,
        usn: s.usn,
        streak: s.currentStreak || 0,
        xp: s.xp || 0,
        attendedDays: s.totalSessionsAttended || 0,
      }))
      .sort((a, b) => b.xp - a.xp || b.streak - a.streak);
  }

  const userMap = new Map(students.map((s) => [s.uid, s]));
  return [...seriesRegs]
    .map((r) => {
      const u = userMap.get(r.uid);
      const days = r.attendedDays?.length || r.seriesStreak || 0;
      return {
        uid: r.uid,
        name: r.studentName,
        usn: r.studentUsn,
        streak: days,
        xp: u?.xp ?? days * 50,
        attendedDays: days,
      };
    })
    .sort((a, b) => b.streak - a.streak || b.xp - a.xp);
}

function openShare(entry, rank) {
  const activeSeries = classes.find((c) => c.id === selectedSeriesId);
  if (!activeSeries || !isSeriesCompleted(activeSeries)) return;
  openAchievementCardModal({
    studentName: entry.name,
    studentUsn: entry.usn,
    rank,
    eventTitle: activeSeries.title,
    eventDaysHeld: activeSeries.totalDays || 1,
    streakDays: entry.streak,
    xp: entry.xp,
  });
}

function renderSeriesDropdown() {
  const opts = [
    `<option value="overall" ${selectedSeriesId === "overall" ? "selected" : ""}>Overall Daily Leaderboard</option>`,
  ];
  classes
    .filter((c) => c.status !== "cancelled")
    .forEach((c) => {
      const done = isSeriesCompleted(c);
      opts.push(
        `<option value="${escapeHtml(c.id)}" ${selectedSeriesId === c.id ? "selected" : ""}>${escapeHtml(
          c.title
        )} (${c.totalDays || 1}d)${done ? " — Final Results" : ""}</option>`
      );
    });
  seriesSelect.innerHTML = opts.join("");
}

function renderLeaderboard() {
  const ranked = getRankedList();
  lastRankedList = ranked;
  const activeSeries = classes.find((c) => c.id === selectedSeriesId) || null;
  // Final Top 1, 2, 3 podium & Share Achievement Card unlock ONLY after the last day's meeting completes
  const isFinalDeclared = Boolean(activeSeries && isSeriesCompleted(activeSeries));
  lastFinalState = isFinalDeclared;

  const banner = document.getElementById("celebration-banner");
  banner.classList.toggle("hidden", !isFinalDeclared);

  if (isFinalDeclared && confettiFiredFor !== selectedSeriesId) {
    confettiFiredFor = selectedSeriesId;
    fireCelebrationConfetti();
  }

  // Summary strip in Arena hero
  const myIndex = currentProfile ? ranked.findIndex((r) => r.uid === currentProfile.uid) : -1;
  const topXp = Math.max(1, ranked[0]?.xp || 1);
  const topStreak = ranked.length > 0 ? Math.max(...ranked.map((r) => r.streak || 0)) : 0;

  const summaryChips = document.getElementById("arena-summary-chips");
  if (summaryChips) {
    summaryChips.innerHTML = `
      <span class="arena-stat-chip">${ranked.length} Participants</span>
      <span class="arena-stat-chip">Top Streak: ${topStreak}d</span>
      ${myIndex >= 0 ? `<span class="arena-stat-chip" style="background:rgba(16,185,129,0.28);border-color:rgba(16,185,129,0.5);">Your Rank: #${myIndex + 1}</span>` : ""}
    `;
  }
  const modeHint = document.getElementById("arena-mode-hint");
  if (modeHint) {
    modeHint.textContent = isFinalDeclared
      ? "Final podium declared • Share cards unlocked"
      : "Live standings • Podium unlocks after final session";
  }

  // Share button in header only visible after final meeting completes
  if (isFinalDeclared && myIndex >= 0) {
    shareMyRankBtn.classList.remove("hidden");
    shareMyRankBtn.onclick = () => openShare(ranked[myIndex], myIndex + 1);
  } else {
    shareMyRankBtn.classList.add("hidden");
  }

  // Kahoot / Quizizz Stepped Olympic Podium: Shown ONLY after final meeting completes
  const podium = document.getElementById("podium-grid");
  if (isFinalDeclared && ranked.length > 0) {
    podium.classList.remove("hidden");
    // Olympic visual order: [2nd, 1st, 3rd] when 2+ participants exist
    const topThree = ranked.slice(0, 3).map((entry, idx) => ({ entry, rank: idx + 1, idx }));
    const ordered =
      topThree.length === 3
        ? [topThree[1], topThree[0], topThree[2]]
        : topThree.length === 2
        ? [topThree[1], topThree[0]]
        : topThree;

    podium.innerHTML = ordered
      .map(({ entry, rank, idx }) => {
        const av = getAvatarStyle(entry.name);
        const titleLabel = rank === 1 ? "Champion" : rank === 2 ? "Runner-Up" : "3rd Place";
        return `
          <div class="podium-col rank-${rank}">
            <div class="podium-crown">${icons.trophy(13)} ${titleLabel}</div>
            <div class="podium-avatar-ring">
              <div class="podium-avatar-inner" style="background:${av.bg};color:${av.color};">
                ${escapeHtml(getInitials(entry.name))}
              </div>
            </div>
            <div class="podium-pedestal">
              <div class="podium-rank-watermark">${rank}</div>
              <div style="position:relative;z-index:2;">
                <h3 style="margin:0;font-size:1.2rem;color:#ffffff;">${escapeHtml(entry.name)}</h3>
                <div class="text-xs font-mono" style="color:rgba(255,255,255,0.8);margin-top:0.15rem;">${escapeHtml(entry.usn || "")}</div>
              </div>
              <div class="podium-stats-row">
                <span class="podium-stat-pill">${icons.flame(12)} ${entry.streak}d Streak</span>
                <span class="podium-stat-pill">${entry.xp} XP</span>
              </div>
              <button data-share-idx="${idx}" class="btn btn-glass btn-sm" style="position:relative;z-index:2;">
                ${icons.share(14)} Share Card
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  } else {
    podium.classList.add("hidden");
    podium.innerHTML = "";
  }

  // Scoreboard List:
  // - When Final Declared: shows remaining participants (#4 onwards) below the Top 3 podium, with Share Card unlocked
  // - Daily / Ongoing: shows ALL participants (#1 onwards) in dynamic Quizizz-style rows WITHOUT Share Card buttons
  const listRows = isFinalDeclared ? ranked.slice(3) : ranked;
  const startRank = isFinalDeclared ? 4 : 1;

  document.getElementById("standings-title").textContent = isFinalDeclared
    ? `Remaining Participants (${listRows.length})`
    : `Daily Standings (${ranked.length} Participants)`;

  const listEl = document.getElementById("leaderboard-list");
  if (listRows.length === 0) {
    listEl.innerHTML = `
      <div class="text-center text-muted text-sm" style="padding:2.5rem 1rem;">
        ${
          isFinalDeclared
            ? "All participants are celebrated on the Top 3 podium above."
            : "No participants ranked yet. Register for a meditation session to join the leaderboard."
        }
      </div>
    `;
    return;
  }

  listEl.innerHTML = listRows
    .map((entry, idx) => {
      const rank = startRank + idx;
      const globalIdx = rank - 1;
      const isMe = currentProfile?.uid === entry.uid;
      const av = getAvatarStyle(entry.name);
      const powerPct = Math.max(8, Math.min(100, Math.round(((entry.xp || 0) / topXp) * 100)));
      const rankCls = rank === 1 ? "top-1" : rank === 2 ? "top-2" : rank === 3 ? "top-3" : "";

      return `
        <div class="arena-row ${isMe ? "is-me" : ""}">
          <div class="arena-rank-badge ${rankCls}">#${rank}</div>

          <div class="arena-user-cell">
            <div class="avatar-circle" style="background:${av.bg};color:${av.color};">${escapeHtml(getInitials(entry.name))}</div>
            <div class="arena-user-meta">
              <div class="arena-user-name-row">
                <span class="arena-user-name">${escapeHtml(entry.name)}</span>
                ${isMe ? `<span class="badge badge-emerald" style="font-size:0.65rem;">YOU</span>` : ""}
              </div>
              <div class="text-xs font-mono text-muted arena-user-usn">${escapeHtml(entry.usn || "")}</div>
            </div>
          </div>

          <div class="arena-power-wrap">
            <div class="flex justify-between text-xs text-muted">
              <span>Momentum</span>
              <span class="font-bold">${powerPct}%</span>
            </div>
            <div class="arena-power-track">
              <div class="arena-power-fill" style="width:${powerPct}%;"></div>
            </div>
          </div>

          <div class="arena-row-metrics">
            <div class="arena-pills-group">
              <span class="arena-streak-pill">${icons.flame(13)} ${entry.streak}d</span>
              <span class="arena-xp-pill">${entry.xp} XP</span>
            </div>
            <div class="arena-action-slot">
              ${
                isFinalDeclared
                  ? `<button data-share-idx="${globalIdx}" class="btn btn-outline btn-sm">${icons.share(14)} Share</button>`
                  : `<span class="badge badge-slate">Active</span>`
              }
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-share-idx]");
  if (!btn) return;
  const idx = Number(btn.dataset.shareIdx);
  if (lastRankedList[idx]) openShare(lastRankedList[idx], idx + 1);
});

let dataSubscribed = false;

renderNavbar("navbar-root", null, "leaderboard");
watchAuth(async ({ user, profile, loading }) => {
  if (loading) return;
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  let activeProfile = profile;
  if (!activeProfile) {
    activeProfile = await fetchServerUserProfile(user.uid);
    if (!activeProfile) {
      window.location.href = "register.html";
      return;
    }
  }

  if (!["student", "coach", "admin"].includes(activeProfile.role)) {
    window.location.href = "login.html";
    return;
  }

  currentProfile = activeProfile;
  renderNavbar("navbar-root", activeProfile, "leaderboard");

  const mainEl = document.getElementById("leaderboard-main");
  if (mainEl) mainEl.classList.remove("hidden");

  if (!dataSubscribed && db) {
    dataSubscribed = true;
    onSnapshot(query(collection(db, "users"), where("role", "==", "student")), (snap) => {
      students = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      renderLeaderboard();
    });
    onSnapshot(collection(db, "meditation_classes"), (snap) => {
      classes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderSeriesDropdown();
      watchSeriesRegs();
      renderLeaderboard();
    });
  } else {
    renderLeaderboard();
  }
});

// Re-check every 30s, only re-rendering when an ongoing series actually flips to completed
setInterval(() => {
  if (classes.length === 0) return;
  const activeSeries = classes.find((c) => c.id === selectedSeriesId) || null;
  const nowFinal = Boolean(activeSeries && isSeriesCompleted(activeSeries));
  if (nowFinal !== lastFinalState) {
    renderSeriesDropdown();
    renderLeaderboard();
  }
}, 30_000);
