import { useState, useEffect, useCallback, useRef } from "react";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase";
import { cleanFirestoreData, loadStoredStudentProfile } from "../utils/engagementStore";

export enum FirestoreOperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

interface FirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string | null
): void {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  // Do not crash offline/guest environments, but always log structured permission diagnostics
  if (errMsg.toLowerCase().includes("missing or insufficient permissions")) {
    throw new Error(JSON.stringify(errInfo));
  }
}

export const SPIN_WHEEL_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours in milliseconds

export interface DailyLoginStreakState {
  uid: string;
  dailyLoginStreak: number;
  highestLoginStreak: number;
  totalLoginDays: number;
  lastLoginDate: string; // YYYY-MM-DD
  previousLoginDate: string; // YYYY-MM-DD
  lastLoginTimestamp: string;
  lastLoginBonusClaimDate: string; // YYYY-MM-DD
  spinWheelLastSpunDate: string; // YYYY-MM-DD
  spinWheelLastSpunAt: number; // epoch ms
  spinWheelNextResetAt: number; // epoch ms
  streakShields: number;
  shieldExplicitlyGranted: boolean;
  shieldActivatedAt?: string;
  learningStreak: number;
  highestLearningStreak: number;
  lastLearningDoneDate: string; // YYYY-MM-DD
  learningActivityDates: Record<string, boolean>;
  shieldProtectedToday: boolean;
  shieldProtectedDate: string; // YYYY-MM-DD
  daysAway: number;
  lastWelcomeBackDate: string; // YYYY-MM-DD
  welcomeBackPending: boolean;
  streakShieldUsedOnReturn: boolean;
  previousStreakBeforeReturn: number;
  updatedAt: string;
}

export interface UseDailyLoginOptions {
  enabled?: boolean;
  skipSessionSync?: boolean;
}

export const STREAK_UPDATED_EVENT = "aifluence-streak-updated";
const STORAGE_PREFIX = "aifluence_daily_login_streak_v2_";

function areActivityDatesEqual(
  a?: Record<string, boolean>,
  b?: Record<string, boolean>
): boolean {
  const keysA = Object.keys(a || {}).filter((k) => Boolean(a?.[k]));
  const keysB = Object.keys(b || {}).filter((k) => Boolean(b?.[k]));
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!b?.[k]) return false;
  }
  return true;
}

export function areStreakStatesEqual(
  a: DailyLoginStreakState,
  b: DailyLoginStreakState
): boolean {
  if (a === b) return true;
  return (
    a.uid === b.uid &&
    a.dailyLoginStreak === b.dailyLoginStreak &&
    a.highestLoginStreak === b.highestLoginStreak &&
    a.totalLoginDays === b.totalLoginDays &&
    a.lastLoginDate === b.lastLoginDate &&
    a.previousLoginDate === b.previousLoginDate &&
    a.lastLoginBonusClaimDate === b.lastLoginBonusClaimDate &&
    a.spinWheelLastSpunDate === b.spinWheelLastSpunDate &&
    a.spinWheelLastSpunAt === b.spinWheelLastSpunAt &&
    a.spinWheelNextResetAt === b.spinWheelNextResetAt &&
    a.streakShields === b.streakShields &&
    a.shieldExplicitlyGranted === b.shieldExplicitlyGranted &&
    (a.shieldActivatedAt || "") === (b.shieldActivatedAt || "") &&
    a.learningStreak === b.learningStreak &&
    a.highestLearningStreak === b.highestLearningStreak &&
    a.lastLearningDoneDate === b.lastLearningDoneDate &&
    a.shieldProtectedToday === b.shieldProtectedToday &&
    a.shieldProtectedDate === b.shieldProtectedDate &&
    a.daysAway === b.daysAway &&
    a.lastWelcomeBackDate === b.lastWelcomeBackDate &&
    a.welcomeBackPending === b.welcomeBackPending &&
    a.streakShieldUsedOnReturn === b.streakShieldUsedOnReturn &&
    a.previousStreakBeforeReturn === b.previousStreakBeforeReturn &&
    areActivityDatesEqual(a.learningActivityDates, b.learningActivityDates)
  );
}

export function resolveActiveUid(uidInput?: string): string {
  if (uidInput && uidInput !== "guest_user" && uidInput !== "guest-player") {
    return uidInput;
  }
  return (
    auth.currentUser?.uid ||
    loadStoredStudentProfile()?.userId ||
    "guest_user"
  );
}

