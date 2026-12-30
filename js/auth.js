import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  onSnapshot,
  waitForPendingWrites,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { getPlatformSettings } from "./streak-service.js";
import { themeToggleHtml, wireThemeToggles } from "./theme.js";

const PROFILE_CACHE_KEY = "bodhyanam_cached_profile";
const roleLookupCache = new Map();
let isOnboardingWriteInFlight = false;

export function getUserEmail(user) {
  if (!user) return "";
  return String(user.email || user.providerData?.[0]?.email || "")
    .trim()
    .toLowerCase();
}

export function getCachedProfile() {
  try {
    const raw = sessionStorage.getItem(PROFILE_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCachedProfile(profile) {
  try {
    if (profile) {
      sessionStorage.setItem(
        PROFILE_CACHE_KEY,
        JSON.stringify({
          uid: profile.uid,
          name: profile.name,
          role: profile.role,
          xp: profile.xp || 0,
          currentStreak: profile.currentStreak || 0,
        })
      );
    } else {
      sessionStorage.removeItem(PROFILE_CACHE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function createGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function fetchServerUserProfile(uid) {
  if (!db || !uid) return null;
  try {
    const snap = await getDocFromServer(doc(db, "users", uid));
    return snap.exists() ? { uid, ...snap.data() } : null;
  } catch {
    const fallback = await getDoc(doc(db, "users", uid));
    return fallback.exists() ? { uid, ...fallback.data() } : null;
  }
}

export function watchAuth(callback) {
  if (!isFirebaseConfigured || !auth || !db) {
    callback({ user: null, profile: null, loading: false });
    return () => {};
  }

  let unsubProfile = null;
  let unsubAuth = () => {};
  let disposed = false;

  const start = async () => {
    try {
      if (typeof auth.authStateReady === "function") {
        await auth.authStateReady();
      }
    } catch {
      // ignore
    }
    if (disposed) return;

    unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!user) {
        setCachedProfile(null);
        callback({ user: null, profile: null, loading: false });
        return;
      }

      unsubProfile = onSnapshot(
        doc(db, "users", user.uid),
        async (snap) => {
          // Do NOT fire navigation callbacks on local uncommitted writes while onboarding is saving!
          // Otherwise register.html navigates away mid-flight and aborts the Firestore write stream.
          if (isOnboardingWriteInFlight || snap.metadata?.hasPendingWrites) {
            return;
          }

          let profile = snap.exists() ? { uid: user.uid, ...snap.data() } : null;
          try {
            const emailLower = getUserEmail(user);
            if (emailLower) {
              let dbRole = roleLookupCache.get(emailLower);
              if (dbRole === undefined) {
                const roleSnap = await getDoc(doc(db, "authorized_roles", emailLower));
                dbRole = roleSnap.exists()
                  ? String(roleSnap.data().role || "").trim().toLowerCase()
                  : null;
                roleLookupCache.set(emailLower, dbRole);
              }
              if (dbRole === "admin" || dbRole === "coach") {
                profile = {
                  uid: user.uid,
                  email: emailLower,
                  name:
                    user.displayName ||
                    (dbRole === "admin" ? "Platform Admin" : "Meditation Coach"),
                  usn: dbRole.toUpperCase(),
                  mobile: "",
                  xp: 0,
                  currentStreak: 0,
                  longestStreak: 0,
                  totalSessionsAttended: 0,
                  badges: [],
                  status: "active",
                  ...(profile || {}),
                  role: dbRole,
                };
              }
            }
          } catch {
            // Keep profile from users collection if authorized_roles check fails
          }
          setCachedProfile(profile);
          callback({ user, profile, loading: false });
        },
        async () => {
          try {
            const fallbackProfile = await fetchServerUserProfile(user.uid);
            setCachedProfile(fallbackProfile);
            callback({ user, profile: fallbackProfile, loading: false });
          } catch {
            callback({ user, profile: null, loading: false });
          }
        }
      );
    });
  };

  start();

  return () => {
    disposed = true;
    unsubAuth();
    if (unsubProfile) unsubProfile();
  };
}

export function getDashboardRouteForRole(role) {
  if (role === "admin") return "admin.html";
  if (role === "coach") return "coach.html";
  return "dashboard.html";
}

async function resolveUniversalUserProfile(user) {
  const emailLower = getUserEmail(user);
  let authorizedRole = null;

  if (emailLower) {
    try {
      const roleSnap = await getDoc(doc(db, "authorized_roles", emailLower));
      if (roleSnap.exists()) {
        const r = String(roleSnap.data().role || "").trim().toLowerCase();
        if (r === "admin" || r === "coach") {
          authorizedRole = r;
          roleLookupCache.set(emailLower, r);
        }
      }
    } catch {
      // Non-fatal: continue with users/{uid} lookup if role doc cannot be read
    }
  }

  const userRef = doc(db, "users", user.uid);
  const existingProfile = await fetchServerUserProfile(user.uid);

  if (authorizedRole) {
    if (existingProfile?.status === "suspended") {
      await signOut(auth);
      throw new Error("Your account is currently suspended. Please contact support.");
    }
    const staffProfile = existingProfile
      ? { ...existingProfile, uid: user.uid, email: emailLower, role: authorizedRole }
      : {
          uid: user.uid,
          email: emailLower,
          name:
            user.displayName ||
            (authorizedRole === "admin" ? "Platform Admin" : "Meditation Coach"),
          usn: authorizedRole === "admin" ? "ADMIN" : "COACH",
          mobile: "",
          role: authorizedRole,
          xp: 0,
          currentStreak: 0,
          longestStreak: 0,
          totalSessionsAttended: 0,
          badges: [],
          status: "active",
          createdAt: new Date().toISOString(),
        };

    if (!existingProfile || existingProfile.role !== authorizedRole) {
      await setDoc(
        userRef,
        existingProfile ? { role: authorizedRole } : staffProfile,
        existingProfile ? { merge: true } : undefined
      );
      await waitForPendingWrites(db);
    }

    setCachedProfile(staffProfile);
    return { needsOnboarding: false, user, profile: staffProfile };
  }

  if (existingProfile) {
    if (existingProfile.status === "suspended") {
      await signOut(auth);
      throw new Error("Your account is currently suspended. Please contact support.");
    }
    setCachedProfile(existingProfile);
    return { needsOnboarding: false, user, profile: existingProfile };
  }

  return { needsOnboarding: true, user, profile: null };
}

/**
 * IMPORTANT: Call signInWithPopup synchronously with ZERO awaits before it,
 * preserving the browser's user-gesture activation so popups are never blocked.
 */
export async function signInUniversalGoogle() {
  if (!auth || !db) {
    throw new Error("Firebase is not configured. Check environment variables.");
  }

  let cred;
  try {
    cred = await signInWithPopup(auth, createGoogleProvider());
  } catch (err) {
    if (err?.code === "auth/popup-blocked") {
      throw new Error(
        "Google Sign-In popup was blocked by your browser. Please allow popups for this site and click Continue with Google again."
      );
    }
    if (err?.code === "auth/unauthorized-domain") {
      throw new Error(
        `This domain (${window.location.hostname}) is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`
      );
    }
    throw err;
  }

  return resolveUniversalUserProfile(cred.user);
}

// Backwards-compatible alias for existing callers
export const signInWithGoogleStudent = signInUniversalGoogle;

export async function completeGoogleStudentOnboarding({ name, usn, mobile }) {
  if (!auth || !db) {
    throw new Error("Firebase is not configured.");
  }
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;
  const emailLower = getUserEmail(currentUser);
  if (!currentUser) {
    throw new Error("Your Google session expired. Please click Continue with Google again.");
  }

  const cleanName = String(name || currentUser.displayName || "").trim();
  const cleanUsn = String(usn || "").trim().toUpperCase();
  const cleanMobile = String(mobile || "").trim();
  if (!cleanName || !cleanUsn || !cleanMobile) {
    throw new Error("Please enter your Full Name, USN, and Mobile Number.");
  }

  const settings = await getPlatformSettings();
  const newProfile = {
    uid: currentUser.uid,
    email: emailLower,
    name: cleanName,
    usn: cleanUsn,
    mobile: cleanMobile,
    role: "student",
    xp: Number(settings.welcomeXp) || 100,
    currentStreak: 0,
    longestStreak: 0,
    totalSessionsAttended: 0,
    badges: ["first_breath"],
    status: "active",
    createdAt: new Date().toISOString(),
  };

  isOnboardingWriteInFlight = true;
  try {
    const userRef = doc(db, "users", currentUser.uid);
    await setDoc(userRef, newProfile);
    await waitForPendingWrites(db);

    // Confirm document is durably stored on Firebase server before navigating away
    const serverSnap = await getDocFromServer(userRef);
    if (!serverSnap.exists()) {
      throw new Error("Account could not be saved to Firestore. Please try again.");
    }
  } finally {
    isOnboardingWriteInFlight = false;
  }

  setCachedProfile(newProfile);
  sessionStorage.setItem("BODHYANAM_welcome_xp", String(newProfile.xp));
  return newProfile;
}

export async function loginWithGoogleRoleGate(requiredRole) {
  const res = await signInUniversalGoogle();
  const role = res.profile?.role;
  const isAllowed =
    requiredRole === "admin" ? role === "admin" : role === "coach" || role === "admin";
  if (!isAllowed) {
    await signOut(auth);
    throw new Error("Unable to sign in with this account.");
  }
}

export async function updateOwnProfile({ name, mobile }) {
  if (!auth || !db) {
    throw new Error("Firebase is not configured.");
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Please sign in first.");
  }

  const cleanName = String(name || "").trim();
  const cleanMobile = String(mobile || "").trim();
  if (!cleanName) {
    throw new Error("Full Name cannot be empty.");
  }

  const userRef = doc(db, "users", currentUser.uid);
  const existing = await fetchServerUserProfile(currentUser.uid);
  if (!existing) {
    throw new Error("Profile not found.");
  }

  // Strictly update ONLY editable fields; NEVER modify email, usn, role, or uid
  const updates = {
    name: cleanName,
    mobile: cleanMobile,
  };

  await updateDoc(userRef, updates);
  await waitForPendingWrites(db);

  const updatedProfile = {
    ...existing,
    ...updates,
    uid: currentUser.uid,
  };
  setCachedProfile(updatedProfile);

  // Best-effort name sync across related records so schedules/rosters stay consistent
  if (cleanName !== existing.name) {
    try {
      if (existing.role === "student") {
        const regSnap = await getDocs(
          query(collection(db, "registrations"), where("uid", "==", currentUser.uid))
        );
        await Promise.all(
          regSnap.docs.map((d) => updateDoc(d.ref, { studentName: cleanName }))
        );
      } else if (existing.role === "coach") {
        const clsSnap = await getDocs(
          query(collection(db, "meditation_classes"), where("coachId", "==", currentUser.uid))
        );
        await Promise.all(
          clsSnap.docs.map((d) => updateDoc(d.ref, { coachName: cleanName }))
        );
      }
    } catch {
      // Non-fatal: primary profile update already succeeded
    }
  }

  return updatedProfile;
}

export async function logoutUser() {
  setCachedProfile(null);
  if (auth) await signOut(auth);
  window.location.href = "index.html";
}

export function getTimeGreeting(name) {
  const hour = new Date().getHours();
  const salutation =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const cleanName = String(name || "").trim();
  return cleanName ? `${salutation}, ${cleanName}` : salutation;
}

export function showToast(message) {
  const existing = document.getElementById("pp-toast");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.id = "pp-toast";
  el.className = "toast";
  el.innerHTML = `<span style="color:#34d399;font-size:1.1rem;">✓</span><span>${escapeHtml(message)}</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderNavbar(containerId, profile, activePage, extraRightHtml = "") {
  const el = document.getElementById(containerId);
  if (!el) return;

  const effectiveProfile = profile === null ? getCachedProfile() : profile;

  const rawPage = (window.location.pathname.split("/").pop() || "").toLowerCase();
  const isAuthPage =
    ["login.html", "login", "register.html", "register", "staff-login.html", "staff-login"].includes(rawPage) ||
    activePage === "login" ||
    activePage === "register";

  const links = isAuthPage
    ? []
    : [`<a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a>`];
  if (effectiveProfile?.role === "student") {
    links.push(`<a href="dashboard.html" class="nav-link ${activePage === "dashboard" ? "active" : ""}">Dashboard</a>`);
  }
  if (effectiveProfile?.role === "coach") {
    links.push(`<a href="coach.html" class="nav-link ${activePage === "coach" ? "active" : ""}">Coach Studio</a>`);
  }
  if (effectiveProfile?.role === "admin") {
    links.push(`<a href="admin.html" class="nav-link ${activePage === "admin" ? "active" : ""}">Admin Console</a>`);
    links.push(`<a href="coach.html" class="nav-link ${activePage === "coach" ? "active" : ""}">Coach View</a>`);
  }
  if (effectiveProfile) {
    links.push(`<a href="leaderboard.html" class="nav-link ${activePage === "leaderboard" ? "active" : ""}">Leaderboard</a>`);
  }

  const rightSection = effectiveProfile
    ? `
      ${extraRightHtml}
      ${themeToggleHtml()}
      ${
        effectiveProfile.role === "student"
          ? `<div class="streak-chip">${effectiveProfile.currentStreak || 0}d Streak &middot; ${effectiveProfile.xp || 0} XP</div>`
          : ""
      }
      <div class="nav-user-meta" style="text-align:right;line-height:1.2;">
        <div style="font-size:0.84rem;font-weight:600;">${escapeHtml(effectiveProfile.name)}</div>
        <div style="font-size:0.68rem;text-transform:uppercase;color:var(--ink-subtle);">${escapeHtml(effectiveProfile.role)}</div>
      </div>
      <button id="pp-logout-btn" class="btn btn-outline btn-sm">Sign Out</button>
    `
    : `
      ${extraRightHtml}
      ${themeToggleHtml()}
      ${isAuthPage ? "" : `<a href="login.html" class="btn btn-outline btn-sm">Sign In</a><a href="register.html" class="btn btn-primary btn-sm">Begin</a>`}
    `;

  el.innerHTML = `
    <header class="navbar${isAuthPage ? " navbar--minimal" : ""}">
      <div class="container">
        <div class="navbar-inner">
          <a href="index.html" class="brand">
            <span class="brand-mark-badge">
              <img src="assets/divine-peace-logo.png" alt="Divine Peace logo" class="brand-logo-img" />
            </span>
            <span>Divine Peace</span>
          </a>
          ${isAuthPage ? "" : `<nav class="nav-links">${links.join("")}</nav>`}
          <div class="nav-right">
            ${rightSection}
            ${
              isAuthPage
                ? ""
                : `<button id="pp-mobile-menu-btn" type="button" class="mobile-menu-btn" aria-label="Open menu">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>
                  </button>`
            }
          </div>
        </div>
        ${
          isAuthPage
            ? ""
            : `<div id="pp-mobile-drawer" class="mobile-drawer hidden">
                <div class="mobile-drawer-links">
                  ${links.join("")}
                </div>
                <div class="mobile-drawer-actions">
                  ${
                    effectiveProfile
                      ? (() => {
                          const roleLabel =
                            effectiveProfile.role === "admin"
                              ? "Administrator"
                              : effectiveProfile.role === "coach"
                              ? "Coach"
                              : "Student";
                          const initials = String(effectiveProfile.name || "D")
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((p) => p[0] || "")
                            .join("")
                            .toUpperCase() || "DP";
                          return `
                            <div style="display:flex;align-items:center;gap:0.65rem;flex:1;min-width:0;">
                              <div style="width:34px;height:34px;border-radius:9999px;background:var(--primary-soft);color:var(--primary);border:1px solid var(--border-strong);display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-display);font-weight:800;font-size:0.78rem;flex-shrink:0;">${escapeHtml(initials)}</div>
                              <div style="min-width:0;line-height:1.3;">
                                <div class="font-bold text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(effectiveProfile.name)}</div>
                                <div class="text-xs text-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${roleLabel}</div>
                              </div>
                            </div>
                            ${themeToggleHtml()}
                            <button id="pp-mobile-logout-btn" type="button" class="btn btn-outline btn-sm">Sign Out</button>
                          `;
                        })()
                      : `
                        <a href="login.html" class="btn btn-outline btn-sm" style="flex:1;">Sign In</a>
                        <a href="register.html" class="btn btn-primary btn-sm" style="flex:1;">Begin</a>
                        ${themeToggleHtml()}
                      `
                  }
                </div>
              </div>`
        }
      </div>
    </header>
  `;

  wireThemeToggles();
  const logoutBtn = document.getElementById("pp-logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", logoutUser);
  const mobileLogoutBtn = document.getElementById("pp-mobile-logout-btn");
  if (mobileLogoutBtn) mobileLogoutBtn.addEventListener("click", logoutUser);
  const mobileBtn = document.getElementById("pp-mobile-menu-btn");
  const mobileDrawer = document.getElementById("pp-mobile-drawer");
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener("click", () => mobileDrawer.classList.toggle("hidden"));
  }

  el.querySelectorAll(".nav-link, .mobile-drawer-links a").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("http")) return;

      const rawCurrent = window.location.pathname.split("/").pop() || "index.html";
      const normCurrent = rawCurrent.endsWith(".html") ? rawCurrent : `${rawCurrent}.html`;
      if (href === normCurrent) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      el.querySelectorAll(".nav-link").forEach((n) => n.classList.remove("active"));
      link.classList.add("active");

      const mainEl = document.querySelector("main.main-content");
      if (mainEl) {
        mainEl.classList.add("page-leaving");
        setTimeout(() => {
          window.location.href = href;
        }, 165);
      } else {
        window.location.href = href;
      }
    });
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("pageshow", () => {
    const mainEl = document.querySelector("main.main-content");
    if (mainEl) mainEl.classList.remove("page-leaving");
  });
}
