import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import { firebaseApp, isFirebaseConfigured } from "./firebase-config.js";

const firebaseReady = isFirebaseConfigured();
const app = firebaseApp;
const auth = app ? getAuth(app) : null;
const googleProvider = app ? new GoogleAuthProvider() : null;

if (googleProvider) {
  googleProvider.setCustomParameters({ prompt: "select_account" });
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function getEnvironmentIssue() {
  if (window.location.protocol === "file:") {
    return "Authentication failed. Firebase Auth must run over http://localhost or https:// (not file://).";
  }
  if (!firebaseReady || !auth) {
    return "Firebase is not configured. Check firebase-config.js.";
  }
  return null;
}

export function isUserVerifiedForDashboard(user) {
  if (!user) return false;
  const usesPasswordOnly =
    !user.providerData ||
    user.providerData.length === 0 ||
    user.providerData.every((p) => p.providerId === "password");
  if (usesPasswordOnly && !user.emailVerified) {
    return false;
  }
  return true;
}

export function getProviderLabel(user) {
  if (!user || !user.providerData || user.providerData.length === 0) {
    return "Email & Password";
  }
  const hasGoogle = user.providerData.some((p) => p.providerId === "google.com");
  return hasGoogle ? "Google" : "Email & Password";
}

export function mapAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return { code, message: "Invalid email address.", isCredentialError: false };
    case "auth/wrong-password":
      return { code, message: "Incorrect password.", isCredentialError: true };
    case "auth/user-not-found":
      return { code, message: "Account does not exist.", isCredentialError: true };
    case "auth/invalid-credential":
      return { code, message: "INCORRECT EMAIL OR PASSWORD", isCredentialError: true };
    case "auth/user-disabled":
      return { code, message: "This account has been disabled.", isCredentialError: false };
    case "auth/email-already-in-use":
      return {
        code,
        message: "An account with this email already exists. Please sign in.",
        isCredentialError: false,
      };
    case "auth/weak-password":
      return {
        code,
        message: "Password must be at least 6 characters long.",
        isCredentialError: false,
      };
    case "auth/too-many-requests":
      return {
        code,
        message: "Too many attempts. Please wait a moment and try again.",
        isCredentialError: false,
      };
    case "auth/popup-closed-by-user":
      return {
        code,
        message: "Google sign-in popup was closed before completing sign-in.",
        isCredentialError: false,
      };
    case "auth/popup-blocked":
      return {
        code,
        message: "Popup was blocked by your browser. Please allow popups and try again.",
        isCredentialError: false,
      };
    case "auth/unauthorized-domain":
      return {
        code,
        message: "Authentication failed. Add this domain to Firebase Authorized Domains.",
        isCredentialError: false,
      };
    case "auth/operation-not-supported-in-this-environment":
      return {
        code,
        message: "Authentication failed. Serve the site over http://localhost or https:// (not file://).",
        isCredentialError: false,
      };
    case "auth/network-request-failed":
      return {
        code,
        message: "Authentication failed. Check your internet connection.",
        isCredentialError: false,
      };
    default:
      return { code, message: "Authentication failed.", isCredentialError: false };
  }
}

export async function registerWithEmail({ name, email, password }) {
  const envIssue = getEnvironmentIssue();
  if (envIssue) {
    return { ok: false, message: envIssue, isCredentialError: false };
  }

  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const rawPassword = String(password || "");

  if (!cleanName) {
    return { ok: false, message: "Please enter your full name.", isCredentialError: false };
  }
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, message: "Invalid email address.", isCredentialError: false };
  }
  if (rawPassword.length < 6) {
    return {
      ok: false,
      message: "Password must be at least 6 characters long.",
      isCredentialError: false,
    };
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, rawPassword);
    await updateProfile(credential.user, { displayName: cleanName });
    await sendEmailVerification(credential.user);
    await signOut(auth);
    return { ok: true, email: cleanEmail, name: cleanName };
  } catch (error) {
    const mapped = mapAuthError(error);
    return { ok: false, ...mapped };
  }
}

export async function loginWithEmail({ email, password, staySignedIn = true }) {
  const envIssue = getEnvironmentIssue();
  if (envIssue) {
    return { ok: false, message: envIssue, isCredentialError: false };
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  const rawPassword = String(password || "");

  if (!isValidEmail(cleanEmail)) {
    return { ok: false, message: "Invalid email address.", isCredentialError: false };
  }
  if (!rawPassword) {
    return { ok: false, message: "INCORRECT EMAIL OR PASSWORD", isCredentialError: true };
  }

  try {
    const persistence = staySignedIn
      ? browserLocalPersistence
      : browserSessionPersistence;
    await setPersistence(auth, persistence);

    const credential = await signInWithEmailAndPassword(auth, cleanEmail, rawPassword);
    await credential.user.reload();

    if (!isUserVerifiedForDashboard(credential.user)) {
      await signOut(auth);
      return {
        ok: false,
        unverified: true,
        isCredentialError: false,
        message:
          "Email not verified. Please click the verification link sent to your inbox before signing in.",
      };
    }

    return { ok: true, user: credential.user };
  } catch (error) {
    const mapped = mapAuthError(error);
    return { ok: false, ...mapped };
  }
}

export async function resendVerification({ email, password }) {
  const envIssue = getEnvironmentIssue();
  if (envIssue) {
    return { ok: false, message: envIssue };
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  const rawPassword = String(password || "");

  if (!isValidEmail(cleanEmail) || !rawPassword) {
    return {
      ok: false,
      message: "Enter your registered email and password above, then click Resend Verification Email.",
    };
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, rawPassword);
    await credential.user.reload();
    if (credential.user.emailVerified) {
      return { ok: true, alreadyVerified: true, user: credential.user };
    }
    await sendEmailVerification(credential.user);
    await signOut(auth);
    return { ok: true, alreadyVerified: false, email: cleanEmail };
  } catch (error) {
    const mapped = mapAuthError(error);
    return { ok: false, message: mapped.message };
  }
}

export async function loginWithGoogle(staySignedIn = true) {
  const envIssue = getEnvironmentIssue();
  if (envIssue) {
    return { ok: false, message: envIssue };
  }

  try {
    const persistence = staySignedIn
      ? browserLocalPersistence
      : browserSessionPersistence;
    await setPersistence(auth, persistence);

    const result = await signInWithPopup(auth, googleProvider);
    return { ok: true, user: result.user };
  } catch (error) {
    const mapped = mapAuthError(error);
    return { ok: false, message: mapped.message };
  }
}

export async function sendPasswordReset(email) {
  const envIssue = getEnvironmentIssue();
  if (envIssue) {
    return { ok: false, message: envIssue };
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, message: "Invalid email address." };
  }

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return { ok: true, email: cleanEmail };
  } catch (error) {
    const mapped = mapAuthError(error);
    return { ok: false, message: mapped.message };
  }
}

export async function logout() {
  if (!auth) return;
  await signOut(auth);
}

export function getCurrentAuthUser() {
  return auth?.currentUser || null;
}

export function subscribeAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function updateAuthDisplayName(name) {
  if (!auth?.currentUser) return;
  const cleanName = String(name || "").trim();
  if (!cleanName) return;
  await updateProfile(auth.currentUser, { displayName: cleanName });
}
