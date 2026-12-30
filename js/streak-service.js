import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  increment,
  arrayUnion,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { db } from "./firebase-config.js";

export const DEFAULT_PLATFORM_SETTINGS = {
  welcomeXp: 100,
  dailyAttendanceXp: 50,
  streakBonusXp: 25,
  joinUnlockMinutes: 5,
};

export async function getPlatformSettings() {
  if (!db) return DEFAULT_PLATFORM_SETTINGS;
  try {
    const snap = await getDoc(doc(db, "settings", "platform"));
    if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...snap.data() };
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function registerStudentForClass(cls, student) {
  const regId = `${cls.id}_${student.uid}`;
  const regRef = doc(db, "registrations", regId);
  const existing = await getDoc(regRef);
  if (existing.exists()) return existing.data();

  const registration = {
    id: regId,
    classId: cls.id,
    uid: student.uid,
    studentName: student.name,
    studentUsn: student.usn,
    studentEmail: student.email,
    registeredAt: new Date().toISOString(),
    calendarSynced: false,
    attendedDays: [],
    seriesStreak: 0,
    finalBonusAwarded: false,
  };
  await setDoc(regRef, registration);
  return registration;
}

export async function recordAttendance({
  cls,
  dayIndex,
  studentUid,
  studentName,
  studentUsn,
  verifiedBy,
}) {
  const attId = `${cls.id}_day${dayIndex}_${studentUid}`;
  const attRef = doc(db, "attendance", attId);
  const attSnap = await getDoc(attRef);

  if (attSnap.exists()) {
    const userSnap = await getDoc(doc(db, "users", studentUid));
    return {
      alreadyRecorded: true,
      xpAwarded: 0,
      newStreak: userSnap.exists() ? userSnap.data().currentStreak || 0 : 0,
    };
  }

  const settings = await getPlatformSettings();
  const userRef = doc(db, "users", studentUid);
  const userSnap = await getDoc(userRef);
  const userData = userSnap.exists() ? userSnap.data() : null;

  const prevStreak = userData?.currentStreak || 0;
  const newStreak = prevStreak + 1;
  const newLongest = Math.max(userData?.longestStreak || 0, newStreak);
  const dailyXp = settings.dailyAttendanceXp + Math.min(newStreak * 5, 50);

  const newBadges = [];
  if (newStreak >= 3) newBadges.push("3_day_spark");
  if (newStreak >= 7) newBadges.push("7_day_warrior");
  if (newStreak >= 14) newBadges.push("14_day_zen");
  if (newStreak >= 21) newBadges.push("21_day_master");

  await setDoc(attRef, {
    id: attId,
    classId: cls.id,
    dayIndex,
    uid: studentUid,
    studentName,
    studentUsn,
    attendedAt: new Date().toISOString(),
    verifiedBy,
    xpAwarded: dailyXp,
  });

  const regRef = doc(db, "registrations", `${cls.id}_${studentUid}`);
  const regSnap = await getDoc(regRef);
  if (regSnap.exists()) {
    const regData = regSnap.data();
    const updatedDays = Array.from(new Set([...(regData.attendedDays || []), dayIndex])).sort(
      (a, b) => a - b
    );
    await updateDoc(regRef, {
      attendedDays: updatedDays,
      seriesStreak: updatedDays.length,
    });
  }

  const updates = {
    xp: increment(dailyXp),
    currentStreak: newStreak,
    longestStreak: newLongest,
    totalSessionsAttended: increment(1),
    lastAttendedDate: new Date().toISOString().slice(0, 10),
  };
  if (newBadges.length > 0) updates.badges = arrayUnion(...newBadges);
  await updateDoc(userRef, updates);

  return { alreadyRecorded: false, xpAwarded: dailyXp, newStreak };
}

export async function triggerSeriesCelebration(cls) {
  const settings = await getPlatformSettings();
  const regsSnap = await getDocs(
    query(collection(db, "registrations"), where("classId", "==", cls.id))
  );

  let rewardedCount = 0;
  for (const regDoc of regsSnap.docs) {
    const reg = regDoc.data();
    if (reg.finalBonusAwarded) continue;

    const attendedCount = reg.attendedDays?.length || reg.seriesStreak || 0;
    if (attendedCount > 0) {
      const bonusXp = attendedCount * settings.streakBonusXp;
      await updateDoc(doc(db, "users", reg.uid), {
        xp: increment(bonusXp),
        badges: arrayUnion("series_finisher"),
      });
      await updateDoc(regDoc.ref, { finalBonusAwarded: true });
      rewardedCount++;
    }
  }

  await updateDoc(doc(db, "meditation_classes", cls.id), {
    status: "completed",
    celebrationTriggered: true,
  });

  return rewardedCount;
}
