import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { getPlatformSettings } from "./streak-service.js";
import { themeToggleHtml, wireThemeToggles } from "./theme.js";

const PROFILE_CACHE_KEY = "bodhyanam_cached_profile";
const roleLookupCache = new Map();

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
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export function watchAuth(callback) {
  if (!isFirebaseConfigured || !auth || !db) {
    callback({ user: null, profile: null, loading: false });
    return () => {};
  }

  let unsubProfile = null;
  let unsubAuth = () => {};
  let disposed = false;

  // Wait for Firebase Auth to finish restoring persisted session before firing callbacks
  const start = async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
      if (typeof auth.authStateReady === "function") {
        await auth.authStateReady();
      }
      await getRedirectResult(auth).catch(() => {});
    } catch {
      // ignore persistence/redirect errors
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
          let profile = snap.exists() ? { uid: user.uid, ...snap.data() } : null;
          try {
            const emailLower = (user.email || "").trim().toLowerCase();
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
                  name: user.displayName || (dbRole === "admin" ? "Platform Admin" : "Meditation Coach"),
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
            const fallbackSnap = await getDoc(doc(db, "users", user.uid));
            const fallbackProfile = fallbackSnap.exists()
              ? { uid: user.uid, ...fallbackSnap.data() }
              : null;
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

export async function signInWithGoogleStudent() {
  await setPersistence(auth, browserLocalPersistence);
  let cred;
  try {
    cred = await signInWithPopup(auth, createGoogleProvider());
  } catch (err) {
    if (err?.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, createGoogleProvider());
      return { needsOnboarding: false, redirected: true };
    }
    throw err;
  }

  const userSnap = await getDoc(doc(db, "users", cred.user.uid));
  if (userSnap.exists()) {
    const data = { uid: cred.user.uid, ...userSnap.data() };
    if (data.status === "suspended") {
      await signOut(auth);
      throw new Error("Your account has been suspended by an administrator.");
    }
    setCachedProfile(data);
    return { needsOnboarding: false, user: cred.user, profile: data };
  }
  return { needsOnboarding: true, user: cred.user, profile: null };
}

export async function completeGoogleStudentOnboarding({ name, usn, mobile }) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error("Please sign in with Google first.");
  }

  const settings = await getPlatformSettings();
  const newProfile = {
    uid: currentUser.uid,
    email: currentUser.email.toLowerCase(),
    name: name.trim(),
    usn: usn.trim().toUpperCase(),
    mobile: mobile.trim(),
    role: "student",
    xp: settings.welcomeXp,
    currentStreak: 0,
    longestStreak: 0,
    totalSessionsAttended: 0,
    badges: ["first_breath"],
    status: "active",
    createdAt: new Date().toISOString(),
  };

  await setDoc(doc(db, "users", currentUser.uid), newProfile);
  setCachedProfile(newProfile);
  sessionStorage.setItem("BODHYANAM_welcome_xp", String(settings.welcomeXp));
  return newProfile;
}

async function verifyAuthorizedStaffRole(user, requiredRole) {
  const emailLower = (user.email || "").trim().toLowerCase();
  const roleSnap = await getDoc(doc(db, "authorized_roles", emailLower));

  if (!roleSnap.exists()) {
    await signOut(auth);
    throw new Error(
      `Access denied. "${emailLower}" is not registered in the database as an authorized ${requiredRole}.`
    );
  }

  const authorizedRole = String(roleSnap.data().role || "").trim().toLowerCase();
  const isAllowed =
    requiredRole === "admin"
      ? authorizedRole === "admin"
      : authorizedRole === "coach" || authorizedRole === "admin";

  if (!isAllowed) {
    await signOut(auth);
    throw new Error(
      `Access denied. This portal requires ${requiredRole} authorization in the database.`
    );
  }

  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    await setDoc(userRef, {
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
    });
  } else if (userSnap.data().role !== authorizedRole) {
    await setDoc(userRef, { role: authorizedRole }, { merge: true });
  }
}

export async function loginWithGoogleRoleGate(requiredRole) {
  const cred = await signInWithPopup(auth, createGoogleProvider());
  await verifyAuthorizedStaffRole(cred.user, requiredRole);
}

export async function loginWithEmailRoleGate(email, password, requiredRole) {
  const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await verifyAuthorizedStaffRole(cred.user, requiredRole);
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

  // Use cached profile during initial paint so role tabs never disappear while Firebase reconnects
  const effectiveProfile = profile === null ? getCachedProfile() : profile;

  const links = [
    `<a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a>`,
  ];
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
  links.push(`<a href="leaderboard.html" class="nav-link ${activePage === "leaderboard" ? "active" : ""}">Leaderboard</a>`);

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
      <a href="login.html" class="btn btn-outline btn-sm">Sign In</a>
      <a href="register.html" class="btn btn-primary btn-sm">Begin</a>
    `;

  el.innerHTML = `
    <header class="navbar">
      <div class="container navbar-inner">
        <a href="index.html" class="brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20c4.5 0 8-3.2 8-7.5-2.6.2-5 1.4-6.5 3.4"/>
            <path d="M12 20c-4.5 0-8-3.2-8-7.5 2.6.2 5 1.4 6.5 3.4"/>
            <path d="M12 20c2.2-3 3.2-6.5 0-12-3.2 5.5-2.2 9 0 12z"/>
          </svg>
          <span>Bodhyanam</span>
        </a>
        <nav class="nav-links">${links.join("")}</nav>
        <div class="nav-right">
          ${rightSection}
          <button id="pp-mobile-menu-btn" type="button" class="mobile-menu-btn" aria-label="Open menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>
          </button>
        </div>
      </div>
      <div id="pp-mobile-drawer" class="mobile-drawer hidden">
        <div class="container mobile-drawer-links">
          ${links.join("")}
          ${!profile ? `<a href="staff-login.html" class="nav-link">Coach / Admin</a>` : ""}
        </div>
      </div>
    </header>
  `;

  wireThemeToggles();
  const logoutBtn = document.getElementById("pp-logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", logoutUser);
  const mobileBtn = document.getElementById("pp-mobile-menu-btn");
  const mobileDrawer = document.getElementById("pp-mobile-drawer");
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener("click", () => mobileDrawer.classList.toggle("hidden"));
  }

  // Smooth Apple-style inter-page glide on navbar link clicks
  el.querySelectorAll(".nav-link, .mobile-drawer-links a").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("http")) return;

      const currentFile = window.location.pathname.split("/").pop() || "index.html";
      if (href === currentFile) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      // Instant tactile active pill shift in navbar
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

// Reset leaving state if user navigates via browser Back/Forward cache
if (typeof window !== "undefined") {
  window.addEventListener("pageshow", () => {
    const mainEl = document.querySelector("main.main-content");
    if (mainEl) mainEl.classList.remove("page-leaving");
  });
}

