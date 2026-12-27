import {
  getCurrentAuthUser,
  getProviderLabel,
  isUserVerifiedForDashboard,
  loginWithEmail,
  loginWithGoogle,
  logout,
  registerWithEmail,
  resendVerification,
  sendPasswordReset,
  subscribeAuthState,
  updateAuthDisplayName,
} from "./auth-service.js";
import {
  DEFAULT_PROFILE,
  addAcademicEntry,
  addGoal,
  addPersonalActivity,
  addReminder,
  addSubject,
  deleteAcademicEntry,
  deleteGoal,
  deletePersonalActivity,
  deleteReminder,
  deleteSubject,
  deleteTimetableSlot,
  ensureUserProfile,
  mapFirestoreError,
  recordStudyCompletionDelta,
  saveAiGeneratedSlots,
  saveQuizResult,
  subscribeAcademicCalendar,
  subscribeGoals,
  subscribePersonalTimetable,
  subscribeQuizResults,
  subscribeReminders,
  subscribeStudyLogs,
  subscribeSubjects,
  subscribeTimetable,
  subscribeUserProfile,
  syncAutoRemindersForSlots,
  updateAcademicEntry,
  updateGoal,
  updatePersonalActivity,
  updateReminder,
  updateSubject,
  updateTimetableSlot,
  updateUserProfile,
} from "./firestore-service.js";
import { generateTopicQuiz } from "./quiz-engine.js";

const TITLE_WORDS = ["SMART", "STUDY", "TIME", "TABLE", "PLANNER"];
const DAYS_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const PHOTO_STORAGE_PREFIX = "sstp_profile_photo_v1_";

// Clear any leftover temporary demo auth storage keys
try {
  localStorage.removeItem("sstp_demo_users_v1");
  localStorage.removeItem("sstp_demo_active_session_v1");
} catch {
  // Ignore storage access errors
}

// ==================== DOM REFERENCES ====================
// Screens
const splashScreen = document.getElementById("splash-screen");
const authScreen = document.getElementById("auth-screen");
const errorScreen = document.getElementById("error-screen");
const welcomeSuccessScreen = document.getElementById("welcome-success-screen");
const appScreen = document.getElementById("app-screen");

// Splash controls
const brandLogo = document.getElementById("brand-logo");
const jumpingTitle = document.getElementById("jumping-title");
const getStartPhase = document.getElementById("get-start-phase");
const getStartBtn = document.getElementById("get-start-btn");
const replayIntroBtn = document.getElementById("replay-intro-btn");
const backToSplashBtn = document.getElementById("back-to-splash-btn");

// Auth controls
const logoutBanner = document.getElementById("logout-banner");
const authAlert = document.getElementById("auth-alert");
const authAlertText = document.getElementById("auth-alert-text");
const resendVerifyBtn = document.getElementById("resend-verify-btn");
const googleContinueBtn = document.getElementById("google-continue-btn");

const tabSignin = document.getElementById("tab-signin");
const tabRegister = document.getElementById("tab-register");
const registerNameGroup = document.getElementById("register-name-group");
const staySignedGroup = document.getElementById("stay-signed-group");
const manualLoginForm = document.getElementById("manual-login-form");
const loginNameInput = document.getElementById("login-name");
const loginEmailInput = document.getElementById("login-email");
const loginPasswordInput = document.getElementById("login-password");
const staySignedInCheckbox = document.getElementById("stay-signed-in");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");

// Reset password modal
const resetModal = document.getElementById("reset-modal");
const closeResetModalBtn = document.getElementById("close-reset-modal");
const resetAlert = document.getElementById("reset-alert");
const resetPasswordForm = document.getElementById("reset-password-form");
const resetEmailInput = document.getElementById("reset-email-input");
const resetSubmitBtn = document.getElementById("reset-submit-btn");

// Incorrect / Success full-screen controls
const tryAgainBtn = document.getElementById("try-again-btn");
const welcomeStudentName = document.getElementById("welcome-student-name");
const openPlannerBtn = document.getElementById("open-planner-btn");
const welcomeLogoutBtn = document.getElementById("welcome-logout-btn");

// Dashboard shell & navigation
const logoutBtn = document.getElementById("logout-btn");
const logoutModal = document.getElementById("logout-modal");
const cancelLogoutBtn = document.getElementById("cancel-logout-btn");
const confirmLogoutBtn = document.getElementById("confirm-logout-btn");
const logoutUserEmail = document.getElementById("logout-user-email");

const userAvatarInitials = document.getElementById("user-avatar-initials");
const userAvatarImg = document.getElementById("user-avatar-img");
const userDisplayName = document.getElementById("user-display-name");
const userDisplayEmail = document.getElementById("user-display-email");
const sidebarProfileTrigger = document.getElementById("sidebar-profile-trigger");
const authMethodLabel = document.getElementById("auth-method-label");
const firestoreSyncDot = document.getElementById("firestore-sync-dot");
const firestoreAlertBanner = document.getElementById("firestore-alert-banner");
const firestoreAlertText = document.getElementById("firestore-alert-text");

const dashViewHeading = document.getElementById("dash-view-heading");
const dashDateLabel = document.getElementById("dash-date-label");
const dashAddBtn = document.getElementById("dash-add-btn");
const sidebarNavItems = document.querySelectorAll(".sidebar-nav-item");
const dashViews = document.querySelectorAll(".dash-view");

// Top-right profile photo & camera/gallery modal
const topProfileBtn = document.getElementById("top-profile-btn");
const topAvatarInitials = document.getElementById("top-avatar-initials");
const topAvatarImg = document.getElementById("top-avatar-img");
const photoModal = document.getElementById("photo-modal");
const closePhotoModalBtn = document.getElementById("close-photo-modal");
const modalAvatarInitials = document.getElementById("modal-avatar-initials");
const modalAvatarImg = document.getElementById("modal-avatar-img");
const cameraStage = document.getElementById("camera-stage");
const cameraVideo = document.getElementById("camera-video");
const capturePhotoBtn = document.getElementById("capture-photo-btn");
const cancelCameraBtn = document.getElementById("cancel-camera-btn");
const photoSourceActions = document.getElementById("photo-source-actions");
const useCameraBtn = document.getElementById("use-camera-btn");
const chooseGalleryBtn = document.getElementById("choose-gallery-btn");
const removePhotoBtn = document.getElementById("remove-photo-btn");
const cameraFileInput = document.getElementById("camera-file-input");
const galleryFileInput = document.getElementById("gallery-file-input");

// Overview Dashboard elements
const heroStudentName = document.getElementById("hero-student-name");
const heroStatusText = document.getElementById("hero-status-text");
const detailProvider = document.getElementById("detail-provider");
const detailLoginTime = document.getElementById("detail-login-time");
const heroDailyTarget = document.getElementById("hero-daily-target");

const statStudyHours = document.getElementById("stat-study-hours");
const statOverallProgress = document.getElementById("stat-overall-progress");
const statDailyTarget = document.getElementById("stat-daily-target");
const statStudyStreak = document.getElementById("stat-study-streak");

const dashTodaySub = document.getElementById("dash-today-sub");
const dashTodayPill = document.getElementById("dash-today-pill");
const dashTodayTotal = document.getElementById("dash-today-total");
const dashTodayCompleted = document.getElementById("dash-today-completed");
const dashTodayPending = document.getElementById("dash-today-pending");
const dashMissedTasks = document.getElementById("dash-missed-tasks");
const todaysTimetableEmpty = document.getElementById("todays-timetable-empty");
const todaysTimetableList = document.getElementById("todays-timetable-list");

const dashProgressPill = document.getElementById("dash-progress-pill");
const dashRingCircle = document.getElementById("dash-ring-circle");
const dashRingLabel = document.getElementById("dash-ring-label");
const dashProgressTitle = document.getElementById("dash-progress-title");
const dashProgressDesc = document.getElementById("dash-progress-desc");
const dashProgressBar = document.getElementById("dash-progress-bar");
const dashDailyGoalPct = document.getElementById("dash-daily-goal-pct");
const dashDailyGoalBar = document.getElementById("dash-daily-goal-bar");
const dashQuizAvg = document.getElementById("dash-quiz-avg");
const dashQuizCount = document.getElementById("dash-quiz-count");
const dashSubjectProgressList = document.getElementById("dash-subject-progress-list");
const dashUpcomingExams = document.getElementById("dash-upcoming-exams");
const dashWeakTopics = document.getElementById("dash-weak-topics");

// Academic Calendar elements
const academicForm = document.getElementById("academic-form");
const academicFormTitle = document.getElementById("academic-form-title");
const academicEditId = document.getElementById("academic-edit-id");
const academicTitleInput = document.getElementById("academic-title-input");
const academicTypeSelect = document.getElementById("academic-type-select");
const academicScheduleMode = document.getElementById("academic-schedule-mode");
const academicDayGroup = document.getElementById("academic-day-group");
const academicDaySelect = document.getElementById("academic-day-select");
const academicDateGroup = document.getElementById("academic-date-group");
const academicDateInput = document.getElementById("academic-date-input");
const academicAlldayCheckbox = document.getElementById("academic-allday-checkbox");
const academicTimeRow = document.getElementById("academic-time-row");
const academicStartTime = document.getElementById("academic-start-time");
const academicEndTime = document.getElementById("academic-end-time");
const academicLocationInput = document.getElementById("academic-location-input");
const academicNotesInput = document.getElementById("academic-notes-input");
const academicSubmitBtn = document.getElementById("academic-submit-btn");
const academicCancelEditBtn = document.getElementById("academic-cancel-edit-btn");
const academicFilterType = document.getElementById("academic-filter-type");
const academicCountPill = document.getElementById("academic-count-pill");
const academicListEl = document.getElementById("academic-list");

// Personal Timetable elements
const personalForm = document.getElementById("personal-form");
const personalFormTitle = document.getElementById("personal-form-title");
const personalEditId = document.getElementById("personal-edit-id");
const personalTitleInput = document.getElementById("personal-title-input");
const personalCategorySelect = document.getElementById("personal-category-select");
const personalDateInput = document.getElementById("personal-date-input");
const personalStartTime = document.getElementById("personal-start-time");
const personalEndTime = document.getElementById("personal-end-time");
const personalPrioritySelect = document.getElementById("personal-priority-select");
const personalReminderSelect = document.getElementById("personal-reminder-select");
const personalDescInput = document.getElementById("personal-desc-input");
const personalSubmitBtn = document.getElementById("personal-submit-btn");
const personalCancelEditBtn = document.getElementById("personal-cancel-edit-btn");
const personalViewBtns = document.querySelectorAll(".view-pill-btn");
const personalRefDate = document.getElementById("personal-ref-date");
const personalCountPill = document.getElementById("personal-count-pill");
const personalScheduleContainer = document.getElementById("personal-schedule-container");

// AI Study Timetable Generator elements
const aiConstraintAcademic = document.getElementById("ai-constraint-academic");
const aiConstraintPersonal = document.getElementById("ai-constraint-personal");
const aiConstraintSubjects = document.getElementById("ai-constraint-subjects");
const aiTypeDailyBtn = document.getElementById("ai-type-daily");
const aiTypeWeeklyBtn = document.getElementById("ai-type-weekly");
const aiScheduleTypeHint = document.getElementById("ai-schedule-type-hint");
const aiSubjectCountSelect = document.getElementById("ai-subject-count");
const aiLoadSavedSubjectsBtn = document.getElementById("ai-load-saved-subjects-btn");
const aiDynamicSubjectsList = document.getElementById("ai-dynamic-subjects-list");
const aiDailyDateGroup = document.getElementById("ai-daily-date-group");
const aiDailyDateInput = document.getElementById("ai-daily-date");
const aiWeekStartGroup = document.getElementById("ai-week-start-group");
const aiWeekStartInput = document.getElementById("ai-week-start");
const aiAvailableStart = document.getElementById("ai-available-start");
const aiAvailableEnd = document.getElementById("ai-available-end");
const aiHighMins = document.getElementById("ai-high-mins");
const aiMediumMins = document.getElementById("ai-medium-mins");
const aiLowMins = document.getElementById("ai-low-mins");
const aiBreakMins = document.getElementById("ai-break-mins");
const aiIncludeMealsSelect = document.getElementById("ai-include-meals");
const generateAiPlanBtn = document.getElementById("generate-ai-plan-btn");
const aiFitWarning = document.getElementById("ai-fit-warning");
const aiPreviewContainer = document.getElementById("ai-preview-container");
const aiPreviewSummary = document.getElementById("ai-preview-summary");
const aiPreviewStats = document.getElementById("ai-preview-stats");
const aiPreviewList = document.getElementById("ai-preview-list");
const discardAiPlanBtn = document.getElementById("discard-ai-plan-btn");
const saveAiPlanBtn = document.getElementById("save-ai-plan-btn");
const timetableDayFilter = document.getElementById("timetable-day-filter");
const aiSavedCountPill = document.getElementById("ai-saved-count-pill");
const weeklyTimetableGrid = document.getElementById("weekly-timetable-grid");

// Subject Management elements
const subjectForm = document.getElementById("subject-form");
const subjectFormTitle = document.getElementById("subject-form-title");
const subjectEditId = document.getElementById("subject-edit-id");
const subjectNameInput = document.getElementById("subject-name-input");
const subjectCodeInput = document.getElementById("subject-code-input");
const subjectPrioritySelect = document.getElementById("subject-priority-select");
const subjectHoursInput = document.getElementById("subject-hours-input");
const subjectExamInput = document.getElementById("subject-exam-input");
const subjectColorInput = document.getElementById("subject-color-input");
const subjectNotesInput = document.getElementById("subject-notes-input");
const subjectSubmitBtn = document.getElementById("subject-submit-btn");
const subjectCancelEditBtn = document.getElementById("subject-cancel-edit-btn");
const subjectsCountPill = document.getElementById("subjects-count-pill");
const subjectsListEl = document.getElementById("subjects-list");

// Study Goals elements
const goalsDailyPct = document.getElementById("goals-daily-pct");
const goalsDailyBar = document.getElementById("goals-daily-bar");
const goalsWeeklyPct = document.getElementById("goals-weekly-pct");
const goalsWeeklyBar = document.getElementById("goals-weekly-bar");
const goalForm = document.getElementById("goal-form");
const goalTitleInput = document.getElementById("goal-title-input");
const goalTypeSelect = document.getElementById("goal-type-select");
const goalSubjectSelect = document.getElementById("goal-subject-select");
const goalTargetHours = document.getElementById("goal-target-hours");
const goalDeadlineInput = document.getElementById("goal-deadline-input");
const goalsCountPill = document.getElementById("goals-count-pill");
const goalsListEl = document.getElementById("goals-list");

// Automatic Task Reminders elements
const swStatusNote = document.getElementById("sw-status-note");
const reminderForm = document.getElementById("reminder-form");
const reminderTitleInput = document.getElementById("reminder-title-input");
const reminderDaySelect = document.getElementById("reminder-day-select");
const reminderTimeInput = document.getElementById("reminder-time-input");
const reminderNotesInput = document.getElementById("reminder-notes-input");
const enableBrowserNotifBtn = document.getElementById("enable-browser-notif-btn");
const overdueCountPill = document.getElementById("overdue-count-pill");
const pendingOverdueList = document.getElementById("pending-overdue-list");
const remindersCountPill = document.getElementById("reminders-count-pill");
const remindersListEl = document.getElementById("reminders-list");

const reminderLiveBanner = document.getElementById("reminder-live-banner");
const reminderLiveTitle = document.getElementById("reminder-live-title");
const reminderLiveDesc = document.getElementById("reminder-live-desc");
const reminderSnoozeBtn = document.getElementById("reminder-snooze-btn");
const reminderDismissBtn = document.getElementById("reminder-dismiss-btn");

// Study Progress Analytics elements
const analyticsCompletedSessions = document.getElementById("analytics-completed-sessions");
const analyticsGoalsDone = document.getElementById("analytics-goals-done");
const analyticsPlannedHours = document.getElementById("analytics-planned-hours");
const analyticsQuizAvg = document.getElementById("analytics-quiz-avg");
const analyticsWeeklyChart = document.getElementById("analytics-weekly-chart");
const analyticsSubjectBars = document.getElementById("analytics-subject-bars");
const quizHistoryPill = document.getElementById("quiz-history-pill");
const quizHistoryList = document.getElementById("quiz-history-list");
const weakTopicsList = document.getElementById("weak-topics-list");

// Student Profile elements
const profileForm = document.getElementById("profile-form");
const profileNameInput = document.getElementById("profile-name-input");
const profileEmailInput = document.getElementById("profile-email-input");
const profileInstitutionInput = document.getElementById("profile-institution-input");
const profileCourseInput = document.getElementById("profile-course-input");
const profileSemesterInput = document.getElementById("profile-semester-input");
const profileDailyTargetInput = document.getElementById("profile-daily-target");
const profileStartTimeInput = document.getElementById("profile-start-time");
const profileEndTimeInput = document.getElementById("profile-end-time");
const profileBreakMinsInput = document.getElementById("profile-break-mins");
const profileGeminiKey = document.getElementById("profile-gemini-key");
const profileSaveBtn = document.getElementById("profile-save-btn");
const profileCardInitials = document.getElementById("profile-card-initials");
const profileCardImg = document.getElementById("profile-card-img");
const profileChangePhotoBtn = document.getElementById("profile-change-photo-btn");
const profileProviderBadge = document.getElementById("profile-provider-badge");

// Quiz Modal elements
const quizModal = document.getElementById("quiz-modal");
const closeQuizModalBtn = document.getElementById("close-quiz-modal");
const quizSourceBadge = document.getElementById("quiz-source-badge");
const quizModalTitle = document.getElementById("quiz-modal-title");
const quizTopicSub = document.getElementById("quiz-topic-sub");
const quizActiveView = document.getElementById("quiz-active-view");
const quizProgressLabel = document.getElementById("quiz-progress-label");
const quizRunningScore = document.getElementById("quiz-running-score");
const quizProgressBar = document.getElementById("quiz-progress-bar");
const quizQuestionText = document.getElementById("quiz-question-text");
const quizOptionsWrap = document.getElementById("quiz-options-wrap");
const quizFeedbackBox = document.getElementById("quiz-feedback-box");
const quizNextBtn = document.getElementById("quiz-next-btn");
const quizResultsView = document.getElementById("quiz-results-view");
const quizFinalPct = document.getElementById("quiz-final-pct");
const quizFinalRatio = document.getElementById("quiz-final-ratio");
const quizResultHeading = document.getElementById("quiz-result-heading");
const quizResultMessage = document.getElementById("quiz-result-message");
const quizRetakeBtn = document.getElementById("quiz-retake-btn");
const quizDoneBtn = document.getElementById("quiz-done-btn");

const toastEl = document.getElementById("toast");

// ==================== APPLICATION STATE ====================
let authMode = "signin"; // "signin" | "register"
let currentUser = null;
let authResolved = false;
let suppressAuthObserver = false;
let ctaRevealTimeout = null;
let toastTimeout = null;
let activeCameraStream = null;
let swRegistration = null;

let subscribedUid = null;
let firestoreUnsubs = [];
let reminderTimerId = null;

let userProfile = { ...DEFAULT_PROFILE };
let academicEntries = [];
let personalActivities = [];
let subjects = [];
let timetableSlots = [];
let goals = [];
let reminders = [];
let studyLogs = [];
let quizResults = [];
let pendingAiSlots = [];
let selectedScheduleType = ""; // "" | "daily" | "weekly"
let aiScheduleMeta = { scheduleType: "", breakMins: 5, targetDate: "", weekStart: "" };
const SUBJECT_PALETTE = [
  "#6D5DFB",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#0EA5E9",
  "#8B5CF6",
  "#14B8A6",
  "#F97316",
  "#6366F1",
];
let aiSubjectsTouched = false;
let aiDraftSubjects = Array.from({ length: 9 }, (_, idx) => ({
  name: "",
  priority: "Medium",
  subjectId: "",
  color: SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length],
  topicGoal: "Core Concepts & Practice",
}));
let personalViewMode = "daily"; // "daily" | "weekly" | "calendar"

