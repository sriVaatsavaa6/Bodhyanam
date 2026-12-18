export function normalizeMeetLink(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes("meet.google.com")) return `https://${trimmed}`;
  return `https://meet.google.com/${trimmed.replace(/^\/+/, "")}`;
}

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseDateTime(dateStr, timeStr) {
  const [year, month, day] = String(dateStr || "").split("-").map(Number);
  const [hours, minutes] = String(timeStr || "").split(":").map(Number);
  if (!year || !month || !day || Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

/**
 * Generates all scheduled occurrences for:
 * - "once" (single date)
 * - "daily" (every day for totalDays)
 * - "weekdays" / "custom_weekdays" (selected daysOfWeek [0..6] for totalDays)
 * - "specific_dates" (explicit list of YYYY-MM-DD strings)
 */
export function getClassOccurrences(cls, unlockMinutesBefore = 5) {
  const durationMs = (Number(cls.durationMinutes) || 30) * 60_000;
  const unlockMs = unlockMinutesBefore * 60_000;

  const scheduleType =
    cls.scheduleType ||
    (!cls.isRecurring ? "once" : cls.recurrencePattern === "weekdays" ? "custom_weekdays" : "daily");

  // 1. Specific Dates mode
  if (scheduleType === "specific_dates" && Array.isArray(cls.specificDates) && cls.specificDates.length > 0) {
    const sorted = Array.from(new Set(cls.specificDates.filter(Boolean))).sort();
    const total = sorted.length;
    return sorted
      .map((dateStr, idx) => {
        const start = parseDateTime(dateStr, cls.startTime);
        if (!start) return null;
        return {
          dayIndex: idx + 1,
          dateStr,
          start,
          end: new Date(start.getTime() + durationMs),
          unlockAt: new Date(start.getTime() - unlockMs),
          isFinalDay: idx + 1 === total,
        };
      })
      .filter(Boolean);
  }

  // 2. Single / Daily / Custom Weekdays modes
  const firstStart = parseDateTime(cls.startDate, cls.startTime);
  if (!firstStart) return [];

  const totalDays = scheduleType === "once" ? 1 : Math.max(1, Number(cls.totalDays) || 1);
  const allowedWeekdays =
    scheduleType === "custom_weekdays"
      ? Array.isArray(cls.selectedWeekdays) && cls.selectedWeekdays.length > 0
        ? cls.selectedWeekdays.map(Number)
        : [1, 2, 3, 4, 5]
      : null;

  const occurrences = [];
  const cursor = new Date(firstStart.getTime());
  let dayIndex = 1;
  let guard = 0;

  while (dayIndex <= totalDays && guard < 400) {
    guard++;
    const dow = cursor.getDay();
    const isAllowed = !allowedWeekdays || allowedWeekdays.includes(dow);

    if (isAllowed) {
      const start = new Date(cursor.getTime());
      const dateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(
        start.getDate()
      ).padStart(2, "0")}`;
      occurrences.push({
        dayIndex,
        dateStr,
        start,
        end: new Date(start.getTime() + durationMs),
        unlockAt: new Date(start.getTime() - unlockMs),
        isFinalDay: dayIndex === totalDays,
      });
      dayIndex++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return occurrences;
}

export function describeSchedule(cls) {
  const type =
    cls.scheduleType ||
    (!cls.isRecurring ? "once" : cls.recurrencePattern === "weekdays" ? "custom_weekdays" : "daily");
  if (type === "once") return "One-Time Event";
  if (type === "specific_dates") {
    const count = cls.specificDates?.length || cls.totalDays || 1;
    return `${count} Specific Dates`;
  }
  if (type === "custom_weekdays") {
    const days = (cls.selectedWeekdays || [1, 2, 3, 4, 5])
      .map((d) => WEEKDAY_LABELS[Number(d)])
      .filter(Boolean)
      .join(", ");
    return `${cls.totalDays || 1} Sessions (${days})`;
  }
  return `${cls.totalDays || 1}-Day Daily Series`;
}

export function getRelevantOccurrence(cls, now = new Date(), unlockMinutesBefore = 5) {
  const occurrences = getClassOccurrences(cls, unlockMinutesBefore);
  if (occurrences.length === 0) return null;
  for (const occ of occurrences) {
    if (now.getTime() <= occ.end.getTime()) return occ;
  }
  return occurrences[occurrences.length - 1];
}

export function getSessionWindowState(occurrence, now = new Date()) {
  const t = now.getTime();
  if (t < occurrence.unlockAt.getTime()) return "LOCKED";
  if (t <= occurrence.end.getTime()) return "ACTIVE";
  return "ENDED";
}

export function formatCountdown(target, now = new Date()) {
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

/**
 * Returns true ONLY after the final day's meeting has actually completed (now >= finalOcc.end)
 * or if explicitly marked completed.
 */
export function isSeriesCompleted(cls, now = new Date()) {
  if (cls.status === "completed") return true;
  const occurrences = getClassOccurrences(cls);
  if (occurrences.length === 0) return false;
  const finalOcc = occurrences[occurrences.length - 1];
  return now.getTime() >= finalOcc.end.getTime();
}

export const isSeriesOnOrPastFinalDay = isSeriesCompleted;
