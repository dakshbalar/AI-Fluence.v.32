import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  ArrowRight,
  Zap,
  Code,
  Music,
  MessageSquare,
  Eye,
  Target,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  X as XIcon,
} from "lucide-react";
import { GenAILesson, SlideStep } from "../../data/genaiPromptEngineeringData";
import { recordFlashcardReview } from "../../services/learningTrackerService";
import { AIfluenceAvatar } from "../avatar/AIfluenceAvatar";
import { AIDEN_CONFIG, VEX_CONFIG } from "../../data/characters";
import { CornerStarsAndSmokeBackground } from "../onboarding-animations/shared/CornerStarsAndSmokeBackground";
import { useGamification } from "../../utils/gamificationStore";
import {
  getStandardLevelData,
  getThemeForScene,
  PeIconName,
  PeTheme,
} from "../../data/promptEngineeringInteractiveLevels";
import { CharacterMood } from "../../types/avatar";

// =========================================================================
// LEGACY TYPEWRITER & ICON HELPERS (for non-PE levels like Fine-Tuning & RAG)
// =========================================================================
interface TypewriterTextProps {
  text: string;
  delayMs?: number;
  charSpeedMs?: number;
  className?: string;
  onComplete?: () => void;
  triggerKey?: string | number;
}

const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  delayMs = 120,
  charSpeedMs = 14,
  className = "",
  onComplete,
  triggerKey,
}) => {
  const [displayedLength, setDisplayedLength] = useState(0);
  const [isTypingStarted, setIsTypingStarted] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setDisplayedLength(0);
    setIsTypingStarted(false);

    const startTimer = setTimeout(() => {
      setIsTypingStarted(true);
    }, delayMs);

    return () => clearTimeout(startTimer);
  }, [text, triggerKey, delayMs]);

  useEffect(() => {
    if (!isTypingStarted) return;
    if (displayedLength >= text.length) {
      if (onCompleteRef.current) onCompleteRef.current();
      return;
    }

    const timer = setTimeout(() => {
      setDisplayedLength((prev) => Math.min(text.length, prev + 1));
    }, charSpeedMs);

    return () => clearTimeout(timer);
  }, [isTypingStarted, displayedLength, text, charSpeedMs]);

  return (
    <span className={className}>
      {text.slice(0, displayedLength)}
      {isTypingStarted && displayedLength < text.length && (
        <span className="inline-block w-[2px] h-[1em] bg-current align-middle ml-0.5 animate-pulse" />
      )}
    </span>
  );
};

function renderTagIcon(iconName?: string) {
  switch (iconName) {
    case "bolt":
      return <Zap className="w-4 h-4 text-cyan-400" />;
    case "chat":
    case "message":
      return <MessageSquare className="w-4 h-4 text-cyan-400" />;
    case "eye":
      return <Eye className="w-4 h-4 text-cyan-400" />;
    case "target":
      return <Target className="w-4 h-4 text-cyan-400" />;
    case "book":
      return <BookOpen className="w-4 h-4 text-cyan-400" />;
    case "code":
      return <Code className="w-4 h-4 text-cyan-400" />;
    case "music":
      return <Music className="w-4 h-4 text-cyan-400" />;
    case "ok":
      return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    default:
      return <Zap className="w-4 h-4 text-cyan-400" />;
  }
}

// =========================================================================
// PROMPT ENGINEERING NATIVE INTERACTIVE PLAYER HELPERS
// =========================================================================
const THEME_RGB: Record<PeTheme, string> = {
  blue: "25,184,255",
  pink: "255,61,154",
  red: "255,59,78",
};

const ICON_PATHS: Record<PeIconName, string> = {
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  book: "M4 4h10a4 4 0 014 4v12H8a4 4 0 01-4-4zM8 8h6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9v6",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  music:
    "M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z",
  chat: "M4 4h16v12H8l-4 4z",
  target: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8z",
  loop: "M20 12a8 8 0 10-3 6M20 5v7h-7",
  x: "M6 6l12 12M18 6L6 18",
  ok: "M5 12l5 5 9-10",
};