export function getLocalDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function getYesterdayLocalDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateStr(d);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  if (!fromDateStr || !toDateStr) return 0;
  const [fy, fm, fd] = fromDateStr.split("-").map(Number);
  const [ty, tm, td] = toDateStr.split("-").map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromMs = new Date(fy, fm - 1, fd).getTime();
  const toMs = new Date(ty, tm - 1, td).getTime();
  return Math.max(0, Math.round((toMs - fromMs) / 86400000));
}

export function getSpinWheelNextResetAt(state: Pick<DailyLoginStreakState, "spinWheelLastSpunAt" | "spinWheelNextResetAt">): number {
  const nextAt = Number(state.spinWheelNextResetAt) || 0;
  if (nextAt > 0) return nextAt;
  const lastAt = Number(state.spinWheelLastSpunAt) || 0;
  return lastAt > 0 ? lastAt + SPIN_WHEEL_COOLDOWN_MS : 0;
}

export function isSpinWheelLocked(
  state: Pick<DailyLoginStreakState, "spinWheelLastSpunAt" | "spinWheelNextResetAt">,
  now: number = Date.now()
): boolean {
  return getSpinWheelNextResetAt(state) > now;
}

function getDefaultState(uid: string): DailyLoginStreakState {
  const today = getLocalDateStr();
  return {
    uid: uid || "guest_user",
    dailyLoginStreak: 0,
    highestLoginStreak: 0,
    totalLoginDays: 0,
    lastLoginDate: today,
    previousLoginDate: today,
    lastLoginTimestamp: new Date().toISOString(),
    lastLoginBonusClaimDate: "",
    spinWheelLastSpunDate: "",
    spinWheelLastSpunAt: 0,
    spinWheelNextResetAt: 0,
    streakShields: 0, // Players start with 0 shields; only gained by buying & using in Store or winning
    shieldExplicitlyGranted: false,
    shieldActivatedAt: "",
    learningStreak: 0,
    highestLearningStreak: 0,
    lastLearningDoneDate: "",
    learningActivityDates: {},
    shieldProtectedToday: false,
    shieldProtectedDate: "",
    daysAway: 0,
    lastWelcomeBackDate: "",
    welcomeBackPending: false,
    streakShieldUsedOnReturn: false,
    previousStreakBeforeReturn: 0,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeStateForToday(raw: DailyLoginStreakState): DailyLoginStreakState {
  const today = getLocalDateStr();
  const yesterday = getYesterdayLocalDateStr();
  const next = { ...raw };

  // Enforce no free starter shield: remove unearned legacy default 1 if never explicitly bought/used or won
  if (
    !next.shieldExplicitlyGranted &&
    next.streakShields === 1 &&
    !next.streakShieldUsedOnReturn
  ) {
    next.streakShields = 0;
  }
  next.streakShields = Math.max(0, Number(next.streakShields) || 0);

  // Normalize 4-hour spin wheel timestamps
  next.spinWheelLastSpunAt = Number(next.spinWheelLastSpunAt) || 0;
  next.spinWheelNextResetAt =
    Number(next.spinWheelNextResetAt) ||
    (next.spinWheelLastSpunAt > 0
      ? next.spinWheelLastSpunAt + SPIN_WHEEL_COOLDOWN_MS
      : 0);

  // Reset daily login streak if user missed claiming yesterday (and hasn't claimed today)
  if (
    next.lastLoginBonusClaimDate &&
    next.lastLoginBonusClaimDate !== today &&
    next.lastLoginBonusClaimDate !== yesterday
  ) {
    next.dailyLoginStreak = 0;
  }

  // Ensure claimed today always reflects at least streak 1
  if (next.lastLoginBonusClaimDate === today && next.dailyLoginStreak <= 0) {
    next.dailyLoginStreak = 1;
    next.highestLoginStreak = Math.max(1, next.highestLoginStreak || 0);
  }

  // Check if learning streak was broken without shield protection
  if (
    next.lastLearningDoneDate &&
    next.lastLearningDoneDate !== today &&
    next.lastLearningDoneDate !== yesterday &&
    next.shieldProtectedDate !== today
  ) {
    const gap = diffCalendarDays(next.lastLearningDoneDate, today);
    if (gap >= 2 && !next.shieldProtectedToday) {
      next.learningStreak = 0;
    }
  }

  if (next.lastLearningDoneDate === today && next.learningStreak <= 0) {
    next.learningStreak = 1;
    next.highestLearningStreak = Math.max(1, next.highestLearningStreak || 0);
  }

  next.shieldProtectedToday = next.shieldProtectedDate === today;
  return next;
}

export function loadLocalStreakState(uid?: string): DailyLoginStreakState {
  const effectiveUid = resolveActiveUid(uid);
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${effectiveUid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyLoginStreakState>;
      const merged: DailyLoginStreakState = {
        ...getDefaultState(effectiveUid),
        ...parsed,
        uid: effectiveUid,
        learningActivityDates: parsed.learningActivityDates || {},
      };
      return normalizeStateForToday(merged);
    }
  } catch (e) {
    console.warn("Failed reading local daily login streak state", e);
  }
  return getDefaultState(effectiveUid);
}

function saveLocalStreakState(state: DailyLoginStreakState): boolean {
  let changed = true;
  try {
    const key = `${STORAGE_PREFIX}${state.uid}`;
    const existingRaw = localStorage.getItem(key);
    if (existingRaw) {
      const existing = normalizeStateForToday({
        ...getDefaultState(state.uid),
        ...(JSON.parse(existingRaw) as Partial<DailyLoginStreakState>),
        uid: state.uid,
      });
      if (areStreakStatesEqual(existing, state)) {
        changed = false;
      }
    }
    if (changed) {
      localStorage.setItem(key, JSON.stringify(state));
    }
  } catch (e) {
    console.warn("Failed saving local daily login streak state", e);
  }
  if (changed) {
    window.dispatchEvent(new CustomEvent(STREAK_UPDATED_EVENT, { detail: state }));
  }
  return changed;
}

async function syncStreakStateToFirestore(state: DailyLoginStreakState): Promise<void> {
  const activeUid = auth.currentUser?.uid;
  if (!activeUid || activeUid === "guest_user") return;

  const userPath = `users/${activeUid}`;
  const streakPath = `student_streaks/${activeUid}`;
  const effectiveFireStreak = Math.max(
    state.learningStreak || 0,
    state.dailyLoginStreak || 0
  );

  try {
    await setDoc(
      doc(db, "users", activeUid),
      cleanFirestoreData({
        dailyLoginStreak: state.dailyLoginStreak,
        highestLoginStreak: state.highestLoginStreak,
        totalLoginDays: state.totalLoginDays,
        lastLoginDate: state.lastLoginDate,
        previousLoginDate: state.previousLoginDate,
        lastLoginTimestamp: state.lastLoginTimestamp,
        lastLoginBonusClaimDate: state.lastLoginBonusClaimDate,
        spinWheelLastSpunDate: state.spinWheelLastSpunDate,
        spinWheelLastSpunAt: state.spinWheelLastSpunAt || 0,
        spinWheelNextResetAt: state.spinWheelNextResetAt || 0,
        streakShields: state.streakShields,
        shieldExplicitlyGranted: Boolean(state.shieldExplicitlyGranted),
        streak: effectiveFireStreak,
        currentStreak: state.learningStreak,
        longestStreak: Math.max(state.highestLearningStreak, effectiveFireStreak),
        ...(effectiveFireStreak > 0
          ? {
              lastActivityDate:
                state.lastLearningDoneDate ||
                state.lastLoginBonusClaimDate ||
                getLocalDateStr(),
            }
          : {}),
        lastStreakDate: state.lastLearningDoneDate,
        lastWelcomeBackDate: state.lastWelcomeBackDate,
        shieldProtectedDate: state.shieldProtectedDate,
        dailyLoginState: state,
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, FirestoreOperationType.WRITE, userPath);
    } catch (e) {
      console.warn("Streak user sync skipped:", e);
      return;
    }
  }

  try {
    await setDoc(
      doc(db, "student_streaks", activeUid),
      cleanFirestoreData({
        uid: activeUid,
        userId: activeUid,
        currentStreak: effectiveFireStreak,
        longestStreak: Math.max(state.highestLearningStreak, effectiveFireStreak),
        highestStreak: Math.max(state.highestLearningStreak, effectiveFireStreak),
        totalCompletedDays: Object.keys(state.learningActivityDates || {}).length,
        lastCompletedDate: state.lastLearningDoneDate || state.lastLoginBonusClaimDate,
        learningActivityDates: state.learningActivityDates,
        shieldProtectedDate: state.shieldProtectedDate,
        spinWheelLastSpunAt: state.spinWheelLastSpunAt || 0,
        spinWheelNextResetAt: state.spinWheelNextResetAt || 0,
        lastUpdated: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, FirestoreOperationType.WRITE, streakPath);
    } catch (e) {
      console.warn("Streak mirror sync skipped:", e);
    }
  }
}

function mergeLocalAndRemoteStreakState(
  effectiveUid: string,
  local: DailyLoginStreakState,
  data: Record<string, any>
): DailyLoginStreakState {
  const today = getLocalDateStr();
  const remote = (data.dailyLoginState || {}) as Partial<DailyLoginStreakState>;

  const localUpdatedMs = Date.parse(local.updatedAt || "") || 0;
  const remoteUpdatedMs = Date.parse(remote.updatedAt || "") || 0;
  const localIsNewer = localUpdatedMs > remoteUpdatedMs;

  const remoteClaimDate =
    data.lastLoginBonusClaimDate ?? remote.lastLoginBonusClaimDate ?? "";
  const claimedToday =
    local.lastLoginBonusClaimDate === today || remoteClaimDate === today;

  const remoteDoneDate = data.lastStreakDate ?? remote.lastLearningDoneDate ?? "";
  const learningDoneToday =
    local.lastLearningDoneDate === today || remoteDoneDate === today;

  const remoteLoginStreak =
    typeof data.dailyLoginStreak === "number"
      ? data.dailyLoginStreak
      : remote.dailyLoginStreak ?? 0;

  const remoteLearningStreak =
    typeof data.currentStreak === "number"
      ? data.currentStreak
      : remote.learningStreak ?? 0;

  const spinLastAt = Math.max(
    Number(local.spinWheelLastSpunAt) || 0,
    Number(data.spinWheelLastSpunAt) || 0,
    Number(remote.spinWheelLastSpunAt) || 0
  );
  const spinNextAt = Math.max(
    Number(local.spinWheelNextResetAt) || 0,
    Number(data.spinWheelNextResetAt) || 0,
    Number(remote.spinWheelNextResetAt) || 0,
    spinLastAt > 0 ? spinLastAt + SPIN_WHEEL_COOLDOWN_MS : 0
  );

  const shieldGranted = Boolean(
    local.shieldExplicitlyGranted ||
      data.shieldExplicitlyGranted ||
      remote.shieldExplicitlyGranted
  );

  const remoteShieldsRaw =
    typeof data.streakShields === "number"
      ? data.streakShields
      : remote.streakShields ?? 0;

  let mergedShields = localIsNewer
    ? local.streakShields
    : shieldGranted
    ? Math.max(local.streakShields, remoteShieldsRaw)
    : remoteShieldsRaw;

  if (!shieldGranted && mergedShields === 1 && !local.streakShieldUsedOnReturn && !remote.streakShieldUsedOnReturn) {
    mergedShields = 0;
  }

  const mergedLoginStreak = claimedToday
    ? Math.max(1, local.dailyLoginStreak || 0, remoteLoginStreak || 0)
    : localIsNewer
    ? local.dailyLoginStreak
    : remoteLoginStreak || local.dailyLoginStreak;

  const mergedLearningStreak = learningDoneToday
    ? Math.max(1, local.learningStreak || 0, remoteLearningStreak || 0)
    : localIsNewer
    ? local.learningStreak
    : remoteLearningStreak || local.learningStreak;

  return normalizeStateForToday({
    ...local,
    ...remote,
    ...(localIsNewer ? local : {}),
    uid: effectiveUid,
    dailyLoginStreak: mergedLoginStreak,
    highestLoginStreak: Math.max(
      local.highestLoginStreak || 0,
      Number(data.highestLoginStreak) || 0,
      Number(remote.highestLoginStreak) || 0,
      mergedLoginStreak
    ),
    totalLoginDays: Math.max(
      local.totalLoginDays || 0,
      Number(data.totalLoginDays) || 0,
      Number(remote.totalLoginDays) || 0
    ),
    lastLoginDate:
      local.lastLoginDate === today || data.lastLoginDate === today
        ? today
        : data.lastLoginDate || remote.lastLoginDate || local.lastLoginDate,
    lastLoginBonusClaimDate: claimedToday
      ? today
      : remoteClaimDate || local.lastLoginBonusClaimDate,
    spinWheelLastSpunDate:
      local.spinWheelLastSpunDate || data.spinWheelLastSpunDate || remote.spinWheelLastSpunDate || "",
    spinWheelLastSpunAt: spinLastAt,
    spinWheelNextResetAt: spinNextAt,
    streakShields: mergedShields,
    shieldExplicitlyGranted: shieldGranted,
    learningStreak: mergedLearningStreak,
    highestLearningStreak: Math.max(
      local.highestLearningStreak || 0,
      Number(data.longestStreak) || 0,
      Number(remote.highestLearningStreak) || 0,
      mergedLearningStreak
    ),
    lastLearningDoneDate: learningDoneToday
      ? today
      : remoteDoneDate || local.lastLearningDoneDate,
    lastWelcomeBackDate:
      local.lastWelcomeBackDate === today || data.lastWelcomeBackDate === today
        ? today
        : data.lastWelcomeBackDate || remote.lastWelcomeBackDate || local.lastWelcomeBackDate,
    shieldProtectedDate:
      local.shieldProtectedDate === today || data.shieldProtectedDate === today
        ? today
        : data.shieldProtectedDate || remote.shieldProtectedDate || local.shieldProtectedDate,
    learningActivityDates: {
      ...(remote.learningActivityDates || {}),
      ...(local.learningActivityDates || {}),
    },
    updatedAt:
      localUpdatedMs >= remoteUpdatedMs
        ? local.updatedAt
        : remote.updatedAt || new Date().toISOString(),
  });
}

const inFlightSessionSyncs = new Map<string, Promise<DailyLoginStreakState>>();
const completedSessionSyncDate = new Map<string, string>();

/**
 * Call once on user sign-in / session boot to record login date,
 * calculate daysAway accurately BEFORE overwriting lastLoginDate,
 * apply streak shield protection if needed, and compute Welcome Back eligibility (>= 3 days away).
 */
export async function syncSessionLoginAndAbsence(
  uidInput?: string
): Promise<DailyLoginStreakState> {
  const uid = resolveActiveUid(uidInput);
  const today = getLocalDateStr();

  const existingPromise = inFlightSessionSyncs.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  if (completedSessionSyncDate.get(uid) === today) {
    return loadLocalStreakState(uid);
  }

  const runSync = async (): Promise<DailyLoginStreakState> => {
    const yesterday = getYesterdayLocalDateStr();

    let current = loadLocalStreakState(uid);
    let hasStoredHistory = false;
    try {
      hasStoredHistory = Boolean(localStorage.getItem(`${STORAGE_PREFIX}${uid}`));
    } catch {}

    // Hydrate from Firestore if signed in
    if (uid !== "guest_user" && auth.currentUser?.uid === uid) {
      try {
        const userSnap = await getDoc(doc(db, "users", uid));
        if (userSnap.exists()) {
          hasStoredHistory = true;
          current = mergeLocalAndRemoteStreakState(uid, current, userSnap.data());
        }
        // Also check student_streaks for spin cooldown / streak backup
        const streakSnap = await getDoc(doc(db, "student_streaks", uid));
        if (streakSnap.exists()) {
          const sData = streakSnap.data();
          const remoteSpinLast = Number(sData.spinWheelLastSpunAt) || 0;
          const remoteSpinNext = Number(sData.spinWheelNextResetAt) || 0;
          if (remoteSpinLast > current.spinWheelLastSpunAt) {
            current.spinWheelLastSpunAt = remoteSpinLast;
          }
          if (remoteSpinNext > current.spinWheelNextResetAt) {
            current.spinWheelNextResetAt = remoteSpinNext;
          }
          if (
            sData.lastCompletedDate === today &&
            current.learningStreak <= 0 &&
            typeof sData.currentStreak === "number" &&
            sData.currentStreak > 0
          ) {
            current.learningStreak = sData.currentStreak;
            current.lastLearningDoneDate = today;
          }
        }
      } catch (error) {
        try {
          handleFirestoreError(error, FirestoreOperationType.GET, `users/${uid}`);
        } catch (err) {
          console.warn("Streak Firestore hydration warning:", err);
        }
      }
    }

  // First ever visit -> start clean on today without Welcome Back
    if (!hasStoredHistory) {
      const fresh: DailyLoginStreakState = {
        ...current,
        streakShields: 0,
        shieldExplicitlyGranted: false,
        lastLoginDate: today,
        previousLoginDate: today,
        lastLoginTimestamp: new Date().toISOString(),
        daysAway: 0,
        welcomeBackPending: false,
        updatedAt: new Date().toISOString(),
      };
      saveLocalStreakState(fresh);
      syncStreakStateToFirestore(fresh).catch(() => {});
      completedSessionSyncDate.set(uid, today);
      return fresh;
    }

    const prevLogin = current.lastLoginDate || today;
    const computedDaysAway = diffCalendarDays(prevLogin, today);

    // Preserve previousLoginDate for today if we already computed it today
    const effectivePrevLogin = prevLogin === today ? current.previousLoginDate || today : prevLogin;
    const daysAway =
      prevLogin === today ? current.daysAway || 0 : computedDaysAway;

    let nextLearningStreak = current.learningStreak;
    let nextShields = current.streakShields;
    let shieldUsedOnReturn = current.streakShieldUsedOnReturn;
    let shieldProtectedDate = current.shieldProtectedDate;
    let prevStreakSnapshot = current.previousStreakBeforeReturn || current.learningStreak;

    // Missed at least 1 full day of learning streak
    if (
      current.lastLearningDoneDate &&
      current.lastLearningDoneDate !== today &&
      current.lastLearningDoneDate !== yesterday &&
      shieldProtectedDate !== today
    ) {
      prevStreakSnapshot = current.learningStreak;
      if (current.learningStreak > 0 && current.streakShields > 0 && current.shieldExplicitlyGranted) {
        nextShields = Math.max(0, current.streakShields - 1);
        shieldUsedOnReturn = true;
        shieldProtectedDate = today;
        // Keep learning streak alive via purchased/used shield
      } else {
        shieldUsedOnReturn = false;
        nextLearningStreak = 0;
      }
    }

    // Reset daily login streak if gap since last claim is >= 2 days
    let nextLoginStreak = current.dailyLoginStreak;
    if (
      current.lastLoginBonusClaimDate &&
      current.lastLoginBonusClaimDate !== today &&
      current.lastLoginBonusClaimDate !== yesterday
    ) {
      nextLoginStreak = 0;
    }

    const shouldShowWelcomeBack =
      daysAway >= 3 && current.lastWelcomeBackDate !== today;

    const updated: DailyLoginStreakState = normalizeStateForToday({
      ...current,
      dailyLoginStreak: nextLoginStreak,
      learningStreak: nextLearningStreak,
      streakShields: nextShields,
      lastLoginDate: today,
      previousLoginDate: effectivePrevLogin,
      lastLoginTimestamp: new Date().toISOString(),
      shieldProtectedDate,
      shieldProtectedToday: shieldProtectedDate === today,
      daysAway,
      welcomeBackPending: shouldShowWelcomeBack,
      streakShieldUsedOnReturn: shieldUsedOnReturn,
      previousStreakBeforeReturn: prevStreakSnapshot,
      updatedAt: current.updatedAt || new Date().toISOString(),
    });

    const changed = saveLocalStreakState(updated);
    if (changed) {
      syncStreakStateToFirestore(updated).catch(() => {});
    }
    completedSessionSyncDate.set(uid, today);
    return updated;
  };

  const promise = runSync().finally(() => {
    if (inFlightSessionSyncs.get(uid) === promise) {
      inFlightSessionSyncs.delete(uid);
    }
  });
  inFlightSessionSyncs.set(uid, promise);
  return promise;
}

export function claimDailyLoginBonus(
  uidInput?: string,
  xp: number = 20,
  gems: number = 5,
  dateStr?: string
): { claimed: boolean; xp: number; gems: number; state: DailyLoginStreakState } {
  const uid = resolveActiveUid(uidInput);
  const today = dateStr || getLocalDateStr();
  const yesterday = getYesterdayLocalDateStr();
  const current = loadLocalStreakState(uid);

  if (current.lastLoginBonusClaimDate === today) {
    return { claimed: false, xp: 0, gems: 0, state: current };
  }

  const nextStreak =
    current.lastLoginBonusClaimDate === yesterday
      ? Math.max(1, current.dailyLoginStreak + 1)
      : Math.max(1, current.dailyLoginStreak > 0 ? current.dailyLoginStreak : 1);

  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    dailyLoginStreak: nextStreak,
    highestLoginStreak: Math.max(current.highestLoginStreak, nextStreak),
    totalLoginDays: current.totalLoginDays + 1,
    lastLoginBonusClaimDate: today,
    lastLoginDate: today,
    updatedAt: new Date().toISOString(),
  });

  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});
  return { claimed: true, xp, gems, state: updated };
}

