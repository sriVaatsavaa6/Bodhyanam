import { getClassOccurrences, normalizeMeetLink } from "./schedule-utils.js";

const ICAL_BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function formatGoogleCalDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    "T" +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z"
  );
}

export function buildRecurrenceRule(cls) {
  const type =
    cls.scheduleType ||
    (!cls.isRecurring ? "once" : cls.recurrencePattern === "weekdays" ? "custom_weekdays" : "daily");

  if (type === "once" || type === "specific_dates") return null;
  const count = Number(cls.totalDays) || 1;
  if (count <= 1) return null;

  if (type === "custom_weekdays") {
    const days = (Array.isArray(cls.selectedWeekdays) && cls.selectedWeekdays.length > 0
      ? cls.selectedWeekdays
      : [1, 2, 3, 4, 5]
    )
      .map((d) => ICAL_BYDAY[Number(d)])
      .filter(Boolean);
    return `RRULE:FREQ=WEEKLY;BYDAY=${days.join(",")};COUNT=${count}`;
  }

  return `RRULE:FREQ=DAILY;COUNT=${count}`;
}

export function buildGoogleCalendarUrl(cls) {
  const occurrences = getClassOccurrences(cls);
  if (occurrences.length === 0) return "https://calendar.google.com/calendar/r/eventedit";

  const first = occurrences[0];
  const meetUrl = normalizeMeetLink(cls.meetLink);
  const extraDatesNote =
    cls.scheduleType === "specific_dates" && occurrences.length > 1
      ? `\nScheduled Dates: ${occurrences.map((o) => o.dateStr).join(", ")}`
      : "";

  const detailsLines = [
    "Guided Meditation Session on Divine Peace",
    `Coach: ${cls.coachName || "Coach"}`,
    cls.description ? `\n${cls.description}` : "",
    extraDatesNote,
    `\nGoogle Meet Link: ${meetUrl}`,
    cls.password ? `Meeting Password: ${cls.password}` : "",
    "\nNote: Your join link unlocks 5 minutes before the session starts on Divine Peace to record your daily streak!",
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Divine Peace Meditation: ${cls.title}`,
    dates: `${formatGoogleCalDate(first.start)}/${formatGoogleCalDate(first.end)}`,
    details: detailsLines.join("\n"),
    location: meetUrl,
  });

  const rrule = buildRecurrenceRule(cls);
  if (rrule) params.set("recur", rrule);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(cls) {
  const occurrences = getClassOccurrences(cls);
  if (occurrences.length === 0) return "";
  const first = occurrences[0];
  const meetUrl = normalizeMeetLink(cls.meetLink);
  const rrule = buildRecurrenceRule(cls);

  const rdates =
    cls.scheduleType === "specific_dates" && occurrences.length > 1
      ? [`RDATE:${occurrences.slice(1).map((o) => formatGoogleCalDate(o.start)).join(",")}`]
      : [];

  const esc = (str) =>
    String(str)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");

  const description = [
    "Guided Meditation on Divine Peace",
    `Coach: ${cls.coachName || "Coach"}`,
    cls.description || "",
    `Google Meet: ${meetUrl}`,
    cls.password ? `Password: ${cls.password}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Divine Peace//Meditation Platform//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${cls.id}@divinepeace.app`,
    `DTSTAMP:${formatGoogleCalDate(new Date())}`,
    `DTSTART:${formatGoogleCalDate(first.start)}`,
    `DTEND:${formatGoogleCalDate(first.end)}`,
    `SUMMARY:${esc(`Divine Peace Meditation: ${cls.title}`)}`,
    `DESCRIPTION:${esc(description)}`,
    `LOCATION:${esc(meetUrl)}`,
    ...(rrule ? [rrule] : []),
    ...rdates,
    "BEGIN:VALARM",
    "TRIGGER:-PT5M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(`Your meditation session "${cls.title}" starts in 5 minutes!`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcsFile(cls) {
  const content = buildIcsContent(cls);
  if (!content) return;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(cls.title || "meditation")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
