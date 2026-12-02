import React, { useEffect, useRef } from "react";
import { useEngagementStore, saveCommitment } from "../../utils/engagementStore";
import { persistCourseId, persistEnrolledCourseIds } from "../../data/coursesData";
import { markInitialNameAsSet } from "../../utils/nameChangeService";
import { syncSessionLoginAndAbsence } from "../../services/dailyLoginAndStreakService";
import { auth } from "../../firebase";
import { CodingExperience, DailyTimeCommitment, LearningGoal } from "../../types/engagement";

interface UserIntroModalProps {
  onComplete: (next?: "learn" | "avatar") => void;
}

function mapLearningGoal(rawGoal: string, selectedCourse: string): LearningGoal {
  if (selectedCourse === "dsa") return "dsa_interviews";
  if (rawGoal === "prompt" || rawGoal === "rag" || rawGoal === "finetune") {
    return "ai_dev";
  }
  if (rawGoal === "ethics" || rawGoal === "basics" || rawGoal === "impact") {
    return "explore_ai";
  }
  return "ai_dev";
}

function mapPrimaryLanguage(rawGoal: string, rawPrimary: string, selectedCourse: string): string {
  if (selectedCourse === "dsa") {
    if (rawPrimary === "cpp" || rawGoal === "cpp") return "C++";
    if (rawPrimary === "java" || rawGoal === "java") return "Java";
    return "Python";
  }
  return "Python";
}

function mapCodingExperience(raw: string): CodingExperience {
  if (
    raw === "beginner" ||
    raw === "basics" ||
    raw === "intermediate" ||
    raw === "advanced"
  ) {
    return raw;
  }
  return "basics";
}

function mapDailyTime(raw: number | string): DailyTimeCommitment {
  const s = String(raw);
  if (s === "10" || s === "20" || s === "30" || s === "45" || s === "60") {
    return s;
  }
  return "20";
}

export const UserIntroModal: React.FC<UserIntroModalProps> = ({ onComplete }) => {
  const { updateProfile } = useEngagementStore();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "COMPLETE_ONBOARDING" && !completedRef.current) {
        completedRef.current = true;
        const payload = msg.payload || {};
        const nextAction: "learn" | "avatar" =
          msg.next === "avatar" ? "avatar" : "learn";

        const cleanName =
          typeof payload.username === "string" && payload.username.trim().length >= 2
            ? payload.username.trim().slice(0, 20)
            : "Scholar";

        const courseId =
          payload.selectedCourse === "generative_ai" ||
          payload.selectedCourse === "ai_for_everyone" ||
          payload.selectedCourse === "dsa"
            ? payload.selectedCourse
            : "generative_ai";

        persistCourseId(courseId);
        persistEnrolledCourseIds([courseId]);
        markInitialNameAsSet();

        const mappedGoal = mapLearningGoal(String(payload.learningGoal || ""), courseId);
        const mappedLang = mapPrimaryLanguage(
          String(payload.learningGoal || ""),
          String(payload.primaryLanguage || ""),
          courseId
        );
        const mappedExp = mapCodingExperience(String(payload.codingExperience || ""));
        const mappedTime = mapDailyTime(payload.dailyTimePreference || 20);

        updateProfile({
          username: cleanName,
          primaryLanguage: mappedLang,
          learningGoal: mappedGoal,
          codingExperience: mappedExp,
          dailyTimePreference: mappedTime,
          primaryFocusGoal: String(payload.learningGoal || mappedGoal),
          onboardingCompleted: true,
        });

        saveCommitment({
          dailyTimeCommitment: mappedTime,
        });

        // Ensure login record is initialized cleanly right after onboarding
        syncSessionLoginAndAbsence(auth.currentUser?.uid || "guest_user").catch(() => {});

        if (nextAction === "avatar") {
          try {
            localStorage.setItem("aifluence_auto_open_avatar_studio", "true");
          } catch {}
        }

        onComplete(nextAction);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [updateProfile, onComplete]);

  return (
    <div className="fixed inset-0 z-[320] bg-[#0C0C0C] flex flex-col">
      <iframe
        ref={iframeRef}
        src="/screens/welcome-onboarding.html"
        title="Welcome Onboarding"
        className="w-full h-full border-0 bg-[#0C0C0C]"
      />
    </div>
  );
};