export function claimSpinWheelReward(
  uidInput?: string,
  rewardType: "xp" | "gems" | "shield" = "xp",
  amount: number = 50,
  label: string = "",
  dateStr?: string,
  spunAtInput?: number
): { claimed: boolean; rewardType: "xp" | "gems" | "shield"; amount: number; state: DailyLoginStreakState } {
  const uid = resolveActiveUid(uidInput);
  const now = typeof spunAtInput === "number" && spunAtInput > 0 ? spunAtInput : Date.now();
  const today = dateStr || getLocalDateStr(new Date(now));
  const current = loadLocalStreakState(uid);

  if (isSpinWheelLocked(current, now)) {
    return { claimed: false, rewardType, amount: 0, state: current };
  }

  const nextResetAt = now + SPIN_WHEEL_COOLDOWN_MS;
  const nextShields =
    rewardType === "shield" ? current.streakShields + Math.max(1, amount) : current.streakShields;

  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    spinWheelLastSpunDate: today,
    spinWheelLastSpunAt: now,
    spinWheelNextResetAt: nextResetAt,
    streakShields: nextShields,
    shieldExplicitlyGranted:
      rewardType === "shield" ? true : current.shieldExplicitlyGranted,
    updatedAt: new Date().toISOString(),
  });

  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});

  // Audit spin wheel transaction in backend Firestore if signed in
  const activeAuthUid = auth.currentUser?.uid;
  if (activeAuthUid && activeAuthUid !== "guest_user") {
    addDoc(
      collection(db, "rewardTransactions"),
      cleanFirestoreData({
        userId: activeAuthUid,
        source: "spin_wheel",
        rewardType,
        amount,
        label: label || `${amount} ${rewardType}`,
        spunAt: now,
        nextResetAt,
        cooldownMs: SPIN_WHEEL_COOLDOWN_MS,
        createdAt: serverTimestamp(),
      })
    ).catch((err) => {
      try {
        handleFirestoreError(err, FirestoreOperationType.WRITE, "rewardTransactions");
      } catch {}
    });
  }

  return { claimed: true, rewardType, amount, state: updated };
}

