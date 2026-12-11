import React, { useEffect, useRef, useCallback } from "react";
import { useGamification } from "../../utils/gamificationStore";
import { StreaksDailyModal } from "./StreaksDailyModal";
import {
  resolveWelcomeBack,
  useDailyLoginAndStreak,
} from "../../services/dailyLoginAndStreakService";

interface InteractiveEngagementProps {
  uid: string;
  onShowToast: (msg: string) => void;
  userName: string;
  livesCount?: number;
  currentCourseName?: string;
  nextLevelTitle?: string;
  isStreaksModalOpen?: boolean;
  streaksInitialTab?: 1 | 2;
  onCloseStreaksModal?: () => void;
  isSpinWheelOpen?: boolean;
  onCloseSpinWheel?: () => void;
  onResumeCourse?: () => void;
}

export const InteractiveEngagementSuite: React.FC<InteractiveEngagementProps> = ({
  uid,
  onShowToast,
  userName,
  livesCount = 5,
  currentCourseName = "Generative A.I",
  nextLevelTitle = "Next Level",
  isStreaksModalOpen = false,
  streaksInitialTab = 1,
  onCloseStreaksModal,
  isSpinWheelOpen = false,
  onCloseSpinWheel,
  onResumeCourse,
}) => {
  const { state: gamification, addXp, addDiamonds } = useGamification();
  const { streakState } = useDailyLoginAndStreak(uid);
  const wbIframeRef = useRef<HTMLIFrameElement | null>(null);

  const showWelcomeBack =
    streakState.welcomeBackPending && streakState.daysAway >= 3;

  const pushWelcomeBackData = useCallback(() => {
    const win = wbIframeRef.current?.contentWindow;
    if (!win) return;

    win.postMessage(
      {
        type: "INIT_WELCOME_BACK",
        data: {
          userName: userName || "Scholar",
          daysAway: Math.max(3, streakState.daysAway),
          previousStreak:
            streakState.previousStreakBeforeReturn ||
            streakState.learningStreak ||
            streakState.dailyLoginStreak,
          streakShieldUsed: streakState.streakShieldUsedOnReturn,
          comebackXp: 120,
          comebackGems: 25,
          currentCourseName,
          nextLevelTitle,
        },
      },
      "*"
    );
  }, [
    userName,
    streakState.daysAway,
    streakState.previousStreakBeforeReturn,
    streakState.learningStreak,
    streakState.dailyLoginStreak,
    streakState.streakShieldUsedOnReturn,
    currentCourseName,
    nextLevelTitle,
  ]);

  useEffect(() => {
    if (!showWelcomeBack) return;
    pushWelcomeBackData();
  }, [showWelcomeBack, pushWelcomeBackData]);

  useEffect(() => {
    if (!showWelcomeBack) return;

    const handleMessage = (event: MessageEvent) => {
      if (
        wbIframeRef.current &&
        event.source !== wbIframeRef.current.contentWindow
      ) {
        return;
      }
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "CLAIM_WELCOME_BACK") {
        const claimXp = Number(msg.claimXp) || 120;
        const claimGems = Number(msg.claimGems) || 25;
        resolveWelcomeBack(uid);
        addXp(claimXp, "welcome_back_bonus");
        addDiamonds(claimGems);
        onShowToast(
          `🎁 Welcome Back Bonus Claimed: +${claimXp} XP & +${claimGems} 💎!`
        );
        if (msg.resumeCourse && onResumeCourse) {
          onResumeCourse();
        }
      } else if (msg.type === "DISMISS_WELCOME_BACK") {
        resolveWelcomeBack(uid);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [showWelcomeBack, uid, addXp, addDiamonds, onShowToast, onResumeCourse]);

  const activeStreaksOpen = Boolean(isStreaksModalOpen || isSpinWheelOpen);
  const resolvedInitialTab: 1 | 2 = isSpinWheelOpen ? 2 : streaksInitialTab;

  const handleCloseStreaks = useCallback(() => {
    if (onCloseSpinWheel) onCloseSpinWheel();
    if (onCloseStreaksModal) onCloseStreaksModal();
  }, [onCloseSpinWheel, onCloseStreaksModal]);

  const handleModalAddXp = useCallback(
    (amount: number) => {
      addXp(amount, "daily_reward");
    },
    [addXp]
  );

  const handleModalAddDiamonds = useCallback(
    (amount: number) => {
      addDiamonds(amount);
    },
    [addDiamonds]
  );

  return (
    <>
      {/* 1. WELCOME BACK MODAL (Triggers ONLY after >= 3 days away) */}
      {showWelcomeBack && (
        <div className="fixed inset-0 z-[315] bg-[#0C0C0C] flex flex-col">
          <iframe
            ref={wbIframeRef}
            src="/screens/welcome-back.html"
            title="Welcome Back"
            onLoad={pushWelcomeBackData}
            className="w-full h-full border-0 bg-[#0C0C0C]"
          />
        </div>
      )}

      {/* 2. STREAKS & DAILY REWARDS / SPIN WHEEL MODAL */}
      <StreaksDailyModal
        isOpen={activeStreaksOpen}
        initialTab={resolvedInitialTab}
        uid={uid}
        userName={userName}
        gems={gamification?.diamonds ?? 0}
        xp={gamification?.xp ?? 0}
        lives={livesCount}
        onClose={handleCloseStreaks}
        onAddXp={handleModalAddXp}
        onAddDiamonds={handleModalAddDiamonds}
        onShowToast={onShowToast}
      />

      {/* 3. CLAN LIVE ANNOUNCEMENT TICKER */}
      <div className="w-full bg-gradient-to-r from-blue-950 via-slate-900 to-blue-950 border-y border-blue-500/20 py-1.5 px-4 overflow-hidden text-xs font-mono text-sky-300 flex items-center gap-3 shadow-inner">
        <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[9px] font-black uppercase shrink-0">
          Live Clan Feed
        </span>
        <div className="overflow-hidden whitespace-nowrap w-full">
          <p className="inline-block animate-[marquee_20s_linear_infinite] text-slate-300">
            🔥 CyberKnights clan climbed to #2 in global league! • Scholar Alex
            completed DSA Section 3 with 3 Stars! • New Weekly Clan Tournament
            is now live!
          </p>
        </div>
      </div>
    </>
  );
};
