import {
  collection,
  onSnapshot,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { escapeHtml, renderNavbar, watchAuth } from "../auth.js";
import { isSeriesCompleted } from "../schedule-utils.js";
import { openAchievementCardModal } from "../achievement-card.js";
import { icons } from "../icons.js";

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

document.getElementById("confetti-again-btn").addEventListener("click", () => {
  if (window.confetti) {
    window.confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
  }
});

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
  // Final Top 1, 2, 3 declaration & image sharing unlock ONLY after the last day's meeting completes
  const isFinalDeclared = Boolean(activeSeries && isSeriesCompleted(activeSeries));
  lastFinalState = isFinalDeclared;

  const banner = document.getElementById("celebration-banner");
  banner.classList.toggle("hidden", !isFinalDeclared);

  if (isFinalDeclared && confettiFiredFor !== selectedSeriesId && window.confetti) {
    confettiFiredFor = selectedSeriesId;
    window.confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.55 },
      colors: ["#1a3326", "#ad6b43", "#4a8a68", "#f8f5ef"],
    });
  }

  // Share button in header only visible after final meeting completes
  const myIndex = currentProfile ? ranked.findIndex((r) => r.uid === currentProfile.uid) : -1;
  if (isFinalDeclared && myIndex >= 0) {
    shareMyRankBtn.classList.remove("hidden");
    shareMyRankBtn.onclick = () => openShare(ranked[myIndex], myIndex + 1);
  } else {
    shareMyRankBtn.classList.add("hidden");
  }

  // Podium: Shown ONLY when final meeting has completed (Top 1, 2, 3 declared)
  const podium = document.getElementById("podium-grid");
  if (isFinalDeclared && ranked.length > 0) {
    podium.classList.remove("hidden");
    podium.innerHTML = ranked
      .slice(0, 3)
      .map((entry, idx) => {
        const rank = idx + 1;
        const bg =
          rank === 1
            ? "background:var(--sand);border-color:rgba(45,90,67,0.35);"
            : "background:var(--surface);border-color:var(--border);";
        return `
          <div class="card card-pad" style="${bg}">
            <div class="flex justify-between items-center">
              <span class="badge badge-dark">Rank #${rank}</span>
              <button data-share-idx="${idx}" class="btn btn-outline btn-sm">${icons.share(14)} Share</button>
            </div>
            <h3 style="margin:0.85rem 0 0.15rem;font-size:1.3rem;">${escapeHtml(entry.name)}</h3>
            <div class="text-xs font-mono text-muted">${escapeHtml(entry.usn)}</div>
            <div class="grid grid-2 mt-3" style="padding-top:0.75rem;border-top:1px solid var(--border);">
              <div>
                <div class="text-xs text-muted">STREAK</div>
                <div class="font-serif" style="font-size:1.35rem;color:var(--ink);">${entry.streak}d</div>
              </div>
              <div>
                <div class="text-xs text-muted">POINTS</div>
                <div class="font-serif" style="font-size:1.35rem;color:var(--sage);">${entry.xp} XP</div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  } else {
    podium.classList.add("hidden");
    podium.innerHTML = "";
  }

  // Table:
  // - When Final Declared: shows remaining participants (#4 onwards) below the Top 3 podium, with Share Card unlocked
  // - Daily / Ongoing: shows ALL participants (#1 onwards) as usual, WITHOUT Share Card buttons
  const tableRows = isFinalDeclared ? ranked.slice(3) : ranked;
  const startRank = isFinalDeclared ? 4 : 1;

  document.getElementById("standings-title").textContent = isFinalDeclared
    ? `Remaining Participants (${tableRows.length})`
    : `Daily Standings (${ranked.length} Participants)`;

  const shareColHeader = document.querySelector("table.data-table thead th:last-child");
  if (shareColHeader) {
    shareColHeader.textContent = isFinalDeclared ? "Achievement Card" : "Status";
  }

  const tbody = document.getElementById("leaderboard-tbody");
  if (tableRows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:2.25rem;">${
      isFinalDeclared
        ? "All participants are featured in the Top 3 above."
        : "No participants ranked yet. Register for a meditation session to appear on the leaderboard."
    }</td></tr>`;
    return;
  }

  tbody.innerHTML = tableRows
    .map((entry, idx) => {
      const rank = startRank + idx;
      const globalIdx = rank - 1;
      const isMe = currentProfile?.uid === entry.uid;
      return `
        <tr class="${isMe ? "row-highlight" : ""}">
          <td class="font-bold">#${rank}</td>
          <td class="font-bold">${escapeHtml(entry.name)} ${isMe ? `<span class="badge badge-emerald">YOU</span>` : ""}</td>
          <td class="font-mono text-xs text-muted">${escapeHtml(entry.usn)}</td>
          <td class="font-bold">${entry.streak} days</td>
          <td class="font-bold" style="color:var(--sage);">${entry.xp} XP</td>
          <td style="text-align:right;">
            ${
              isFinalDeclared
                ? `<button data-share-idx="${globalIdx}" class="btn btn-outline btn-sm">${icons.share(14)} Share Card</button>`
                : `<span class="text-xs text-muted">Active</span>`
            }
          </td>
        </tr>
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

renderNavbar("navbar-root", null, "leaderboard");
watchAuth(({ profile }) => {
  currentProfile = profile;
  renderNavbar("navbar-root", profile, "leaderboard");
  renderLeaderboard();
});

if (db) {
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
}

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