export function recordLearningDayCompleted(uidInput?: string): DailyLoginStreakState {
  const uid = resolveActiveUid(uidInput);
  const today = getLocalDateStr();
  const yesterday = getYesterdayLocalDateStr();
  const current = loadLocalStreakState(uid);

  const nextDates = { ...(current.learningActivityDates || {}), [today]: true };
  let nextLearningStreak = current.learningStreak;

  if (current.lastLearningDoneDate !== today) {
    if (
      current.lastLearningDoneDate === yesterday ||
      current.shieldProtectedDate === today
    ) {
      nextLearningStreak = Math.max(1, current.learningStreak + 1);
    } else {
      nextLearningStreak = 1;
    }
  } else if (nextLearningStreak <= 0) {
    nextLearningStreak = 1;
  }

  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    learningStreak: nextLearningStreak,
    highestLearningStreak: Math.max(current.highestLearningStreak, nextLearningStreak),
    lastLearningDoneDate: today,
    learningActivityDates: nextDates,
    shieldProtectedToday: false,
    updatedAt: new Date().toISOString(),
  });

  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});
  return updated;
}

export function syncExternalStreakToLoginService(
  uidInput: string,
  streakCount: number,
  dateStr?: string
): DailyLoginStreakState {
  const uid = resolveActiveUid(uidInput);
  const today = dateStr || getLocalDateStr();
  const current = loadLocalStreakState(uid);
  const nextCount = Math.max(current.learningStreak || 0, streakCount || 1, 1);

  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    learningStreak: nextCount,
    highestLearningStreak: Math.max(current.highestLearningStreak, nextCount),
    lastLearningDoneDate: today,
    learningActivityDates: { ...(current.learningActivityDates || {}), [today]: true },
    updatedAt: new Date().toISOString(),
  });

  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});
  return updated;
}