let activeQuizSession = null;

const triggeredReminderKeys = new Set();
let snoozedReminders = [];
let activeBannerReminder = null;

// ==================== SHARED UTILITIES ====================
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 3000);
}

function switchScreen(target) {
  [
    splashScreen,
    authScreen,
    errorScreen,
    welcomeSuccessScreen,
    appScreen,
  ].forEach((screen) => {
    screen.classList.remove("screen-active");
  });
  target.classList.add("screen-active");
}

function switchDashboardView(viewName) {
  const titles = {
    dashboard: "Student Dashboard",
    academic: "Academic Calendar",
    personal: "Personal Timetable",
    "ai-timetable": "AI Weekly Study Timetable",
    subjects: "Subject Management",
    goals: "Study Goals",
    reminders: "Automatic Task Reminders",
    progress: "Study Progress Analytics",
    profile: "Student Profile",
  };

  sidebarNavItems.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  dashViews.forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `view-${viewName}`);
  });

  dashViewHeading.textContent = titles[viewName] || "Student Dashboard";
}

function showAuthAlert(message, type = "error", showResend = false) {
  authAlertText.textContent = message;
  authAlert.classList.remove("hidden", "alert-error", "alert-success");
  authAlert.classList.add(type === "success" ? "alert-success" : "alert-error");
  resendVerifyBtn.classList.toggle("hidden", !showResend);
}

function clearAuthAlert() {
  authAlert.classList.add("hidden");
  authAlertText.textContent = "";
  resendVerifyBtn.classList.add("hidden");
}

function showResetAlert(message, type = "error") {
  resetAlert.textContent = message;
  resetAlert.classList.remove("hidden", "alert-error", "alert-success");
  resetAlert.classList.add(type === "success" ? "alert-success" : "alert-error");
}

function clearResetAlert() {
  resetAlert.classList.add("hidden");
  resetAlert.textContent = "";
}

function setAuthBusy(isBusy, labelOverride = null) {
  googleContinueBtn.disabled = isBusy;
  authSubmitBtn.disabled = isBusy;
  if (labelOverride) {
    authSubmitBtn.querySelector("span").textContent = labelOverride;
  } else {
    authSubmitBtn.querySelector("span").textContent =
      authMode === "register" ? "Create Account & Verify" : "Sign In Securely";
  }
}

function setAuthMode(mode) {
  authMode = mode;
  clearAuthAlert();
  const isRegister = mode === "register";

  tabSignin.classList.toggle("active", !isRegister);
  tabSignin.setAttribute("aria-selected", String(!isRegister));
  tabRegister.classList.toggle("active", isRegister);
  tabRegister.setAttribute("aria-selected", String(isRegister));

  registerNameGroup.classList.toggle("hidden", !isRegister);
  loginNameInput.required = isRegister;
  staySignedGroup.classList.toggle("hidden", isRegister);
  forgotPasswordBtn.classList.toggle("hidden", isRegister);
  loginPasswordInput.setAttribute(
    "autocomplete",
    isRegister ? "new-password" : "current-password"
  );
  loginPasswordInput.placeholder = isRegister
    ? "Minimum 6 characters"
    : "Enter your password";
  authSubmitBtn.querySelector("span").textContent = isRegister
    ? "Create Account & Verify"
    : "Sign In Securely";
}

function getTodayDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayWeekdayName() {
  return new Date().toLocaleDateString("en-US", { weekday: "long" });
}

function getWeekdayFromDateKey(dateKey) {
  if (!dateKey) return getTodayWeekdayName();
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", { weekday: "long" });
}

function getMondayOfDate(dateKey) {
  const [y, m, d] = (dateKey || getTodayDateKey()).split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayNum = dt.getDay(); // 0=Sun..6=Sat
  const diffToMon = dayNum === 0 ? -6 : 1 - dayNum;
  dt.setDate(dt.getDate() + diffToMon);
  return getTodayDateKey(dt);
}

function addDaysToDateKey(dateKey, offsetDays) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + offsetDays);
  return getTodayDateKey(dt);
}

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function formatTime12h(time24) {
  const [hStr, mStr] = String(time24 || "09:00").split(":");
  let h = parseInt(hStr, 10);
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${mStr} ${suffix}`;
}

function formatHoursLabel(num) {
  const rounded = Number(Number(num || 0).toFixed(1));
  return `${rounded} ${rounded === 1 ? "Hour" : "Hours"}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showFirestoreDiagnostic(error) {
  const msg = mapFirestoreError(error);
  firestoreAlertText.textContent = msg;
  firestoreAlertBanner.classList.remove("hidden");
  firestoreSyncDot.classList.add("dot-error");
}

function clearFirestoreDiagnostic() {
  firestoreAlertBanner.classList.add("hidden");
  firestoreAlertText.textContent = "";
  firestoreSyncDot.classList.remove("dot-error", "dot-offline");
}

// ==================== INTRO LOGO & JUMPING LETTERS ====================
function playOpeningAnimation() {
  clearTimeout(ctaRevealTimeout);
  getStartPhase.classList.remove("visible");

  brandLogo.classList.remove("animate-open");
  void brandLogo.offsetWidth;
  brandLogo.classList.add("animate-open");

  jumpingTitle.innerHTML = "";
  let globalLetterIndex = 0;

  TITLE_WORDS.forEach((word, wordIdx) => {
    const wordSpan = document.createElement("span");
    wordSpan.className =
      wordIdx === 0 || wordIdx === 4 ? "jump-word word-accent" : "jump-word";

    Array.from(word).forEach((char) => {
      const letterSpan = document.createElement("span");
      letterSpan.className = "jump-letter drop-in";
      letterSpan.textContent = char;

      const delayMs = 240 + globalLetterIndex * 55;
      letterSpan.style.setProperty("--delay", `${delayMs}ms`);

      letterSpan.addEventListener(
        "animationend",
        () => {
          letterSpan.classList.remove("drop-in");
          letterSpan.style.opacity = "1";
          letterSpan.style.transform = "translateY(0)";
          letterSpan.classList.add("idle-hop");
        },
        { once: true }
      );

      wordSpan.appendChild(letterSpan);
      globalLetterIndex += 1;
    });

    jumpingTitle.appendChild(wordSpan);
  });

  const totalDelay = 240 + globalLetterIndex * 55 + 420;
  ctaRevealTimeout = setTimeout(() => {
    getStartPhase.classList.add("visible");
  }, totalDelay);
}

// ==================== PROFILE & PHOTO HELPERS ====================
function getDisplayName(user) {
  return (
    userProfile?.displayName ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "Student"
  );
}

function computeInitials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatLoginTime(dateString) {
  if (!dateString) return "Active now";
  try {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Active now";
  }
}

function formatTodayDate() {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Welcome to your Smart Student Timetable Planner";
  }
}

function getPhotoStorageKey(uid) {
  return `${PHOTO_STORAGE_PREFIX}${uid}`;
}

function loadProfilePhoto(user) {
  if (!user) return null;
  if (userProfile?.photoDataUrl === "__NONE__") return null;
  if (userProfile?.photoDataUrl) return userProfile.photoDataUrl;
  try {
    const custom = localStorage.getItem(getPhotoStorageKey(user.uid));
    if (custom === "__NONE__") return null;
    if (custom) return custom;
  } catch {
    // Ignore storage read errors
  }
  return user.photoURL || null;
}

function renderProfileAvatars(name, photoUrl) {
  const initials = computeInitials(name);
  const hasPhoto = Boolean(photoUrl);

  [
    { img: topAvatarImg, text: topAvatarInitials },
    { img: userAvatarImg, text: userAvatarInitials },
    { img: modalAvatarImg, text: modalAvatarInitials },
    { img: profileCardImg, text: profileCardInitials },
  ].forEach(({ img, text }) => {
    text.textContent = initials;
    if (hasPhoto) {
      img.src = photoUrl;
      img.classList.remove("hidden");
      text.classList.add("hidden");
    } else {
      img.removeAttribute("src");
      img.classList.add("hidden");
      text.classList.remove("hidden");
    }
  });

  removePhotoBtn.classList.toggle("hidden", !hasPhoto);
}

async function saveProfilePhoto(dataUrl) {
  if (!currentUser) return;
  const storedValue = dataUrl || "__NONE__";
  try {
    localStorage.setItem(getPhotoStorageKey(currentUser.uid), storedValue);
  } catch {
    // Ignore local cache overflow
  }
  userProfile.photoDataUrl = storedValue;
  renderProfileAvatars(getDisplayName(currentUser), dataUrl);

  try {
    await updateUserProfile(currentUser.uid, { photoDataUrl: storedValue });
  } catch (error) {
    showFirestoreDiagnostic(error);
  }
}

function stopCameraStream() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach((track) => track.stop());
    activeCameraStream = null;
  }
  cameraVideo.srcObject = null;
  cameraStage.classList.add("hidden");
  photoSourceActions.classList.remove("hidden");
}

