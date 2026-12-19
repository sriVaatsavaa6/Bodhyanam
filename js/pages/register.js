import {
  renderNavbar,
  signInWithGoogleStudent,
  completeGoogleStudentOnboarding,
  getUserEmail,
  watchAuth,
} from "../auth.js";

renderNavbar("navbar-root", null, "register");

const stepGoogle = document.getElementById("step-google");
const stepProfile = document.getElementById("step-profile");
const heading = document.getElementById("reg-heading");
const sub = document.getElementById("reg-sub");
const errBox = document.getElementById("reg-error");
const signedEmail = document.getElementById("signed-in-email");
const nameInput = document.getElementById("input-name");
const usnInput = document.getElementById("input-usn");
const mobileInput = document.getElementById("input-mobile");
const googleBtn = document.getElementById("google-signup-btn");
const completeBtn = document.getElementById("complete-reg-btn");

let isSavingProfile = false;

function showProfileStep(user) {
  stepGoogle.classList.add("hidden");
  stepProfile.classList.remove("hidden");
  heading.textContent = "Complete Your Student Profile";
  sub.textContent =
    "Your Google account is connected. Enter your USN and mobile number to claim +100 Welcome XP.";
  const email = getUserEmail(user);
  signedEmail.textContent = email ? `Signed in as ${email}` : "Google account connected";
  if (user.displayName && !nameInput.value) {
    nameInput.value = user.displayName;
  }
}

watchAuth(({ user, profile, loading }) => {
  if (loading || isSavingProfile) return;
  renderNavbar("navbar-root", profile, "register");
  if (profile) {
    if (profile.role === "admin") window.location.href = "admin.html";
    else if (profile.role === "coach") window.location.href = "coach.html";
    else window.location.href = "dashboard.html";
    return;
  }
  if (user) {
    showProfileStep(user);
  } else {
    stepProfile.classList.add("hidden");
    stepGoogle.classList.remove("hidden");
  }
});

googleBtn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  googleBtn.disabled = true;
  googleBtn.querySelector("span").textContent = "Connecting to Google...";
  try {
    const res = await signInWithGoogleStudent();
    if (!res.needsOnboarding) {
      if (res.profile?.role === "admin") window.location.href = "admin.html";
      else if (res.profile?.role === "coach") window.location.href = "coach.html";
      else window.location.href = "dashboard.html";
    } else if (res.user) {
      showProfileStep(res.user);
      googleBtn.disabled = false;
      googleBtn.querySelector("span").textContent = "Continue with Google";
    }
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed.";
    errBox.classList.remove("hidden");
    googleBtn.disabled = false;
    googleBtn.querySelector("span").textContent = "Continue with Google";
  }
});

stepProfile.addEventListener("submit", async (e) => {
  e.preventDefault();
  errBox.classList.add("hidden");
  isSavingProfile = true;
  completeBtn.disabled = true;
  completeBtn.textContent = "Creating Account in Database...";
  try {
    await completeGoogleStudentOnboarding({
      name: nameInput.value,
      usn: usnInput.value,
      mobile: mobileInput.value,
    });
    window.location.href = "dashboard.html";
  } catch (err) {
    isSavingProfile = false;
    errBox.textContent = err?.message || "Could not complete registration.";
    errBox.classList.remove("hidden");
    completeBtn.disabled = false;
    completeBtn.textContent = "Complete Profile & Claim +100 XP";
  }
});
