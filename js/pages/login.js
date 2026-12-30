import {
  getDashboardRouteForRole,
  renderNavbar,
  signInUniversalGoogle,
  watchAuth,
} from "../auth.js";

renderNavbar("navbar-root", null, "login");
watchAuth(({ user, profile, loading }) => {
  if (loading) return;
  renderNavbar("navbar-root", profile, "login");
  if (profile) {
    window.location.href = getDashboardRouteForRole(profile.role);
  } else if (user) {
    window.location.href = "register.html";
  }
});

const btn = document.getElementById("google-login-btn");
const errBox = document.getElementById("login-error");

btn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  btn.disabled = true;
  btn.querySelector("span").textContent = "Connecting to Google...";
  try {
    const res = await signInUniversalGoogle();
    if (res.needsOnboarding) {
      window.location.href = "register.html";
    } else {
      window.location.href = getDashboardRouteForRole(res.profile?.role);
    }
  } catch (err) {
    errBox.textContent = err?.message || "Sign-in failed. Please try again.";
    errBox.classList.remove("hidden");
    btn.disabled = false;
    btn.querySelector("span").textContent = "Continue with Google";
  }
});
