import { getRelevantOccurrence, normalizeMeetLink } from "./schedule-utils.js";

const SOUND_PREF_KEY = "bodhyanam_notif_sound";
let sharedAudioCtx = null;

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// Unlock audio on first user interaction so 5-min pre-class chimes can play automatically
if (typeof window !== "undefined") {
  const unlock = () => {
    ensureAudioContext();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

export function isNotifSoundEnabled() {
  return localStorage.getItem(SOUND_PREF_KEY) !== "off";
}

export function setNotifSoundEnabled(enabled) {
  localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
}

/**
 * Plays a gentle 3-tone meditation bell chime using the Web Audio API.
 */
export function playNotificationChime(force = false) {
  if (!force && !isNotifSoundEnabled()) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [528, 660, 792];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.22;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 1.65);
      overtone.stop(start + 1.65);
    });
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function createNotificationEngine({ onUpdate }) {
  const notifiedKeys = new Set();
  let notifications = [];
  let timer = null;
  let currentClasses = [];
  let unlockMinutes = 5;

  function checkUpcoming() {
    const now = new Date();
    let changed = false;

    for (const cls of currentClasses) {
      if (cls.status === "cancelled") continue;
      const occ = getRelevantOccurrence(cls, now, unlockMinutes);
      if (!occ) continue;

      const msUntilStart = occ.start.getTime() - now.getTime();
      const withinPreWindow =
        msUntilStart <= unlockMinutes * 60_000 && msUntilStart > -5 * 60_000;

      const key = `${cls.id}_day${occ.dayIndex}`;
      if (withinPreWindow && !notifiedKeys.has(key)) {
        notifiedKeys.add(key);
        const minsLeft = Math.max(0, Math.ceil(msUntilStart / 60_000));
        const message =
          minsLeft > 0
            ? `Starts in ${minsLeft} min! Your Google Meet link is now active.`
            : "Your meditation session is live now! Click to join and keep your streak.";

        notifications = [
          {
            id: key,
            classId: cls.id,
            dayIndex: occ.dayIndex,
            title: cls.title,
            message,
            meetLink: normalizeMeetLink(cls.meetLink),
            read: false,
          },
          ...notifications,
        ];
        changed = true;

        // Ring gentle meditation chime
        playNotificationChime();

        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`Divine Peace: ${cls.title}`, { body: message, tag: key });
        }
      }
    }

    if (changed) onUpdate(notifications);
  }

  return {
    updateClasses(classes, unlockMins = 5) {
      currentClasses = classes;
      unlockMinutes = unlockMins;
      checkUpcoming();
      if (!timer) timer = setInterval(checkUpcoming, 15_000);
    },
    markAllRead() {
      notifications = notifications.map((n) => ({ ...n, read: true }));
      onUpdate(notifications);
    },
    async requestPermission() {
      if (!("Notification" in window)) return "unsupported";
      return await Notification.requestPermission();
    },
    getNotifications() {
      return notifications;
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