export function addStreakShields(uidInput?: string, amount: number = 1): DailyLoginStreakState {
  const uid = resolveActiveUid(uidInput);
  const current = loadLocalStreakState(uid);
  const nextShields = Math.max(0, current.streakShields + amount);
  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    streakShields: nextShields,
    shieldExplicitlyGranted: amount > 0 ? true : current.shieldExplicitlyGranted,
    shieldActivatedAt: amount > 0 ? new Date().toISOString() : current.shieldActivatedAt,
    updatedAt: new Date().toISOString(),
  });
  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});
  return updated;
}

export function resolveWelcomeBack(uidInput?: string): DailyLoginStreakState {
  const uid = resolveActiveUid(uidInput);
  const today = getLocalDateStr();
  const current = loadLocalStreakState(uid);
  const updated: DailyLoginStreakState = normalizeStateForToday({
    ...current,
    lastWelcomeBackDate: today,
    welcomeBackPending: false,
    updatedAt: new Date().toISOString(),
  });
  saveLocalStreakState(updated);
  syncStreakStateToFirestore(updated).catch(() => {});
  return updated;
}

export function useDailyLoginAndStreak(
  uidInput?: string,
  options?: UseDailyLoginOptions
) {
  const enabled = options?.enabled ?? true;
  const skipSessionSync = options?.skipSessionSync ?? false;

  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid || null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      const nextUid = u?.uid || null;
      setAuthUid((prev) => (prev === nextUid ? prev : nextUid));
    });
    return () => unsub();
  }, []);

  const effectiveUid =
    uidInput && uidInput !== "guest_user" && uidInput !== "guest-player"
      ? uidInput
      : authUid || loadStoredStudentProfile()?.userId || "guest_user";

  const [streakState, setStreakState] = useState<DailyLoginStreakState>(() =>
    loadLocalStreakState(effectiveUid)
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const local = loadLocalStreakState(effectiveUid);
    setStreakState((prev) => (areStreakStatesEqual(prev, local) ? prev : local));

    if (skipSessionSync) return;

    let cancelled = false;
    syncSessionLoginAndAbsence(effectiveUid)
      .then((synced) => {
        if (!cancelled && mountedRef.current) {
          setStreakState((prev) =>
            areStreakStatesEqual(prev, synced) ? prev : synced
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [effectiveUid, enabled, skipSessionSync]);

  // Automatically unlock Spin Wheel when the 4-hour cooldown expires
  useEffect(() => {
    if (!enabled) return;
    const nextResetAt = getSpinWheelNextResetAt(streakState);
    if (!nextResetAt || nextResetAt <= Date.now()) return;
    const remaining = nextResetAt - Date.now();
    const timer = setTimeout(() => {
      setNowMs(Date.now());
      const latest = loadLocalStreakState(effectiveUid);
      setStreakState((prev) => (areStreakStatesEqual(prev, latest) ? prev : latest));
    }, Math.min(remaining + 250, 2147483000));
    return () => clearTimeout(timer);
  }, [enabled, streakState.spinWheelNextResetAt, streakState.spinWheelLastSpunAt, effectiveUid]);

  useEffect(() => {
    if (!enabled) return;

    const refreshFromLocal = () => {
      const latest = loadLocalStreakState(effectiveUid);
      setStreakState((prev) => (areStreakStatesEqual(prev, latest) ? prev : latest));
      setNowMs(Date.now());
    };

    window.addEventListener(STREAK_UPDATED_EVENT, refreshFromLocal);
    window.addEventListener("storage", refreshFromLocal);

    let unsubUser: (() => void) | undefined;
    if (effectiveUid !== "guest_user" && auth.currentUser?.uid === effectiveUid) {
      unsubUser = onSnapshot(
        doc(db, "users", effectiveUid),
        (snap) => {
          if (!snap.exists()) return;
          const local = loadLocalStreakState(effectiveUid);
          const merged = mergeLocalAndRemoteStreakState(effectiveUid, local, snap.data());
          if (!areStreakStatesEqual(local, merged)) {
            try {
              localStorage.setItem(`${STORAGE_PREFIX}${effectiveUid}`, JSON.stringify(merged));
            } catch {}
          }
          setStreakState((prev) => (areStreakStatesEqual(prev, merged) ? prev : merged));
        },
        (error) => {
          try {
            handleFirestoreError(error, FirestoreOperationType.GET, `users/${effectiveUid}`);
          } catch (err) {
            console.warn("Streak snapshot fallback:", err);
          }
        }
      );
    }

    return () => {
      window.removeEventListener(STREAK_UPDATED_EVENT, refreshFromLocal);
      window.removeEventListener("storage", refreshFromLocal);
      if (unsubUser) unsubUser();
    };
  }, [effectiveUid, enabled]);

  const refresh = useCallback(() => {
    setNowMs(Date.now());
    const latest = loadLocalStreakState(effectiveUid);
    setStreakState((prev) => (areStreakStatesEqual(prev, latest) ? prev : latest));
  }, [effectiveUid]);

  const today = getLocalDateStr();
  const loginBonusClaimedToday = streakState.lastLoginBonusClaimDate === today;
  const spinNextResetAt = getSpinWheelNextResetAt(streakState);
  const spinLocked = spinNextResetAt > nowMs;
  const learningDoneToday = streakState.lastLearningDoneDate === today;

  return {
    streakState,
    loginBonusClaimedToday,
    spinLocked,
    spinLockedToday: spinLocked,
    spinNextResetAt,
    learningDoneToday,
    refresh,
  };
}

