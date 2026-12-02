import React, { useEffect, useRef, useCallback } from "react";
import {
  claimDailyLoginBonus,
  claimSpinWheelReward,
  useDailyLoginAndStreak,
  SPIN_WHEEL_COOLDOWN_MS,
  getSpinWheelNextResetAt,
} from "../../services/dailyLoginAndStreakService";

interface StreaksDailyModalProps {
  isOpen: boolean;
  initialTab?: 1 | 2;
  uid: string;
  userName: string;
  gems: number;
  xp: number;
  lives: number;
  onClose: () => void;
  onAddXp: (amount: number) => void;
  onAddDiamonds: (amount: number) => void;
  onShowToast: (msg: string) => void;
}

export const StreaksDailyModal: React.FC<StreaksDailyModalProps> = ({
  isOpen,
  initialTab = 1,
  uid,
  userName,
  gems,
  xp,
  lives,
  onClose,
  onAddXp,
  onAddDiamonds,
  onShowToast,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const {
    streakState,
    loginBonusClaimedToday,
    learningDoneToday,
  } = useDailyLoginAndStreak(uid);

  const pushStateToIframe = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    const nextSpinAt = getSpinWheelNextResetAt(streakState);

    win.postMessage(
      {
        type: "INIT_STREAKS",
        data: {
          initialTab,
          name: userName || "Scholar",
          gems,
          xp,
          lives,
          shield: streakState.streakShields,
          streak: streakState.dailyLoginStreak,
          best: streakState.highestLoginStreak,
          total: streakState.totalLoginDays,
          lastClaim: streakState.lastLoginBonusClaimDate,
          claimed: loginBonusClaimedToday,
          ls: streakState.learningStreak,
          lbest: streakState.highestLearningStreak,
          lastDone: streakState.lastLearningDoneDate || "Not yet",
          done: learningDoneToday,
          prot: streakState.shieldProtectedToday,
          spinDate: streakState.spinWheelLastSpunDate,
          spinLastAt: streakState.spinWheelLastSpunAt || 0,
          spinNextAt: nextSpinAt,
          spinCooldownMs: SPIN_WHEEL_COOLDOWN_MS,
        },
      },
      "*"
    );
  }, [
    initialTab,
    userName,
    gems,
    xp,
    lives,
    streakState,
    loginBonusClaimedToday,
    learningDoneToday,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    pushStateToIframe();
  }, [isOpen, pushStateToIframe]);

  useEffect(() => {
    if (!isOpen) return;

    const handleMessage = (event: MessageEvent) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "CLAIM_DAILY_LOGIN_BONUS") {
        const rewardXp = Number(msg.xp) || 20;
        const rewardGems = Number(msg.gems) || 5;
        const dateStr = typeof msg.date === "string" ? msg.date : undefined;
        const res = claimDailyLoginBonus(uid, rewardXp, rewardGems, dateStr);
        if (res.claimed) {
          onAddXp(res.xp);
          onAddDiamonds(res.gems);
          onShowToast(`🎁 Daily Login Claimed: +${res.xp} XP & +${res.gems} 💎!`);
        }
      } else if (msg.type === "CLAIM_SPIN_WHEEL") {
        const rType =
          msg.rewardType === "gems" || msg.rewardType === "shield"
            ? msg.rewardType
            : "xp";
        const amount = Number(msg.amount) || 0;
        const label = typeof msg.label === "string" ? msg.label : "";
        const dateStr = typeof msg.date === "string" ? msg.date : undefined;
        const spunAt = typeof msg.spunAt === "number" ? msg.spunAt : Date.now();
        const res = claimSpinWheelReward(uid, rType, amount, label, dateStr, spunAt);
        if (res.claimed) {
          if (rType === "xp" && amount > 0) {
            onAddXp(amount);
          } else if (rType === "gems" && amount > 0) {
            onAddDiamonds(amount);
          }
          onShowToast(`🎡 Spin Wheel Reward: ${label || `${amount} ${rType.toUpperCase()}`}!`);
        }
      } else if (msg.type === "CLOSE_MODAL") {
        onClose();
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isOpen, uid, onAddXp, onAddDiamonds, onShowToast, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[310] bg-[#0C0C0C] flex flex-col">
      <iframe
        ref={iframeRef}
        src={`/screens/streaks-daily-rewards.html?tab=${initialTab === 2 ? "spin" : "daily"}`}
        title="Streaks and Daily Rewards"
        onLoad={pushStateToIframe}
        className="w-full h-full border-0 bg-[#0C0C0C]"
      />
    </div>
  );
};
