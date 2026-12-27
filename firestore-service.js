import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { db } from "./firebase-config.js";

function assertDb() {
  if (!db) {
    throw new Error("Firestore is not initialized. Verify firebase-config.js.");
  }
  return db;
}

export function mapFirestoreError(error) {
  const code = error?.code || "";
  switch (code) {
    case "permission-denied":
      return "Firestore permission denied. Publish firestore.rules in Firebase Console -> Firestore Database -> Rules.";
    case "unavailable":
      return "Cloud Firestore is currently offline or unreachable. Changes will sync when reconnected.";
    case "not-found":
      return "Cloud Firestore database is not enabled yet in Firebase Console.";
    default:
      return error?.message || "Database operation failed.";
  }
}

export const DEFAULT_PROFILE = {
  displayName: "",
  email: "",
  institution: "",
  course: "",
  semester: "",
  dailyTargetHours: 4,
  preferredStartTime: "08:00",
  preferredEndTime: "21:00",
  breakMinutes: 5,
  dailySubjectCount: 2,
  priorityDurations: {
    High: 10,
    Medium: 10,
    Low: 10,
  },
  geminiApiKey: "",
  photoDataUrl: null,
};

export async function ensureUserProfile(user) {
  const database = assertDb();
  const ref = doc(database, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const initialData = {
      ...DEFAULT_PROFILE,
      displayName: user.displayName || user.email?.split("@")[0] || "Student",
      email: user.email || "",
      photoDataUrl: user.photoURL || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initialData);
    return initialData;
  }
  return snap.data();
}

export function subscribeUserProfile(uid, onData, onError) {
  const database = assertDb();
  const ref = doc(database, "users", uid);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => onError?.(err)
  );
}

export async function updateUserProfile(uid, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid);
  await setDoc(
    ref,
    {
      ...updates,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

function subscribeSubcollection(uid, subName, orderField, onData, onError) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, subName);
  const q = orderField ? query(colRef, orderBy(orderField)) : colRef;
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (err) => onError?.(err)
  );
}

// ==================== SUBJECTS ====================
export function subscribeSubjects(uid, onData, onError) {
  return subscribeSubcollection(uid, "subjects", "name", onData, onError);
}

export async function addSubject(uid, subject) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "subjects");
  return addDoc(colRef, {
    name: subject.name.trim(),
    code: (subject.code || "").trim(),
    color: subject.color || "#6D5DFB",
    priority: subject.priority || "Medium",
    weeklyTargetHours: Number(subject.weeklyTargetHours) || 3,
    examDate: subject.examDate || "",
    notes: (subject.notes || "").trim(),
    createdAt: serverTimestamp(),
  });
}

export async function updateSubject(uid, subjectId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "subjects", subjectId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteSubject(uid, subjectId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "subjects", subjectId));
}

// ==================== ACADEMIC CALENDAR ====================
export function subscribeAcademicCalendar(uid, onData, onError) {
  return subscribeSubcollection(uid, "academicCalendar", "startTime", onData, onError);
}

export async function addAcademicEntry(uid, entry) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "academicCalendar");
  return addDoc(colRef, {
    title: entry.title.trim(),
    type: entry.type || "College Period",
    scheduleMode: entry.scheduleMode || "recurring", // "recurring" | "date"
    day: entry.day || "",
    date: entry.date || "",
    startTime: entry.allDay ? "00:00" : entry.startTime || "09:00",
    endTime: entry.allDay ? "23:59" : entry.endTime || "10:00",
    allDay: Boolean(entry.allDay),
    location: (entry.location || "").trim(),
    notes: (entry.notes || "").trim(),
    createdAt: serverTimestamp(),
  });
}

export async function updateAcademicEntry(uid, entryId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "academicCalendar", entryId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteAcademicEntry(uid, entryId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "academicCalendar", entryId));
}

// ==================== PERSONAL TIMETABLE ====================
export function subscribePersonalTimetable(uid, onData, onError) {
  return subscribeSubcollection(uid, "personalTimetable", "date", onData, onError);
}

export async function addPersonalActivity(uid, item) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "personalTimetable");
  return addDoc(colRef, {
    title: item.title.trim(),
    description: (item.description || "").trim(),
    category: item.category || "Self-Study",
    date: item.date,
    startTime: item.startTime,
    endTime: item.endTime,
    durationHours: Number(item.durationHours) || 1,
    priority: item.priority || "Medium",
    reminderMinutesBefore: Number(item.reminderMinutesBefore ?? 10),
    completed: Boolean(item.completed),
    completedDate: item.completedDate || "",
    createdAt: serverTimestamp(),
  });
}

export async function updatePersonalActivity(uid, itemId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "personalTimetable", itemId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deletePersonalActivity(uid, itemId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "personalTimetable", itemId));
}

// ==================== TIMETABLE SLOTS (AI WEEKLY STUDY TIMETABLE) ====================
export function subscribeTimetable(uid, onData, onError) {
  return subscribeSubcollection(uid, "timetable", "startTime", onData, onError);
}

export async function addTimetableSlot(uid, slot) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "timetable");
  return addDoc(colRef, {
    subjectId: slot.subjectId || "",
    subjectName: slot.subjectName.trim(),
    color: slot.color || "#6D5DFB",
    day: slot.day,
    date: slot.date || "",
    weekStart: slot.weekStart || "",
    startTime: slot.startTime,
    endTime: slot.endTime,
    durationHours: Number(slot.durationHours) || 1,
    priority: slot.priority || "Medium",
    topicGoal: (slot.topicGoal || "").trim(),
    reminderMinutesBefore: Number(slot.reminderMinutesBefore ?? 10),
    source: slot.source || "ai",
    completed: Boolean(slot.completed),
    completedDate: slot.completedDate || "",
    createdAt: serverTimestamp(),
  });
}

