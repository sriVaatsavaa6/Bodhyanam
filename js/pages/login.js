import { renderNavbar, signInWithGoogleStudent, watchAuth } from "../auth.js";

renderNavbar("navbar-root", null, "login");
watchAuth(({ user, profile, loading }) => {
  if (loading) return;
  renderNavbar("navbar-root", profile, "login");
  if (profile) {
    if (profile.role === "admin") window.location.href = "admin.html";
    else if (profile.role === "coach") window.location.href = "coach.html";
    else window.location.href = "dashboard.html";
  } else if (user) {
    // Signed in with Google, needs USN & Mobile onboarding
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
    const res = await signInWithGoogleStudent();
    if (res.redirected) return;
    if (res.needsOnboarding) {
      window.location.href = "register.html";
    } else if (res.profile?.role === "admin") {
      window.location.href = "admin.html";
    } else if (res.profile?.role === "coach") {
      window.location.href = "coach.html";
    } else {
      window.location.href = "dashboard.html";
    }
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed.";
    errBox.classList.remove("hidden");
    btn.disabled = false;
    btn.querySelector("span").textContent = "Continue with Google";
  }
});
