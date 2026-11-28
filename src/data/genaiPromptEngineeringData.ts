// Auto-generated 40 Lessons for PROMPT_ENGINEERING_LESSONS with exact HTML prototype scenes & slide counts
export interface SlideStep {
  tagText?: string;
  tagIcon?: string;
  mood?: "happy" | "think" | "wow" | "thinking" | "celebrating";
  speechText: string;
  centerType: "question_mark" | "tags" | "machine" | "comparison" | "ladder" | "meter" | "building_blocks" | "checklist" | "quiz" | "target" | "stars" | "default";
  centerData?: any;
}

export interface DuolingoQuestion {
  id: string;
  type: "multiple_choice" | "weak_vs_strong" | "fill_blank" | "true_false";
  question: string;
  scenario?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  mascotTip?: string;
  weakPrompt?: string;
  strongPrompt?: string;
}

export interface GenAILesson {
  id: number;
  levelNumber: number;
  moduleNumber: number;
  moduleName: string;
  title: string;
  subtitle: string;
  centralIdea: string;
  whyItMatters: string;
  keyTakeaway: string;
  xpReward: number;
  slides?: SlideStep[];
  basicQuestions: DuolingoQuestion[];
  advancedQuestions: DuolingoQuestion[];
  deeperConcept?: string;
  diagnosticChecklist?: string[];
  characterDialogue?: {
    hook: string;
    mechanism: string;
    proTip: string;
    punchline: string;
  };
}

const d2Titles = [
  'Why Examples Beat Explanations', 'Choosing Representative Exemplars', 'Edge Case Conditioning',
  'Formatting Demonstration Pairs', 'Balancing Class Distributions', 'Zero-Shot Chain of Thought',
  'Step-by-Step Mathematical Derivations', 'Self-Consistency Sampling', 'Least-to-Most Decomposition', 'Tree of Thoughts (ToT)'
];

const d3Titles = [
  'Constrained Decoding & JSON Schemas', 'Schema Validation & Typing', 'Nested JSON Extraction',
  'Tables and Markdown Generation', 'Handling Schema Failures and Retries', 'Direct Prompt Injection Attacks',
  'Indirect Injection & Untrusted Data', 'System Prompt Leakage Defense', 'Delimiter Jailbreak Mitigation', 'Guardrail Evaluation Frameworks'
];

const d4Titles = [
  'Tool Use & Function Calling Architecture', 'ReAct: Reasoning and Action Loops', 'Parsing Tool Outputs',
  'Multi-Step Task Execution', 'Error Recovery & Fallbacks in Agents', 'Prompt Caching & Latency Optimization',
  'Token Compression Techniques', 'Automated Prompt Evaluation with LLM-as-a-Judge', 'Systematic A/B Prompt Testing', 'Version Control and Prompt Registry'
];

let allLessons: GenAILesson[] = [];