export async function updateTimetableSlot(uid, slotId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "timetable", slotId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteTimetableSlot(uid, slotId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "timetable", slotId));
}

export async function saveAiGeneratedSlots(uid, generatedSlots, existingAiSlotIds = []) {
  const database = assertDb();
  const batch = writeBatch(database);

  existingAiSlotIds.forEach((slotId) => {
    batch.delete(doc(database, "users", uid, "timetable", slotId));
  });

  const colRef = collection(database, "users", uid, "timetable");
  generatedSlots.forEach((slot) => {
    const newRef = doc(colRef);
    batch.set(newRef, {
      subjectId: slot.subjectId || "",
      subjectName: slot.subjectName,
      color: slot.color || "#6D5DFB",
      day: slot.day,
      date: slot.date || "",
      weekStart: slot.weekStart || "",
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationHours: Number(slot.durationHours) || 1,
      priority: slot.priority || "Medium",
      topicGoal: slot.topicGoal || "AI Planned Focus Session",
      reminderMinutesBefore: Number(slot.reminderMinutesBefore ?? 10),
      scheduleType: slot.scheduleType || "weekly",
      breakAfterMins: Number(slot.breakAfterMins || 0),
      source: "ai",
      completed: false,
      completedDate: "",
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
}

// ==================== STUDY GOALS ====================
export function subscribeGoals(uid, onData, onError) {
  return subscribeSubcollection(uid, "goals", "deadline", onData, onError);
}

export async function addGoal(uid, goal) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "goals");
  return addDoc(colRef, {
    title: goal.title.trim(),
    type: goal.type || "Daily",
    subjectId: goal.subjectId || "",
    subjectName: goal.subjectName || "",
    targetHours: Number(goal.targetHours) || 1,
    loggedHours: Number(goal.loggedHours) || 0,
    deadline: goal.deadline || "",
    completed: Boolean(goal.completed),
    completedDate: goal.completedDate || "",
    createdAt: serverTimestamp(),
  });
}

export async function updateGoal(uid, goalId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "goals", goalId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteGoal(uid, goalId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "goals", goalId));
}

// ==================== TASK REMINDERS ====================
export function subscribeReminders(uid, onData, onError) {
  return subscribeSubcollection(uid, "reminders", "remindTime", onData, onError);
}

export async function addReminder(uid, reminder) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "reminders");
  return addDoc(colRef, {
    title: reminder.title.trim(),
    day: reminder.day || "Every Day",
    remindTime: reminder.remindTime,
    notes: (reminder.notes || "").trim(),
    enabled: reminder.enabled !== false,
    lastTriggeredKey: "",
    createdAt: serverTimestamp(),
  });
}

export async function updateReminder(uid, reminderId, updates) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "reminders", reminderId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteReminder(uid, reminderId) {
  const database = assertDb();
  await deleteDoc(doc(database, "users", uid, "reminders", reminderId));
}

// ==================== STUDY LOGS (STREAK & DAILY TARGET) ====================
export function subscribeStudyLogs(uid, onData, onError) {
  return subscribeSubcollection(uid, "studyLogs", "date", onData, onError);
}

export async function recordStudyCompletionDelta(uid, dateKey, deltaHours, deltaSessions) {
  const database = assertDb();
  const ref = doc(database, "users", uid, "studyLogs", dateKey);
  await setDoc(
    ref,
    {
      date: dateKey,
      hoursCompleted: increment(deltaHours),
      sessionsCompleted: increment(deltaSessions),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// ==================== AUTO REMINDERS FOR TIMETABLE ====================
export async function syncAutoRemindersForSlots(uid, slots, existingAutoReminderIds = []) {
  const database = assertDb();
  const batch = writeBatch(database);

  existingAutoReminderIds.forEach((remId) => {
    batch.delete(doc(database, "users", uid, "reminders", remId));
  });

  const colRef = collection(database, "users", uid, "reminders");
  slots.forEach((slot) => {
    const offset = Number(slot.reminderMinutesBefore ?? 10);
    if (offset < 0) return;
    const [h, m] = String(slot.startTime || "09:00").split(":").map(Number);
    const total = Math.max(0, (h || 0) * 60 + (m || 0) - offset);
    const rh = String(Math.floor(total / 60)).padStart(2, "0");
    const rm = String(total % 60).padStart(2, "0");

    const ref = doc(colRef);
    batch.set(ref, {
      title: `Study: ${slot.subjectName}`,
      day: slot.day || "Every Day",
      remindTime: `${rh}:${rm}`,
      notes: `Topic: ${slot.topicGoal || "Scheduled Focus"} • Starts at ${slot.startTime}`,
      enabled: true,
      source: "auto-session",
      lastTriggeredKey: "",
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
}

// ==================== TOPIC QUIZ RESULTS & WEAK TOPICS ====================
export function subscribeQuizResults(uid, onData, onError) {
  return subscribeSubcollection(uid, "quizResults", "takenAtIso", onData, onError);
}

export async function saveQuizResult(uid, result) {
  const database = assertDb();
  const colRef = collection(database, "users", uid, "quizResults");
  return addDoc(colRef, {
    subjectId: result.subjectId || "",
    subjectName: result.subjectName,
    topicName: result.topicName,
    score: Number(result.score) || 0,
    totalQuestions: Number(result.totalQuestions) || 5,
    percentage: Number(result.percentage) || 0,
    sourceLabel: result.sourceLabel || "Topic-Matched Question Bank",
    takenAtIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
  });
}
