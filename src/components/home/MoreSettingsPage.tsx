import React, { useState, useEffect } from "react";
import {
  ChevronRight,
  X,
  Check,
  Bell,
  Shield,
  Sparkles,
  HelpCircle,
  LogOut,
  Star,
  User,
  BookOpen,
  School,
  Share2,
  MessageSquare,
  Flame,
  Zap,
  SlidersHorizontal,
  Crown,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useEngagementStore } from "../../utils/engagementStore";
import { useAuth } from "../../context/AuthContext";
import {
  COURSES_CATALOG,
  getStoredCourseId,
  persistCourseId,
  getStoredEnrolledCourseIds,
} from "../../data/coursesData";
import {
  getNameChangeStatus,
  markInitialNameAsSet,
  consumeNameChangeCard,
} from "../../utils/nameChangeService";

interface MoreSettingsPageProps {
  onResetProgress?: () => void;
  onDone?: () => void;
  onSelectCourse?: (courseId: string) => void;
  themeColor?: string;
}

type ActiveModal =
  | null
  | "preferences"
  | "profile"
  | "notifications"
  | "courses"
  | "schools"
  | "social"
  | "privacy"
  | "subscription"
  | "help"
  | "feedback"
  | "signout"
  | "terms"
  | "privacy_policy"
  | "acknowledgements";

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}