function resizeSourceToAvatarDataUrl(sourceWidth, sourceHeight, drawFn) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const minDim = Math.min(sourceWidth, sourceHeight);
  const sx = (sourceWidth - minDim) / 2;
  const sy = (sourceHeight - minDim) / 2;
  drawFn(ctx, sx, sy, minDim, size);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function handleSelectedImageFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Please select a valid image file.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = async () => {
      const dataUrl = resizeSourceToAvatarDataUrl(
        img.width,
        img.height,
        (ctx, sx, sy, minDim, size) => {
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        }
      );
      await saveProfilePhoto(dataUrl);
      photoModal.classList.add("hidden");
      showToast("Profile photo updated!");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// ==================== ANALYTICS & ZERO-DATA DASHBOARD RENDERER ====================
function computeStreakDays() {
  const activeDates = new Set(
    studyLogs
      .filter((log) => Number(log.hoursCompleted) > 0 || Number(log.sessionsCompleted) > 0)
      .map((log) => log.date)
  );
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  if (!activeDates.has(getTodayDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDates.has(getTodayDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getTodayAcademicEntries(dateKey, weekdayName) {
  return academicEntries.filter((entry) =>
    entry.scheduleMode === "date" ? entry.date === dateKey : entry.day === weekdayName
  );
}

function getOverdueTasks(now = new Date()) {
  const todayKey = getTodayDateKey(now);
  const todayName = getTodayWeekdayName();
  const nowHHMM = minutesToTime(now.getHours() * 60 + now.getMinutes());
  const overdue = [];

  timetableSlots.forEach((slot) => {
    const isToday = slot.date ? slot.date === todayKey : slot.day === todayName;
    if (!slot.completed && isToday && slot.endTime < nowHHMM) {
      overdue.push({
        kind: "ai",
        id: slot.id,
        title: `${slot.subjectName}: ${slot.topicGoal || "Study Session"}`,
        timeLabel: `${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)}`,
        raw: slot,
      });
    }
  });

  personalActivities.forEach((act) => {
    if (!act.completed && act.date === todayKey && act.endTime < nowHHMM) {
      overdue.push({
        kind: "personal",
        id: act.id,
        title: `${act.title} (${act.category})`,
        timeLabel: `${formatTime12h(act.startTime)} – ${formatTime12h(act.endTime)}`,
        raw: act,
      });
    }
  });

  goals.forEach((g) => {
    if (!g.completed && g.deadline && g.deadline < todayKey) {
      overdue.push({
        kind: "goal",
        id: g.id,
        title: `Goal: ${g.title}`,
        timeLabel: `Due ${g.deadline}`,
        raw: g,
      });
    }
  });

  return overdue;
}

function computeGoalMetrics() {
  const dailyGoals = goals.filter((g) => g.type === "Daily");
  const weeklyAndTopicGoals = goals.filter((g) => g.type !== "Daily");

  const dailyPct =
    dailyGoals.length > 0
      ? Math.round((dailyGoals.filter((g) => g.completed).length / dailyGoals.length) * 100)
      : (() => {
          const todayLog = studyLogs.find((l) => l.date === getTodayDateKey());
          const doneHrs = Math.max(0, Number(todayLog?.hoursCompleted || 0));
          const targetHrs = Math.max(0.5, Number(userProfile.dailyTargetHours || 4));
          return doneHrs === 0 ? 0 : Math.min(100, Math.round((doneHrs / targetHrs) * 100));
        })();

  const weeklyPct =
    weeklyAndTopicGoals.length === 0
      ? 0
      : Math.round(
          (weeklyAndTopicGoals.filter((g) => g.completed).length / weeklyAndTopicGoals.length) * 100
        );

  return { dailyPct, weeklyPct };
}

function computeWeakTopics() {
  const topicBuckets = {};
  quizResults.forEach((r) => {
    const key = `${r.subjectName}::${r.topicName}`;
    if (!topicBuckets[key]) {
      topicBuckets[key] = {
        subjectId: r.subjectId || "",
        subjectName: r.subjectName,
        topicName: r.topicName,
        totalPct: 0,
        attempts: 0,
      };
    }
    topicBuckets[key].totalPct += Number(r.percentage || 0);
    topicBuckets[key].attempts += 1;
  });

  return Object.values(topicBuckets)
    .map((b) => ({
      ...b,
      avgPct: Math.round(b.totalPct / Math.max(1, b.attempts)),
    }))
    .filter((b) => b.avgPct < 70)
    .sort((a, b) => a.avgPct - b.avgPct);
}

function renderDashboardOverview() {
  const completedSlots = timetableSlots.filter((s) => s.completed);
  const completedSelfStudyPersonal = personalActivities.filter(
    (p) => p.completed && p.category === "Self-Study"
  );

  const slotHours = completedSlots.reduce((sum, s) => sum + Number(s.durationHours || 0), 0);
  const selfStudyHours = completedSelfStudyPersonal.reduce(
    (sum, p) => sum + Number(p.durationHours || 0),
    0
  );
  const goalLoggedHours = goals.reduce((sum, g) => sum + Number(g.loggedHours || 0), 0);
  const totalStudyHours = slotHours + selfStudyHours + goalLoggedHours;

  const trackablePersonal = personalActivities.filter((p) => p.category === "Self-Study");
  const totalTrackable = timetableSlots.length + trackablePersonal.length + goals.length;
  const completedTrackable =
    completedSlots.length +
    completedSelfStudyPersonal.length +
    goals.filter((g) => g.completed).length;
  const overallPct =
    totalTrackable === 0 ? 0 : Math.round((completedTrackable / totalTrackable) * 100);

  const todayKey = getTodayDateKey();
  const todayLog = studyLogs.find((l) => l.date === todayKey);
  const dailyCompletedHours = Math.max(0, Number(todayLog?.hoursCompleted || 0));
  const streakDays = computeStreakDays();

  statStudyHours.textContent = formatHoursLabel(totalStudyHours);
  statOverallProgress.textContent = `${overallPct}%`;
  statDailyTarget.textContent = formatHoursLabel(dailyCompletedHours);
  statStudyStreak.textContent = `${streakDays} ${streakDays === 1 ? "Day" : "Days"}`;

  // Progress ring & bar + Daily Goal + Quiz Avg
  const circumference = 301.6;
  const offset = circumference - (circumference * overallPct) / 100;
  dashRingCircle.style.strokeDashoffset = String(offset);
  dashRingLabel.textContent = `${overallPct}%`;
  dashProgressPill.textContent = `${overallPct}%`;
  dashProgressTitle.textContent = `${overallPct}% Study Progress`;
  dashProgressBar.style.width = `${overallPct}%`;
  dashProgressDesc.textContent =
    totalTrackable === 0
      ? "No completed topics or study activity recorded yet."
      : `${completedTrackable} of ${totalTrackable} study sessions & goals completed.`;

  const { dailyPct } = computeGoalMetrics();
  dashDailyGoalPct.textContent = `${dailyPct}%`;
  dashDailyGoalBar.style.width = `${dailyPct}%`;

  const avgQuizPct =
    quizResults.length === 0
      ? 0
      : Math.round(
          quizResults.reduce((sum, q) => sum + Number(q.percentage || 0), 0) / quizResults.length
        );
  dashQuizAvg.textContent = `${avgQuizPct}%`;
  dashQuizCount.textContent = String(quizResults.length);

  const totalItems =
    academicEntries.length +
    personalActivities.length +
    subjects.length +
    timetableSlots.length +
    goals.length;

  heroStatusText.textContent =
    totalItems === 0
      ? "All your counters start fresh at zero. Begin adding your subjects and daily schedule whenever you are ready."
      : `${academicEntries.length} academic entries, ${personalActivities.length} personal items, ${subjects.length} subjects & ${timetableSlots.length} AI study sessions synced.`;

  // Today's Timetable card (interconnected: Academic + Personal + AI Study)
  const todayName = getTodayWeekdayName();
  const todayAcademic = getTodayAcademicEntries(todayKey, todayName).map((a) => ({
    kind: "academic",
    title: a.title,
    topic: a.notes || a.type,
    startTime: a.allDay ? "00:00" : a.startTime,
    endTime: a.allDay ? "23:59" : a.endTime,
    allDay: Boolean(a.allDay),
    priority: "Academic",
    subtitle: `${a.type}${a.location ? ` • ${a.location}` : ""}`,
    color: a.type === "Holiday" ? "#F59E0B" : "#1E2749",
    badge: a.type === "Holiday" ? "Holiday" : "Academic",
    raw: a,
  }));

  const todayPersonal = personalActivities
    .filter((p) => p.date === todayKey)
    .map((p) => ({
      kind: "personal",
      title: p.title,
      topic: p.description || p.category,
      startTime: p.startTime,
      endTime: p.endTime,
      priority: p.priority || "Medium",
      subtitle: `${p.category} • ${p.durationHours}h`,
      color: "#10B981",
      badge: "Personal",
      completed: Boolean(p.completed),
      raw: p,
    }));

  const todayAiSlots = timetableSlots
    .filter((s) => (s.date ? s.date === todayKey : s.day === todayName))
    .map((s) => ({
      kind: "ai",
      title: s.subjectName,
      topic: s.topicGoal || "Scheduled Focus",
      startTime: s.startTime,
      endTime: s.endTime,
      priority: s.priority || "Medium",
      subtitle: `${s.durationHours}h`,
      color: s.color || "#6D5DFB",
      badge: "AI Study",
      completed: Boolean(s.completed),
      raw: s,
    }));

  const combinedToday = [...todayAcademic, ...todayPersonal, ...todayAiSlots].sort((a, b) =>
    String(a.startTime || "00:00").localeCompare(String(b.startTime || "00:00"))
  );

  // Today's study session counters + Missed Tasks
  const studyTrackableToday = [...todayAiSlots, ...todayPersonal];
  const completedCountToday = studyTrackableToday.filter((i) => i.completed).length;
  const pendingCountToday = studyTrackableToday.length - completedCountToday;
  const overdueNow = getOverdueTasks();

  dashTodayTotal.textContent = String(todayAiSlots.length);
  dashTodayCompleted.textContent = String(completedCountToday);
  dashTodayPending.textContent = String(pendingCountToday);
  dashMissedTasks.textContent = String(overdueNow.length);

  dashTodaySub.textContent = `Combined schedule for ${todayName} (${todayKey})`;
  dashTodayPill.textContent = `${combinedToday.length} ${combinedToday.length === 1 ? "Item" : "Items"}`;

  if (combinedToday.length === 0) {
    todaysTimetableEmpty.classList.remove("hidden");
    todaysTimetableList.classList.add("hidden");
    todaysTimetableList.innerHTML = "";
  } else {
    todaysTimetableEmpty.classList.add("hidden");
    todaysTimetableList.classList.remove("hidden");
    todaysTimetableList.innerHTML = "";

    combinedToday.forEach((item) => {
      const row = document.createElement("div");
      row.className = `today-slot-item ${item.completed ? "done" : ""}`;
      row.style.borderLeftColor = item.color;

      const leftWrap = document.createElement("div");
      leftWrap.className = "today-slot-left";

      if (item.kind === "ai" || item.kind === "personal") {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(item.completed);
        cb.addEventListener("change", () => {
          if (item.kind === "ai") {
            toggleSlotCompletion(item.raw, cb.checked);
          } else {
            togglePersonalCompletion(item.raw, cb.checked);
          }
        });
        leftWrap.appendChild(cb);
      }

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = item.title;
      const meta = document.createElement("span");
      const timeLabel = item.allDay
        ? "All Day"
        : `${formatTime12h(item.startTime)} – ${formatTime12h(item.endTime)}`;
      meta.textContent = `Topic: ${item.topic} • ${timeLabel} • Priority: ${item.priority}`;

      info.appendChild(title);
      info.appendChild(meta);

      if (item.kind === "ai" || item.kind === "personal") {
        const actionStrip = document.createElement("div");
        actionStrip.className = "session-action-strip";

        if (item.completed) {
          const doneTag = document.createElement("span");
          doneTag.className = "completed-badge-ok";
          doneTag.textContent = "✓ Completed";
          actionStrip.appendChild(doneTag);

          if (item.kind === "ai" || item.raw.category === "Self-Study") {
            const quizBtn = document.createElement("button");
            quizBtn.type = "button";
            quizBtn.className = "take-quiz-btn";
            quizBtn.textContent = "Take Quiz";
            quizBtn.addEventListener("click", () => {
              openTopicQuiz({
                subjectId: item.raw.subjectId || "",
                subjectName: item.title,
                topicName: item.topic,
              });
            });
            actionStrip.appendChild(quizBtn);
          }
        } else {
          const markBtn = document.createElement("button");
          markBtn.type = "button";
          markBtn.className = "mark-complete-btn";
          markBtn.textContent = "Mark as Completed";
          markBtn.addEventListener("click", () => {
            if (item.kind === "ai") {
              toggleSlotCompletion(item.raw, true);
            } else {
              togglePersonalCompletion(item.raw, true);
            }
          });
          actionStrip.appendChild(markBtn);
        }

        info.appendChild(actionStrip);
      }

      leftWrap.appendChild(info);

      const badge = document.createElement("span");
      badge.className = "slot-source-badge";
      badge.textContent = item.badge;

      row.appendChild(leftWrap);
      row.appendChild(badge);
      todaysTimetableList.appendChild(row);
    });
  }

  // Dashboard Integration Row: Subject-Wise Progress, Upcoming Exams, Weak Topics
  dashSubjectProgressList.innerHTML = "";
  if (subjects.length === 0) {
    dashSubjectProgressList.innerHTML = `<div class="empty-day">No subjects added yet.</div>`;
  } else {
    subjects.slice(0, 5).forEach((sub) => {
      const doneHrs = timetableSlots
        .filter((s) => s.completed && (s.subjectId === sub.id || s.subjectName === sub.name))
        .reduce((sum, s) => sum + Number(s.durationHours || 0), 0);
      const target = Math.max(1, Number(sub.weeklyTargetHours || 1));
      const pct = Math.min(100, Math.round((doneHrs / target) * 100));

      const barRow = document.createElement("div");
      barRow.className = "subject-bar-row";
      barRow.innerHTML = `
        <div class="subject-bar-top">
          <span>${escapeHtml(sub.name)}</span>
          <span>${Number(doneHrs.toFixed(1))}h / ${target}h (${pct}%)</span>
        </div>
        <div class="zero-bar-track">
          <div class="zero-bar-fill" style="width: ${pct}%; background: ${escapeHtml(sub.color || "#6D5DFB")};"></div>
        </div>
      `;
      dashSubjectProgressList.appendChild(barRow);
    });
  }

  dashUpcomingExams.innerHTML = "";
  const upcomingExams = subjects
    .filter((s) => Boolean(s.examDate))
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  if (upcomingExams.length === 0) {
    dashUpcomingExams.innerHTML = `<div class="empty-day">No exam dates added yet.</div>`;
  } else {
    upcomingExams.slice(0, 4).forEach((sub) => {
      const diffDays = Math.ceil(
        (new Date(sub.examDate).getTime() - new Date(todayKey).getTime()) / (1000 * 60 * 60 * 24)
      );
      const dayText =
        diffDays < 0
          ? "Passed"
          : diffDays === 0
            ? "Today!"
            : `In ${diffDays} ${diffDays === 1 ? "day" : "days"}`;
      const card = document.createElement("div");
      card.className = "item-card";
      card.style.borderLeftColor = sub.color || "#6D5DFB";
      card.innerHTML = `
        <div class="item-title-row">
          <strong>${escapeHtml(sub.name)}</strong>
          <span class="item-tag priority-${escapeHtml(sub.priority || "Medium")}">${dayText}</span>
        </div>
        <div class="item-meta">Exam Date: ${escapeHtml(sub.examDate)} • ${escapeHtml(sub.priority)} Priority</div>
      `;
      dashUpcomingExams.appendChild(card);
    });
  }

  dashWeakTopics.innerHTML = "";
  const weak = computeWeakTopics();
  if (quizResults.length === 0) {
    dashWeakTopics.innerHTML = `<div class="empty-day">Complete a study session and take a topic quiz to see insights.</div>`;
  } else if (weak.length === 0) {
    dashWeakTopics.innerHTML = `<div class="empty-day">Great job! All tested topics are at 70% or above.</div>`;
  } else {
    weak.slice(0, 4).forEach((w) => {
      const card = document.createElement("div");
      card.className = "item-card overdue-card";
      card.innerHTML = `
        <div class="item-card-top">
          <div>
            <strong>${escapeHtml(w.topicName)}</strong>
            <div class="item-meta">${escapeHtml(w.subjectName)} • Avg: ${w.avgPct}%</div>
          </div>
          <button type="button" class="take-quiz-btn">Retake</button>
        </div>
      `;
      card.querySelector("button").addEventListener("click", () => {
        openTopicQuiz({
          subjectId: w.subjectId,
          subjectName: w.subjectName,
          topicName: w.topicName,
        });
      });
      dashWeakTopics.appendChild(card);
    });
  }
}

// ==================== PROFILE VIEW RENDERER ====================
function renderProfileForm() {
  if (!currentUser) return;
  const displayName = getDisplayName(currentUser);

  userDisplayName.textContent = displayName;
  userDisplayEmail.textContent = currentUser.email || "";
  heroStudentName.textContent = displayName;
  heroDailyTarget.textContent = `${Number(userProfile.dailyTargetHours || 4)}h`;

  profileNameInput.value = displayName;
  profileEmailInput.value = currentUser.email || "";
  profileInstitutionInput.value = userProfile.institution || "";
  profileCourseInput.value = userProfile.course || "";
  profileSemesterInput.value = userProfile.semester || "";
  profileDailyTargetInput.value = userProfile.dailyTargetHours ?? 4;
  profileStartTimeInput.value = userProfile.preferredStartTime || "08:00";
  profileEndTimeInput.value = userProfile.preferredEndTime || "21:00";
  profileBreakMinsInput.value = userProfile.breakMinutes ?? 15;
  profileGeminiKey.value = userProfile.geminiApiKey || "";

  // Sync AI Study Timetable preference controls
  aiAvailableStart.value = userProfile.preferredStartTime || "08:00";
  aiAvailableEnd.value = userProfile.preferredEndTime || "21:00";
  aiHighMins.value = userProfile.priorityDurations?.High ?? 10;
  aiMediumMins.value = userProfile.priorityDurations?.Medium ?? 10;
  aiLowMins.value = userProfile.priorityDurations?.Low ?? 10;
  aiBreakMins.value = userProfile.breakMinutes ?? 5;

  const provider = getProviderLabel(currentUser);
  profileProviderBadge.textContent =
    provider === "Google" ? "Google OAuth" : "Email & Password";

  renderProfileAvatars(displayName, loadProfilePhoto(currentUser));
}

// ==================== SUBJECTS VIEW & DROPDOWNS ====================
function renderSubjects() {
  subjectsCountPill.textContent = `${subjects.length} ${subjects.length === 1 ? "Subject" : "Subjects"}`;

  // Populate dropdown in Study Goals
  const prevGoalSub = goalSubjectSelect.value;
  goalSubjectSelect.innerHTML = '<option value="">General Study</option>';
  subjects.forEach((sub) => {
    const opt = document.createElement("option");
    opt.value = sub.id;
    opt.textContent = sub.name;
    goalSubjectSelect.appendChild(opt);
  });
  if (subjects.some((s) => s.id === prevGoalSub)) {
    goalSubjectSelect.value = prevGoalSub;
  }

  updateAiConstraintChips();
  syncDynamicSubjectsFromSaved(false);

  subjectsListEl.innerHTML = "";
  if (subjects.length === 0) {
    subjectsListEl.innerHTML = `
      <div class="empty-state-box">
        <div class="empty-illustration" aria-hidden="true">📚</div>
        <h4>No subjects added yet</h4>
        <p>Add your courses on the left to build your timetable and AI schedule.</p>
      </div>
    `;
    return;
  }

  subjects.forEach((sub) => {
    const card = document.createElement("div");
    card.className = "item-card";
    card.style.borderLeftColor = sub.color || "#6D5DFB";

    const top = document.createElement("div");
    top.className = "item-card-top";

    const left = document.createElement("div");
    const titleRow = document.createElement("div");
    titleRow.className = "item-title-row";

    const title = document.createElement("strong");
    title.textContent = sub.name + (sub.code ? ` (${sub.code})` : "");
    const prio = document.createElement("span");
    prio.className = `item-tag priority-${sub.priority || "Medium"}`;
    prio.textContent = `${sub.priority || "Medium"} Priority`;

    titleRow.appendChild(title);
    titleRow.appendChild(prio);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = `Weekly Target: ${sub.weeklyTargetHours}h${sub.examDate ? ` • Exam: ${sub.examDate}` : ""}`;

    left.appendChild(titleRow);
    left.appendChild(meta);

    if (sub.notes) {
      const notes = document.createElement("div");
      notes.className = "item-meta";
      notes.textContent = `Notes: ${sub.notes}`;
      left.appendChild(notes);
    }

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEditSubject(sub));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-action-btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      try {
        await deleteSubject(currentUser.uid, sub.id);
        showToast(`Deleted "${sub.name}".`);
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    top.appendChild(left);
    top.appendChild(actions);
    card.appendChild(top);
    subjectsListEl.appendChild(card);
  });
}

function startEditSubject(sub) {
  subjectEditId.value = sub.id;
  subjectFormTitle.textContent = "Edit Subject";
  subjectNameInput.value = sub.name || "";
  subjectCodeInput.value = sub.code || "";
  subjectPrioritySelect.value = sub.priority || "Medium";
  subjectHoursInput.value = sub.weeklyTargetHours ?? 4;
  subjectExamInput.value = sub.examDate || "";
  subjectColorInput.value = sub.color || "#6D5DFB";
  subjectNotesInput.value = sub.notes || "";
  subjectSubmitBtn.textContent = "Update Subject";
  subjectCancelEditBtn.classList.remove("hidden");
}

function resetSubjectForm() {
  subjectEditId.value = "";
  subjectForm.reset();
  subjectHoursInput.value = 4;
  subjectPrioritySelect.value = "Medium";
  subjectColorInput.value = "#6D5DFB";
  subjectFormTitle.textContent = "Add New Subject";
  subjectSubmitBtn.textContent = "+ Save Subject";
  subjectCancelEditBtn.classList.add("hidden");
}

// ==================== MODULE 1: ACADEMIC CALENDAR ====================
function renderAcademicCalendar() {
  const filter = academicFilterType.value;
  const visible =
    filter === "All"
      ? academicEntries
      : academicEntries.filter((e) => e.type === filter);

  academicCountPill.textContent = `${visible.length} ${visible.length === 1 ? "Entry" : "Entries"}`;
  academicListEl.innerHTML = "";
  updateAiConstraintChips();

  if (visible.length === 0) {
    academicListEl.innerHTML = `
      <div class="empty-state-box">
        <div class="empty-illustration" aria-hidden="true">🎓</div>
        <h4>No academic entries yet</h4>
        <p>Add college periods, labs, holidays, and academic events so AI never schedules study during them.</p>
      </div>
    `;
    return;
  }

  visible.forEach((entry) => {
    const card = document.createElement("div");
    card.className = "item-card";
    card.style.borderLeftColor = entry.type === "Holiday" ? "#F59E0B" : "#1E2749";

    const top = document.createElement("div");
    top.className = "item-card-top";

    const whenLabel =
      entry.scheduleMode === "date"
        ? `${entry.date} (${getWeekdayFromDateKey(entry.date)})`
        : `Every ${entry.day}`;
    const timeLabel = entry.allDay
      ? "All Day"
      : `${formatTime12h(entry.startTime)} – ${formatTime12h(entry.endTime)}`;

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="item-title-row">
        <strong>${escapeHtml(entry.title)}</strong>
        <span class="item-tag">${escapeHtml(entry.type)}</span>
      </div>
      <div class="item-meta">
        ${escapeHtml(whenLabel)} • ${timeLabel}${entry.location ? ` • ${escapeHtml(entry.location)}` : ""}
      </div>
      ${entry.notes ? `<div class="item-meta">${escapeHtml(entry.notes)}</div>` : ""}
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEditAcademicEntry(entry));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-action-btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      try {
        await deleteAcademicEntry(currentUser.uid, entry.id);
        showToast(`Deleted "${entry.title}".`);
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    top.appendChild(left);
    top.appendChild(actions);
    card.appendChild(top);
    academicListEl.appendChild(card);
  });
}

function syncAcademicFormVisibility() {
  const isDate = academicScheduleMode.value === "date";
  academicDayGroup.classList.toggle("hidden", isDate);
  academicDateGroup.classList.toggle("hidden", !isDate);
  academicDateInput.required = isDate;

  const isAllDay = academicAlldayCheckbox.checked;
  academicTimeRow.classList.toggle("hidden", isAllDay);
}

function startEditAcademicEntry(entry) {
  academicEditId.value = entry.id;
  academicFormTitle.textContent = "Edit Academic Entry";
  academicTitleInput.value = entry.title || "";
  academicTypeSelect.value = entry.type || "College Period";
  academicScheduleMode.value = entry.scheduleMode || "recurring";
  academicDaySelect.value = entry.day || "Monday";
  academicDateInput.value = entry.date || getTodayDateKey();
  academicAlldayCheckbox.checked = Boolean(entry.allDay);
  academicStartTime.value = entry.startTime || "09:00";
  academicEndTime.value = entry.endTime || "10:00";
  academicLocationInput.value = entry.location || "";
  academicNotesInput.value = entry.notes || "";
  academicSubmitBtn.textContent = "Update Academic Entry";
  academicCancelEditBtn.classList.remove("hidden");
  syncAcademicFormVisibility();
}

function resetAcademicForm() {
  academicEditId.value = "";
  academicForm.reset();
  academicTypeSelect.value = "College Period";
  academicScheduleMode.value = "recurring";
  academicDaySelect.value = "Monday";
  academicDateInput.value = getTodayDateKey();
  academicAlldayCheckbox.checked = false;
  academicStartTime.value = "09:00";
  academicEndTime.value = "10:00";
  academicFormTitle.textContent = "Add Academic Entry";
  academicSubmitBtn.textContent = "+ Save Academic Entry";
  academicCancelEditBtn.classList.add("hidden");
  syncAcademicFormVisibility();
}

// ==================== MODULE 2: PERSONAL TIMETABLE ====================
async function togglePersonalCompletion(item, isCompleted) {
  if (!currentUser) return;
  const todayKey = getTodayDateKey();
  const isSelfStudy = item.category === "Self-Study";
  const deltaHours = isCompleted
    ? Number(item.durationHours || 0)
    : -Number(item.durationHours || 0);
  const deltaSessions = isCompleted ? 1 : -1;
  const logDateKey = item.completedDate || item.date || todayKey;

  try {
    await updatePersonalActivity(currentUser.uid, item.id, {
      completed: isCompleted,
      completedDate: isCompleted ? todayKey : "",
    });
    if (isSelfStudy) {
      await recordStudyCompletionDelta(
        currentUser.uid,
        isCompleted ? todayKey : logDateKey,
        deltaHours,
        deltaSessions
      );
    }
    showToast(isCompleted ? "Activity marked complete!" : "Activity marked pending.");
  } catch (err) {
    showFirestoreDiagnostic(err);
  }
}

function buildPersonalActivityCard(item) {
  const card = document.createElement("div");
  card.className = `item-card ${item.completed ? "item-done" : ""}`;
  card.style.borderLeftColor = "#10B981";

  const top = document.createElement("div");
  top.className = "item-card-top";

  const left = document.createElement("label");
  left.className = "today-slot-left";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = Boolean(item.completed);
  cb.addEventListener("change", () => togglePersonalCompletion(item, cb.checked));

  const info = document.createElement("div");
  info.innerHTML = `
    <div class="item-title-row">
      <strong>${escapeHtml(item.title)}</strong>
      <span class="item-tag">${escapeHtml(item.category)}</span>
      <span class="item-tag priority-${escapeHtml(item.priority || "Medium")}">${escapeHtml(item.priority || "Medium")}</span>
    </div>
    <div class="item-meta">
      ${escapeHtml(item.date)} • ${formatTime12h(item.startTime)} – ${formatTime12h(item.endTime)} (${item.durationHours}h)
    </div>
    ${item.description ? `<div class="item-meta">${escapeHtml(item.description)}</div>` : ""}
  `;

  left.appendChild(cb);
  left.appendChild(info);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "icon-action-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => startEditPersonalActivity(item));

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "icon-action-btn danger";
  delBtn.textContent = "Delete";
  delBtn.addEventListener("click", async () => {
    try {
      await deletePersonalActivity(currentUser.uid, item.id);
      showToast(`Deleted "${item.title}".`);
    } catch (err) {
      showFirestoreDiagnostic(err);
    }
  });

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  top.appendChild(left);
  top.appendChild(actions);
  card.appendChild(top);
  return card;
}

function renderPersonalTimetable() {
  const refDate = personalRefDate.value || getTodayDateKey();
  personalCountPill.textContent = `${personalActivities.length} ${personalActivities.length === 1 ? "Item" : "Items"}`;
  personalScheduleContainer.innerHTML = "";
  updateAiConstraintChips();

  personalViewBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.pview === personalViewMode);
  });

  if (personalViewMode === "daily") {
    const dayItems = personalActivities
      .filter((p) => p.date === refDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const header = document.createElement("div");
    header.className = "personal-calendar-header";
    header.textContent = `${getWeekdayFromDateKey(refDate)} • ${refDate}`;
    personalScheduleContainer.appendChild(header);

    if (dayItems.length === 0) {
      personalScheduleContainer.innerHTML += `
        <div class="empty-state-box">
          <div class="empty-illustration" aria-hidden="true">🗓️</div>
          <h4>No personal activities on ${escapeHtml(refDate)}</h4>
          <p>Add appointments, gym, rest, self-study, or commitments on the left.</p>
        </div>
      `;
      return;
    }

    dayItems.forEach((item) => {
      personalScheduleContainer.appendChild(buildPersonalActivityCard(item));
    });
    return;
  }

  if (personalViewMode === "weekly") {
    const mondayKey = getMondayOfDate(refDate);
    const grid = document.createElement("div");
    grid.className = "weekly-timetable-grid";

    for (let i = 0; i < 7; i += 1) {
      const dateKey = addDaysToDateKey(mondayKey, i);
      const dayName = DAYS_ORDER[i];
      const dayItems = personalActivities
        .filter((p) => p.date === dateKey)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const col = document.createElement("div");
      col.className = "weekly-day-col";
      col.innerHTML = `
        <div class="weekly-day-head">
          <h4>${dayName} <span class="item-meta">(${dateKey.slice(5)})</span></h4>
          <span class="day-count">${dayItems.length}</span>
        </div>
      `;

      if (dayItems.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-day";
        empty.textContent = "Free day";
        col.appendChild(empty);
      } else {
        dayItems.forEach((item) => {
          const mini = document.createElement("div");
          mini.className = `weekly-slot-card ${item.completed ? "done" : ""}`;
          mini.style.borderLeftColor = "#10B981";
          mini.innerHTML = `
            <div class="weekly-slot-title">${escapeHtml(item.title)}</div>
            <div class="item-meta">${formatTime12h(item.startTime)} – ${formatTime12h(item.endTime)} • ${escapeHtml(item.category)}</div>
          `;
          mini.addEventListener("click", () => startEditPersonalActivity(item));
          col.appendChild(mini);
        });
      }
      grid.appendChild(col);
    }

    personalScheduleContainer.appendChild(grid);
    return;
  }

  // Calendar (Month) view
  const [yr, mo] = refDate.split("-").map(Number);
  const firstDay = new Date(yr, (mo || 1) - 1, 1);
  const daysInMonth = new Date(yr, mo || 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday=0..Sunday=6

  const calHeader = document.createElement("div");
  calHeader.className = "personal-calendar-header";
  calHeader.textContent = firstDay.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  personalScheduleContainer.appendChild(calHeader);

  const calGrid = document.createElement("div");
  calGrid.className = "personal-calendar-grid";
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((lbl) => {
    const hdr = document.createElement("div");
    hdr.className = "cal-weekday-hdr";
    hdr.textContent = lbl;
    calGrid.appendChild(hdr);
  });

  for (let b = 0; b < startOffset; b += 1) {
    const blank = document.createElement("div");
    blank.className = "cal-day-cell cal-muted";
    calGrid.appendChild(blank);
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const cellDate = `${yr}-${String(mo).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const itemsOnDay = personalActivities
      .filter((p) => p.date === cellDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const cell = document.createElement("div");
    cell.className = `cal-day-cell ${cellDate === refDate ? "cal-selected" : ""}`;
    cell.innerHTML = `<span class="cal-day-num">${dayNum}</span>`;

    itemsOnDay.slice(0, 2).forEach((it) => {
      const pill = document.createElement("span");
      pill.className = "cal-dot-pill";
      pill.textContent = `${it.startTime} ${it.title}`;
      cell.appendChild(pill);
    });
    if (itemsOnDay.length > 2) {
      const more = document.createElement("span");
      more.className = "item-meta";
      more.textContent = `+${itemsOnDay.length - 2} more`;
      cell.appendChild(more);
    }

    cell.addEventListener("click", () => {
      personalRefDate.value = cellDate;
      personalDateInput.value = cellDate;
      personalViewMode = "daily";
      renderPersonalTimetable();
    });
    calGrid.appendChild(cell);
  }

  personalScheduleContainer.appendChild(calGrid);

  const selectedDayItems = personalActivities
    .filter((p) => p.date === refDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (selectedDayItems.length > 0) {
    const subHdr = document.createElement("div");
    subHdr.className = "personal-calendar-header";
    subHdr.textContent = `Activities on ${refDate}`;
    personalScheduleContainer.appendChild(subHdr);
    selectedDayItems.forEach((item) => {
      personalScheduleContainer.appendChild(buildPersonalActivityCard(item));
    });
  }
}

function startEditPersonalActivity(item) {
  personalEditId.value = item.id;
  personalFormTitle.textContent = "Edit Personal Activity";
  personalTitleInput.value = item.title || "";
  personalCategorySelect.value = item.category || "Self-Study";
  personalDateInput.value = item.date || getTodayDateKey();
  personalStartTime.value = item.startTime || "17:00";
  personalEndTime.value = item.endTime || "18:00";
  personalPrioritySelect.value = item.priority || "Medium";
  personalReminderSelect.value = String(item.reminderMinutesBefore ?? 10);
  personalDescInput.value = item.description || "";
  personalSubmitBtn.textContent = "Update Activity";
  personalCancelEditBtn.classList.remove("hidden");
}

function resetPersonalForm() {
  personalEditId.value = "";
  personalForm.reset();
  personalCategorySelect.value = "Self-Study";
  personalDateInput.value = personalRefDate.value || getTodayDateKey();
  personalStartTime.value = "17:00";
  personalEndTime.value = "18:00";
  personalPrioritySelect.value = "Medium";
  personalReminderSelect.value = "10";
  personalFormTitle.textContent = "Add Personal Activity";
  personalSubmitBtn.textContent = "+ Save Activity";
  personalCancelEditBtn.classList.add("hidden");
}

// ==================== MODULE 3: AI WEEKLY STUDY TIMETABLE ====================
function updateAiConstraintChips() {
  aiConstraintAcademic.innerHTML = `Academic: <strong>${academicEntries.length} blocked</strong>`;
  aiConstraintPersonal.innerHTML = `Personal: <strong>${personalActivities.length} commitments</strong>`;
  aiConstraintSubjects.innerHTML = `Subjects: <strong>${subjects.length} active</strong>`;
}

async function toggleSlotCompletion(slot, isCompleted) {
  if (!currentUser) return;
  const todayKey = getTodayDateKey();
  const deltaHours = isCompleted
    ? Number(slot.durationHours || 0)
    : -Number(slot.durationHours || 0);
  const deltaSessions = isCompleted ? 1 : -1;
  const logDateKey = slot.completedDate || todayKey;

  try {
    await updateTimetableSlot(currentUser.uid, slot.id, {
      completed: isCompleted,
      completedDate: isCompleted ? todayKey : "",
    });
    await recordStudyCompletionDelta(
      currentUser.uid,
      isCompleted ? todayKey : logDateKey,
      deltaHours,
      deltaSessions
    );
    showToast(isCompleted ? "Study session completed!" : "Session marked pending.");
  } catch (err) {
    showFirestoreDiagnostic(err);
  }
}

function createBreakCardElement(prevEndHHMM, nextStartHHMM, configuredBreakMins) {
  const gapMins = timeToMinutes(nextStartHHMM) - timeToMinutes(prevEndHHMM);
  if (gapMins <= 0) return null;

  const el = document.createElement("div");
  el.className = "break-slot-pill";
  const label =
    configuredBreakMins > 0 && gapMins > configuredBreakMins
      ? `Break & Scheduled Gap (${gapMins}m)`
      : `Break (${gapMins}m)`;
  el.innerHTML = `
    <span>☕ ${label}</span>
    <small>${formatTime12h(prevEndHHMM)} – ${formatTime12h(nextStartHHMM)} • Not study time</small>
  `;
  return el;
}

function renderWeeklyTimetable() {
  aiSavedCountPill.textContent = `${timetableSlots.length} ${timetableSlots.length === 1 ? "Session" : "Sessions"}`;

  const filter = timetableDayFilter.value;
  const isDailySavedPlan =
    timetableSlots.length > 0 && timetableSlots.every((s) => s.scheduleType === "daily");

  let visibleDays;
  if (filter === "All") {
    if (isDailySavedPlan) {
      const activeDaySet = new Set(timetableSlots.map((s) => s.day));
      visibleDays = DAYS_ORDER.filter((d) => activeDaySet.has(d));
    } else {
      visibleDays = DAYS_ORDER;
    }
  } else if (filter === "Today") {
    visibleDays = [getTodayWeekdayName()];
  } else {
    visibleDays = [filter];
  }

  weeklyTimetableGrid.innerHTML = "";

  visibleDays.forEach((day) => {
    const daySlots = timetableSlots
      .filter((s) => s.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const col = document.createElement("div");
    col.className = "weekly-day-col";

    const head = document.createElement("div");
    head.className = "weekly-day-head";
    head.innerHTML = `
      <h4>${day}</h4>
      <span class="day-count">${daySlots.length} ${daySlots.length === 1 ? "slot" : "slots"}</span>
    `;
    col.appendChild(head);

    if (daySlots.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-day";
      empty.textContent = "No study sessions yet.";
      col.appendChild(empty);
    } else {
      daySlots.forEach((slot, sIdx) => {
        if (sIdx > 0) {
          const prevSlot = daySlots[sIdx - 1];
          const gapMins = timeToMinutes(slot.startTime) - timeToMinutes(prevSlot.endTime);
          const breakMeta = Number(prevSlot.breakAfterMins || 0);
          if (gapMins > 0 && (breakMeta > 0 || gapMins <= 60)) {
            const brEl = createBreakCardElement(prevSlot.endTime, slot.startTime, breakMeta);
            if (brEl) col.appendChild(brEl);
          }
        }

        const card = document.createElement("div");
        card.className = `weekly-slot-card ${slot.completed ? "done" : ""}`;
        card.style.borderLeftColor = slot.color || "#6D5DFB";

        const top = document.createElement("div");
        top.className = "item-card-top";

        const label = document.createElement("div");
        label.className = "today-slot-left";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(slot.completed);
        cb.addEventListener("change", () => toggleSlotCompletion(slot, cb.checked));

        const textWrap = document.createElement("div");
        const titleEl = document.createElement("div");
        titleEl.className = "weekly-slot-title";
        titleEl.textContent = slot.subjectName;

        const topicEl = document.createElement("div");
        topicEl.className = "item-meta";
        topicEl.textContent = `Topic: ${slot.topicGoal || "Core Practice"}`;

        const metaEl = document.createElement("div");
        metaEl.className = "item-meta";
        metaEl.textContent = `${slot.date ? `${slot.date} • ` : ""}${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)} • Priority: ${slot.priority || "Medium"}`;

        const actionStrip = document.createElement("div");
        actionStrip.className = "session-action-strip";

        if (slot.completed) {
          const doneBadge = document.createElement("span");
          doneBadge.className = "completed-badge-ok";
          doneBadge.textContent = "✓ Completed";
          actionStrip.appendChild(doneBadge);

          const quizBtn = document.createElement("button");
          quizBtn.type = "button";
          quizBtn.className = "take-quiz-btn";
          quizBtn.textContent = "Take Quiz";
          quizBtn.addEventListener("click", () => {
            openTopicQuiz({
              subjectId: slot.subjectId || "",
              subjectName: slot.subjectName,
              topicName: slot.topicGoal || slot.subjectName,
            });
          });
          actionStrip.appendChild(quizBtn);
        } else {
          const markBtn = document.createElement("button");
          markBtn.type = "button";
          markBtn.className = "mark-complete-btn";
          markBtn.textContent = "Mark as Completed";
          markBtn.addEventListener("click", () => toggleSlotCompletion(slot, true));
          actionStrip.appendChild(markBtn);
        }

        textWrap.appendChild(titleEl);
        textWrap.appendChild(topicEl);
        textWrap.appendChild(metaEl);
        textWrap.appendChild(actionStrip);

        label.appendChild(cb);
        label.appendChild(textWrap);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "icon-action-btn danger";
        delBtn.title = "Delete session";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", async () => {
          try {
            await deleteTimetableSlot(currentUser.uid, slot.id);
            showToast("Session removed.");
          } catch (err) {
            showFirestoreDiagnostic(err);
          }
        });

        top.appendChild(label);
        top.appendChild(delBtn);
        card.appendChild(top);
        col.appendChild(card);
      });
    }

    weeklyTimetableGrid.appendChild(col);
  });
}

function setAiScheduleType(type) {
  selectedScheduleType = type;
  if (aiTypeDailyBtn && aiTypeWeeklyBtn) {
    aiTypeDailyBtn.classList.toggle("active", type === "daily");
    aiTypeWeeklyBtn.classList.toggle("active", type === "weekly");
    aiTypeDailyBtn.setAttribute("aria-checked", String(type === "daily"));
    aiTypeWeeklyBtn.setAttribute("aria-checked", String(type === "weekly"));
  }
  if (aiDailyDateGroup && aiWeekStartGroup) {
    aiDailyDateGroup.classList.toggle("hidden", type !== "daily");
    aiWeekStartGroup.classList.toggle("hidden", type === "daily");
  }
  if (aiScheduleTypeHint) {
    aiScheduleTypeHint.textContent =
      type === "daily"
        ? "Daily Schedule selected — generates a 1-day timetable"
        : type === "weekly"
          ? "Weekly Schedule selected — distributes all subjects Monday–Sunday"
          : "Choose Daily Schedule or Weekly Schedule before generating";
  }
  if (generateAiPlanBtn) {
    generateAiPlanBtn.textContent =
      type === "daily"
        ? "✨ Generate Daily Timetable"
        : type === "weekly"
          ? "✨ Generate Weekly Timetable"
          : "✨ Generate Timetable";
  }
  clearAiFitWarning();
}

function showAiFitWarning(title, detailHtml) {
  if (!aiFitWarning) return;
  aiFitWarning.innerHTML = `<strong>${escapeHtml(title)}</strong><div>${detailHtml}</div>`;
  aiFitWarning.classList.remove("hidden");
}

function clearAiFitWarning() {
  if (!aiFitWarning) return;
  aiFitWarning.classList.add("hidden");
  aiFitWarning.innerHTML = "";
}

function syncDynamicSubjectsFromSaved(forceOverwrite = false) {
  if (!aiSubjectCountSelect || !aiDynamicSubjectsList) return;
  if (aiSubjectsTouched && !forceOverwrite) {
    renderDynamicSubjectInputs();
    return;
  }

  if (subjects.length > 0) {
    const capped = Math.min(9, Math.max(1, subjects.length));
    if (forceOverwrite || Number(aiSubjectCountSelect.value) < capped) {
      aiSubjectCountSelect.value = String(capped);
    }
    for (let i = 0; i < 9; i += 1) {
      const savedSub = subjects[i];
      if (savedSub) {
        aiDraftSubjects[i] = {
          name: savedSub.name,
          priority: savedSub.priority || "Medium",
          subjectId: savedSub.id,
          color: savedSub.color || SUBJECT_PALETTE[i % SUBJECT_PALETTE.length],
          topicGoal: extractSubjectTopics(savedSub)[0],
        };
      }
    }
  }
  renderDynamicSubjectInputs();
}

function renderDynamicSubjectInputs() {
  if (!aiSubjectCountSelect || !aiDynamicSubjectsList) return;
  const count = Math.min(9, Math.max(1, Number(aiSubjectCountSelect.value) || 1));
  aiDynamicSubjectsList.innerHTML = "";

  for (let i = 0; i < count; i += 1) {
    const item = aiDraftSubjects[i];
    const row = document.createElement("div");
    row.className = "dynamic-subject-row";
    row.style.borderLeftColor = item.color || SUBJECT_PALETTE[i % SUBJECT_PALETTE.length];

    const head = document.createElement("div");
    head.className = "dynamic-sub-head";
    head.innerHTML = `<span>Subject ${i + 1}</span><span>${escapeHtml(item.priority)} Priority</span>`;

    const inputs = document.createElement("div");
    inputs.className = "dynamic-sub-inputs";

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = `Subject ${i + 1} name (e.g. Math)`;
    nameInput.value = item.name || "";
    nameInput.setAttribute("aria-label", `Subject ${i + 1} name`);
    nameInput.addEventListener("input", () => {
      aiSubjectsTouched = true;
      aiDraftSubjects[i].name = nameInput.value;
      clearAiFitWarning();
    });

    const prioSelect = document.createElement("select");
    prioSelect.setAttribute("aria-label", `Subject ${i + 1} priority`);
    ["High", "Medium", "Low"].forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = `${p} Priority`;
      prioSelect.appendChild(opt);
    });
    prioSelect.value = item.priority || "Medium";
    prioSelect.addEventListener("change", () => {
      aiSubjectsTouched = true;
      aiDraftSubjects[i].priority = prioSelect.value;
      head.lastElementChild.textContent = `${prioSelect.value} Priority`;
      clearAiFitWarning();
    });

    inputs.appendChild(nameInput);
    inputs.appendChild(prioSelect);
    row.appendChild(head);
    row.appendChild(inputs);
    aiDynamicSubjectsList.appendChild(row);
  }
}

function formatDurationMinutesLabel(totalMins) {
  const mins = Math.max(0, Math.round(totalMins));
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

function renderAiPreviewList() {
  aiPreviewList.innerHTML = "";
  if (pendingAiSlots.length === 0) {
    aiPreviewContainer.classList.add("hidden");
    return;
  }

  const modeLabel =
    aiScheduleMeta.scheduleType === "daily" ? "Daily Schedule" : "Weekly Schedule (Mon–Sun)";
  const totalStudyMins = pendingAiSlots.reduce(
    (sum, s) => sum + Math.max(1, timeToMinutes(s.endTime) - timeToMinutes(s.startTime)),
    0
  );

  // Sum break minutes strictly between consecutive sessions on the same day (not counted as study time)
  let totalBreakMins = 0;
  const activeDays = DAYS_ORDER.filter((day) =>
    pendingAiSlots.some((s) => s.day === day)
  );
  const daysToDisplay =
    aiScheduleMeta.scheduleType === "weekly" ? DAYS_ORDER : activeDays;

  aiPreviewContainer.classList.remove("hidden");

  daysToDisplay.forEach((day) => {
    const daySlotEntries = pendingAiSlots
      .map((slot, rawIndex) => ({ slot, rawIndex }))
      .filter((entry) => entry.slot.day === day)
      .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));

    const dayCard = document.createElement("div");
    dayCard.className = "preview-day-group";

    const dayHead = document.createElement("div");
    dayHead.className = "preview-day-head";
    const dayStudyMins = daySlotEntries.reduce(
      (sum, e) => sum + Math.max(1, timeToMinutes(e.slot.endTime) - timeToMinutes(e.slot.startTime)),
      0
    );
    dayHead.innerHTML = `
      <h4>${day}${daySlotEntries[0]?.slot.date ? ` (${daySlotEntries[0].slot.date})` : ""}</h4>
      <span class="day-count">${daySlotEntries.length} ${daySlotEntries.length === 1 ? "session" : "sessions"} • ${formatDurationMinutesLabel(dayStudyMins)} study</span>
    `;
    dayCard.appendChild(dayHead);

    if (daySlotEntries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-day";
      empty.textContent = "No study sessions scheduled.";
      dayCard.appendChild(empty);
      aiPreviewList.appendChild(dayCard);
      return;
    }

    daySlotEntries.forEach(({ slot, rawIndex }, pos) => {
      if (pos > 0) {
        const prevSlot = daySlotEntries[pos - 1].slot;
        const gapMins = timeToMinutes(slot.startTime) - timeToMinutes(prevSlot.endTime);
        if (gapMins > 0) {
          const breakUsed =
            aiScheduleMeta.breakMins > 0
              ? Math.min(gapMins, aiScheduleMeta.breakMins)
              : gapMins;
          totalBreakMins += breakUsed;
          const breakEl = createBreakCardElement(
            prevSlot.endTime,
            slot.startTime,
            aiScheduleMeta.breakMins
          );
          if (breakEl) dayCard.appendChild(breakEl);
        }
      }

      const row = document.createElement("div");
      row.className = "ai-editable-row";
      row.style.borderLeftColor = slot.color || "#6D5DFB";

      const head = document.createElement("div");
      head.className = "item-card-top";
      head.innerHTML = `
        <div class="item-title-row">
          <strong>${escapeHtml(slot.subjectName)}</strong>
          <span class="item-tag priority-${escapeHtml(slot.priority || "Medium")}">${escapeHtml(slot.priority || "Medium")}</span>
        </div>
      `;

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "icon-action-btn danger";
      rmBtn.textContent = "Remove";
      rmBtn.addEventListener("click", () => {
        pendingAiSlots.splice(rawIndex, 1);
        renderAiPreviewList();
      });
      head.appendChild(rmBtn);

      const timingBadge = document.createElement("div");
      timingBadge.className = "item-meta";
      const slotDur = timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime);
      timingBadge.textContent = `${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)} (${slotDur} mins study)`;

      const grid = document.createElement("div");
      grid.className = "ai-edit-grid";

      const daySel = document.createElement("select");
      DAYS_ORDER.forEach((d) => {
        const opt = document.createElement("option");
        opt.value = d;
        opt.textContent = d;
        daySel.appendChild(opt);
      });
      daySel.value = slot.day;
      daySel.addEventListener("change", () => {
        const dayOffset = DAYS_ORDER.indexOf(daySel.value);
        slot.day = daySel.value;
        if (slot.weekStart && dayOffset >= 0) {
          slot.date = addDaysToDateKey(slot.weekStart, dayOffset);
        }
        renderAiPreviewList();
      });

      const prioSel = document.createElement("select");
      ["High", "Medium", "Low"].forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p;
        opt.textContent = `${p} Priority`;
        prioSel.appendChild(opt);
      });
      prioSel.value = slot.priority || "Medium";
      prioSel.addEventListener("change", () => {
        slot.priority = prioSel.value;
        renderAiPreviewList();
      });

      const startInp = document.createElement("input");
      startInp.type = "time";
      startInp.value = slot.startTime;

      const endInp = document.createElement("input");
      endInp.type = "time";
      endInp.value = slot.endTime;

      const syncDuration = () => {
        slot.startTime = startInp.value;
        slot.endTime = endInp.value;
        const diff = timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime);
        slot.durationHours = diff > 0 ? Number((diff / 60).toFixed(2)) : 0.25;
        renderAiPreviewList();
      };
      startInp.addEventListener("change", syncDuration);
      endInp.addEventListener("change", syncDuration);

      grid.appendChild(daySel);
      grid.appendChild(prioSel);
      grid.appendChild(startInp);
      grid.appendChild(endInp);

      const topicInp = document.createElement("input");
      topicInp.type = "text";
      topicInp.className = "ai-edit-topic";
      topicInp.value = slot.topicGoal || "";
      topicInp.placeholder = "Topic / focus goal";
      topicInp.addEventListener("input", () => {
        slot.topicGoal = topicInp.value;
      });

      row.appendChild(head);
      row.appendChild(timingBadge);
      row.appendChild(grid);
      row.appendChild(topicInp);
      dayCard.appendChild(row);
    });

    aiPreviewList.appendChild(dayCard);
  });

  aiPreviewSummary.textContent = `${modeLabel}: ${pendingAiSlots.length} Study Sessions`;
  if (aiPreviewStats) {
    aiPreviewStats.textContent = `Study Time: ${formatDurationMinutesLabel(totalStudyMins)} • Break Time: ${formatDurationMinutesLabel(totalBreakMins)} (excluded from study hours)`;
  }
}

function extractSubjectTopics(sub) {
  const parts = String(sub.notes || "")
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : ["Core Concepts & Practice"];
}

function buildDayBlockedIntervals(dayName, dateKey, includeMode) {
  const blocked = [];
  let isHolidayRest = false;

  if (includeMode === "full" || includeMode === "meals-only") {
    blocked.push([timeToMinutes("07:30"), timeToMinutes("08:30")]); // Breakfast
    blocked.push([timeToMinutes("12:30"), timeToMinutes("13:30")]); // Lunch
    blocked.push([timeToMinutes("17:00"), timeToMinutes("17:30")]); // Evening rest
    blocked.push([timeToMinutes("20:00"), timeToMinutes("21:00")]); // Dinner
  }

  academicEntries.forEach((entry) => {
    const applies =
      entry.scheduleMode === "date" ? entry.date === dateKey : entry.day === dayName;
    if (!applies) return;

    if (entry.type === "Holiday" && entry.allDay) {
      if (includeMode === "full") {
        isHolidayRest = true;
      }
      return;
    }

    if (entry.allDay) {
      isHolidayRest = true;
    } else {
      blocked.push([timeToMinutes(entry.startTime), timeToMinutes(entry.endTime)]);
    }
  });

  personalActivities.forEach((act) => {
    if (act.date !== dateKey) return;
    blocked.push([timeToMinutes(act.startTime), timeToMinutes(act.endTime)]);
  });

  return { blocked, isHolidayRest };
}

function computeFreeIntervals(startMin, endMin, blockedIntervals) {
  const clamped = blockedIntervals
    .map(([s, e]) => [Math.max(startMin, s), Math.min(endMin, e)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);

  const free = [];
  let cursor = startMin;
  clamped.forEach(([bs, be]) => {
    if (bs > cursor) {
      free.push([cursor, bs]);
    }
    if (be > cursor) {
      cursor = be;
    }
  });
  if (cursor < endMin) {
    free.push([cursor, endMin]);
  }
  return free;
}

function findNextIntervalSlot(freeIntervals, dayOccupied, durMins, breakMins) {
  for (const [fs, fe] of freeIntervals) {
    const candidateStarts = [fs];
    dayOccupied.forEach(([, oe]) => {
      const afterBreak = oe + breakMins;
      if (afterBreak >= fs && afterBreak + durMins <= fe) {
        candidateStarts.push(afterBreak);
      }
    });
    candidateStarts.sort((a, b) => a - b);

    for (const candStart of candidateStarts) {
      const candEnd = candStart + durMins;
      if (candStart < fs || candEnd > fe) continue;

      const conflicts = dayOccupied.some(([os, oe]) => {
        const noGapBefore = candEnd + breakMins > os;
        const noGapAfter = candStart < oe + breakMins;
        return noGapBefore && noGapAfter;
      });
      if (!conflicts) {
        return [candStart, candEnd];
      }
    }
  }
  return null;
}

function computeMaxDayCapacity(freeIntervals, durListSortedAsc, breakMins) {
  if (freeIntervals.length === 0 || durListSortedAsc.length === 0) return 0;
  const occ = [];
  let count = 0;
  const smallestDur = durListSortedAsc[0];
  while (true) {
    const found = findNextIntervalSlot(freeIntervals, occ, smallestDur, breakMins);
    if (!found) break;
    occ.push(found);
    count += 1;
    if (count >= 40) break;
  }
  return count;
}

function buildAiTimetablePreview() {
  clearAiFitWarning();

  // 1. Validate Schedule Type Selection
  if (selectedScheduleType !== "daily" && selectedScheduleType !== "weekly") {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    showAiFitWarning(
      "Schedule Type Required",
      "Please select either <strong>Daily Schedule</strong> or <strong>Weekly Schedule</strong> in Step 1 before generating a timetable."
    );
    showToast("Choose Daily Schedule or Weekly Schedule first.");
    aiTypeDailyBtn?.focus();
    return;
  }

  // 2. Collect & validate 1–9 dynamic subjects
  const subjectCount = Math.min(9, Math.max(1, Number(aiSubjectCountSelect.value) || 1));
  const configuredSubjects = [];
  const missingNums = [];

  for (let i = 0; i < subjectCount; i += 1) {
    const draft = aiDraftSubjects[i];
    const cleanName = String(draft?.name || "").trim();
    if (!cleanName) {
      missingNums.push(i + 1);
      continue;
    }
    const matchedSaved = subjects.find(
      (s) => s.id === draft.subjectId || s.name.toLowerCase() === cleanName.toLowerCase()
    );
    const topics = matchedSaved
      ? extractSubjectTopics(matchedSaved)
      : [draft.topicGoal || "Core Concepts & Practice"];
    configuredSubjects.push({
      key: `sub-${i}-${cleanName.toLowerCase()}`,
      inputOrder: i,
      subjectId: matchedSaved ? matchedSaved.id : "",
      name: cleanName,
      priority: draft.priority || "Medium",
      color: matchedSaved?.color || draft.color || SUBJECT_PALETTE[i % SUBJECT_PALETTE.length],
      topics,
      topicCursor: 0,
      assignedCount: 0,
    });
  }

  if (missingNums.length > 0) {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    showAiFitWarning(
      "Missing Subject Names",
      `Please enter a name for Subject ${missingNums.join(", Subject ")} (or reduce the Number of Subjects selector).`
    );
    showToast("Please fill in all selected subject names.");
    return;
  }

  // 3. Read fresh Study Availability, Priority Durations & Break Duration
  const startStr = aiAvailableStart.value;
  const endStr = aiAvailableEnd.value;
  if (!startStr || !endStr) {
    showAiFitWarning("Invalid Availability", "Please select both a Study Start Time and Study End Time.");
    return;
  }
  const startMin = timeToMinutes(startStr);
  const endMin = timeToMinutes(endStr);
  if (endMin <= startMin) {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    showAiFitWarning(
      "Invalid Study Availability Window",
      `Study End Time (${formatTime12h(endStr)}) must be later than Study Start Time (${formatTime12h(startStr)}).`
    );
    return;
  }

  const highVal = Number(aiHighMins.value);
  const medVal = Number(aiMediumMins.value);
  const lowVal = Number(aiLowMins.value);
  const breakVal = Number(aiBreakMins.value);

  if (!Number.isFinite(highVal) || highVal < 1 || !Number.isFinite(medVal) || medVal < 1 || !Number.isFinite(lowVal) || lowVal < 1) {
    showAiFitWarning(
      "Invalid Priority Study Duration",
      "High, Medium, and Low priority study durations must each be at least 1 minute."
    );
    return;
  }
  if (!Number.isFinite(breakVal) || breakVal < 0) {
    showAiFitWarning("Invalid Break Duration", "Break Duration must be 0 minutes or greater.");
    return;
  }

  const priorityDurations = {
    High: Math.round(highVal),
    Medium: Math.round(medVal),
    Low: Math.round(lowVal),
  };
  const breakMins = Math.round(breakVal);
  const includeMode = aiIncludeMealsSelect.value || "availability-only";
  const windowTotalMins = endMin - startMin;

  // Save updated preferences immediately to userProfile & Firestore
  if (currentUser) {
    userProfile.priorityDurations = priorityDurations;
    userProfile.preferredStartTime = startStr;
    userProfile.preferredEndTime = endStr;
    userProfile.breakMinutes = breakMins;
    updateUserProfile(currentUser.uid, {
      priorityDurations,
      preferredStartTime: startStr,
      preferredEndTime: endStr,
      breakMinutes: breakMins,
    }).catch(() => {});
    if (profileBreakMinsInput) profileBreakMinsInput.value = breakMins;
    if (profileStartTimeInput) profileStartTimeInput.value = startStr;
    if (profileEndTimeInput) profileEndTimeInput.value = endStr;
  }

  // Assign dynamic duration from configured priority
  const priorityOrder = { High: 3, Medium: 2, Low: 1 };
  configuredSubjects.forEach((sub) => {
    sub.durationMins = priorityDurations[sub.priority] || 10;
    sub.weight = priorityOrder[sub.priority] || 2;
  });

  // 4A. DAILY SCHEDULE GENERATION
  if (selectedScheduleType === "daily") {
    const dateKey = aiDailyDateInput?.value || getTodayDateKey();
    if (aiDailyDateInput) aiDailyDateInput.value = dateKey;
    const dayName = getWeekdayFromDateKey(dateKey);
    const weekStartKey = getMondayOfDate(dateKey);

    const { blocked, isHolidayRest } = buildDayBlockedIntervals(dayName, dateKey, includeMode);
    const freeIntervals = isHolidayRest
      ? []
      : computeFreeIntervals(startMin, endMin, blocked);
    const totalFreeMins = freeIntervals.reduce((sum, [fs, fe]) => sum + (fe - fs), 0);

    // Logical priority sequence (High -> Medium -> Low, then input order)
    const orderedSubjects = [...configuredSubjects].sort((a, b) => {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return a.inputOrder - b.inputOrder;
    });

    const totalStudyNeeded = orderedSubjects.reduce((s, sub) => s + sub.durationMins, 0);
    const totalBreakNeeded = Math.max(0, orderedSubjects.length - 1) * breakMins;
    const totalNeeded = totalStudyNeeded + totalBreakNeeded;

    const occupied = [];
    const placedSlots = [];
    const unplaced = [];

    orderedSubjects.forEach((sub) => {
      const found = findNextIntervalSlot(freeIntervals, occupied, sub.durationMins, breakMins);
      if (!found) {
        unplaced.push(sub);
        return;
      }
      occupied.push(found);
      const [sMin, eMin] = found;
      const topicName = sub.topics[sub.topicCursor % sub.topics.length];
      sub.topicCursor += 1;

      placedSlots.push({
        subjectId: sub.subjectId,
        subjectName: sub.name,
        color: sub.color,
        day: dayName,
        date: dateKey,
        weekStart: weekStartKey,
        startTime: minutesToTime(sMin),
        endTime: minutesToTime(eMin),
        durationHours: Number((sub.durationMins / 60).toFixed(2)),
        priority: sub.priority,
        topicGoal: topicName,
        reminderMinutesBefore: 10,
        scheduleType: "daily",
        breakAfterMins: breakMins,
      });
    });

    if (unplaced.length > 0) {
      pendingAiSlots = [];
      aiPreviewContainer.classList.add("hidden");
      const missingNames = unplaced
        .map((s) => `${escapeHtml(s.name)} (${s.priority}, ${s.durationMins}m)`)
        .join(", ");
      const holidayNote = isHolidayRest
        ? " This date is marked as a protected Holiday in your Academic Calendar."
        : "";
      showAiFitWarning(
        "All Selected Subjects Cannot Fit in Daily Availability",
        `Your available free study time on ${dayName} (${dateKey}) between ${formatTime12h(startStr)} and ${formatTime12h(endStr)} is <strong>${totalFreeMins} mins</strong> (out of ${windowTotalMins}m window), while all ${orderedSubjects.length} subjects plus breaks require <strong>${totalNeeded} mins</strong> (${totalStudyNeeded}m study + ${totalBreakNeeded}m breaks).${holidayNote}<br>Could not fit: <strong>${missingNames}</strong>. Extend your study hours, lower session/break durations, or switch to Weekly Schedule.`
      );
      showToast("Not enough time to fit all subjects in a single day.");
      return;
    }

    placedSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (placedSlots.length > 0) {
      placedSlots[placedSlots.length - 1].breakAfterMins = 0;
    }

    aiScheduleMeta = {
      scheduleType: "daily",
      breakMins,
      targetDate: dateKey,
      weekStart: weekStartKey,
    };
    pendingAiSlots = placedSlots;
    renderAiPreviewList();
    showToast(`Generated Daily Schedule with all ${placedSlots.length} subjects!`);
    return;
  }

  // 4B. WEEKLY SCHEDULE GENERATION (Monday to Sunday)
  const weekStartKey = getMondayOfDate(aiWeekStartInput.value || getTodayDateKey());
  aiWeekStartInput.value = weekStartKey;

  const dayStates = DAYS_ORDER.map((dayName, idx) => {
    const dateKey = addDaysToDateKey(weekStartKey, idx);
    const { blocked, isHolidayRest } = buildDayBlockedIntervals(dayName, dateKey, includeMode);
    const freeIntervals = isHolidayRest
      ? []
      : computeFreeIntervals(startMin, endMin, blocked);
    const longestFree = freeIntervals.reduce((mx, [fs, fe]) => Math.max(mx, fe - fs), 0);
    return {
      dayIdx: idx,
      dayName,
      dateKey,
      freeIntervals,
      isHolidayRest,
      longestFree,
      occupied: [],
      slots: [],
      usedKeys: new Set(),
    };
  });

  // Check if any subject is longer than the maximum free interval across the entire week
  const maxWeekInterval = dayStates.reduce((mx, d) => Math.max(mx, d.longestFree), 0);
  const impossibleSubjects = configuredSubjects.filter((s) => s.durationMins > maxWeekInterval);
  if (impossibleSubjects.length > 0) {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    const listStr = impossibleSubjects
      .map((s) => `${escapeHtml(s.name)} (${s.priority}: ${s.durationMins}m)`)
      .join(", ");
    showAiFitWarning(
      "Study Duration Exceeds Available Daily Window",
      `Your longest continuous free block between ${formatTime12h(startStr)} and ${formatTime12h(endStr)} across Monday–Sunday is <strong>${maxWeekInterval} mins</strong>.<br>Cannot fit: <strong>${listStr}</strong>. Increase your daily availability or shorten the configured priority duration(s).`
    );
    showToast("Some subjects exceed your daily study window.");
    return;
  }

  const dursAsc = configuredSubjects.map((s) => s.durationMins).sort((a, b) => a - b);
  const dayCapEstimates = dayStates.map((d) =>
    computeMaxDayCapacity(d.freeIntervals, dursAsc, breakMins)
  );
  const targetPerDayCap =
    configuredSubjects.length === 1
      ? 1
      : configuredSubjects.length <= 4
        ? configuredSubjects.length
        : 4;
  const perDayTarget = dayCapEstimates.map((cap) => Math.min(cap, targetPerDayCap));
  const totalWeeklyTargetSlots = perDayTarget.reduce((a, b) => a + b, 0);

  if (totalWeeklyTargetSlots < configuredSubjects.length) {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    showAiFitWarning(
      "Not Enough Weekly Capacity for All Selected Subjects",
      `You selected <strong>${configuredSubjects.length} subjects</strong>, but your current availability (${formatTime12h(startStr)} – ${formatTime12h(endStr)}), durations, and ${breakMins}m breaks only allow <strong>${totalWeeklyTargetSlots} study sessions</strong> across Monday–Sunday. Expand your study hours, lower durations/breaks, or reduce the number of subjects.`
    );
    showToast("Not enough weekly study slots to fit all subjects.");
    return;
  }

  // Chronological Mon->Sun assignment ensuring:
  // 1) All N subjects are placed (unplaced pool drained within remaining slots)
  // 2) No consecutive subject repetition within a day OR across adjacent days (when N >= 2)
  // 3) Priority weights allocate relatively more sessions to High > Medium > Low
  let remainingTotalOpenings = totalWeeklyTargetSlots;
  let lastPlacedKey = "";

  dayStates.forEach((dayInfo, dIdx) => {
    const slotsToFillToday = perDayTarget[dIdx];
    for (let sIdx = 0; sIdx < slotsToFillToday; sIdx += 1) {
      const unplacedPool = configuredSubjects.filter((s) => s.assignedCount === 0);

      // Build list of candidate subjects that physically fit into today's freeIntervals right now
      const fittingWithPos = [];
      configuredSubjects.forEach((sub) => {
        const pos = findNextIntervalSlot(
          dayInfo.freeIntervals,
          dayInfo.occupied,
          sub.durationMins,
          breakMins
        );
        if (pos) {
          fittingWithPos.push({ sub, pos });
        }
      });

      if (fittingWithPos.length === 0) {
        remainingTotalOpenings = Math.max(0, remainingTotalOpenings - 1);
        continue;
      }

      // Filter candidates cleanly: avoid repeating lastPlacedKey when N >= 2 & alternatives fit
      let candidates = fittingWithPos;
      if (configuredSubjects.length >= 2) {
        const nonConsec = candidates.filter((c) => c.sub.key !== lastPlacedKey);
        if (nonConsec.length > 0) candidates = nonConsec;
      }

      // Prefer unplaced subjects whenever any remain, especially as openings tighten
      const unplacedCandidates = candidates.filter((c) => c.sub.assignedCount === 0);
      if (
        unplacedPool.length > 0 &&
        unplacedCandidates.length > 0 &&
        (remainingTotalOpenings <= unplacedPool.length + 2 || sIdx === 0 || dayInfo.slots.length === 0 || configuredSubjects.length > 1)
      ) {
        candidates = unplacedCandidates;
      } else if (dayInfo.usedKeys.size < configuredSubjects.length) {
        const unusedToday = candidates.filter((c) => !dayInfo.usedKeys.has(c.sub.key));
        if (unusedToday.length > 0) candidates = unusedToday;
      }

      // Pick best candidate by priority-weighted frequency ratio
      candidates.sort((a, b) => {
        const aUnplaced = a.sub.assignedCount === 0 ? 0 : 1;
        const bUnplaced = b.sub.assignedCount === 0 ? 0 : 1;
        if (aUnplaced !== bUnplaced) return aUnplaced - bUnplaced;

        const aRatio = a.sub.assignedCount / a.sub.weight;
        const bRatio = b.sub.assignedCount / b.sub.weight;
        if (Math.abs(aRatio - bRatio) > 0.001) return aRatio - bRatio;
        if (b.sub.weight !== a.sub.weight) return b.sub.weight - a.sub.weight;
        return a.sub.inputOrder - b.sub.inputOrder;
      });

      const chosen = candidates[0];
      const { sub, pos } = chosen;
      const [sMin, eMin] = pos;
      dayInfo.occupied.push(pos);
      dayInfo.usedKeys.add(sub.key);
      sub.assignedCount += 1;
      lastPlacedKey = sub.key;

      const topicName = sub.topics[sub.topicCursor % sub.topics.length];
      sub.topicCursor += 1;

      dayInfo.slots.push({
        subjectId: sub.subjectId,
        subjectName: sub.name,
        color: sub.color,
        day: dayInfo.dayName,
        date: dayInfo.dateKey,
        weekStart: weekStartKey,
        startTime: minutesToTime(sMin),
        endTime: minutesToTime(eMin),
        durationHours: Number((sub.durationMins / 60).toFixed(2)),
        priority: sub.priority,
        topicGoal: topicName,
        reminderMinutesBefore: 10,
        scheduleType: "weekly",
        breakAfterMins: breakMins,
      });

      remainingTotalOpenings = Math.max(0, remainingTotalOpenings - 1);
    }

    dayInfo.slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (dayInfo.slots.length > 0) {
      dayInfo.slots[dayInfo.slots.length - 1].breakAfterMins = 0;
    }
  });

  const missingAfterWeek = configuredSubjects.filter((s) => s.assignedCount === 0);
  if (missingAfterWeek.length > 0) {
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    const missingStr = missingAfterWeek
      .map((s) => `${escapeHtml(s.name)} (${s.priority}, ${s.durationMins}m)`)
      .join(", ");
    showAiFitWarning(
      "Could Not Fit All Selected Subjects in Weekly Schedule",
      `Unable to schedule every selected subject cleanly within your Monday–Sunday availability (${formatTime12h(startStr)} – ${formatTime12h(endStr)}) and ${breakMins}m breaks.<br>Unplaced: <strong>${missingStr}</strong>. Please increase your daily availability or shorten priority study durations.`
    );
    showToast("Some subjects could not fit in the weekly schedule.");
    return;
  }

  const generated = dayStates.flatMap((d) => d.slots);
  aiScheduleMeta = {
    scheduleType: "weekly",
    breakMins,
    targetDate: "",
    weekStart: weekStartKey,
  };
  pendingAiSlots = generated;
  renderAiPreviewList();
  showToast(`Generated Monday–Sunday Weekly Schedule (${generated.length} sessions)!`);
}

// ==================== STUDY GOALS ====================
function renderGoals() {
  goalsCountPill.textContent = `${goals.length} ${goals.length === 1 ? "Goal" : "Goals"}`;
  const { dailyPct, weeklyPct } = computeGoalMetrics();
  goalsDailyPct.textContent = `${dailyPct}%`;
  goalsDailyBar.style.width = `${dailyPct}%`;
  goalsWeeklyPct.textContent = `${weeklyPct}%`;
  goalsWeeklyBar.style.width = `${weeklyPct}%`;

  goalsListEl.innerHTML = "";

  if (goals.length === 0) {
    goalsListEl.innerHTML = `
      <div class="empty-state-box">
        <div class="empty-illustration" aria-hidden="true">🎯</div>
        <h4>No study goals yet</h4>
        <p>Create a daily or weekly study goal to track your milestones.</p>
      </div>
    `;
    return;
  }

  goals.forEach((goal) => {
    const card = document.createElement("div");
    card.className = `item-card ${goal.completed ? "item-done" : ""}`;

    const pct = Math.min(
      100,
      Math.round((Number(goal.loggedHours || 0) / Math.max(0.5, Number(goal.targetHours || 1))) * 100)
    );

    const top = document.createElement("div");
    top.className = "item-card-top";

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="item-title-row">
        <strong>${escapeHtml(goal.title)}</strong>
        <span class="item-tag">${escapeHtml(goal.type || "Weekly")}</span>
      </div>
      <div class="item-meta">
        ${goal.subjectName ? `${escapeHtml(goal.subjectName)} • ` : ""}${Number(goal.loggedHours || 0)}h / ${Number(goal.targetHours || 1)}h (${pct}%)${goal.deadline ? ` • Due ${escapeHtml(goal.deadline)}` : ""}
      </div>
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const logBtn = document.createElement("button");
    logBtn.type = "button";
    logBtn.className = "icon-action-btn";
    logBtn.textContent = "+0.5h";
    logBtn.title = "Log 30 minutes toward this goal";
    logBtn.addEventListener("click", async () => {
      try {
        const nextLogged = Number(goal.loggedHours || 0) + 0.5;
        const reached = nextLogged >= Number(goal.targetHours || 1);
        await updateGoal(currentUser.uid, goal.id, {
          loggedHours: nextLogged,
          completed: reached || Boolean(goal.completed),
          completedDate: reached ? getTodayDateKey() : goal.completedDate || "",
        });
        await recordStudyCompletionDelta(currentUser.uid, getTodayDateKey(), 0.5, 0);
        showToast("Logged +0.5h toward goal!");
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "icon-action-btn";
    toggleBtn.textContent = goal.completed ? "Reopen" : "Complete";
    toggleBtn.addEventListener("click", async () => {
      try {
        const nextState = !goal.completed;
        await updateGoal(currentUser.uid, goal.id, {
          completed: nextState,
          completedDate: nextState ? getTodayDateKey() : "",
        });
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-action-btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      try {
        await deleteGoal(currentUser.uid, goal.id);
        showToast("Goal deleted.");
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    actions.appendChild(logBtn);
    actions.appendChild(toggleBtn);
    actions.appendChild(delBtn);

    top.appendChild(left);
    top.appendChild(actions);

    const barTrack = document.createElement("div");
    barTrack.className = "zero-bar-track";
    barTrack.innerHTML = `<div class="zero-bar-fill" style="width: ${goal.completed ? 100 : pct}%;"></div>`;

    card.appendChild(top);
    card.appendChild(barTrack);
    goalsListEl.appendChild(card);
  });
}

// ==================== AUTOMATIC TASK REMINDERS ====================
function playReminderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

async function registerNotificationServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    if (swStatusNote) {
      swStatusNote.textContent =
        "Service Worker notifications are unsupported in this browser; in-app alerts remain active.";
    }
    return null;
  }

  try {
    swRegistration = await navigator.serviceWorker.register("./sw.js");
    if (swStatusNote) {
      if ("Notification" in window && Notification.permission === "granted") {
        swStatusNote.textContent =
          "Service Worker active. Desktop notifications fire while this site or browser is open; full closed-browser push requires a backend Web Push server.";
      } else {
        swStatusNote.textContent =
          "Service Worker registered. Click 'Enable Browser Alerts' to allow desktop notifications while the app runs.";
      }
    }
    return swRegistration;
  } catch {
    if (swStatusNote) {
      swStatusNote.textContent =
        "Service Worker requires HTTP/HTTPS origin (e.g. localhost); in-app alerts remain active.";
    }
    return null;
  }
}

function triggerReminderNotification(title, desc) {
  activeBannerReminder = { title, desc };
  reminderLiveTitle.textContent = title;
  reminderLiveDesc.textContent = desc;
  reminderLiveBanner.classList.remove("hidden");
  playReminderChime();

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      if (swRegistration && swRegistration.showNotification) {
        swRegistration.showNotification(title, {
          body: desc,
          tag: "smart-study-reminder",
          renotify: true,
        });
      } else {
        new Notification(title, { body: desc });
      }
    } catch {
      // Ignore notification errors
    }
  }
}

function checkDueReminders() {
  if (!currentUser) return;
  const now = new Date();
  const todayKey = getTodayDateKey(now);
  const todayName = getTodayWeekdayName();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const nowHHMM = minutesToTime(nowMins);

  // 1. Check custom reminders
  reminders.forEach((rem) => {
    if (rem.enabled === false) return;
    if (rem.day !== "Every Day" && rem.day !== todayName) return;
    if (rem.remindTime !== nowHHMM) return;

    const triggerKey = `rem:${rem.id}:${todayKey}:${nowHHMM}`;
    if (triggeredReminderKeys.has(triggerKey) || rem.lastTriggeredKey === triggerKey) return;

    triggeredReminderKeys.add(triggerKey);
    triggerReminderNotification(
      `Reminder: ${rem.title}`,
      rem.notes || `Scheduled for ${formatTime12h(rem.remindTime)}`
    );
    updateReminder(currentUser.uid, rem.id, { lastTriggeredKey: triggerKey }).catch(() => {});
  });

  // 2. Check automatic AI weekly study timetable reminders
  timetableSlots.forEach((slot) => {
    const matchesToday = slot.date ? slot.date === todayKey : slot.day === todayName;
    if (slot.completed || !matchesToday) return;
    const offset = Number(slot.reminderMinutesBefore ?? 10);
    if (offset < 0) return;

    const triggerMins = timeToMinutes(slot.startTime) - offset;
    if (triggerMins !== nowMins) return;

    const triggerKey = `slot:${slot.id}:${todayKey}:${nowHHMM}`;
    if (triggeredReminderKeys.has(triggerKey)) return;

    triggeredReminderKeys.add(triggerKey);
    triggerReminderNotification(
      `Upcoming Study: ${slot.subjectName}`,
      offset === 0
        ? `Starting now at ${formatTime12h(slot.startTime)} • Topic: ${slot.topicGoal || "Core Practice"}`
        : `Starts in ${offset} min (${formatTime12h(slot.startTime)}) • Topic: ${slot.topicGoal || "Core Practice"}`
    );
  });

  // 3. Check Personal Timetable reminders
  personalActivities.forEach((act) => {
    if (act.completed || act.date !== todayKey) return;
    const offset = Number(act.reminderMinutesBefore ?? 10);
    if (offset < 0) return;

    const triggerMins = timeToMinutes(act.startTime) - offset;
    if (triggerMins !== nowMins) return;

    const triggerKey = `personal:${act.id}:${todayKey}:${nowHHMM}`;
    if (triggeredReminderKeys.has(triggerKey)) return;

    triggeredReminderKeys.add(triggerKey);
    triggerReminderNotification(
      `Personal Activity: ${act.title}`,
      offset === 0
        ? `${act.category} starting now at ${formatTime12h(act.startTime)}`
        : `${act.category} starts in ${offset} min (${formatTime12h(act.startTime)})`
    );
  });

  // 4. Check Academic Calendar timed periods/events (10 min before)
  getTodayAcademicEntries(todayKey, todayName).forEach((entry) => {
    if (entry.allDay) return;
    const triggerMins = timeToMinutes(entry.startTime) - 10;
    if (triggerMins !== nowMins) return;

    const triggerKey = `acad:${entry.id}:${todayKey}:${nowHHMM}`;
    if (triggeredReminderKeys.has(triggerKey)) return;

    triggeredReminderKeys.add(triggerKey);
    triggerReminderNotification(
      `Academic: ${entry.title}`,
      `${entry.type} starts in 10 min (${formatTime12h(entry.startTime)})${entry.location ? ` • ${entry.location}` : ""}`
    );
  });

  // 5. Check snoozed reminders
  const dueSnoozed = snoozedReminders.filter((item) => item.fireAt <= Date.now());
  if (dueSnoozed.length > 0) {
    snoozedReminders = snoozedReminders.filter((item) => item.fireAt > Date.now());
    dueSnoozed.forEach((item) => {
      triggerReminderNotification(`Snoozed Reminder: ${item.title}`, item.desc);
    });
  }

  // 6. Check missed / overdue tasks (notify once per missed task per day)
  const overdueTasks = getOverdueTasks();
  overdueTasks.forEach((task) => {
    const triggerKey = `missed:${task.kind}:${task.id}:${todayKey}`;
    if (triggeredReminderKeys.has(triggerKey)) return;

    triggeredReminderKeys.add(triggerKey);
    triggerReminderNotification(
      `Missed Task: ${task.title}`,
      `Scheduled ${task.timeLabel}. Open Reminders or Timetable to mark completed.`
    );
  });

  renderPendingAndOverdueTasks();
}

function renderPendingAndOverdueTasks() {
  if (!pendingOverdueList || !overdueCountPill) return;

  const todayKey = getTodayDateKey();
  const todayName = getTodayWeekdayName();
  const nowHHMM = minutesToTime(new Date().getHours() * 60 + new Date().getMinutes());

  const overdue = getOverdueTasks();
  const overdueKeys = new Set(overdue.map((item) => `${item.kind}:${item.id}`));

  const pendingItems = [];
  timetableSlots.forEach((slot) => {
    const matchesToday = slot.date ? slot.date === todayKey : slot.day === todayName;
    if (!slot.completed && matchesToday && !overdueKeys.has(`ai:${slot.id}`) && slot.endTime >= nowHHMM) {
      pendingItems.push({
        kind: "ai",
        id: slot.id,
        title: `${slot.subjectName}: ${slot.topicGoal || "Core Practice"}`,
        timeLabel: `${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)}`,
        raw: slot,
      });
    }
  });

  personalActivities.forEach((act) => {
    if (!act.completed && act.date === todayKey && !overdueKeys.has(`personal:${act.id}`) && act.endTime >= nowHHMM) {
      pendingItems.push({
        kind: "personal",
        id: act.id,
        title: `${act.title} (${act.category})`,
        timeLabel: `${formatTime12h(act.startTime)} – ${formatTime12h(act.endTime)}`,
        raw: act,
      });
    }
  });

  goals.forEach((g) => {
    if (!g.completed && !overdueKeys.has(`goal:${g.id}`)) {
      pendingItems.push({
        kind: "goal",
        id: g.id,
        title: `Goal: ${g.title}`,
        timeLabel: g.deadline ? `Due ${g.deadline}` : `${g.type || "Daily"} Target`,
        raw: g,
      });
    }
  });

  overdueCountPill.textContent = `${overdue.length} Overdue`;
  pendingOverdueList.innerHTML = "";

  const combined = [
    ...overdue.map((item) => ({ ...item, isOverdue: true })),
    ...pendingItems.map((item) => ({ ...item, isOverdue: false })),
  ];

  if (combined.length === 0) {
    pendingOverdueList.innerHTML = `
      <div class="empty-state-box">
        <h4>All caught up!</h4>
        <p>No pending or overdue study sessions right now.</p>
      </div>
    `;
    return;
  }

  combined.forEach((task) => {
    const card = document.createElement("div");
    card.className = `item-card ${task.isOverdue ? "overdue-card" : ""}`;

    const top = document.createElement("div");
    top.className = "item-card-top";

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="item-title-row">
        <strong>${escapeHtml(task.title)}</strong>
        <span class="item-tag ${task.isOverdue ? "priority-High" : ""}">${task.isOverdue ? "Overdue" : "Pending"}</span>
      </div>
      <div class="item-meta">${escapeHtml(task.timeLabel)}</div>
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const completeBtn = document.createElement("button");
    completeBtn.type = "button";
    completeBtn.className = "mark-complete-btn";
    completeBtn.textContent = "Mark Completed";
    completeBtn.addEventListener("click", async () => {
      completeBtn.disabled = true;
      try {
        if (task.kind === "ai") {
          await toggleSlotCompletion(task.raw, true);
        } else if (task.kind === "personal") {
          await togglePersonalCompletion(task.raw, true);
        } else if (task.kind === "goal") {
          await updateGoal(currentUser.uid, task.id, { completed: true });
          showToast(`Completed goal "${task.raw.title}"!`);
        }
        renderPendingAndOverdueTasks();
      } catch (err) {
        showFirestoreDiagnostic(err);
      } finally {
        completeBtn.disabled = false;
      }
    });

    actions.appendChild(completeBtn);
    top.appendChild(left);
    top.appendChild(actions);
    card.appendChild(top);
    pendingOverdueList.appendChild(card);
  });
}

function renderReminders() {
  remindersCountPill.textContent = `${reminders.length} ${reminders.length === 1 ? "Reminder" : "Reminders"}`;
  remindersListEl.innerHTML = "";

  if ("Notification" in window && Notification.permission === "granted") {
    enableBrowserNotifBtn.textContent = "Browser Alerts Enabled";
    enableBrowserNotifBtn.disabled = true;
    if (swStatusNote && swRegistration) {
      swStatusNote.textContent =
        "Service Worker active. Desktop notifications fire while this site or browser is open; full closed-browser push requires a backend Web Push server.";
    }
  } else {
    enableBrowserNotifBtn.textContent = "Enable Browser Alerts";
    enableBrowserNotifBtn.disabled = false;
  }

  renderPendingAndOverdueTasks();

  if (reminders.length === 0) {
    remindersListEl.innerHTML = `
      <div class="empty-state-box">
        <div class="empty-illustration" aria-hidden="true">🔔</div>
        <h4>No custom reminders yet</h4>
        <p>Timetable slots still remind you automatically before their start time.</p>
      </div>
    `;
    return;
  }

  reminders.forEach((rem) => {
    const card = document.createElement("div");
    card.className = `item-card ${rem.enabled === false ? "item-done" : ""}`;

    const top = document.createElement("div");
    top.className = "item-card-top";

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="item-title-row">
        <strong>${escapeHtml(rem.title)}</strong>
        <span class="item-tag">${escapeHtml(rem.day)} • ${formatTime12h(rem.remindTime)}</span>
        ${rem.source === "auto-session" ? '<span class="item-tag">Auto Session</span>' : ""}
      </div>
      ${rem.notes ? `<div class="item-meta">${escapeHtml(rem.notes)}</div>` : ""}
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "icon-action-btn";
    toggleBtn.textContent = rem.enabled === false ? "Enable" : "Pause";
    toggleBtn.addEventListener("click", async () => {
      try {
        await updateReminder(currentUser.uid, rem.id, {
          enabled: rem.enabled === false,
        });
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-action-btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      try {
        await deleteReminder(currentUser.uid, rem.id);
        showToast("Reminder deleted.");
      } catch (err) {
        showFirestoreDiagnostic(err);
      }
    });

    actions.appendChild(toggleBtn);
    actions.appendChild(delBtn);

    top.appendChild(left);
    top.appendChild(actions);
    card.appendChild(top);
    remindersListEl.appendChild(card);
  });
}

// ==================== STUDY PROGRESS ANALYTICS ====================
function renderAnalytics() {
  const completedAi = timetableSlots.filter((s) => s.completed);
  const personalSelfStudy = personalActivities.filter((p) => p.category === "Self-Study");
  const completedPersonalStudy = personalSelfStudy.filter((p) => p.completed);

  const completedSessions = completedAi.length + completedPersonalStudy.length;
  const totalSessions = timetableSlots.length + personalSelfStudy.length;
  const completedGoals = goals.filter((g) => g.completed).length;
  const totalGoals = goals.length;
  const plannedWeeklyHours =
    timetableSlots.reduce((sum, s) => sum + Number(s.durationHours || 0), 0) +
    personalSelfStudy.reduce((sum, p) => sum + Number(p.durationHours || 0), 0);

  const avgQuizPct =
    quizResults.length === 0
      ? 0
      : Math.round(
          quizResults.reduce((sum, r) => sum + Number(r.percentage || 0), 0) /
            quizResults.length
        );

  analyticsCompletedSessions.textContent = `${completedSessions} / ${totalSessions}`;
  analyticsGoalsDone.textContent = `${completedGoals} / ${totalGoals}`;
  analyticsPlannedHours.textContent = formatHoursLabel(plannedWeeklyHours);
  if (analyticsQuizAvg) analyticsQuizAvg.textContent = `${avgQuizPct}%`;

  // Weekly Bar Chart (Completed hours per day)
  const completedByDay = {};
  DAYS_ORDER.forEach((d) => {
    completedByDay[d] = 0;
  });
  completedAi.forEach((s) => {
    if (completedByDay[s.day] !== undefined) {
      completedByDay[s.day] += Number(s.durationHours || 0);
    }
  });
  completedPersonalStudy.forEach((p) => {
    const dayName = getWeekdayFromDateKey(p.date);
    if (completedByDay[dayName] !== undefined) {
      completedByDay[dayName] += Number(p.durationHours || 0);
    }
  });

  const maxDayHours = Math.max(1, ...Object.values(completedByDay));
  analyticsWeeklyChart.innerHTML = "";
  DAYS_ORDER.forEach((day) => {
    const hrs = Number(completedByDay[day].toFixed(1));
    const pct = Math.round((hrs / maxDayHours) * 100);
    const col = document.createElement("div");
    col.className = "chart-day-col";
    col.innerHTML = `
      <span class="chart-hours-label">${hrs}h</span>
      <div class="chart-bar-wrap">
        <div class="chart-bar-fill" style="height: ${pct}%;"></div>
      </div>
      <span class="chart-day-name">${day.slice(0, 3)}</span>
    `;
    analyticsWeeklyChart.appendChild(col);
  });

  // Subject Breakdown Bars
  analyticsSubjectBars.innerHTML = "";
  if (subjects.length === 0) {
    analyticsSubjectBars.innerHTML = `
      <div class="empty-state-box">
        <h4>No subject analytics yet</h4>
        <p>Add subjects and complete study sessions to see per-subject progress.</p>
      </div>
    `;
  } else {
    subjects.forEach((sub) => {
      const completedForSub = timetableSlots
        .filter((s) => s.completed && (s.subjectId === sub.id || s.subjectName === sub.name))
        .reduce((sum, s) => sum + Number(s.durationHours || 0), 0);
      const target = Math.max(1, Number(sub.weeklyTargetHours || 1));
      const pct = Math.min(100, Math.round((completedForSub / target) * 100));

      const row = document.createElement("div");
      row.className = "subject-bar-row";
      row.innerHTML = `
        <div class="subject-bar-top">
          <span>${escapeHtml(sub.name)}</span>
          <span>${Number(completedForSub.toFixed(1))}h / ${target}h (${pct}%)</span>
        </div>
        <div class="zero-bar-track">
          <div class="zero-bar-fill" style="width: ${pct}%; background: ${escapeHtml(sub.color || "#6D5DFB")};"></div>
        </div>
      `;
      analyticsSubjectBars.appendChild(row);
    });
  }

  // Quiz History
  if (quizHistoryPill && quizHistoryList) {
    quizHistoryPill.textContent = `${quizResults.length} ${quizResults.length === 1 ? "Quiz" : "Quizzes"}`;
    quizHistoryList.innerHTML = "";

    if (quizResults.length === 0) {
      quizHistoryList.innerHTML = `
        <div class="empty-state-box">
          <h4>No topic quizzes taken yet</h4>
          <p>Mark any study session as completed and click "Take Quiz" to test your mastery.</p>
        </div>
      `;
    } else {
      quizResults.slice(0, 12).forEach((res) => {
        const card = document.createElement("div");
        card.className = "item-card";
        card.innerHTML = `
          <div class="item-card-top">
            <div>
              <div class="item-title-row">
                <strong>${escapeHtml(res.topicName)}</strong>
                <span class="item-tag">${escapeHtml(res.subjectName)}</span>
                <span class="item-tag ${res.percentage < 70 ? "priority-High" : ""}">${res.score}/${res.totalQuestions} (${res.percentage}%)</span>
              </div>
              <div class="item-meta">Source: ${escapeHtml(res.sourceLabel || "Question Bank")}</div>
            </div>
          </div>
        `;
        quizHistoryList.appendChild(card);
      });
    }
  }

  // Weak Topics (< 70%)
  if (weakTopicsList) {
    const weakTopics = computeWeakTopics();
    weakTopicsList.innerHTML = "";

    if (quizResults.length === 0) {
      weakTopicsList.innerHTML = `
        <div class="empty-state-box">
          <h4>No weak topics flagged</h4>
          <p>Topics scoring below 70% will appear here automatically for focused revision.</p>
        </div>
      `;
    } else if (weakTopics.length === 0) {
      weakTopicsList.innerHTML = `
        <div class="empty-state-box">
          <h4>Strong mastery across tested topics!</h4>
          <p>Every topic you have been quizzed on has an average score of 70% or higher.</p>
        </div>
      `;
    } else {
      weakTopics.forEach((wt) => {
        const card = document.createElement("div");
        card.className = "item-card overdue-card";

        const top = document.createElement("div");
        top.className = "item-card-top";
        top.innerHTML = `
          <div>
            <div class="item-title-row">
              <strong>${escapeHtml(wt.topicName)}</strong>
              <span class="item-tag">${escapeHtml(wt.subjectName)}</span>
              <span class="item-tag priority-High">Avg ${wt.avgPct}%</span>
            </div>
            <div class="item-meta">${wt.attempts} quiz ${wt.attempts === 1 ? "attempt" : "attempts"} — recommended for extra revision</div>
          </div>
        `;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "take-quiz-btn";
        btn.textContent = "Retake Quiz";
        btn.addEventListener("click", () => {
          openTopicQuiz({
            subjectId: wt.subjectId,
            subjectName: wt.subjectName,
            topicName: wt.topicName,
          });
        });

        top.appendChild(btn);
        card.appendChild(top);
        weakTopicsList.appendChild(card);
      });
    }
  }
}

// ==================== TOPIC QUIZ ENGINE ====================
async function openTopicQuiz({ subjectId = "", subjectName, topicName }) {
  if (!currentUser) return;

  quizModalTitle.textContent = `Topic Quiz: ${topicName || subjectName}`;
  quizTopicSub.textContent = `${subjectName} • Preparing topic questions...`;
  quizSourceBadge.textContent = "Loading Questions...";
  quizActiveView.classList.remove("hidden");
  quizResultsView.classList.add("hidden");
  quizFeedbackBox.classList.add("hidden");
  quizNextBtn.disabled = true;
  quizOptionsWrap.innerHTML = "";
  quizQuestionText.textContent = "Loading topic-matched multiple choice questions...";
  quizModal.classList.remove("hidden");

  const generated = await generateTopicQuiz({
    subjectName,
    topicName: topicName || subjectName,
    geminiApiKey: userProfile.geminiApiKey || "",
  });

  activeQuizSession = {
    subjectId,
    subjectName,
    topicName: topicName || subjectName,
    sourceLabel: generated.sourceLabel,
    questions: generated.questions,
    currentIndex: 0,
    score: 0,
    answered: false,
  };

  quizSourceBadge.textContent = generated.sourceLabel;
  quizTopicSub.textContent = `${subjectName} • ${topicName || subjectName} (${generated.questions.length} MCQs)`;
  renderQuizQuestion();
}

function renderQuizQuestion() {
  if (!activeQuizSession) return;
  const { questions, currentIndex, score } = activeQuizSession;
  const qItem = questions[currentIndex];
  const total = questions.length;

  activeQuizSession.answered = false;
  quizProgressLabel.textContent = `Question ${currentIndex + 1} of ${total}`;
  quizRunningScore.textContent = `Score: ${score}`;
  quizProgressBar.style.width = `${Math.round(((currentIndex + 1) / total) * 100)}%`;
  quizQuestionText.textContent = qItem.q;
  quizFeedbackBox.classList.add("hidden");
  quizFeedbackBox.className = "quiz-feedback-box hidden";
  quizNextBtn.disabled = true;
  quizNextBtn.textContent =
    currentIndex === total - 1 ? "Finish & Save Quiz" : "Next Question →";

  quizOptionsWrap.innerHTML = "";
  qItem.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option-btn";
    btn.textContent = `${String.fromCharCode(65 + idx)}. ${optText}`;
    btn.addEventListener("click", () => handleQuizOptionSelect(idx));
    quizOptionsWrap.appendChild(btn);
  });
}

function handleQuizOptionSelect(selectedIndex) {
  if (!activeQuizSession || activeQuizSession.answered) return;
  activeQuizSession.answered = true;

  const qItem = activeQuizSession.questions[activeQuizSession.currentIndex];
  const isCorrect = selectedIndex === qItem.answerIndex;
  if (isCorrect) {
    activeQuizSession.score += 1;
  }

  quizRunningScore.textContent = `Score: ${activeQuizSession.score}`;
  const optionBtns = quizOptionsWrap.querySelectorAll(".quiz-option-btn");
  optionBtns.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === qItem.answerIndex) {
      btn.classList.add("opt-correct");
    } else if (idx === selectedIndex && !isCorrect) {
      btn.classList.add("opt-wrong");
    }
  });

  quizFeedbackBox.classList.remove("hidden");
  quizFeedbackBox.classList.toggle("feedback-ok", isCorrect);
  quizFeedbackBox.classList.toggle("feedback-bad", !isCorrect);
  quizFeedbackBox.innerHTML = `
    <strong>${isCorrect ? "✓ Correct!" : "✕ Incorrect."}</strong>
    ${escapeHtml(qItem.explanation || "")}
  `;
  quizNextBtn.disabled = false;
}

async function finishTopicQuiz() {
  if (!activeQuizSession || !currentUser) return;

  const { subjectId, subjectName, topicName, sourceLabel, score, questions } =
    activeQuizSession;
  const totalQuestions = questions.length;
  const percentage = Math.round((score / Math.max(1, totalQuestions)) * 100);

  quizActiveView.classList.add("hidden");
  quizResultsView.classList.remove("hidden");
  quizFinalPct.textContent = `${percentage}%`;
  quizFinalRatio.textContent = `${score} / ${totalQuestions}`;

  if (percentage >= 80) {
    quizResultHeading.textContent = "Excellent Topic Mastery!";
    quizResultMessage.textContent = `You scored ${percentage}% on ${topicName}. Keep up the momentum!`;
  } else if (percentage >= 70) {
    quizResultHeading.textContent = "Good Job — Solid Understanding";
    quizResultMessage.textContent = `You scored ${percentage}% on ${topicName}. Review missed concepts to hit 90%+.`;
  } else {
    quizResultHeading.textContent = "Needs Extra Revision";
    quizResultMessage.textContent = `You scored ${percentage}% on ${topicName}. Marked under Weak Topics (<70%) for focused review.`;
  }

  try {
    await saveQuizResult(currentUser.uid, {
      subjectId,
      subjectName,
      topicName,
      score,
      totalQuestions,
      percentage,
      sourceLabel,
    });
    showToast(`Quiz saved (${percentage}%) to Firestore!`);
  } catch (err) {
    showFirestoreDiagnostic(err);
  }
}

function renderAllDashboardModules() {
  renderProfileForm();
  renderAcademicCalendar();
  renderPersonalTimetable();
  renderSubjects();
  renderWeeklyTimetable();
  renderGoals();
  renderReminders();
  renderAnalytics();
  renderDashboardOverview();
}

// ==================== FIRESTORE SUBSCRIPTION LIFECYCLE ====================
function detachFirestoreSubscriptions() {
  firestoreUnsubs.forEach((unsub) => {
    try {
      unsub();
    } catch {
      // Ignore cleanup errors
    }
  });
  firestoreUnsubs = [];
  subscribedUid = null;
  clearInterval(reminderTimerId);
  reminderTimerId = null;
}

function resetInMemoryDataToZero() {
  userProfile = { ...DEFAULT_PROFILE };
  academicEntries = [];
  personalActivities = [];
  subjects = [];
  timetableSlots = [];
  goals = [];
  reminders = [];
  studyLogs = [];
  quizResults = [];
  pendingAiSlots = [];
  selectedScheduleType = "";
  aiScheduleMeta = { scheduleType: "", breakMins: 5, targetDate: "", weekStart: "" };
  aiSubjectsTouched = false;
  aiDraftSubjects = Array.from({ length: 9 }, (_, idx) => ({
    name: "",
    priority: "Medium",
    subjectId: "",
    color: SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length],
    topicGoal: "Core Concepts & Practice",
  }));
  snoozedReminders = [];
  triggeredReminderKeys.clear();
  activeBannerReminder = null;
  activeQuizSession = null;
  quizModal.classList.add("hidden");
  reminderLiveBanner.classList.add("hidden");
  aiPreviewContainer.classList.add("hidden");
  setAiScheduleType("");
  renderDynamicSubjectInputs();
  clearFirestoreDiagnostic();
}

async function startFirestoreForUser(user) {
  if (!user || subscribedUid === user.uid) return;
  detachFirestoreSubscriptions();
  resetInMemoryDataToZero();
  subscribedUid = user.uid;

  try {
    const initialProfile = await ensureUserProfile(user);
    if (initialProfile) {
      userProfile = { ...DEFAULT_PROFILE, ...initialProfile };
    }
    clearFirestoreDiagnostic();
  } catch (err) {
    showFirestoreDiagnostic(err);
  }

  const onErr = (err) => showFirestoreDiagnostic(err);

  firestoreUnsubs = [
    subscribeUserProfile(
      user.uid,
      (data) => {
        if (data) userProfile = { ...DEFAULT_PROFILE, ...data };
        renderProfileForm();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeAcademicCalendar(
      user.uid,
      (items) => {
        academicEntries = items;
        renderAcademicCalendar();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribePersonalTimetable(
      user.uid,
      (items) => {
        personalActivities = items;
        renderPersonalTimetable();
        renderReminders();
        renderAnalytics();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeSubjects(
      user.uid,
      (items) => {
        subjects = items;
        renderSubjects();
        renderAnalytics();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeTimetable(
      user.uid,
      (items) => {
        timetableSlots = items;
        renderWeeklyTimetable();
        renderReminders();
        renderAnalytics();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeGoals(
      user.uid,
      (items) => {
        goals = items;
        renderGoals();
        renderReminders();
        renderAnalytics();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeReminders(
      user.uid,
      (items) => {
        reminders = items;
        renderReminders();
      },
      onErr
    ),
    subscribeStudyLogs(
      user.uid,
      (items) => {
        studyLogs = items;
        renderGoals();
        renderDashboardOverview();
      },
      onErr
    ),
    subscribeQuizResults(
      user.uid,
      (items) => {
        quizResults = items;
        renderAnalytics();
        renderDashboardOverview();
      },
      onErr
    ),
  ];

  checkDueReminders();
  reminderTimerId = setInterval(checkDueReminders, 20000);
}

// ==================== SCREEN & ROUTE GUARD ====================
function clearProtectedUI() {
  stopCameraStream();
  detachFirestoreSubscriptions();
  resetInMemoryDataToZero();
  photoModal.classList.add("hidden");
  logoutModal.classList.add("hidden");
  welcomeStudentName.textContent = "Student";
  userDisplayName.textContent = "Student";
  userDisplayEmail.textContent = "";
  heroStudentName.textContent = "Student";
  detailProvider.textContent = "—";
  detailLoginTime.textContent = "—";
  logoutUserEmail.textContent = "your account";
  renderProfileAvatars("Student", null);
  renderAllDashboardModules();
}

function openWelcomeSuccessScreen(user, pushRoute = true) {
  currentUser = user;
  welcomeStudentName.textContent = getDisplayName(user);
  if (pushRoute && window.location.hash !== "#welcome-success") {
    history.pushState({ route: "welcome-success" }, "", "#welcome-success");
  }
  switchScreen(welcomeSuccessScreen);
}

function openDashboard(user, pushRoute = true) {
  currentUser = user;
  const displayName = getDisplayName(user);
  const provider = getProviderLabel(user);

  authMethodLabel.textContent =
    provider === "Google" ? "Google Verified" : "Email Verified";
  detailProvider.textContent =
    provider === "Google" ? "Firebase Google Auth" : "Firebase Email Auth";
  detailLoginTime.textContent = formatLoginTime(user.metadata?.lastSignInTime);
  logoutUserEmail.textContent = user.email || "your account";
  dashDateLabel.textContent = formatTodayDate();

  renderAllDashboardModules();
  startFirestoreForUser(user);

  if (pushRoute && window.location.hash !== "#dashboard") {
    history.pushState({ route: "dashboard" }, "", "#dashboard");
  }
  switchScreen(appScreen);
}

function navigateToLogin(showLoggedOutNotice = false, replaceHistory = false) {
  clearProtectedUI();
  logoutBanner.classList.toggle("hidden", !showLoggedOutNotice);
  if (window.location.hash !== "#login") {
    if (replaceHistory) {
      history.replaceState({ route: "login" }, "", "#login");
    } else {
      history.pushState({ route: "login" }, "", "#login");
    }
  }
  switchScreen(authScreen);
}

function enforceRouteProtection() {
  const hash = window.location.hash || "#welcome";
  const activeUser = currentUser || getCurrentAuthUser();
  const isAuthed = Boolean(activeUser && isUserVerifiedForDashboard(activeUser));

  if (hash === "#dashboard") {
    if (!isAuthed) {
      if (authResolved) {
        navigateToLogin(false, true);
        showAuthAlert("Please sign in to access your dashboard.");
      }
      return;
    }
    openDashboard(activeUser, false);
    return;
  }

  if (hash === "#welcome-success") {
    if (!isAuthed) {
      if (authResolved) {
        navigateToLogin(false, true);
        showAuthAlert("Please sign in to continue.");
      }
      return;
    }
    openWelcomeSuccessScreen(activeUser, false);
    return;
  }

  if (hash === "#login") {
    if (isAuthed) {
      openDashboard(activeUser, true);
      return;
    }
    switchScreen(authScreen);
    return;
  }

  switchScreen(splashScreen);
}

async function performLogout() {
  confirmLogoutBtn.disabled = true;
  welcomeLogoutBtn.disabled = true;
  try {
    detachFirestoreSubscriptions();
    await logout();
    currentUser = null;
    clearProtectedUI();
    clearAuthAlert();
    loginPasswordInput.value = "";
    setAuthMode("signin");
    logoutBanner.classList.remove("hidden");

    history.replaceState({ route: "login", loggedOut: true }, "", "#login");
    history.pushState({ route: "login", loggedOut: true }, "", "#login");
    switchScreen(authScreen);
    showToast("Logged out safely via Firebase Auth.");
  } catch {
    showToast("Could not complete logout. Please try again.");
  } finally {
    confirmLogoutBtn.disabled = false;
    welcomeLogoutBtn.disabled = false;
  }
}

// ==================== EVENT LISTENERS ====================
replayIntroBtn.addEventListener("click", playOpeningAnimation);

getStartBtn.addEventListener("click", () => {
  const activeUser = currentUser || getCurrentAuthUser();
  if (activeUser && isUserVerifiedForDashboard(activeUser)) {
    openWelcomeSuccessScreen(activeUser, true);
    return;
  }
  clearAuthAlert();
  logoutBanner.classList.add("hidden");
  history.pushState({ route: "login" }, "", "#login");
  switchScreen(authScreen);
});

backToSplashBtn.addEventListener("click", () => {
  history.pushState({ route: "welcome" }, "", "#welcome");
  switchScreen(splashScreen);
});

tabSignin.addEventListener("click", () => setAuthMode("signin"));
tabRegister.addEventListener("click", () => setAuthMode("register"));

googleContinueBtn.addEventListener("click", async () => {
  clearAuthAlert();
  logoutBanner.classList.add("hidden");
  setAuthBusy(true, "Connecting Google...");
  suppressAuthObserver = true;

  try {
    const res = await loginWithGoogle(staySignedInCheckbox.checked);
    if (!res.ok) {
      showAuthAlert(res.message, "error");
      return;
    }
    openWelcomeSuccessScreen(res.user, true);
    showToast(`Signed in with Google as ${res.user.displayName || res.user.email}`);
  } finally {
    suppressAuthObserver = false;
    setAuthBusy(false);
  }
});

manualLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearAuthAlert();
  logoutBanner.classList.add("hidden");

  const name = loginNameInput.value;
  const email = loginEmailInput.value;
  const password = loginPasswordInput.value;

  if (authMode === "register") {
    setAuthBusy(true, "Creating Account...");
    suppressAuthObserver = true;
    try {
      const res = await registerWithEmail({ name, email, password });
      if (!res.ok) {
        showAuthAlert(res.message, "error");
        return;
      }

      loginNameInput.value = "";
      loginPasswordInput.value = "";
      setAuthMode("signin");
      loginEmailInput.value = res.email;
      showAuthAlert(
        `Verification link sent to ${res.email}. Please verify your email in your inbox before signing in.`,
        "success"
      );
      showToast("Verification email sent!");
    } finally {
      suppressAuthObserver = false;
      setAuthBusy(false);
    }
    return;
  }

  setAuthBusy(true, "Signing In...");
  suppressAuthObserver = true;
  try {
    const res = await loginWithEmail({
      email,
      password,
      staySignedIn: staySignedInCheckbox.checked,
    });

    if (!res.ok) {
      if (res.unverified) {
        showAuthAlert(res.message, "error", true);
        return;
      }
      if (res.isCredentialError) {
        switchScreen(errorScreen);
        return;
      }
      showAuthAlert(res.message, "error");
      return;
    }

    openWelcomeSuccessScreen(res.user, true);
    showToast(`Signed in securely as ${res.user.displayName || res.user.email}`);
  } finally {
    suppressAuthObserver = false;
    setAuthBusy(false);
  }
});

resendVerifyBtn.addEventListener("click", async () => {
  setAuthBusy(true, "Sending Link...");
  suppressAuthObserver = true;
  try {
    const res = await resendVerification({
      email: loginEmailInput.value,
      password: loginPasswordInput.value,
    });
    if (!res.ok) {
      showAuthAlert(res.message, "error");
      return;
    }
    if (res.alreadyVerified) {
      openWelcomeSuccessScreen(res.user, true);
      showToast("Your email is already verified!");
      return;
    }
    showAuthAlert(
      `Verification email re-sent to ${res.email}. Check your inbox (and spam folder).`,
      "success"
    );
  } finally {
    suppressAuthObserver = false;
    setAuthBusy(false);
  }
});

tryAgainBtn.addEventListener("click", () => {
  loginPasswordInput.value = "";
  clearAuthAlert();
  switchScreen(authScreen);
  loginPasswordInput.focus();
});

openPlannerBtn.addEventListener("click", () => {
  const activeUser = currentUser || getCurrentAuthUser();
  if (!activeUser || !isUserVerifiedForDashboard(activeUser)) {
    navigateToLogin(false, true);
    showAuthAlert("Please sign in to access your dashboard.");
    return;
  }
  switchDashboardView("dashboard");
  openDashboard(activeUser, true);
});

welcomeLogoutBtn.addEventListener("click", performLogout);

// Forgot Password modal
forgotPasswordBtn.addEventListener("click", () => {
  clearResetAlert();
  resetEmailInput.value = loginEmailInput.value.trim();
  resetModal.classList.remove("hidden");
});

closeResetModalBtn.addEventListener("click", () => {
  resetModal.classList.add("hidden");
});

resetModal.addEventListener("click", (event) => {
  if (event.target === resetModal) {
    resetModal.classList.add("hidden");
  }
});

resetPasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearResetAlert();
  resetSubmitBtn.disabled = true;
  resetSubmitBtn.textContent = "Sending...";

  try {
    const res = await sendPasswordReset(resetEmailInput.value);
    if (!res.ok) {
      showResetAlert(res.message, "error");
      return;
    }
    showResetAlert(
      `Password reset link sent to ${res.email}. Check your inbox (and spam folder).`,
      "success"
    );
  } finally {
    resetSubmitBtn.disabled = false;
    resetSubmitBtn.textContent = "Send Password Reset Link";
  }
});

// Dashboard Logout modal
logoutBtn.addEventListener("click", () => {
  logoutModal.classList.remove("hidden");
});

cancelLogoutBtn.addEventListener("click", () => {
  logoutModal.classList.add("hidden");
});

logoutModal.addEventListener("click", (event) => {
  if (event.target === logoutModal) {
    logoutModal.classList.add("hidden");
  }
});

confirmLogoutBtn.addEventListener("click", performLogout);

// Sidebar navigation & topbar actions
sidebarNavItems.forEach((item) => {
  item.addEventListener("click", () => {
    switchDashboardView(item.dataset.view || "dashboard");
  });
});

sidebarProfileTrigger.addEventListener("click", () => {
  switchDashboardView("profile");
});

dashAddBtn.addEventListener("click", () => {
  switchDashboardView("personal");
  personalTitleInput.focus();
});

// Student Profile form
profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const newName = profileNameInput.value.trim();
  if (!newName) {
    showToast("Please enter your full name.");
    return;
  }

  profileSaveBtn.disabled = true;
  profileSaveBtn.textContent = "Saving...";
  try {
    const updates = {
      displayName: newName,
      institution: profileInstitutionInput.value.trim(),
      course: profileCourseInput.value.trim(),
      semester: profileSemesterInput.value.trim(),
      dailyTargetHours: Number(profileDailyTargetInput.value) || 4,
      preferredStartTime: profileStartTimeInput.value || "08:00",
      preferredEndTime: profileEndTimeInput.value || "21:00",
      breakMinutes: Number(profileBreakMinsInput.value) || 15,
      geminiApiKey: profileGeminiKey ? profileGeminiKey.value.trim() : "",
    };
    await updateUserProfile(currentUser.uid, updates);
    await updateAuthDisplayName(newName);
    userProfile = { ...userProfile, ...updates };
    renderProfileForm();
    showToast("Student profile saved to Firestore!");
  } catch (err) {
    showFirestoreDiagnostic(err);
  } finally {
    profileSaveBtn.disabled = false;
    profileSaveBtn.textContent = "Save Profile to Firestore";
  }
});

profileChangePhotoBtn.addEventListener("click", () => {
  topProfileBtn.click();
});

// Subject Management form
subjectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const payload = {
    name: subjectNameInput.value.trim(),
    code: subjectCodeInput.value.trim(),
    priority: subjectPrioritySelect.value,
    weeklyTargetHours: Number(subjectHoursInput.value) || 4,
    examDate: subjectExamInput.value,
    color: subjectColorInput.value,
    notes: subjectNotesInput.value.trim(),
  };

  if (!payload.name) {
    showToast("Subject name is required.");
    return;
  }

  subjectSubmitBtn.disabled = true;
  try {
    if (subjectEditId.value) {
      await updateSubject(currentUser.uid, subjectEditId.value, payload);
      showToast(`Updated "${payload.name}"!`);
    } else {
      await addSubject(currentUser.uid, payload);
      showToast(`Added "${payload.name}" to Subjects!`);
    }
    resetSubjectForm();
  } catch (err) {
    showFirestoreDiagnostic(err);
  } finally {
    subjectSubmitBtn.disabled = false;
  }
});

subjectCancelEditBtn.addEventListener("click", resetSubjectForm);

// ==================== ACADEMIC CALENDAR EVENTS ====================
academicScheduleMode.addEventListener("change", syncAcademicFormVisibility);
academicAlldayCheckbox.addEventListener("change", syncAcademicFormVisibility);
academicFilterType.addEventListener("change", renderAcademicCalendar);
academicCancelEditBtn.addEventListener("click", resetAcademicForm);

academicForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const title = academicTitleInput.value.trim();
  const scheduleMode = academicScheduleMode.value;
  const allDay = academicAlldayCheckbox.checked;
  const startTime = academicStartTime.value || "09:00";
  const endTime = academicEndTime.value || "10:00";

  if (!title) {
    showToast("Please enter an academic event or class title.");
    return;
  }
  if (scheduleMode === "date" && !academicDateInput.value) {
    showToast("Please choose a date for this academic event.");
    return;
  }
  if (!allDay && timeToMinutes(endTime) <= timeToMinutes(startTime)) {
    showToast("End time must be after start time.");
    return;
  }

  const payload = {
    title,
    type: academicTypeSelect.value,
    scheduleMode,
    day: scheduleMode === "recurring" ? academicDaySelect.value : "",
    date: scheduleMode === "date" ? academicDateInput.value : "",
    allDay,
    startTime: allDay ? "00:00" : startTime,
    endTime: allDay ? "23:59" : endTime,
    location: academicLocationInput.value.trim(),
    notes: academicNotesInput.value.trim(),
  };

  academicSubmitBtn.disabled = true;
  try {
    if (academicEditId.value) {
      await updateAcademicEntry(currentUser.uid, academicEditId.value, payload);
      showToast(`Updated "${title}"!`);
    } else {
      await addAcademicEntry(currentUser.uid, payload);
      showToast(`Saved "${title}" to Academic Calendar!`);
    }
    resetAcademicForm();
  } catch (err) {
    showFirestoreDiagnostic(err);
  } finally {
    academicSubmitBtn.disabled = false;
  }
});

// ==================== PERSONAL TIMETABLE EVENTS ====================
personalViewBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    personalViewMode = btn.dataset.pview || "daily";
    renderPersonalTimetable();
  });
});

personalRefDate.addEventListener("change", renderPersonalTimetable);
personalCancelEditBtn.addEventListener("click", resetPersonalForm);

personalForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const title = personalTitleInput.value.trim();
  const date = personalDateInput.value;
  const startTime = personalStartTime.value;
  const endTime = personalEndTime.value;

  if (!title || !date || !startTime || !endTime) {
    showToast("Please fill in title, date, start time, and end time.");
    return;
  }

  const diffMins = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (diffMins <= 0) {
    showToast("End time must be after start time.");
    return;
  }

  const payload = {
    title,
    category: personalCategorySelect.value,
    date,
    startTime,
    endTime,
    durationHours: Number((diffMins / 60).toFixed(2)),
    priority: personalPrioritySelect.value,
    reminderMinutesBefore: Number(personalReminderSelect.value),
    description: personalDescInput.value.trim(),
  };

  personalSubmitBtn.disabled = true;
  try {
    if (personalEditId.value) {
      await updatePersonalActivity(currentUser.uid, personalEditId.value, payload);
      showToast(`Updated "${title}"!`);
    } else {
      await addPersonalActivity(currentUser.uid, payload);
      showToast(`Added "${title}" to Personal Timetable!`);
    }
    personalRefDate.value = date;
    resetPersonalForm();
  } catch (err) {
    showFirestoreDiagnostic(err);
  } finally {
    personalSubmitBtn.disabled = false;
  }
});

// ==================== AI STUDY TIMETABLE GENERATOR EVENTS ====================
if (aiTypeDailyBtn) {
  aiTypeDailyBtn.addEventListener("click", () => setAiScheduleType("daily"));
}
if (aiTypeWeeklyBtn) {
  aiTypeWeeklyBtn.addEventListener("click", () => setAiScheduleType("weekly"));
}
if (aiSubjectCountSelect) {
  aiSubjectCountSelect.addEventListener("change", () => {
    clearAiFitWarning();
    renderDynamicSubjectInputs();
  });
}
if (aiLoadSavedSubjectsBtn) {
  aiLoadSavedSubjectsBtn.addEventListener("click", () => {
    if (subjects.length === 0) {
      showToast("No saved subjects in Subjects tab yet.");
      return;
    }
    aiSubjectsTouched = false;
    syncDynamicSubjectsFromSaved(true);
    clearAiFitWarning();
    showToast(`Loaded ${Math.min(9, subjects.length)} saved subject(s) into the generator.`);
  });
}
timetableDayFilter.addEventListener("change", renderWeeklyTimetable);
generateAiPlanBtn.addEventListener("click", buildAiTimetablePreview);

discardAiPlanBtn.addEventListener("click", () => {
  pendingAiSlots = [];
  aiPreviewContainer.classList.add("hidden");
  showToast("Draft schedule discarded.");
});

saveAiPlanBtn.addEventListener("click", async () => {
  if (!currentUser || pendingAiSlots.length === 0) return;

  const invalid = pendingAiSlots.some(
    (s) => timeToMinutes(s.endTime) <= timeToMinutes(s.startTime)
  );
  if (invalid) {
    showToast("Fix any slot where end time is not after start time before saving.");
    return;
  }

  saveAiPlanBtn.disabled = true;
  saveAiPlanBtn.textContent = "Saving...";
  try {
    const existingAiIds = timetableSlots
      .filter((s) => s.source === "ai")
      .map((s) => s.id);
    await saveAiGeneratedSlots(currentUser.uid, pendingAiSlots, existingAiIds);
    const existingAutoRemIds = reminders
      .filter((r) => r.source === "auto-session")
      .map((r) => r.id);
    await syncAutoRemindersForSlots(currentUser.uid, pendingAiSlots, existingAutoRemIds);
    pendingAiSlots = [];
    aiPreviewContainer.classList.add("hidden");
    showToast("Approved Study Timetable saved to Firestore!");
  } catch (err) {
    showFirestoreDiagnostic(err);
  } finally {
    saveAiPlanBtn.disabled = false;
    saveAiPlanBtn.textContent = "Approve & Save Timetable";
  }
});

// Study Goals form
goalForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const title = goalTitleInput.value.trim();
  if (!title) {
    showToast("Please enter a goal title.");
    return;
  }

  const sub = subjects.find((s) => s.id === goalSubjectSelect.value);
  try {
    await addGoal(currentUser.uid, {
      title,
      type: goalTypeSelect.value,
      subjectId: sub ? sub.id : "",
      subjectName: sub ? sub.name : "",
      targetHours: Number(goalTargetHours.value) || 2,
      deadline: goalDeadlineInput.value,
    });
    goalForm.reset();
    goalTargetHours.value = 2;
    showToast("Study goal saved!");
  } catch (err) {
    showFirestoreDiagnostic(err);
  }
});

// Automatic Task Reminders form & banner actions
reminderForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const title = reminderTitleInput.value.trim();
  if (!title) {
    showToast("Please enter a reminder title.");
    return;
  }

  try {
    await addReminder(currentUser.uid, {
      title,
      day: reminderDaySelect.value,
      remindTime: reminderTimeInput.value,
      notes: reminderNotesInput.value.trim(),
      enabled: true,
    });
    reminderForm.reset();
    reminderTimeInput.value = "18:00";
    showToast("Task reminder saved!");
  } catch (err) {
    showFirestoreDiagnostic(err);
  }
});

enableBrowserNotifBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showToast("Browser notifications are not supported on this browser.");
    return;
  }
  const permission = await Notification.requestPermission();
  await registerNotificationServiceWorker();
  renderReminders();
  if (permission === "granted") {
    showToast("Browser & Service Worker alerts enabled!");
  } else {
    showToast("Using in-app reminder banner alerts.");
  }
});

reminderDismissBtn.addEventListener("click", () => {
  reminderLiveBanner.classList.add("hidden");
  activeBannerReminder = null;
});

reminderSnoozeBtn.addEventListener("click", () => {
  if (activeBannerReminder) {
    snoozedReminders.push({
      title: activeBannerReminder.title,
      desc: activeBannerReminder.desc,
      fireAt: Date.now() + 10 * 60 * 1000,
    });
    showToast("Reminder snoozed for 10 minutes.");
  }
  reminderLiveBanner.classList.add("hidden");
  activeBannerReminder = null;
});

// Topic Quiz Modal events
closeQuizModalBtn.addEventListener("click", () => {
  quizModal.classList.add("hidden");
});

quizModal.addEventListener("click", (event) => {
  if (event.target === quizModal) {
    quizModal.classList.add("hidden");
  }
});

quizNextBtn.addEventListener("click", async () => {
  if (!activeQuizSession) return;
  if (activeQuizSession.currentIndex < activeQuizSession.questions.length - 1) {
    activeQuizSession.currentIndex += 1;
    renderQuizQuestion();
  } else {
    await finishTopicQuiz();
  }
});

quizRetakeBtn.addEventListener("click", () => {
  if (!activeQuizSession) return;
  openTopicQuiz({
    subjectId: activeQuizSession.subjectId,
    subjectName: activeQuizSession.subjectName,
    topicName: activeQuizSession.topicName,
  });
});

quizDoneBtn.addEventListener("click", () => {
  quizModal.classList.add("hidden");
});

// Top-right profile photo modal (Camera + Gallery)
topProfileBtn.addEventListener("click", () => {
  if (!currentUser) return;
  stopCameraStream();
  renderProfileAvatars(getDisplayName(currentUser), loadProfilePhoto(currentUser));
  photoModal.classList.remove("hidden");
});

closePhotoModalBtn.addEventListener("click", () => {
  stopCameraStream();
  photoModal.classList.add("hidden");
});

photoModal.addEventListener("click", (event) => {
  if (event.target === photoModal) {
    stopCameraStream();
    photoModal.classList.add("hidden");
  }
});

useCameraBtn.addEventListener("click", async () => {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      activeCameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      cameraVideo.srcObject = activeCameraStream;
      photoSourceActions.classList.add("hidden");
      cameraStage.classList.remove("hidden");
      return;
    } catch {
      // Fallback to native camera file input if webcam permission/device is unavailable
    }
  }
  cameraFileInput.value = "";
  cameraFileInput.click();
});

cancelCameraBtn.addEventListener("click", stopCameraStream);

capturePhotoBtn.addEventListener("click", async () => {
  if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) {
    showToast("Camera is still starting. Please try again.");
    return;
  }

  const dataUrl = resizeSourceToAvatarDataUrl(
    cameraVideo.videoWidth,
    cameraVideo.videoHeight,
    (ctx, sx, sy, minDim, size) => {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(cameraVideo, sx, sy, minDim, minDim, 0, 0, size, size);
    }
  );

  stopCameraStream();
  await saveProfilePhoto(dataUrl);
  photoModal.classList.add("hidden");
  showToast("Profile photo captured!");
});

chooseGalleryBtn.addEventListener("click", () => {
  galleryFileInput.value = "";
  galleryFileInput.click();
});

cameraFileInput.addEventListener("change", (event) => {
  handleSelectedImageFile(event.target.files?.[0]);
});

galleryFileInput.addEventListener("change", (event) => {
  handleSelectedImageFile(event.target.files?.[0]);
});

removePhotoBtn.addEventListener("click", async () => {
  await saveProfilePhoto(null);
  photoModal.classList.add("hidden");
  showToast("Profile photo removed.");
});

// Online/Offline sync indicator
window.addEventListener("offline", () => {
  firestoreSyncDot.classList.add("dot-offline");
});
window.addEventListener("online", () => {
  firestoreSyncDot.classList.remove("dot-offline");
});

// Route, back-button, and BFCache protection
window.addEventListener("popstate", enforceRouteProtection);
window.addEventListener("hashchange", enforceRouteProtection);
window.addEventListener("pageshow", enforceRouteProtection);

// Initialize & subscribe to Firebase Auth state
const initTodayKey = getTodayDateKey();
academicDateInput.value = initTodayKey;
personalDateInput.value = initTodayKey;
personalRefDate.value = initTodayKey;
if (aiDailyDateInput) aiDailyDateInput.value = initTodayKey;
aiWeekStartInput.value = getMondayOfDate(initTodayKey);
syncAcademicFormVisibility();
setAiScheduleType("");
renderDynamicSubjectInputs();

setAuthMode("signin");
renderAllDashboardModules();
playOpeningAnimation();
registerNotificationServiceWorker();

subscribeAuthState(async (user) => {
  authResolved = true;

  if (suppressAuthObserver) {
    return;
  }

  if (user) {
    if (!isUserVerifiedForDashboard(user)) {
      await logout();
      currentUser = null;
      navigateToLogin(false, true);
      showAuthAlert(
        "Email not verified. Please click the verification link in your inbox before signing in.",
        "error",
        true
      );
      return;
    }

    currentUser = user;
    const hash = window.location.hash;
    if (hash === "#dashboard") {
      openDashboard(user, false);
    } else if (hash === "#welcome-success") {
      openWelcomeSuccessScreen(user, false);
    } else if (hash === "#login") {
      openDashboard(user, true);
    }
  } else {
    currentUser = null;
    clearProtectedUI();
    const hash = window.location.hash;
    if (hash === "#dashboard" || hash === "#welcome-success") {
      navigateToLogin(false, true);
      showAuthAlert("Session locked. Please sign in to access your dashboard.");
    }
  }
});
