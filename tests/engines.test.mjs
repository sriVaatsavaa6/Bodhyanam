import test from "node:test";
import assert from "node:assert/strict";
import {
  describeSchedule,
  getClassOccurrences,
  getSessionWindowState,
  normalizeMeetLink,
  isSeriesOnOrPastFinalDay,
} from "../js/schedule-utils.js";
import { buildGoogleCalendarUrl, buildIcsContent, buildRecurrenceRule } from "../js/calendar-utils.js";

const sampleClass = {
  id: "cls-1",
  title: "Morning Pranayama & Focus",
  description: "7-day guided mindfulness series.",
  coachName: "Aarav Sharma",
  meetLink: "abc-defg-hij",
  password: "ZEN21",
  startDate: "2026-12-20",
  startTime: "07:00",
  durationMinutes: 30,
  scheduleType: "daily",
  isRecurring: true,
  totalDays: 7,
  recurrencePattern: "daily",
  status: "scheduled",
  celebrationTriggered: false,
};

test("normalizeMeetLink converts bare meeting codes into full Google Meet URLs", () => {
  assert.equal(normalizeMeetLink("abc-defg-hij"), "https://meet.google.com/abc-defg-hij");
  assert.equal(
    normalizeMeetLink("https://meet.google.com/xyz-uvwx-rst"),
    "https://meet.google.com/xyz-uvwx-rst"
  );
});

test("5-minute join unlock window transitions LOCKED -> ACTIVE -> ENDED accurately", () => {
  const occurrences = getClassOccurrences(sampleClass, 5);
  assert.equal(occurrences.length, 7);
  assert.equal(occurrences[0].dayIndex, 1);
  assert.equal(occurrences[6].isFinalDay, true);

  const day1 = occurrences[0];
  assert.equal(getSessionWindowState(day1, new Date(day1.start.getTime() - 6 * 60_000)), "LOCKED");
  assert.equal(getSessionWindowState(day1, new Date(day1.start.getTime() - 5 * 60_000)), "ACTIVE");
  assert.equal(getSessionWindowState(day1, new Date(day1.start.getTime() + 10 * 60_000)), "ACTIVE");
  assert.equal(getSessionWindowState(day1, new Date(day1.end.getTime() + 60_000)), "ENDED");
});

test("Google Calendar URL and ICS content include RRULE, Meet link, and 5-min alarm", () => {
  assert.equal(buildRecurrenceRule(sampleClass), "RRULE:FREQ=DAILY;COUNT=7");

  const url = buildGoogleCalendarUrl(sampleClass);
  assert.ok(url.startsWith("https://calendar.google.com/calendar/render?"));
  assert.ok(url.includes("RRULE%3AFREQ%3DDAILY%3BCOUNT%3D7"));
  assert.ok(url.includes("meet.google.com%2Fabc-defg-hij"));

  const ics = buildIcsContent(sampleClass);
  assert.ok(ics.includes("TRIGGER:-PT5M"));
  assert.ok(ics.includes("RRULE:FREQ=DAILY;COUNT=7"));
  assert.ok(ics.includes("https://meet.google.com/abc-defg-hij"));
});

test("One-Time, Custom Weekdays, and Specific Dates schedule modes work accurately", () => {
  // 1. One-Time Event
  const onceCls = { ...sampleClass, scheduleType: "once", isRecurring: false, totalDays: 1 };
  assert.equal(getClassOccurrences(onceCls).length, 1);
  assert.equal(buildRecurrenceRule(onceCls), null);
  assert.equal(describeSchedule(onceCls), "One-Time Event");

  // 2. Custom Weekdays (Mon, Wed, Fri)
  const mwfCls = {
    ...sampleClass,
    scheduleType: "custom_weekdays",
    selectedWeekdays: [1, 3, 5],
    totalDays: 3,
  };
  const mwfOccs = getClassOccurrences(mwfCls);
  assert.equal(mwfOccs.length, 3);
  assert.deepEqual(
    mwfOccs.map((o) => o.start.getDay()),
    [1, 3, 5]
  );
  assert.equal(buildRecurrenceRule(mwfCls), "RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=3");

  // 3. Specific Calendar Dates
  const specCls = {
    ...sampleClass,
    scheduleType: "specific_dates",
    specificDates: ["2026-12-28", "2026-12-21", "2026-12-24"],
    totalDays: 3,
  };
  const specOccs = getClassOccurrences(specCls);
  assert.deepEqual(
    specOccs.map((o) => o.dateStr),
    ["2026-12-21", "2026-12-24", "2026-12-28"]
  );
  assert.ok(buildIcsContent(specCls).includes("RDATE:"));
});

test("Final-day completion triggers strictly AFTER the last day meeting ends", () => {
  // Day 7 starts 2026-12-26 07:00 and ends 07:30
  const duringFinalMeeting = new Date(2026, 11, 26, 7, 15, 0);
  const afterFinalMeeting = new Date(2026, 11, 26, 7, 30, 0);
  assert.equal(isSeriesOnOrPastFinalDay(sampleClass, duringFinalMeeting), false);
  assert.equal(isSeriesOnOrPastFinalDay(sampleClass, afterFinalMeeting), true);
});