const SettingsToggleRow: React.FC<ToggleRowProps> = ({
  title,
  description,
  checked,
  onChange,
  id,
}) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)]">
    <div className="min-w-0">
      <span className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#D7E2EA] block leading-tight">
        {title}
      </span>
      <span className="text-[12px] font-light text-[#D7E2EA]/65 block mt-0.5 leading-snug">
        {description}
      </span>
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-[52px] h-[30px] rounded-full shrink-0 relative cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4FA3FF]"
      style={
        checked
          ? {
              background:
                "linear-gradient(123deg, #010B1F 7%, #0057E7 37%, #1D6BFF 72%, #4FA3FF 100%)",
              border: "2px solid #4FA3FF",
              boxShadow: "0 0 14px rgba(29, 107, 255, 0.45)",
            }
          : {
              background: "#0C0C0C",
              border: "2px solid rgba(215, 226, 234, 0.28)",
            }
      }
    >
      <span
        className={`block w-[20px] h-[20px] rounded-full bg-white shadow transition-transform duration-200 absolute top-[3px] left-[3px] ${
          checked ? "translate-x-[22px]" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

export const MoreSettingsPage: React.FC<MoreSettingsPageProps> = ({
  onResetProgress,
  onDone,
  onSelectCourse,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const { profile, updateProfile } = useEngagementStore();
  const { user, profile: authProfile } = useAuth();

  // Active sub-modal state
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Quick toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  // Preference states (persisted in localStorage)
  const [soundEffects, setSoundEffects] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_sound") !== "false";
  });
  const [speakingExercises, setSpeakingExercises] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_speaking") !== "false";
  });
  const [listeningExercises, setListeningExercises] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_listening") !== "false";
  });
  const [hapticFeedback, setHapticFeedback] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_haptic") !== "false";
  });
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_animations") !== "false";
  });

  // Notification states
  const [dailyReminders, setDailyReminders] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_daily_reminder") !== "false";
  });
  const [streakFreezeReminder, setStreakFreezeReminder] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_freeze_reminder") !== "false";
  });
  const [reminderTime, setReminderTime] = useState<string>(() => {
    return localStorage.getItem("aifluence_pref_reminder_time") || "19:00";
  });

  // Privacy states
  const [publicProfile, setPublicProfile] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_public_profile") !== "false";
  });
  const [searchableByEmail, setSearchableByEmail] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_searchable_email") !== "false";
  });
  const [shareMilestones, setShareMilestones] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_pref_share_milestones") !== "false";
  });

  // Social link state
  const [githubLinked, setGithubLinked] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_social_github") === "true";
  });
  const [discordLinked, setDiscordLinked] = useState<boolean>(() => {
    return localStorage.getItem("aifluence_social_discord") === "true";
  });

  // Profile editing inputs
  const [displayNameInput, setDisplayNameInput] = useState<string>(
    profile?.username || authProfile?.displayName || "Techno"
  );
  const [bioInput, setBioInput] = useState<string>(
    profile?.threeMonthVision || "Building AI-powered applications & mastering coding."
  );

  // Sync profile inputs whenever the Profile modal opens
  useEffect(() => {
    if (activeModal === "profile") {
      setDisplayNameInput(profile?.username || authProfile?.displayName || "Techno");
      setBioInput(
        profile?.threeMonthVision || "Building AI-powered applications & mastering coding."
      );
    }
  }, [activeModal, profile?.username, profile?.threeMonthVision, authProfile?.displayName]);

  // School classroom code input
  const [classroomCode, setClassroomCode] = useState<string>(() => {
    return localStorage.getItem("aifluence_classroom_code") || "";
  });
  const [isClassroomJoined, setIsClassroomJoined] = useState<boolean>(() => {
    return Boolean(localStorage.getItem("aifluence_classroom_code"));
  });

  // Feedback input
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>("");

  // Course management
  const [currentCourseId, setCurrentCourseId] = useState<string>(() => getStoredCourseId());
  const enrolledCourseIds = getStoredEnrolledCourseIds();

  useEffect(() => {
    setCurrentCourseId(getStoredCourseId());
  }, [activeModal]);

  const activeCourseObj = COURSES_CATALOG.find((c) => c.id === currentCourseId);
  const displayName = profile?.username || authProfile?.displayName || "Techno";
  const userHandle = `@${displayName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14) || "techno"}`;

  const nameStatus = getNameChangeStatus();

  const handleToggleSound = (val: boolean) => {
    setSoundEffects(val);
    localStorage.setItem("aifluence_pref_sound", String(val));
    showToast(val ? "Sound effects enabled" : "Sound effects muted");
  };

  const handleToggleSpeaking = (val: boolean) => {
    setSpeakingExercises(val);
    localStorage.setItem("aifluence_pref_speaking", String(val));
  };

  const handleToggleListening = (val: boolean) => {
    setListeningExercises(val);
    localStorage.setItem("aifluence_pref_listening", String(val));
  };

  const handleToggleHaptic = (val: boolean) => {
    setHapticFeedback(val);
    localStorage.setItem("aifluence_pref_haptic", String(val));
  };

  const handleToggleAnimations = (val: boolean) => {
    setAnimationsEnabled(val);
    localStorage.setItem("aifluence_pref_animations", String(val));
  };

  const handleSaveProfile = () => {
    const newName = displayNameInput.trim();
    if (!newName) {
      showToast("Enter a valid display name");
      return;
    }

    if (newName !== profile.username) {
      const currentStatus = getNameChangeStatus();
      if (currentStatus.canChangeFree) {
        markInitialNameAsSet();
        updateProfile({
          username: newName,
          threeMonthVision: bioInput.trim(),
        });
        showToast("Profile name updated");
        setActiveModal(null);
      } else if (currentStatus.cardsOwned > 0) {
        consumeNameChangeCard();
        updateProfile({
          username: newName,
          threeMonthVision: bioInput.trim(),
        });
        showToast("Username updated using 1 ID Card");
        setActiveModal(null);
      } else {
        showToast("Buy a Scholar ID Card in Store to rename");
        return;
      }
    } else {
      updateProfile({
        threeMonthVision: bioInput.trim(),
      });
      showToast("Profile updated");
      setActiveModal(null);
    }
  };

  const handleJoinClassroom = () => {
    const cleaned = classroomCode.trim().toUpperCase();
    if (cleaned.length >= 4) {
      localStorage.setItem("aifluence_classroom_code", cleaned);
      setClassroomCode(cleaned);
      setIsClassroomJoined(true);
      showToast(`Joined classroom ${cleaned}`);
      setActiveModal(null);
    } else {
      showToast("Enter a valid classroom code");
    }
  };

  const handleSubmitFeedback = () => {
    if (feedbackText.trim()) {
      showToast("Feedback submitted. Thank you!");
      setFeedbackText("");
      setActiveModal(null);
    } else {
      showToast("Please enter a brief message");
    }
  };

  const handleSignOutConfirm = () => {
    setActiveModal(null);
    showToast("Signed out");
    if (onResetProgress) {
      setTimeout(() => onResetProgress(), 450);
    }
  };

  const accountRows: {
    id: string;
    modal: ActiveModal;
    title: string;
    subtitle: string;
    value?: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "settings-item-preferences",
      modal: "preferences",
      title: "Preferences",
      subtitle: "Audio chimes, haptics & motion effects",
      value: soundEffects ? "Sound On" : "Muted",
      icon: <SlidersHorizontal className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-profile",
      modal: "profile",
      title: "Profile",
      subtitle: "Display name, handle & learning vision",
      value: userHandle,
      icon: <User className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-notifications",
      modal: "notifications",
      title: "Notifications",
      subtitle: "Daily streak reminder & shield alerts",
      value: dailyReminders ? reminderTime : "Off",
      icon: <Bell className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-courses",
      modal: "courses",
      title: "Courses",
      subtitle: "Switch active learning track",
      value: activeCourseObj?.shortName || activeCourseObj?.code?.toUpperCase() || "DSA",
      icon: <BookOpen className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-schools",
      modal: "schools",
      title: "AIfluence for Schools",
      subtitle: "Classroom code & teacher sync",
      value: isClassroomJoined && classroomCode ? classroomCode : "Connect",
      icon: <School className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-social",
      modal: "social",
      title: "Social Accounts",
      subtitle: "Google, GitHub & Discord connections",
      value: user?.email ? "Google Linked" : "Local",
      icon: <Share2 className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-privacy",
      modal: "privacy",
      title: "Privacy Settings",
      subtitle: "Visibility & milestone sharing controls",
      value: publicProfile ? "Public" : "Private",
      icon: <Shield className="w-[18px] h-[18px]" />,
    },
  ];

  const supportRows: {
    id: string;
    modal: ActiveModal;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "settings-item-help",
      modal: "help",
      title: "Help Center",
      subtitle: "Streaks, robot studio & gems FAQ",
      icon: <HelpCircle className="w-[18px] h-[18px]" />,
    },
    {
      id: "settings-item-feedback",
      modal: "feedback",
      title: "Feedback",
      subtitle: "Rate your experience & suggest features",
      icon: <MessageSquare className="w-[18px] h-[18px]" />,
    },
  ];

  return (
    <main className="prof-main select-none text-left relative">
      {/* Match app-wide toast pill */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            className="toast on"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          1. HERO HEADER (Matches Profile, Store & Leaderboard exact typography)
          ========================================================================= */}
      <div className="prof-top">
        <div className="min-w-0 flex-1">
          <h1 className="hh !text-[clamp(1.85rem,6vw,2.65rem)]">Settings</h1>
          <p className="sub mt-1 truncate">
            {userHandle} · Preferences &amp; Account
          </p>
        </div>

        <div className="prof-top-actions">
          <button
            id="btn-settings-done"
            type="button"
            onClick={onDone}
            className="prof-ghost !py-2.5 !px-5 !text-[0.8rem]"
          >
            Done
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. ACCOUNT SETTINGS CARD
          ========================================================================= */}
      <h2 className="prof-h3">
        <span>Account</span>
      </h2>
      <div className="rounded-[32px] border-2 border-[rgba(215,226,234,0.45)] bg-[#0f1216] overflow-hidden divide-y divide-[rgba(215,226,234,0.12)]">
        {accountRows.map((row) => (
          <button
            key={row.id}
            id={row.id}
            type="button"
            onClick={() => setActiveModal(row.modal)}
            className="w-full px-4 sm:px-5 py-4 flex items-center gap-3.5 text-left hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors cursor-pointer group"
          >
            <span className="w-10 h-10 rounded-[14px] border-2 border-[#0057E7]/80 bg-[#06142e] text-[#4FA3FF] grid place-items-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              {row.icon}
            </span>

            <div className="min-w-0 flex-1">
              <span className="block text-[0.98rem] font-bold uppercase tracking-[0.04em] text-[#D7E2EA] leading-tight">
                {row.title}
              </span>
              <span className="block text-[0.78rem] font-light text-[#D7E2EA]/65 mt-0.5 truncate">
                {row.subtitle}
              </span>
            </div>

            {row.value && (
              <span className="hidden sm:inline-block text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[#4FA3FF] bg-[#06142e] border border-[#0057E7]/60 rounded-full px-3 py-1 shrink-0">
                {row.value}
              </span>
            )}

            <ChevronRight className="w-5 h-5 text-[#D7E2EA]/45 group-hover:text-[#4FA3FF] group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        ))}
      </div>

      {/* =========================================================================
          3. SUBSCRIPTION FEATURED CARD (Matches Store .feat spotlight card)
          ========================================================================= */}
      <h2 className="prof-h3">
        <span>Subscription</span>
      </h2>
      <button
        id="settings-item-subscription"
        type="button"
        onClick={() => setActiveModal("subscription")}
        className="w-full text-left border-2 border-[#4FA3FF] rounded-[32px] p-5 bg-[radial-gradient(circle_at_18%_25%,#0a2a66,#06090f)] shadow-[0_0_32px_rgba(29,107,255,0.22)] hover:shadow-[0_0_40px_rgba(29,107,255,0.34)] transition-all cursor-pointer flex items-center gap-4 group"
      >
        <div className="w-13 h-13 rounded-[18px] bg-[#06142e] border-2 border-[#4FA3FF] grid place-items-center text-[#FFE27A] shrink-0 shadow-[0_0_18px_rgba(79,163,255,0.35)]">
          <Crown className="w-6 h-6" />
        </div>

        <div className="min-w-0 flex-1">
          <small className="block text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#4FA3FF]">
            Super AIfluence
          </small>
          <span className="block text-[1.15rem] font-extrabold uppercase tracking-[0.02em] text-white leading-tight mt-0.5">
            Choose a Plan
          </span>
          <span className="block text-[0.78rem] font-light text-[#D7E2EA]/75 mt-0.5">
            Unlimited energy, AI tutor &amp; monthly streak repair
          </span>
        </div>

        <span className="price !w-auto !px-4 !py-2 !text-[0.76rem] uppercase tracking-[0.08em] shrink-0 group-hover:brightness-110 transition-all">
          Explore
        </span>
      </button>

      {/* =========================================================================
          4. SUPPORT CARD
          ========================================================================= */}
      <h2 className="prof-h3">
        <span>Support</span>
      </h2>
      <div className="rounded-[32px] border-2 border-[rgba(215,226,234,0.45)] bg-[#0f1216] overflow-hidden divide-y divide-[rgba(215,226,234,0.12)]">
        {supportRows.map((row) => (
          <button
            key={row.id}
            id={row.id}
            type="button"
            onClick={() => setActiveModal(row.modal)}
            className="w-full px-4 sm:px-5 py-4 flex items-center gap-3.5 text-left hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors cursor-pointer group"
          >
            <span className="w-10 h-10 rounded-[14px] border-2 border-[#0057E7]/80 bg-[#06142e] text-[#4FA3FF] grid place-items-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              {row.icon}
            </span>

            <div className="min-w-0 flex-1">
              <span className="block text-[0.98rem] font-bold uppercase tracking-[0.04em] text-[#D7E2EA] leading-tight">
                {row.title}
              </span>
              <span className="block text-[0.78rem] font-light text-[#D7E2EA]/65 mt-0.5 truncate">
                {row.subtitle}
              </span>
            </div>

            <ChevronRight className="w-5 h-5 text-[#D7E2EA]/45 group-hover:text-[#4FA3FF] group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        ))}
      </div>

      {/* =========================================================================
          5. SIGN OUT & LEGAL FOOTER
          ========================================================================= */}
      <div className="mt-7 space-y-5">
        <button
          id="btn-sign-out"
          type="button"
          onClick={() => setActiveModal("signout")}
          className="w-full py-3.5 px-6 rounded-full border-2 border-[#FF5C70]/60 bg-[#1a080d] hover:bg-[#2b0c14] hover:border-[#FF7A88] active:scale-[0.98] text-[#FF8A96] font-bold text-[0.88rem] uppercase tracking-[0.12em] flex items-center justify-center gap-2.5 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pb-6 px-2">
          <button
            type="button"
            onClick={() => setActiveModal("terms")}
            className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#D7E2EA]/55 hover:text-[#4FA3FF] transition-colors cursor-pointer py-1.5"
          >
            Terms
          </button>
          <span className="text-[#D7E2EA]/25 text-xs" aria-hidden="true">
            •
          </span>
          <button
            type="button"
            onClick={() => setActiveModal("privacy_policy")}
            className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#D7E2EA]/55 hover:text-[#4FA3FF] transition-colors cursor-pointer py-1.5"
          >
            Privacy Policy
          </button>
          <span className="text-[#D7E2EA]/25 text-xs" aria-hidden="true">
            •
          </span>
          <button
            type="button"
            onClick={() => setActiveModal("acknowledgements")}
            className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#D7E2EA]/55 hover:text-[#4FA3FF] transition-colors cursor-pointer py-1.5"
          >
            Acknowledgements
          </button>
        </div>
      </div>

      {/* =========================================================================
          6. INTERACTIVE SUB-MODALS (App-matched obsidian cards & electric CTAs)
          ========================================================================= */}
      <AnimatePresence>
        {activeModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveModal(null);
            }}
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0, y: 12 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { scale: 1, opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0, y: 12 }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.2 }}
              className="w-full max-w-[440px] rounded-[34px] bg-[#0f1216] border-2 border-[rgba(215,226,234,0.45)] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] relative text-left max-h-[86vh] overflow-y-auto"
            >
              {/* Circular close button matching app modals */}
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
                className="prof-ic !w-10 !h-10 !rounded-full !border-[rgba(215,226,234,0.35)] !bg-[#0C0C0C] hover:!border-[#4FA3FF] hover:text-white absolute top-4 right-4"
              >
                <X className="w-4 h-4" />
              </button>

              {/* ----------------- PREFERENCES MODAL ----------------- */}
              {activeModal === "preferences" && (
                <div>
                  <p className="sub mb-1">App Experience</p>
                  <h3 className="hh text-[1.6rem] mb-4 pr-10">Preferences</h3>

                  <div className="space-y-2.5">
                    <SettingsToggleRow
                      title="Sound Effects"
                      description="Audio chimes for answers & rewards"
                      checked={soundEffects}
                      onChange={handleToggleSound}
                    />
                    <SettingsToggleRow
                      title="Speaking Exercises"
                      description="Interactive voice pronunciation prompts"
                      checked={speakingExercises}
                      onChange={handleToggleSpeaking}
                    />
                    <SettingsToggleRow
                      title="Listening Exercises"
                      description="Audio playback comprehension checks"
                      checked={listeningExercises}
                      onChange={handleToggleListening}
                    />
                    <SettingsToggleRow
                      title="Haptic Feedback"
                      description="Tactile vibration response on mobile taps"
                      checked={hapticFeedback}
                      onChange={handleToggleHaptic}
                    />
                    <SettingsToggleRow
                      title="Visual Effects"
                      description="Particle fields, glows & confetti"
                      checked={animationsEnabled}
                      onChange={handleToggleAnimations}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      showToast("Preferences saved");
                      setActiveModal(null);
                    }}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Save Preferences
                  </button>
                </div>
              )}

              {/* ----------------- PROFILE MODAL ----------------- */}
              {activeModal === "profile" && (
                <div>
                  <p className="sub mb-1">Scholar Identity</p>
                  <h3 className="hh text-[1.6rem] mb-4 pr-10">Edit Profile</h3>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[0.72rem] font-semibold text-[#D7E2EA]/75 block mb-1.5 uppercase tracking-[0.12em]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={displayNameInput}
                        onChange={(e) => setDisplayNameInput(e.target.value)}
                        className="w-full px-4 py-3 rounded-full bg-[#0C0C0C] border-2 border-[rgba(215,226,234,0.38)] text-white font-semibold text-sm focus:outline-none focus:border-[#4FA3FF]"
                        placeholder="Enter your name"
                      />
                      <span className="block text-[0.72rem] text-[#4FA3FF] font-medium mt-1.5 px-1">
                        {nameStatus.canChangeFree
                          ? "First display name change is free"
                          : nameStatus.cardsOwned > 0
                          ? `${nameStatus.cardsOwned} Scholar ID Card(s) available`
                          : "Renaming requires a Scholar ID Card from Store"}
                      </span>
                    </div>

                    <div>
                      <label className="text-[0.72rem] font-semibold text-[#D7E2EA]/75 block mb-1.5 uppercase tracking-[0.12em]">
                        Handle Preview
                      </label>
                      <div className="px-4 py-2.5 rounded-full bg-[#111418] border border-[rgba(215,226,234,0.16)] text-[#D7E2EA]/75 font-mono text-sm">
                        @{displayNameInput
                          .toLowerCase()
                          .replace(/[^a-z0-9]/g, "")
                          .slice(0, 14) || "learner"}
                      </div>
                    </div>

                    <div>
                      <label className="text-[0.72rem] font-semibold text-[#D7E2EA]/75 block mb-1.5 uppercase tracking-[0.12em]">
                        Learning Vision
                      </label>
                      <textarea
                        rows={3}
                        value={bioInput}
                        onChange={(e) => setBioInput(e.target.value)}
                        className="w-full px-4 py-3 rounded-[22px] bg-[#0C0C0C] border-2 border-[rgba(215,226,234,0.32)] text-white text-sm focus:outline-none focus:border-[#4FA3FF] resize-none"
                        placeholder="What are your AI learning goals?"
                      />
                    </div>

                    <div className="px-4 py-3 rounded-[20px] bg-[#111418] border border-[rgba(215,226,234,0.16)] flex items-center justify-between text-xs uppercase tracking-[0.1em]">
                      <span className="text-[#D7E2EA]/65">Joined</span>
                      <span className="font-bold text-[#D7E2EA]">2026</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              )}

              {/* ----------------- NOTIFICATIONS MODAL ----------------- */}
              {activeModal === "notifications" && (
                <div>
                  <p className="sub mb-1">Alerts &amp; Schedule</p>
                  <h3 className="hh text-[1.6rem] mb-4 pr-10">Notifications</h3>

                  <div className="space-y-3">
                    <SettingsToggleRow
                      title="Daily Streak Reminder"
                      description="Alerts to maintain your streak before midnight"
                      checked={dailyReminders}
                      onChange={(n) => {
                        setDailyReminders(n);
                        localStorage.setItem("aifluence_pref_daily_reminder", String(n));
                      }}
                    />

                    <SettingsToggleRow
                      title="Streak Shield Alerts"
                      description="Notify when a Streak Shield protects your run"
                      checked={streakFreezeReminder}
                      onChange={(n) => {
                        setStreakFreezeReminder(n);
                        localStorage.setItem("aifluence_pref_freeze_reminder", String(n));
                      }}
                    />

                    <div className="px-4 py-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#D7E2EA] block">
                          Reminder Time
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65 block">
                          Preferred daily practice ping
                        </span>
                      </div>
                      <input
                        type="time"
                        value={reminderTime}
                        onChange={(e) => {
                          setReminderTime(e.target.value);
                          localStorage.setItem("aifluence_pref_reminder_time", e.target.value);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#0C0C0C] text-[#4FA3FF] font-mono font-bold text-sm border-2 border-[#0057E7]/70 focus:outline-none focus:border-[#4FA3FF]"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      showToast("Notification settings saved");
                      setActiveModal(null);
                    }}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* ----------------- COURSES MODAL ----------------- */}
              {activeModal === "courses" && (
                <div>
                  <p className="sub mb-1">Active Curriculum</p>
                  <h3 className="hh text-[1.6rem] mb-4 pr-10">Your Courses</h3>

                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {COURSES_CATALOG.map((course) => {
                      const isEnrolled = enrolledCourseIds.includes(course.id);
                      const isCurrent = currentCourseId === course.id;
                      const lessonsCount =
                        course.sections?.reduce((acc, s) => acc + (s.levels?.length || 0), 0) ||
                        5;

                      return (
                        <div
                          key={course.id}
                          className={`p-3.5 rounded-[22px] border-2 flex items-center justify-between gap-3 transition-colors ${
                            isCurrent
                              ? "bg-[#06142e] border-[#4FA3FF] shadow-[0_0_20px_rgba(29,107,255,0.2)]"
                              : "bg-[#111418] border-[rgba(215,226,234,0.16)]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[0.92rem] font-bold uppercase tracking-[0.03em] text-white">
                                {course.name}
                              </span>
                              {isCurrent && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#1D6BFF] text-white text-[10px] font-bold uppercase tracking-wider">
                                  Active
                                </span>
                              )}
                            </div>
                            <span className="text-[12px] font-light text-[#D7E2EA]/65 block mt-0.5">
                              {course.category} • {lessonsCount} levels
                              {isEnrolled && !isCurrent ? " • Enrolled" : ""}
                            </span>
                          </div>

                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => {
                                persistCourseId(course.id);
                                setCurrentCourseId(course.id);
                                onSelectCourse?.(course.id);
                                showToast(`Switched to ${course.name}`);
                                setActiveModal(null);
                              }}
                              className="prof-code shrink-0 text-[0.72rem] uppercase tracking-[0.08em]"
                            >
                              Switch
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* ----------------- SCHOOLS MODAL ----------------- */}
              {activeModal === "schools" && (
                <div>
                  <p className="sub mb-1">Classroom Sync</p>
                  <h3 className="hh text-[1.5rem] mb-2 pr-10">AIfluence for Schools</h3>
                  <p className="text-[13px] font-light text-[#D7E2EA]/75 mb-4 leading-relaxed">
                    Connect your account to a classroom to sync assignments, homework
                    leaderboards, and teacher feedback.
                  </p>

                  <div className="space-y-3.5">
                    <div>
                      <label className="text-[0.72rem] font-semibold text-[#D7E2EA]/75 block mb-1.5 uppercase tracking-[0.12em]">
                        6-Character Classroom Code
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={classroomCode}
                        onChange={(e) => setClassroomCode(e.target.value.toUpperCase())}
                        placeholder="e.g. AI7X99"
                        className="w-full px-4 py-3 rounded-full bg-[#0C0C0C] border-2 border-[rgba(215,226,234,0.38)] text-white font-mono text-center font-bold text-lg tracking-[0.22em] focus:outline-none focus:border-[#4FA3FF]"
                      />
                    </div>

                    {isClassroomJoined && (
                      <div className="px-4 py-3 rounded-[20px] bg-[#06142e] border-2 border-[#0057E7] text-[#4FA3FF] text-xs font-semibold flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Classroom {classroomCode} connected</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            localStorage.removeItem("aifluence_classroom_code");
                            setClassroomCode("");
                            setIsClassroomJoined(false);
                            showToast("Left classroom");
                          }}
                          className="text-[#D7E2EA]/75 hover:text-white underline cursor-pointer"
                        >
                          Leave
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleJoinClassroom}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Join Classroom
                  </button>
                </div>
              )}

              {/* ----------------- SOCIAL ACCOUNTS MODAL ----------------- */}
              {activeModal === "social" && (
                <div>
                  <p className="sub mb-1">Connected Profiles</p>
                  <h3 className="hh text-[1.5rem] mb-4 pr-10">Social Accounts</h3>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-4 py-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] gap-3">
                      <div className="min-w-0">
                        <span className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#D7E2EA] block">
                          Google
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65 block truncate">
                          {user?.email || "Active device account"}
                        </span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#06142e] border border-[#0057E7] text-[#4FA3FF] text-[11px] font-bold uppercase tracking-wider shrink-0">
                        {user?.email ? "Linked" : "Device"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] gap-3">
                      <div className="min-w-0">
                        <span className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#D7E2EA] block">
                          GitHub
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65 block">
                          Sync repositories &amp; code exercises
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !githubLinked;
                          setGithubLinked(next);
                          localStorage.setItem("aifluence_social_github", String(next));
                          showToast(next ? "GitHub connected" : "GitHub disconnected");
                        }}
                        className="prof-code text-[11px] uppercase tracking-wider shrink-0"
                      >
                        {githubLinked ? "Linked" : "Connect"}
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] gap-3">
                      <div className="min-w-0">
                        <span className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#D7E2EA] block">
                          Discord
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65 block">
                          Community role &amp; study groups
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !discordLinked;
                          setDiscordLinked(next);
                          localStorage.setItem("aifluence_social_discord", String(next));
                          showToast(next ? "Discord connected" : "Discord disconnected");
                        }}
                        className="prof-code text-[11px] uppercase tracking-wider shrink-0"
                      >
                        {discordLinked ? "Linked" : "Connect"}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* ----------------- PRIVACY SETTINGS MODAL ----------------- */}
              {activeModal === "privacy" && (
                <div>
                  <p className="sub mb-1">Visibility &amp; Data</p>
                  <h3 className="hh text-[1.5rem] mb-4 pr-10">Privacy Settings</h3>

                  <div className="space-y-3">
                    <SettingsToggleRow
                      title="Public Profile"
                      description="Allow learners to view your streak & robot"
                      checked={publicProfile}
                      onChange={(next) => {
                        setPublicProfile(next);
                        localStorage.setItem("aifluence_pref_public_profile", String(next));
                      }}
                    />

                    <SettingsToggleRow
                      title="Searchable by Email"
                      description="Friends can discover you as a study partner"
                      checked={searchableByEmail}
                      onChange={(next) => {
                        setSearchableByEmail(next);
                        localStorage.setItem("aifluence_pref_searchable_email", String(next));
                      }}
                    />

                    <SettingsToggleRow
                      title="Share Milestones"
                      description="Celebrate major streak & unit clears"
                      checked={shareMilestones}
                      onChange={(next) => {
                        setShareMilestones(next);
                        localStorage.setItem("aifluence_pref_share_milestones", String(next));
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      showToast("Privacy settings saved");
                      setActiveModal(null);
                    }}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Save Settings
                  </button>
                </div>
              )}

              {/* ----------------- SUBSCRIPTION MODAL ----------------- */}
              {activeModal === "subscription" && (
                <div>
                  <div className="text-center mb-5 pt-1">
                    <small className="block text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-[#4FA3FF] mb-1">
                      Super AIfluence
                    </small>
                    <h3 className="hh text-[1.75rem]">Upgrade Learning</h3>
                    <p className="text-[13px] font-light text-[#D7E2EA]/75 mt-1">
                      Accelerate your coding fluency with premium perks
                    </p>
                  </div>

                  <div className="space-y-2.5 mb-5">
                    <div className="p-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] flex items-start gap-3">
                      <Zap className="w-5 h-5 text-[#FFE27A] shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[14px] font-semibold uppercase tracking-[0.03em] text-white block">
                          Unlimited Energy
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65">
                          Never pause when testing tough solutions
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-[#4FA3FF] shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[14px] font-semibold uppercase tracking-[0.03em] text-white block">
                          AI Tutor Explanations
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65">
                          Step-by-step code guidance &amp; pattern breakdowns
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-[22px] bg-[#111418] border-2 border-[rgba(215,226,234,0.16)] flex items-start gap-3">
                      <Flame className="w-5 h-5 text-[#FF7A7A] shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[14px] font-semibold uppercase tracking-[0.03em] text-white block">
                          Monthly Streak Repair
                        </span>
                        <span className="text-[12px] font-light text-[#D7E2EA]/65">
                          Automatically restore a missed day once per month
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      showToast("2-Week Free Trial activated");
                      setActiveModal(null);
                    }}
                    className="price !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Start 2 Weeks Free
                  </button>
                  <p className="text-[11px] font-light text-center text-[#D7E2EA]/55 mt-2.5">
                    Then $6.99/mo. Cancel anytime.
                  </p>
                </div>
              )}

              {/* ----------------- HELP CENTER MODAL ----------------- */}
              {activeModal === "help" && (
                <div>
                  <p className="sub mb-1">FAQ &amp; Guides</p>
                  <h3 className="hh text-[1.5rem] mb-4 pr-10">Help Center</h3>

                  <div className="space-y-2.5 max-h-68 overflow-y-auto pr-1">
                    <div className="p-3.5 rounded-[20px] bg-[#111418] border border-[rgba(215,226,234,0.16)]">
                      <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4FA3FF] block mb-1">
                        How do streaks work?
                      </span>
                      <p className="text-[13px] font-light text-[#D7E2EA]/80 leading-relaxed">
                        Complete at least one lesson or practice challenge each day before midnight
                        to keep your learning streak alive.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-[20px] bg-[#111418] border border-[rgba(215,226,234,0.16)]">
                      <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4FA3FF] block mb-1">
                        How do I customize my robot?
                      </span>
                      <p className="text-[13px] font-light text-[#D7E2EA]/80 leading-relaxed">
                        Open your Profile tab and choose Customize Bot to adjust chassis, visor,
                        paint, and glow aura.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-[20px] bg-[#111418] border border-[rgba(215,226,234,0.16)]">
                      <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#4FA3FF] block mb-1">
                        What are Gems &amp; Shields for?
                      </span>
                      <p className="text-[13px] font-light text-[#D7E2EA]/80 leading-relaxed">
                        Spend Gems in the Store for Streak Shields, Time Boosts, chests, and Scholar
                        ID Cards.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="price use mt-4 !py-3 !w-full cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}

              {/* ----------------- FEEDBACK MODAL ----------------- */}
              {activeModal === "feedback" && (
                <div>
                  <p className="sub mb-1">Share Your Thoughts</p>
                  <h3 className="hh text-[1.5rem] mb-2 pr-10">Send Feedback</h3>
                  <p className="text-[13px] font-light text-[#D7E2EA]/70 mb-4">
                    Help improve your learning journey. Tell us what works well or what we should
                    refine.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#D7E2EA]/75 block mb-2">
                        Rate Experience
                      </span>
                      <div className="flex items-center justify-center gap-2.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="p-2 rounded-full hover:bg-white/[0.06] transition-transform hover:scale-110 cursor-pointer"
                          >
                            <Star
                              className={`w-7 h-7 ${
                                star <= feedbackRating
                                  ? "text-[#FFE27A] fill-[#FFE27A]"
                                  : "text-[#D7E2EA]/25"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[0.72rem] font-semibold text-[#D7E2EA]/75 block mb-1.5 uppercase tracking-[0.12em]">
                        Your Feedback
                      </label>
                      <textarea
                        rows={3}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Tell us what you think..."
                        className="w-full px-4 py-3 rounded-[22px] bg-[#0C0C0C] border-2 border-[rgba(215,226,234,0.32)] text-white text-sm focus:outline-none focus:border-[#4FA3FF] resize-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmitFeedback}
                    className="price mt-5 !py-3.5 !text-[0.85rem] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    Submit Feedback
                  </button>
                </div>
              )}

              {/* ----------------- SIGN OUT CONFIRMATION MODAL ----------------- */}
              {activeModal === "signout" && (
                <div>
                  <p className="sub mb-1">Session</p>
                  <h3 className="hh text-[1.5rem] mb-2 pr-10">Sign Out?</h3>
                  <p className="text-[13px] font-light text-[#D7E2EA]/75 mb-5 leading-relaxed">
                    Your avatar design, unlocked badges, and streak progress remain saved on your
                    profile.
                  </p>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleSignOutConfirm}
                      className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#8E0E24] to-[#E11D48] border-2 border-[#FF8A96]/70 text-white font-bold text-[0.85rem] uppercase tracking-[0.1em] transition-all hover:brightness-110 cursor-pointer"
                    >
                      Sign Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="price use !py-3 !w-full cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* ----------------- LEGAL INFO MODALS ----------------- */}
              {(activeModal === "terms" ||
                activeModal === "privacy_policy" ||
                activeModal === "acknowledgements") && (
                <div>
                  <p className="sub mb-1">Legal</p>
                  <h3 className="hh text-[1.45rem] mb-3 pr-10">
                    {activeModal === "terms"
                      ? "Terms of Service"
                      : activeModal === "privacy_policy"
                      ? "Privacy Policy"
                      : "Acknowledgements"}
                  </h3>
                  <div className="p-4 rounded-[22px] bg-[#111418] border border-[rgba(215,226,234,0.16)] text-[13px] font-light text-[#D7E2EA]/80 space-y-2.5 max-h-60 overflow-y-auto leading-relaxed">
                    {activeModal === "terms" && (
                      <>
                        <p>
                          Welcome to AIfluence! By using the platform, you agree to use all lessons
                          and challenges for constructive coding and AI skill development.
                        </p>
                        <p>
                          Course modules, robot studio customizations, and streak rewards are
                          provided for personal and classroom learning.
                        </p>
                      </>
                    )}
                    {activeModal === "privacy_policy" && (
                      <>
                        <p>
                          Your privacy matters. AIfluence stores learning progress, streak history,
                          and avatar customization securely on your profile and device storage.
                        </p>
                        <p>
                          We never sell personal information or share student data with third-party
                          advertisers.
                        </p>
                      </>
                    )}
                    {activeModal === "acknowledgements" && (
                      <>
                        <p>
                          Special thanks to the open-source ecosystem including React, Tailwind CSS,
                          Lucide Icons, Motion, and modern web platform standards.
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="price use mt-4 !py-3 !w-full cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
};