const PeIcon: React.FC<{ name: PeIconName; size?: number }> = ({
  name,
  size = 18,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

const StarSvg: React.FC<{ delaySec: number }> = ({ delaySec }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    style={{ animationDelay: `${delaySec}s` }}
    aria-hidden="true"
  >
    <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" />
  </svg>
);

function renderBracketHighlights(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\[.+?\])/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith("[") && part.endsWith("]") && part.length > 2) {
            return <mark key={partIdx}>{part.slice(1, -1)}</mark>;
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

// Stage Types
interface PeAidenState {
  mood: CharacterMood;
  size: "lg" | "sm";
}

interface PeTagItem {
  id: string;
  text: string;
  icon?: PeIconName;
}

interface PeBubbleItem {
  id: string;
  text: string;
  variant?: string;
  label?: string;
  labelColor?: string;
}

interface PeBuilderChipState {
  id: number;
  label: string;
  appendText: string;
  isGood: boolean;
  shaking?: boolean;
  removed?: boolean;
}

interface PeBuilderState {
  titleLabel: string;
  promptSegments: string[];
  percent: number;
  chips: PeBuilderChipState[];
}

interface PeQuizOptionState {
  text: string;
  status?: "ok" | "no";
  shaking?: boolean;
}

interface PeQuizState {
  question: string;
  quoteBubble?: string;
  options: PeQuizOptionState[];
}

interface PeCaptionState {
  id: number;
  words: string[];
  instant: boolean;
}

interface PeStageState {
  topTag: { text: string; icon?: PeIconName } | null;
  aiden: PeAidenState | null;
  showQuestionMark: boolean;
  machine: { visible: boolean; subText: string; flyText?: string } | null;
  bubbles: PeBubbleItem[];
  rowTags: PeTagItem[];
  extraTags: PeTagItem[];
  builder: PeBuilderState | null;
  quiz: PeQuizState | null;
  showStars: boolean;
}

const INITIAL_STAGE: PeStageState = {
  topTag: null,
  aiden: null,
  showQuestionMark: false,
  machine: null,
  bubbles: [],
  rowTags: [],
  extraTags: [],
  builder: null,
  quiz: null,
  showStars: false,
};

const CONFETTI_COLORS = ["#19b8ff", "#ff3d9a", "#ffc02e", "#19e39a", "#ff6b6b"];

// Optimized low-lag background particle canvas (fixed 46 particles, ref-driven color)
const PeParticleCanvas: React.FC<{ theme: PeTheme }> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgbRef = useRef<string>(THEME_RGB[theme]);

  useEffect(() => {
    rgbRef.current = THEME_RGB[theme];
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cw = (canvas.width = window.innerWidth);
    let ch = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      cw = canvas.width = window.innerWidth;
      ch = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const particles = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.8 + 0.5,
      s: Math.random() * 0.0007 + 0.00025,
      a: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTime = 0;

    const renderFrame = (now: number) => {
      if (!prefersReduced && now - lastTime < 28) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastTime = now;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, cw, ch);

      const rgb = rgbRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.y -= p.s;
          p.a += 0.035;
          if (p.y < -0.02) {
            p.y = 1.02;
            p.x = Math.random();
          }
        }
        const alpha = 0.25 + 0.35 * Math.sin(p.a);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(2)})`;
        ctx.arc(p.x * cw, p.y * ch, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};

// =========================================================================
// MAIN MODAL COMPONENT
// =========================================================================
interface GenAITheorySlideReaderModalProps {
  lesson: GenAILesson;
  onClose: () => void;
  onStartQuestions?: () => void;
  onComplete?: (xp: number) => void;
}

export const GenAITheorySlideReaderModal: React.FC<
  GenAITheorySlideReaderModalProps
> = ({ lesson, onClose, onStartQuestions, onComplete }) => {
  const { completeLevelState } = useGamification();

  // Identify Prompt Engineering interactive levels (1..40, lesson.id 701..740)
  const peLevelNum =
    lesson.id >= 701 && lesson.id <= 740
      ? lesson.id - 700
      : lesson.moduleNumber === 1 || lesson.id <= 40
      ? lesson.levelNumber
      : 0;
  const isPromptEngInteractive = peLevelNum >= 1 && peLevelNum <= 40;

  // =========================================================================
  // INTERACTIVE ENGINE STATE (Prompt Engineering Levels 1–40)
  // =========================================================================
  const totalScenes = peLevelNum === 1 ? 16 : 20;
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [stage, setStage] = useState<PeStageState>(INITIAL_STAGE);
  const [caption, setCaption] = useState<PeCaptionState>({
    id: 0,
    words: [],
    instant: false,
  });
  const [confettiSeed, setConfettiSeed] = useState(0);
  const [isLevelDone, setIsLevelDone] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);

  const runIdRef = useRef(0);
  const fastRef = useRef(false);
  const pendingRef = useRef<Array<() => void>>([]);
  const builderResolveRef = useRef<(() => void) | null>(null);
  const quizResolveRef = useRef<(() => void) | null>(null);
  const quizMetaRef = useRef<{
    correctIndex: number;
    okMessage: string;
    badMessage: string;
  } | null>(null);
  const builderGoodCountRef = useRef(0);
  const builderBadMsgRef = useRef(
    "That won’t change the *answer*. Pick *purposeful* details!"
  );
  const audioCtxRef = useRef<AudioContext | null>(null);
  const hasAwardedRef = useRef(false);
  const completeLevelStateRef = useRef(completeLevelState);
  completeLevelStateRef.current = completeLevelState;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const lessonRef = useRef(lesson);
  lessonRef.current = lesson;

  useEffect(() => {
    hasAwardedRef.current = false;
  }, [lesson.id]);

  const playDing = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      const a = audioCtxRef.current;
      if (a.state === "suspended") {
        a.resume().catch(() => {});
      }
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.value = 660;
      o.type = "triangle";
      g.gain.setValueAtTime(0.12, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.4);
      o.connect(g);
      g.connect(a.destination);
      o.start();
      o.stop(a.currentTime + 0.4);
    } catch {
      // Ignore audio errors on restricted devices
    }
  }, []);

  const awardPromptEngineeringCompletion = useCallback(() => {
    if (hasAwardedRef.current) return;
    hasAwardedRef.current = true;

    try {
      const activeLesson = lessonRef.current;
      const globalIdx = peLevelNum;
      const sectionNum = Math.ceil(globalIdx / 5);
      const starNum = ((globalIdx - 1) % 5) + 1;
      const peLevelId = `PE-M${sectionNum}-L${starNum}`;
      const nextGlobalIdx = globalIdx < 40 ? globalIdx + 1 : null;
      const nextPeLevelId = nextGlobalIdx
        ? `PE-M${Math.ceil(nextGlobalIdx / 5)}-L${((nextGlobalIdx - 1) % 5) + 1}`
        : undefined;

      recordFlashcardReview(1, "generative_ai").catch(() => {});

      const doComplete = completeLevelStateRef.current;
      doComplete(peLevelId, [true, true, true], 60, nextPeLevelId, {
        courseId: "generative_ai",
        courseName: "Generative AI",
        sectionNumber: sectionNum,
        sectionTitle: activeLesson.moduleName || `Section ${sectionNum}`,
        levelNumber: starNum,
        levelTitle: activeLesson.title,
        trophiesGained: 25,
        diamondsGained: 5,
      });

      doComplete(String(globalIdx), [true, true, true], 0);
      doComplete(String(activeLesson.id), [true, true, true], 0);
      doComplete(`generative_ai_s${sectionNum}_l${starNum}`, [true, true, true], 0);

      onCompleteRef.current?.(60);
    } catch (err) {
      console.error("Failed to record PE theory level completion:", err);
    }
  }, [peLevelNum]);

  const awardCompletionRef = useRef(awardPromptEngineeringCompletion);
  awardCompletionRef.current = awardPromptEngineeringCompletion;
  const playDingRef = useRef(playDing);
  playDingRef.current = playDing;

  useEffect(() => {
    if (!isPromptEngInteractive) return;

    const myRun = ++runIdRef.current;
    fastRef.current = false;
    pendingRef.current = [];
    builderResolveRef.current = null;
    quizResolveRef.current = null;
    setIsLevelDone(false);
    setConfettiSeed(0);

    const wait = (ms: number): Promise<boolean> =>
      new Promise((resolve) => {
        if (runIdRef.current !== myRun) {
          resolve(false);
          return;
        }
        let timerId: ReturnType<typeof setTimeout>;
        const finish = () => {
          clearTimeout(timerId);
          pendingRef.current = pendingRef.current.filter((fn) => fn !== finish);
          resolve(runIdRef.current === myRun);
        };
        pendingRef.current.push(finish);
        timerId = setTimeout(finish, fastRef.current ? 0 : ms);
      });

    const showCapInstant = (text: string) => {
      setCaption((prev) => ({
        id: prev.id + 1,
        words: text.split(" "),
        instant: true,
      }));
    };

    const say = async (text: string, holdMs = 1000): Promise<boolean> => {
      if (runIdRef.current !== myRun) return false;
      fastRef.current = false;
      const words = text.split(" ");
      setCaption((prev) => ({
        id: prev.id + 1,
        words,
        instant: false,
      }));
      const ok1 = await wait(words.length * 130 + 300);
      if (!ok1) return false;
      if (fastRef.current) {
        showCapInstant(text);
        fastRef.current = false;
      }
      return wait(holdMs);
    };

    const runQuizScene = async (q: {
      question: string;
      quoteBubble?: string;
      options: string[];
      correctIndex: number;
      intro: string;
      okMessage: string;
      badMessage: string;
    }): Promise<boolean> => {
      quizMetaRef.current = {
        correctIndex: q.correctIndex,
        okMessage: q.okMessage,
        badMessage: q.badMessage,
      };
      setStage((s) => ({
        ...s,
        topTag: { text: "Quick check", icon: "eye" },
        quiz: {
          question: q.question,
          quoteBubble: q.quoteBubble,
          options: q.options.map((text) => ({ text })),
        },
      }));
      const okIntro = await say(q.intro, 300);
      if (!okIntro) return false;

      await new Promise<void>((resolve) => {
        if (runIdRef.current !== myRun) {
          resolve();
          return;
        }
        quizResolveRef.current = resolve;
      });
      if (runIdRef.current !== myRun) return false;
      return say(q.okMessage);
    };

    const runBuilderScene = async (opts: {
      intro: string;
      basePrompt: string;
      meterLabel: string;
      chips: Array<{ label: string; appendText: string; isGood: boolean }>;
      badChipMsg: string;
      doneMsg: string;
    }): Promise<boolean> => {
      builderGoodCountRef.current = 0;
      builderBadMsgRef.current = opts.badChipMsg;
      setStage((s) => ({
        ...s,
        topTag: { text: "Your turn!", icon: "bolt" },
        builder: {
          titleLabel: opts.meterLabel,
          promptSegments: [opts.basePrompt],
          percent: 10,
          chips: opts.chips.map((c, idx) => ({
            id: idx,
            label: c.label,
            appendText: c.appendText,
            isGood: c.isGood,
          })),
        },
      }));

      const okIntro = await say(opts.intro);
      if (!okIntro) return false;

      await new Promise<void>((resolve) => {
        if (runIdRef.current !== myRun) {
          resolve();
          return;
        }
        builderResolveRef.current = resolve;
      });
      if (runIdRef.current !== myRun) return false;
      return say(opts.doneMsg);
    };

    const runLevel1Scene = async (idx: number): Promise<boolean> => {
      switch (idx) {
        case 0: {
          setStage({ ...INITIAL_STAGE, aiden: { mood: "happy", size: "lg" } });
          if (
            !(await say(
              "Hi again, I’m *Aiden*! Today we meet *generative AI*, the AI that creates brand new things."
            ))
          )
            return false;
          setStage((s) => ({
            ...s,
            aiden: { mood: "thinking", size: "lg" },
            showQuestionMark: true,
          }));
          if (
            !(await say(
              "Quick game: if I say “draw something”, can you *read my mind*?"
            ))
          )
            return false;
          return say(
            "Nope! You’d have to *guess*. And so does AI. That is today’s big secret."
          );
        }
        case 1: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Idea #1 · It creates", icon: "bolt" },
          });
          if (
            !(await say(
              "Generative AI *creates* new content from instructions."
            ))
          )
            return false;
          const items: Array<[string, PeIconName]> = [
            ["Text", "book"],
            ["Images", "eye"],
            ["Code", "code"],
            ["Audio", "music"],
          ];
          for (const [text, icon] of items) {
            setStage((s) => ({
              ...s,
              rowTags: [...s.rowTags, { id: text, text, icon }],
            }));
            if (!(await wait(500))) return false;
          }
          if (
            !(await say(
              "Text, images, code, even audio. All made *fresh* for you!"
            ))
          )
            return false;
          setStage((s) => ({
            ...s,
            bubbles: [
              ...s.bubbles,
              { id: "p1", text: "Write a two-line poem about rain.", variant: "me" },
            ],
          }));
          return say("The instruction you give is called a *prompt*.");
        }
        case 2: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Idea #2 · It interprets", icon: "chat" },
            machine: {
              visible: true,
              subText: "reads…",
              flyText: "Tell me about volcanoes.",
            },
          });
          if (
            !(await say(
              "The AI can’t see inside your head. It only reads your *words*."
            ))
          )
            return false;
          if (!(await wait(900))) return false;
          if (
            !(await say(
              "Then it *interprets* them and builds an answer that fits *its own guess*."
            ))
          )
            return false;
          setStage((s) => ({
            ...s,
            extraTags: [
              { id: "guess", text: "Your words + AI’s guesses", icon: "eye" },
            ],
          }));
          return true;
        }
        case 3: {
          setStage({
            ...INITIAL_STAGE,
            bubbles: [
              { id: "v", text: "Tell me about volcanoes.", variant: "me" },
            ],
          });
          if (
            !(await say("Same prompt, three different AI answers. Watch!"))
          )
            return false;
          const bads: Array<[string, string]> = [
            ["Too advanced", "“Subduction-zone magmatism drives…”"],
            ["Too short", "“Mountains that explode.”"],
            ["Off target", "“Volcano movies since 1997…”"],
          ];
          for (const [label, text] of bads) {
            setStage((s) => ({
              ...s,
              bubbles: [
                ...s.bubbles,
                {
                  id: label,
                  label,
                  labelColor: "var(--bad)",
                  text,
                  variant: "s",
                },
              ],
            }));
            if (!(await wait(900))) return false;
          }
          return say(
            "Same words, three results. The AI *guessed* what you needed!"
          );
        }
        case 4: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Idea #3 · Hidden decisions", icon: "eye" },
            bubbles: [{ id: "ev", text: "Explain volcanoes.", variant: "me" }],
          });
          if (
            !(await say(
              "Behind every request hide *decisions* the AI must make for you."
            ))
          )
            return false;
          for (const q of [
            "Who is it for?",
            "How long?",
            "Which examples?",
            "What format?",
          ]) {
            setStage((s) => ({
              ...s,
              rowTags: [...s.rowTags, { id: q, text: q, icon: "eye" }],
            }));
            if (!(await wait(600))) return false;
          }
          if (
            !(await say(
              "If *you* don’t decide, the AI does. Sometimes it guesses wrong!"
            ))
          )
            return false;
          return say("So: make the *important* decisions visible.");
        }
        case 5: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Idea #4 · The prompt ladder", icon: "bolt" },
          });
          const rungs: Array<[string, string, string, string]> = [
            [
              "Weak",
              "Tell me about volcanoes.",
              "var(--bad)",
              "Weak prompts leave *too much* to guess.",
            ],
            [
              "Better",
              "Explain volcanoes for a [Class 8 student] in [simple language].",
              "#ffc02e",
              "Better: now it knows the *audience*.",
            ],
            [
              "Strong",
              "Explain how volcanoes form for a [Class 8 student]. Use [one analogy], [five key points] and [one example from India].",
              "var(--ok)",
              "Strong: audience, limits and shape are clear!",
            ],
          ];
          for (const [label, promptText, color, narration] of rungs) {
            setStage((s) => ({
              ...s,
              bubbles: [
                ...s.bubbles,
                {
                  id: label,
                  label,
                  labelColor: color,
                  text: promptText,
                  variant: "me",
                },
              ],
            }));
            if (!(await say(narration))) return false;
          }
          return say(
            "Longer isn’t the goal. Every detail should *change* the answer."
          );
        }
        case 6: {
          setStage(INITIAL_STAGE);
          return runBuilderScene({
            intro:
              "Make my prompt *stronger*! Tap only details that really *matter*.",
            basePrompt: "Explain how volcanoes form.",
            meterLabel: "Clarity",
            chips: [
              {
                label: "For a Class 8 student",
                appendText: "Write it for a [Class 8 student].",
                isGood: true,
              },
              {
                label: "Use five key points",
                appendText: "Use [five key points].",
                isGood: true,
              },
              {
                label: "Make the font blue",
                appendText: "",
                isGood: false,
              },
              {
                label: "Add an Indian example",
                appendText: "Add [one short example from India].",
                isGood: true,
              },
            ],
            badChipMsg:
              "A blue font won’t change the *answer*. Pick *purposeful* details!",
            doneMsg:
              "Now the AI knows the *audience*, the *limits* and the *shape*. Clear prompt!",
          });
        }
        case 7: {
          setStage(INITIAL_STAGE);
          return runQuizScene({
            question: "Which prompt makes the important decisions visible?",
            options: [
              "Tell me about volcanoes.",
              "Explain how volcanoes form for a Class 8 student in 5 key points.",
              "Write a really, really, really long answer about volcanoes.",
            ],
            correctIndex: 1,
            intro: "Pick the *best* prompt!",
            okMessage: "Yes! It adds *purposeful* detail, not just length.",
            badMessage:
              "Not quite. Does that one change the answer in a *useful* way?",
          });
        }
        case 8: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "The 5 building blocks", icon: "book" },
          });
          if (
            !(await say(
              "A prompt can hold five parts. Let’s meet them with one example!"
            ))
          )
            return false;
          const blocks: Array<[string, PeIconName, string]> = [
            ["Context", "book", "“I’m studying for a test.” The *background*."],
            [
              "Task",
              "bolt",
              "“Explain how volcanoes form.” The *action*.",
            ],
            ["Audience", "eye", "“For a Class 8 student.” *Who* it’s for."],
            ["Constraints", "x", "“Under 100 words.” The *limits*."],
            ["Output", "ok", "“Five bullet points.” The *shape*."],
          ];
          for (const [text, icon, narration] of blocks) {
            setStage((s) => ({
              ...s,
              rowTags: [...s.rowTags, { id: text, text, icon }],
            }));
            if (!(await say(narration, 700))) return false;
          }
          return say("You won’t always need all five. Use what *matters*!");
        }
        case 9: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Myth buster", icon: "x" },
          });
          if (
            !(await say("Myth: there are *magic words* that make AI perfect."))
          )
            return false;
          setStage((s) => ({
            ...s,
            bubbles: [
              {
                id: "myth",
                text: "Act as a genius expert. Be short. Write five pages. Be funny but very serious.",
                variant: "me bd",
              },
            ],
          }));
          if (
            !(await say(
              "A role can help. But *clashing* rules just confuse the AI."
            ))
          )
            return false;
          return say(
            "Aim for *purposeful detail*: only what changes the result."
          );
        }
        case 10: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Mental model", icon: "target" },
            aiden: { mood: "thinking", size: "sm" },
          });
          if (
            !(await say(
              "Think of a prompt as a tiny *plan* for a helpful teammate."
            ))
          )
            return false;
          const items: Array<[string, PeIconName]> = [
            ["Destination", "target"],
            ["Background", "book"],
            ["Boundaries", "x"],
          ];
          for (const [text, icon] of items) {
            setStage((s) => ({
              ...s,
              rowTags: [...s.rowTags, { id: text, text, icon }],
            }));
            if (!(await wait(700))) return false;
          }
          if (
            !(await say(
              "You set the *destination*, the *background* and the *boundaries*."
            ))
          )
            return false;
          setStage((s) => ({ ...s, aiden: { mood: "happy", size: "sm" } }));
          return say(
            "The AI fills in the rest. You decide what is *never* left to chance."
          );
        }
        case 11: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Fix-it checklist", icon: "loop" },
          });
          if (
            !(await say(
              "Answer not great? *Diagnose* first, then fix just that part."
            ))
          )
            return false;
          for (const fix of [
            "Wrong task → fix the task",
            "Not about you → add context",
            "Too hard → set the audience",
            "Too long → add limits",
            "Hard to use → change format",
            "Almost right → follow up",
          ]) {
            setStage((s) => ({
              ...s,
              rowTags: [...s.rowTags, { id: fix, text: fix }],
            }));
            if (!(await wait(550))) return false;
          }
          return say(
            "Don’t restart. A *targeted* fix keeps what already works!"
          );
        }
        case 12: {
          setStage(INITIAL_STAGE);
          return runQuizScene({
            question: "The answer is too hard to read. What should you add?",
            options: [
              "The audience and level",
              "More emojis",
              "A longer title",
            ],
            correctIndex: 0,
            intro: "Diagnose the problem!",
            okMessage: "Yes! Naming the *audience* sets the difficulty.",
            badMessage: "Not quite. Who is the answer *for*?",
          });
        }
        case 13: {
          setStage({
            ...INITIAL_STAGE,
            topTag: { text: "Prompt + Check", icon: "eye" },
            aiden: { mood: "thinking", size: "sm" },
          });
          if (
            !(await say(
              "One more thing: AI can sound *super confident* and still be wrong."
            ))
          )
            return false;
          setStage((s) => ({
            ...s,
            bubbles: [
              {
                id: "wall",
                text: "“The Great Wall is easily visible from the Moon!”",
                variant: "bd",
              },
            ],
          }));
          if (!(await wait(800))) return false;
          setStage((s) => ({
            ...s,
            extraTags: [{ id: "check", text: "Myth! Needs checking", icon: "x" }],
          }));
          return say(
            "Polished doesn’t mean *correct*. Always check important facts, numbers and dates."
          );
        }
        case 14: {
          setStage(INITIAL_STAGE);
          return runQuizScene({
            question: "What should you double-check in an AI answer?",
            options: [
              "Facts, numbers and dates",
              "The font color",
              "Nothing, AI is always right",
            ],
            correctIndex: 0,
            intro: "Last question!",
            okMessage: "Yes! *Prompting and checking* go together.",
            badMessage: "Not quite. What could be *confidently wrong*?",
          });
        }
        case 15: {
          setStage({
            ...INITIAL_STAGE,
            aiden: { mood: "celebrating", size: "lg" },
            showStars: true,
          });
          setConfettiSeed((c) => c + 1);
          if (
            !(await say("*Level complete!* Here’s what you learned today:"))
          )
            return false;
          setStage((s) => ({
            ...s,
            rowTags: [
              { id: "c1", text: "AI creates", icon: "bolt" },
              { id: "c2", text: "AI guesses", icon: "eye" },
              { id: "c3", text: "Purposeful detail", icon: "target" },
              { id: "c4", text: "Prompt + check", icon: "ok" },
            ],
          }));
          if (!(await wait(1800))) return false;
          setStage((s) => ({
            ...s,
            extraTags: [{ id: "xp", text: "+60 XP", icon: "bolt" }],
          }));
          return say("Next up: *Level 2, Instructions vs Context*!");
        }
        default:
          return true;
      }
    };

    const runStandardLevelScene = async (
      lvlNum: number,
      idx: number
    ): Promise<boolean> => {
      const d = getStandardLevelData(lvlNum);
      if (!d) return true;

      const goodChips = d.builder.chips.filter((c) => c.isGood);
      const trapChip =
        d.builder.chips.find((c) => !c.isGood) || d.builder.chips[3];
      const strongPrompt = `${d.builder.basePrompt} ${goodChips
        .map((c) => c.appendText)
        .join(" ")}`;
      const ideaTitles = d.ideas.map((x) => x.title);

      if (idx === 0) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: `Level ${d.n} · ${d.title}`, icon: "bolt" },
          aiden: { mood: "happy", size: "lg" },
        });
        if (!(await say(d.hook[0]))) return false;
        setStage((s) => ({
          ...s,
          aiden: { mood: "thinking", size: "lg" },
        }));
        return say(d.hook[1]);
      }

      // Ideas: idx 1..6 (3 pairs of intro + demo)
      if (idx >= 1 && idx <= 6) {
        const ideaIdx = Math.floor((idx - 1) / 2);
        const idea = d.ideas[ideaIdx];
        const isDemo = (idx - 1) % 2 === 1;

        if (!isDemo) {
          setStage({
            ...INITIAL_STAGE,
            aiden: { mood: "thinking", size: "sm" },
            topTag: {
              text: `Idea #${ideaIdx + 1} · ${idea.title}`,
              icon: idea.icon,
            },
            bubbles: [{ id: `i-${ideaIdx}`, text: idea.prompt, variant: "me" }],
          });
          return say(idea.explanation);
        } else {
          setStage({
            ...INITIAL_STAGE,
            topTag: {
              text: `Watch it work · ${idea.title}`,
              icon: idea.icon,
            },
            bubbles: [{ id: `m-${ideaIdx}`, text: idea.prompt, variant: "me" }],
            machine: { visible: true, subText: "thinking…" },
          });
          if (!(await wait(1300))) return false;
          setStage((s) => ({
            ...s,
            machine: null,
            bubbles: [
              ...s.bubbles,
              { id: `out-${ideaIdx}`, text: idea.aiOutput, variant: "s" },
            ],
          }));
          return say(idea.takeaway);
        }
      }

      if (idx === 7) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: "Recap so far", icon: "loop" },
        });
        if (
          !(await say(
            "Let’s pause. You have met three big ideas today:"
          ))
        )
          return false;
        for (let k = 0; k < 3; k++) {
          const item = d.ideas[k];
          setStage((s) => ({
            ...s,
            rowTags: [
              ...s.rowTags,
              { id: `r-${k}`, text: item.title, icon: item.icon },
            ],
          }));
          if (!(await wait(700))) return false;
        }
        return say(
          `*${ideaTitles[0]}*, *${ideaTitles[1]}* and *${ideaTitles[2]}*. Now let’s put them to work!`
        );
      }

      if (idx === 8) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: "Think like a prompt engineer", icon: "target" },
          aiden: { mood: "thinking", size: "sm" },
        });
        if (
          !(await say(
            "Before pressing send, pause for a few seconds and ask three questions."
          ))
        )
          return false;
        const qs: Array<[string, PeIconName]> = [
          ["What do I want?", "bolt"],
          ["Who is it for?", "eye"],
          ["What will I check?", "ok"],
        ];
        for (const [text, icon] of qs) {
          setStage((s) => ({
            ...s,
            rowTags: [...s.rowTags, { id: text, text, icon }],
          }));
          if (!(await say(`*${text}*`, 500))) return false;
        }
        return say("Those seconds turn typing into *deliberate* communication.");
      }

      if (idx === 9) {
        setStage({
          ...INITIAL_STAGE,
          aiden: { mood: "thinking", size: "sm" },
          bubbles: [
            { id: "weak-intro", text: d.builder.basePrompt, variant: "me bd" },
          ],
        });
        if (!(await say("Here’s a *weak* prompt. What is it missing?")))
          return false;
        return say("Let’s fix it using today’s skill!");
      }

      if (idx === 10) {
        setStage(INITIAL_STAGE);
        return runBuilderScene({
          intro: d.builder.intro,
          basePrompt: d.builder.basePrompt,
          meterLabel: "Prompt power",
          chips: d.builder.chips,
          badChipMsg:
            "That won’t change the *answer*. Pick *purposeful* details!",
          doneMsg: "Now the AI has a *clear target*. Great prompt!",
        });
      }

      if (idx === 11) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: "Before & after", icon: "loop" },
          bubbles: [
            {
              id: "before",
              label: "Weak",
              labelColor: "var(--bad)",
              text: d.builder.basePrompt,
              variant: "me bd s",
            },
          ],
        });
        if (!(await say("Before: the AI has to *guess* almost everything.")))
          return false;
        setStage((s) => ({
          ...s,
          bubbles: [
            ...s.bubbles,
            {
              id: "after",
              label: "Strong",
              labelColor: "var(--ok)",
              text: strongPrompt,
              variant: "me s",
            },
          ],
        }));
        return say("After: every added detail *changes* the answer.");
      }

      if (idx === 12) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: "Watch out!", icon: "x" },
          extraTags: [{ id: "trap", text: trapChip.label, icon: "x" }],
        });
        if (
          !(await say(
            `Tempting: “${trapChip.label}”. But it changes nothing useful.`
          ))
        )
          return false;
        return say(
          "Add only *purposeful detail*, details that change the result."
        );
      }

      // Idea classification quizzes: idx 13, 14, 15
      if (idx >= 13 && idx <= 15) {
        const k = idx - 13;
        const r = (2 * k) % 3;
        const rotatedOpts = [0, 1, 2].map((j) => ideaTitles[(j + r) % 3]);
        const idea = d.ideas[k];
        setStage(INITIAL_STAGE);
        return runQuizScene({
          question: "Which idea does this prompt show?",
          quoteBubble: idea.prompt,
          options: rotatedOpts,
          correctIndex: (k - r + 3) % 3,
          intro: "Look closely at the prompt!",
          okMessage: `Yes! That’s *${idea.title}*.`,
          badMessage: "Not quite. Re-read the idea names!",
        });
      }

      // Concept quizzes: idx 16, 17
      if (idx === 16 || idx === 17) {
        const q = d.quizzes[idx - 16];
        setStage(INITIAL_STAGE);
        return runQuizScene({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          intro: "Pick the *best* answer!",
          okMessage: "Yes! Great thinking.",
          badMessage: "Not quite. What changes the *result*?",
        });
      }

      if (idx === 18) {
        setStage({
          ...INITIAL_STAGE,
          topTag: { text: "Prompt + Check", icon: "eye" },
          aiden: { mood: "thinking", size: "sm" },
        });
        if (
          !(await say(
            "One last habit: AI can sound *confident* and still be wrong."
          ))
        )
          return false;
        setStage((s) => ({
          ...s,
          rowTags: [
            { id: "p", text: "Prompt", icon: "bolt" },
            { id: "c", text: "Check", icon: "ok" },
          ],
        }));
        return say(
          "Always *check* facts, numbers and steps before you rely on them."
        );
      }

      if (idx === 19) {
        setStage({
          ...INITIAL_STAGE,
          aiden: { mood: "celebrating", size: "lg" },
          showStars: true,
        });
        setConfettiSeed((c) => c + 1);
        if (
          !(await say("*Level complete!* Here’s what you learned today:"))
        )
          return false;
        setStage((s) => ({
          ...s,
          rowTags: d.recapTags.map((t, rIdx) => ({
            id: `recap-${rIdx}`,
            text: t,
            icon: "ok",
          })),
        }));
        if (!(await wait(1800))) return false;
        setStage((s) => ({
          ...s,
          extraTags: [{ id: "xp", text: "+60 XP", icon: "bolt" }],
        }));
        return say(
          d.n === 40
            ? "You finished *all 40 levels*! You’re a prompt engineer!"
            : `Ready for *Level ${d.n + 1}*!`
        );
      }

      return true;
    };

    const runFrom = async (startIdx: number) => {
      for (let i = startIdx; i < totalScenes; i++) {
        if (runIdRef.current !== myRun) return;
        setSceneIndex(i);
        setIsExiting(false);
        fastRef.current = false;

        const finished =
          peLevelNum === 1
            ? await runLevel1Scene(i)
            : await runStandardLevelScene(peLevelNum, i);
        if (!finished || runIdRef.current !== myRun) return;

        playDingRef.current();
        const afterPause = await wait(1400);
        if (!afterPause || runIdRef.current !== myRun) return;

        if (i === totalScenes - 1) {
          awardCompletionRef.current();
          setIsLevelDone(true);
          return;
        }

        setIsExiting(true);
        const exitWait = await wait(260);
        if (!exitWait || runIdRef.current !== myRun) return;
      }
    };

    runFrom(0);

    return () => {
      runIdRef.current++;
      pendingRef.current.slice().forEach((fn) => fn());
      pendingRef.current = [];
      if (builderResolveRef.current) {
        builderResolveRef.current();
        builderResolveRef.current = null;
      }
      if (quizResolveRef.current) {
        quizResolveRef.current();
        quizResolveRef.current = null;
      }
    };
  }, [
    isPromptEngInteractive,
    peLevelNum,
    totalScenes,
    replayNonce,
  ]);

  const handleStageTapSkip = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    fastRef.current = true;
    setCaption((prev) => ({ ...prev, instant: true }));
    pendingRef.current.slice().forEach((fn) => fn());
  };

  const handleBuilderChipClick = (chipId: number) => {
    const currentBuilder = stage.builder;
    if (!currentBuilder) return;
    const chip = currentBuilder.chips.find((c) => c.id === chipId);
    if (!chip || chip.removed) return;

    if (!chip.isGood) {
      // Trap chip shakes + shows feedback caption, then disappears
      setStage((s) =>
        s.builder
          ? {
              ...s,
              builder: {
                ...s.builder,
                chips: s.builder.chips.map((c) =>
                  c.id === chipId ? { ...c, shaking: true } : c
                ),
              },
            }
          : s
      );
      setCaption((prev) => ({
        id: prev.id + 1,
        words: builderBadMsgRef.current.split(" "),
        instant: true,
      }));
      setTimeout(() => {
        setStage((s) =>
          s.builder
            ? {
                ...s,
                builder: {
                  ...s.builder,
                  chips: s.builder.chips.map((c) =>
                    c.id === chipId ? { ...c, removed: true } : c
                  ),
                },
              }
            : s
        );
      }, 480);
      return;
    }

    builderGoodCountRef.current += 1;
    const count = builderGoodCountRef.current;
    const nextPercent = Math.min(96, 10 + count * 29);

    setStage((s) =>
      s.builder
        ? {
            ...s,
            builder: {
              ...s.builder,
              promptSegments: [...s.builder.promptSegments, chip.appendText],
              percent: nextPercent,
              chips: s.builder.chips.map((c) =>
                c.id === chipId ? { ...c, removed: true } : c
              ),
            },
          }
        : s
    );
    playDing();

    if (count >= 3) {
      setConfettiSeed((c) => c + 1);
      if (builderResolveRef.current) {
        const res = builderResolveRef.current;
        builderResolveRef.current = null;
        res();
      }
    } else {
      setCaption((prev) => ({
        id: prev.id + 1,
        words: `${count} of 3 added. Keep going!`.split(" "),
        instant: true,
      }));
    }
  };

  const handleQuizOptionClick = (optIdx: number) => {
    const meta = quizMetaRef.current;
    if (!meta || !stage.quiz) return;
    if (!quizResolveRef.current) return; // Already answered

    if (optIdx === meta.correctIndex) {
      setStage((s) =>
        s.quiz
          ? {
              ...s,
              quiz: {
                ...s.quiz,
                options: s.quiz.options.map((o, idx) =>
                  idx === optIdx ? { ...o, status: "ok" } : o
                ),
              },
            }
          : s
      );
      playDing();
      const res = quizResolveRef.current;
      quizResolveRef.current = null;
      res();
    } else {
      setStage((s) =>
        s.quiz
          ? {
              ...s,
              quiz: {
                ...s.quiz,
                options: s.quiz.options.map((o, idx) =>
                  idx === optIdx ? { ...o, status: "no", shaking: true } : o
                ),
              },
            }
          : s
      );
      setCaption((prev) => ({
        id: prev.id + 1,
        words: meta.badMessage.split(" "),
        instant: true,
      }));
      setTimeout(() => {
        setStage((s) =>
          s.quiz
            ? {
                ...s,
                quiz: {
                  ...s.quiz,
                  options: s.quiz.options.map((o, idx) =>
                    idx === optIdx
                      ? { ...o, status: undefined, shaking: false }
                      : o
                  ),
                },
              }
            : s
        );
      }, 550);
    }
  };

  const handleReplay = () => {
    setReplayNonce((n) => n + 1);
  };

  // =========================================================================
  // RENDER: PROMPT ENGINEERING INTERACTIVE PLAYER (LEVELS 1–40)
  // =========================================================================
  if (isPromptEngInteractive) {
    const currentTheme = getThemeForScene(peLevelNum, sceneIndex);

    return (
      <div
        className="pe-root fixed inset-0 z-[280] bg-black text-white overflow-hidden select-none"
        data-pe-th={currentTheme === "blue" ? undefined : currentTheme}
      >
        <PeParticleCanvas theme={currentTheme} />
        <div className="pe-aura" />

        <div className="relative max-w-[520px] h-full mx-auto flex flex-col px-4 pt-3 pb-5 z-10">
          {/* Top segmented progress bar + Close button */}
          <div className="pe-top shrink-0">
            {Array.from({ length: totalScenes }, (_, k) => (
              <i key={k} className={k <= sceneIndex ? "on" : ""} />
            ))}
            <button
              type="button"
              onClick={onClose}
              className="pe-x"
              aria-label="Close level"
              title="Exit Theory Level"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Stage + Caption View */}
          <div
            className="flex-1 relative min-h-0 mt-2 cursor-pointer"
            onClick={handleStageTapSkip}
          >
            <div className={`pe-sc ${isExiting ? "out" : ""}`}>
              <div className="pe-stage py-2">
                {/* Confetti Overlay */}
                {confettiSeed > 0 &&
                  CONFETTI_COLORS.map((color, ci) =>
                    [0, 1, 2].map((j) => (
                      <span
                        key={`${confettiSeed}-${ci}-${j}`}
                        className="pe-conf"
                        style={{
                          background: color,
                          left: `${5 + ci * 18 + j * 5}%`,
                          animationDelay: `${(ci + j) * 0.09}s`,
                        }}
                      />
                    ))
                  )}

                {/* Top Tag */}
                {stage.topTag && (
                  <div className="pe-pop">
                    <span className="pe-tag">
                      {stage.topTag.icon && <PeIcon name={stage.topTag.icon} />}
                      <span>{stage.topTag.text}</span>
                    </span>
                  </div>
                )}

                {/* Aiden Mascot (App's Official AIfluenceAvatar) */}
                {stage.aiden && (
                  <div className="pe-pop flex items-center justify-center relative">
                    <div
                      className="absolute inset-0 rounded-full pointer-events-none"
                      style={{
                        background:
                          "radial-gradient(circle, var(--glow), transparent 70%)",
                        transform: "scale(1.25)",
                      }}
                    />
                    <div
                      className={`pe-pip ${
                        stage.aiden.size === "sm" ? "sm" : ""
                      } flex items-center justify-center`}
                    >
                      <AIfluenceAvatar
                        config={AIDEN_CONFIG}
                        size={stage.aiden.size === "sm" ? 100 : 150}
                        mood={stage.aiden.mood}
                        showBackground={false}
                      />
                    </div>
                  </div>
                )}

                {/* Celebration Stars */}
                {stage.showStars && (
                  <div className="pe-stars pe-pop">
                    {[0, 1, 2].map((i) => (
                      <StarSvg key={i} delaySec={i * 0.25} />
                    ))}
                  </div>
                )}

                {/* Question Mark */}
                {stage.showQuestionMark && (
                  <div
                    className="pe-pop font-black"
                    style={{
                      fontSize: "5.5rem",
                      lineHeight: 1,
                      color: "var(--pri)",
                      textShadow: "0 0 22px var(--glow)",
                    }}
                  >
                    ?
                  </div>
                )}

                {/* AI Machine Box + Flying Prompt */}
                {stage.machine && (
                  <div className="relative w-full flex justify-center py-2">
                    {stage.machine.flyText && (
                      <div className="pe-fly">
                        <div className="pe-bub me">
                          {stage.machine.flyText}
                        </div>
                      </div>
                    )}
                    <div className="pe-mach pe-pop">
                      <b>AI</b>
                      <span>{stage.machine.subText}</span>
                    </div>
                  </div>
                )}

                {/* Chat Bubbles */}
                {stage.bubbles.map((b) => (
                  <div key={b.id} className="pe-pop w-full max-w-[440px]">
                    {b.label && (
                      <b
                        className="block text-left text-xs uppercase tracking-wider mb-1 ml-1"
                        style={{ color: b.labelColor || "#fff" }}
                      >
                        {b.label}
                      </b>
                    )}
                    <div className={`pe-bub ${b.variant || ""}`}>
                      {renderBracketHighlights(b.text)}
                    </div>
                  </div>
                ))}

                {/* Interactive Tap-to-Build Prompt Activity */}
                {stage.builder && (
                  <div className="w-full max-w-[440px] flex flex-col items-center gap-3">
                    <div className="pe-bub me pe-pop w-full">
                      {stage.builder.promptSegments.map((seg, sIdx) => (
                        <React.Fragment key={sIdx}>
                          {sIdx > 0 && " "}
                          {renderBracketHighlights(seg)}
                        </React.Fragment>
                      ))}
                    </div>

                    <div className="pe-meter pe-pop">
                      <div className="bar">
                        <div style={{ width: `${stage.builder.percent}%` }} />
                      </div>
                      <p>
                        {stage.builder.titleLabel}:{" "}
                        <b>{stage.builder.percent}%</b>
                      </p>
                    </div>

                    <div className="pe-row">
                      {stage.builder.chips
                        .filter((c) => !c.removed)
                        .map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => handleBuilderChipClick(chip.id)}
                            className={`pe-tag pe-pop ${
                              chip.shaking ? "pe-shake" : ""
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Interactive Quick Check Quiz */}
                {stage.quiz && (
                  <div className="pe-pop w-full max-w-[440px] text-left">
                    <div className="text-[1.2rem] text-center font-black leading-snug mb-1">
                      {stage.quiz.question}
                    </div>
                    {stage.quiz.quoteBubble && (
                      <div className="mt-2.5 mb-1">
                        <div className="pe-bub me s">
                          {renderBracketHighlights(stage.quiz.quoteBubble)}
                        </div>
                      </div>
                    )}
                    <div>
                      {stage.quiz.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleQuizOptionClick(idx)}
                          className={`pe-opt ${opt.status || ""} ${
                            opt.shaking ? "pe-shake" : ""
                          }`}
                        >
                          {opt.text}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Row Tags */}
                {stage.rowTags.length > 0 && (
                  <div className="pe-row max-w-[460px]">
                    {stage.rowTags.map((rt) => (
                      <div key={rt.id} className="pe-pop">
                        <span className="pe-tag">
                          {rt.icon && <PeIcon name={rt.icon} />}
                          <span>{rt.text}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Extra Single Tags (+60 XP, summary pill) */}
                {stage.extraTags.map((et) => (
                  <div key={et.id} className="pe-pop">
                    <span className="pe-tag">
                      {et.icon && <PeIcon name={et.icon} />}
                      <span>{et.text}</span>
                    </span>
                  </div>
                ))}

                {/* Level Complete Actions */}
                {isLevelDone && (
                  <div className="pe-pop pe-row mt-1">
                    <button
                      type="button"
                      onClick={handleReplay}
                      className="pe-btn inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Replay</span>
                    </button>
                    {onStartQuestions && (
                      <button
                        type="button"
                        onClick={onStartQuestions}
                        className="pe-btn inline-flex items-center gap-2"
                      >
                        <span>Questions</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Word-by-word Animated Narration Caption (.pe-sub) */}
              <div className="pe-sub shrink-0">
                <span key={caption.id}>
                  {caption.words.map((word, wIdx) => {
                    const isKeyword = word.includes("*");
                    const cleanWord = word.replace(/\*/g, "");
                    return (
                      <React.Fragment key={wIdx}>
                        <span
                          className={`pe-w ${isKeyword ? "k" : ""}`}
                          style={
                            caption.instant
                              ? { animation: "none", opacity: 1 }
                              : { animationDelay: `${wIdx * 130}ms` }
                          }
                        >
                          {cleanWord}
                        </span>
                        {wIdx < caption.words.length - 1 ? " " : ""}
                      </React.Fragment>
                    );
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEGACY SLIDE READER FALLBACK (Fine-Tuning LLM, RAG, etc.)
  // =========================================================================
  const slides: SlideStep[] =
    lesson.slides && lesson.slides.length > 0
      ? lesson.slides
      : [
          {
            tagText: `Level ${lesson.levelNumber || 1} · ${lesson.title}`,
            tagIcon: "bolt",
            mood: "happy",
            speechText:
              lesson.characterDialogue?.hook ||
              `Welcome to ${lesson.title}! Let's discover how this powerful AI concept works.`,
            centerType: "question_mark",
          },
          {
            tagText: "Core Concept",
            tagIcon: "chat",
            mood: "think",
            speechText:
              lesson.centralIdea ||
              "AI generates answers by predicting words step-by-step from your text instructions.",
            centerType: "tags",
            centerData: ["Instruction", "Context", "Output"],
          },
          {
            tagText: "Why It Matters",
            tagIcon: "target",
            mood: "happy",
            speechText:
              lesson.whyItMatters ||
              "Clear prompts eliminate guessing and give predictable results.",
            centerType: "machine",
          },
          {
            tagText: "Prompt + Check",
            tagIcon: "ok",
            mood: "wow",
            speechText:
              lesson.keyTakeaway ||
              "AI is an interpreter, not a mind reader! Never leave key choices unstated.",
            centerType: "stars",
          },
        ];

  const slide = slides[currentSlide] || slides[0];
  const totalSlides = slides.length;
  const isVexSlide =
    slide.mood === "thinking" &&
    currentSlide === totalSlides - 1 &&
    lesson.id >= 730;
  const speakerConfig = isVexSlide ? VEX_CONFIG : AIDEN_CONFIG;

  const handleNext = () => {
    if (currentSlide < totalSlides - 1) {
      recordFlashcardReview(1, "generative_ai").catch(() => {});
      setCurrentSlide((prev) => prev + 1);
    } else {
      try {
        const lvlStrId = String(lesson.id);
        const sectionNum = lesson.id >= 900 ? 3 : lesson.id >= 800 ? 2 : 1;
        const levelNum = lesson.id >= 700 ? lesson.id % 100 : lesson.id;
        const globalIdx = lesson.id >= 700 ? lesson.id - 700 : lesson.id;

        completeLevelState(lvlStrId, [true, true, true], 40, undefined, {
          courseId: "generative_ai",
          courseName: "Generative AI",
          sectionNumber: sectionNum,
          sectionTitle: `Section ${sectionNum}`,
          levelNumber: levelNum,
          levelTitle: lesson.title,
          trophiesGained: 25,
          diamondsGained: 5,
        });

        if (lesson.id >= 700) {
          completeLevelState(String(globalIdx), [true, true, true], 0);
          completeLevelState(
            `generative_ai_s${sectionNum}_l${levelNum}`,
            [true, true, true],
            0
          );
        }
      } catch (err) {
        console.error("Failed to record slide level completion:", err);
      }

      if (onComplete) onComplete(40);
      if (onStartQuestions) {
        onStartQuestions();
      } else {
        onClose();
      }
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[280] flex flex-col justify-between p-4 sm:p-6 select-none overflow-hidden font-sans transition-colors duration-500 bg-[#000000] text-white">
      <CornerStarsAndSmokeBackground
        theme="blue"
        topStarsClassName="top-6"
        bottomStarsClassName="bottom-8"
      />

      <header className="w-full max-w-md mx-auto flex items-center justify-between z-20 pb-1">
        <div className="flex-1 flex items-center gap-1.5 mr-3">
          {slides.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 sm:h-2 rounded-full flex-1 transition-all duration-300 ${
                idx <= currentSlide
                  ? "bg-gradient-to-r from-cyan-400 to-blue-500"
                  : "bg-[#1b1d26]"
              }`}
            />
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-[34px] h-[34px] rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0 text-xl font-bold"
          title="Close"
        >
          ×
        </button>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={`slide-${currentSlide}`}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.06 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="relative w-full max-w-md mx-auto flex-1 flex flex-col items-center justify-between z-20 py-2 text-center"
        >
          {slide.tagText && (
            <div className="inline-flex items-center gap-2 border-2 border-[#19b8ff] rounded-full px-4 py-1.5 font-black text-sm bg-black/40 shadow-[0_0_16px_rgba(25,184,255,0.4)] text-[#19b8ff] mb-2">
              {renderTagIcon(slide.tagIcon)}
              <span>{slide.tagText}</span>
            </div>
          )}

          <div className="flex-1 flex flex-col items-center justify-center gap-4 w-full my-auto">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="w-[140px] sm:w-[160px]"
            >
              <AIfluenceAvatar
                config={speakerConfig}
                size={160}
                mood={
                  (slide.mood === "think"
                    ? "thinking"
                    : slide.mood === "wow"
                    ? "celebrating"
                    : slide.mood || "happy") as CharacterMood
                }
                showBackground={false}
              />
            </motion.div>

            {slide.centerType === "question_mark" && (
              <div className="text-6xl sm:text-7xl font-black text-[#19b8ff] animate-bounce">
                ?
              </div>
            )}

            {slide.centerType === "tags" && slide.centerData && (
              <div className="flex flex-wrap gap-2 justify-center max-w-xs">
                {slide.centerData.map((t: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-cyan-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {slide.centerType === "machine" && (
              <div className="border-3 border-[#19b8ff] rounded-[28px] px-6 py-4 bg-black/55 shadow-[0_0_34px_rgba(25,184,255,0.4)] text-lg font-bold">
                <span className="text-[#19b8ff]">AI</span> reads and
                interprets...
              </div>
            )}

            {slide.centerType === "stars" && (
              <div className="flex gap-2 text-yellow-400 text-3xl">
                ★ ★ ★
              </div>
            )}
          </div>

          <div className="w-full min-h-[140px] flex items-center justify-center text-center text-lg sm:text-2xl font-black leading-tight text-white px-2 pb-4">
            <TypewriterText
              text={slide.speechText}
              delayMs={150}
              charSpeedMs={14}
              triggerKey={`sub-${currentSlide}`}
            />
          </div>
        </motion.main>
      </AnimatePresence>

      <footer className="w-full max-w-md mx-auto z-20 pt-2 pb-2 flex flex-col items-center gap-2.5">
        <div className="w-full flex items-center gap-3">
          {currentSlide > 0 && (
            <button
              onClick={handlePrev}
              className="px-4 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider text-white border bg-white/10 hover:bg-white/15 border-white/15 cursor-pointer active:scale-95 flex items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 fill-white text-white" />
              <span>BACK</span>
            </button>
          )}

          <button
            onClick={handleNext}
            className="flex-1 py-4 rounded-2xl font-sans font-black text-sm sm:text-base uppercase tracking-wider text-white border-b-4 border-[#005bb5] active:border-b-0 active:translate-y-1 cursor-pointer flex items-center justify-center gap-2 transition-all relative overflow-hidden bg-gradient-to-r from-[#19b8ff] to-[#0a7bff] shadow-[0_6px_0_#0a4aa8,0_10px_30px_rgba(20,110,255,0.5)]"
          >
            <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none rounded-t-xl" />
            <span className="relative z-10">
              {currentSlide === totalSlides - 1 ? "FINISH LEVEL" : "CONTINUE"}
            </span>
            <ArrowRight className="w-4 h-4 stroke-[3] relative z-10" />
          </button>
        </div>

        {currentSlide === 0 && (
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-[11px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer py-1"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>MAYBE LATER</span>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          </button>
        )}
      </footer>
    </div>
  );
};