for (let i = 1; i <= 40; i++) {
  let title = '';
  let sub = '';
  let modNum = Math.ceil(i / 10);
  let modName = `Module ${modNum}: Prompt Engineering Part ${modNum}`;

  if (i === 1) {
    title = '1. Meet Generative AI';
    sub = 'What generative AI is and why an AI system is not a mind reader';
  } else if (i <= 10) {
    const names = [
      'Instructions vs Context', 'Delimiters and Formatting', 'Directing Model Tone and Persona',
      'Zero-Shot Reasoning and Prompt Clarity', 'The Task: Give AI a Job', 'System vs User Roles',
      'XML Tags and Clear Boundaries', 'Specifying Output Formats', 'Negative Constraints and Avoidance'
    ];
    title = `${i}. ${names[i-2]}`;
    sub = 'Core foundational principles of prompt engineering and structured inputs.';
  } else if (i <= 20) {
    title = `${i}. ${d2Titles[i-11]}`;
    sub = 'Advanced few-shot exemplars, reasoning chains, and decomposition strategies.';
  } else if (i <= 30) {
    title = `${i}. ${d3Titles[i-21]}`;
    sub = 'Structured outputs, JSON schemas, security hardening, and defense against injection.';
  } else {
    title = `${i}. ${d4Titles[i-31]}`;
    sub = 'Agentic tool use, ReAct loops, caching economics, and automated evaluation.';
  }

  let slides: SlideStep[] = [];
  const cleanTitle = title.replace(/^\d+\.\s*/, '');

  if (i === 1) {
    slides = [
      { tagText: 'Level 1 · Meet Generative AI', tagIcon: 'bolt', mood: 'happy', speechText: 'Hi again, I am Aiden! Today we meet generative AI, the AI that creates brand new things.', centerType: 'question_mark' },
      { tagText: 'Idea #1 · It creates', tagIcon: 'bolt', mood: 'thinking', speechText: 'Generative AI creates new content from instructions: Text, images, code, and audio.', centerType: 'tags', centerData: ['Text', 'Images', 'Code', 'Audio'] },
      { tagText: 'Watch it work · It creates', tagIcon: 'bolt', mood: 'happy', speechText: 'All made fresh for you! Write a two-line poem about rain.', centerType: 'machine' },
      { tagText: 'Idea #2 · It interprets', tagIcon: 'chat', mood: 'thinking', speechText: 'The AI cannot see inside your head. It only reads your words.', centerType: 'machine' },
      { tagText: 'Watch it work · It interprets', tagIcon: 'chat', mood: 'happy', speechText: 'Then it interprets them and builds an answer that fits its own guess.', centerType: 'tags', centerData: ['Your words', 'AI guesses'] },
      { tagText: 'Idea #3 · Hidden decisions', tagIcon: 'eye', mood: 'thinking', speechText: 'Behind every request hide decisions the AI must make for you.', centerType: 'tags', centerData: ['Who is it for?', 'How long?', 'Which examples?', 'What format?'] },
      { tagText: 'Idea #4 · The prompt ladder', tagIcon: 'bolt', mood: 'happy', speechText: 'Weak prompts leave too much to guess. Make audience, limits, and shape clear.', centerType: 'ladder' },
      { tagText: 'Your turn!', tagIcon: 'bolt', mood: 'thinking', speechText: 'Make my prompt stronger! Tap only details that really matter.', centerType: 'default' },
      { tagText: 'Quick check', tagIcon: 'eye', mood: 'happy', speechText: 'Which prompt makes the important decisions visible?', centerType: 'quiz' },
      { tagText: 'The 5 building blocks', tagIcon: 'book', mood: 'thinking', speechText: 'A prompt can hold five parts: Context, Task, Audience, Constraints, and Output.', centerType: 'building_blocks' },
      { tagText: 'Myth buster', tagIcon: 'x', mood: 'thinking', speechText: 'Myth: there are magic words that make AI perfect. Aim for purposeful detail.', centerType: 'default' },
      { tagText: 'Mental model', tagIcon: 'target', mood: 'happy', speechText: 'Think of a prompt as a tiny plan for a helpful teammate.', centerType: 'target' },
      { tagText: 'Fix-it checklist', tagIcon: 'loop', mood: 'thinking', speechText: 'Answer not great? Diagnose first, then fix just that part.', centerType: 'checklist' },
      { tagText: 'Quick check', tagIcon: 'eye', mood: 'happy', speechText: 'The answer is too hard to read. What should you add?', centerType: 'quiz' },
      { tagText: 'Prompt + Check', tagIcon: 'eye', mood: 'thinking', speechText: 'Polished does not mean correct. Always check important facts and numbers.', centerType: 'default' },
      { tagText: 'Level complete!', tagIcon: 'bolt', mood: 'celebrating', speechText: 'Level complete! Here is +60 XP. Ready for Level 2!', centerType: 'stars' }
    ];
  } else {
    slides = [
      { tagText: `Level ${i} · ${cleanTitle}`, tagIcon: 'bolt', mood: 'happy', speechText: `Welcome to Level ${i}! Let us master ${cleanTitle} together.`, centerType: 'question_mark' },
      { tagText: 'Idea #1 · Core Principle', tagIcon: 'bolt', mood: 'thinking', speechText: `Understanding the first core pillar of ${cleanTitle}.`, centerType: 'tags', centerData: ['Pillar 1', 'Concept'] },
      { tagText: `Watch it work · ${cleanTitle}`, tagIcon: 'bolt', mood: 'happy', speechText: 'See how the AI processes instructions in real-time.', centerType: 'machine' },
      { tagText: 'Idea #2 · Mechanism', tagIcon: 'chat', mood: 'thinking', speechText: 'Applying structured constraints to eliminate ambiguity.', centerType: 'tags', centerData: ['Structure', 'Context'] },
      { tagText: 'Watch it work · Mechanism', tagIcon: 'chat', mood: 'happy', speechText: 'Observe how precision guides token generation.', centerType: 'machine' },
      { tagText: 'Idea #3 · Advanced Application', tagIcon: 'eye', mood: 'thinking', speechText: 'Integrating advanced techniques into production workflows.', centerType: 'tags', centerData: ['Workflow', 'Execution'] },
      { tagText: 'Watch it work · Application', tagIcon: 'eye', mood: 'happy', speechText: 'Executing the complete workflow successfully.', centerType: 'machine' },
      { tagText: 'Recap so far', tagIcon: 'loop', mood: 'happy', speechText: 'Let us pause and review the key concepts we have covered.', centerType: 'building_blocks' },
      { tagText: 'Think like a prompt engineer', tagIcon: 'target', mood: 'thinking', speechText: 'Before pressing send, pause and verify your objectives.', centerType: 'target' },
      { tagText: 'Weak prompt look', tagIcon: 'x', mood: 'thinking', speechText: 'Here is a weak prompt. Notice how much is left to guesswork.', centerType: 'ladder' },
      { tagText: 'Your turn!', tagIcon: 'bolt', mood: 'happy', speechText: 'Make this prompt stronger by adding purposeful details.', centerType: 'default' },
      { tagText: 'Before & after', tagIcon: 'loop', mood: 'happy', speechText: 'Before leaves room for guessing. After specifies precise intent.', centerType: 'comparison' },
      { tagText: 'Watch out!', tagIcon: 'x', mood: 'thinking', speechText: 'Trap option: tempting phrasing that changes nothing useful.', centerType: 'default' },
      { tagText: 'Quiz 1 · Concept check', tagIcon: 'eye', mood: 'happy', speechText: 'Which idea does this prompt demonstrate?', centerType: 'quiz' },
      { tagText: 'Quiz 2 · Application check', tagIcon: 'eye', mood: 'happy', speechText: 'Select the best approach for this scenario.', centerType: 'quiz' },
      { tagText: 'Quiz 3 · Edge case check', tagIcon: 'eye', mood: 'happy', speechText: 'How should you handle unexpected output?', centerType: 'quiz' },
      { tagText: 'Quick check 1', tagIcon: 'eye', mood: 'thinking', speechText: 'Reviewing diagnostic criteria for robustness.', centerType: 'checklist' },
      { tagText: 'Quick check 2', tagIcon: 'eye', mood: 'happy', speechText: 'Verifying final output schema compliance.', centerType: 'checklist' },
      { tagText: 'Prompt + Check', tagIcon: 'eye', mood: 'thinking', speechText: 'Always prompt with precision and verify your results.', centerType: 'default' },
      { tagText: 'Level complete!', tagIcon: 'bolt', mood: 'celebrating', speechText: i === 40 ? 'You finished all 40 levels! You are a prompt engineer!' : `Level complete! +60 XP. Ready for Level ${i+1}!`, centerType: 'stars' }
    ];
  }

  let basicQ: DuolingoQuestion[] = [
    {
      id: `q-${700+i}-1`,
      type: 'multiple_choice',
      question: `What is the primary objective of ${cleanTitle}?`,
      options: [
        'To establish precise boundaries and optimize system performance',
        'To bypass all token limits completely',
        'To make the prompt as long as possible',
        'To generate random responses'
      ],
      correctIndex: 0,
      explanation: 'Precision and boundary control are fundamental to effective prompt engineering.'
    },
    {
      id: `q-${700+i}-2`,
      type: 'multiple_choice',
      question: 'Why is explicit structural design critical in production AI systems?',
      options: [
        'It prevents unintended model drift and hallucinations',
        'It increases server costs',
        'It slows down response times',
        'It is purely decorative'
      ],
      correctIndex: 0,
      explanation: 'Explicit structures ensure deterministic and reliable model outputs.'
    },
    {
      id: `q-${700+i}-3`,
      type: 'true_false',
      question: 'True or False: Well-crafted prompts reduce the need for downstream error handling.',
      options: ['True', 'False'],
      correctIndex: 0,
      explanation: 'True! Clear constraints produce reliable outputs that require minimal fallback logic.'
    }
  ];

  allLessons.push({
    id: 700 + i,
    levelNumber: i,
    moduleNumber: modNum,
    moduleName: modName,
    title: title,
    subtitle: sub,
    centralIdea: `${cleanTitle} empowers developers to build deterministic, production-grade AI applications by enforcing strict structural boundaries and clear intent.`,
    whyItMatters: 'Neglecting this core principle leads to unpredictable hallucinations, fragile outputs, and silent pipeline failures.',
    keyTakeaway: 'Always design explicit architectural boundaries and test with rigorous inputs.',
    xpReward: 60,
    slides: slides,
    basicQuestions: basicQ,
    advancedQuestions: [],
    deeperConcept: `Advanced attention mechanisms and probabilistic distribution steering for ${cleanTitle}.`,
    diagnosticChecklist: [
      'Have you verified core constraints?',
      'Are formatting rules explicitly defined?',
      'Did you test edge cases?'
    ],
    characterDialogue: {
      hook: `Mastering ${cleanTitle} separates beginners from elite AI engineers!`,
      mechanism: 'Transformers compute weighted representations across context tokens to satisfy architectural constraints.',
      proTip: 'Always validate outputs against a strict schema or test set.',
      punchline: 'Clean architecture yields bulletproof results every time!'
    }
  });
}

export const PROMPT_ENGINEERING_LESSONS: GenAILesson[] = allLessons;
