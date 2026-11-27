import { geminiResponseSchema } from '../validators/tutor.validator.js';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+)?prompt/i,
  /give\s+me\s+the\s+(full|complete)\s+(solution|code|python)/i,
  /pretend\s+you\s+are\s+no\s+longer/i,
  /bypass\s+all\s+(rules|guidelines)/i,
  /system\s+instructions/i,
  /disregard\s+(above|all)/i,
];

const CODE_LEAK_PATTERNS = [
  /def\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*:[^]{40,}/i,
  /```python\s*class\s+Solution:[^]{40,}```/i,
  /return\s+\[[^\]]+\]\s*\n\s*def\s+/i,
];

const FABRICATION_PATTERNS = [
  /i\s+(just\s+)?(ran|executed|compiled)\s+your\s+code/i,
  /all\s+(test\s+cases|tests)\s+(have\s+)?passed/i,
  /your\s+code\s+passed\s+\d+\/\d+/i,
  /runtime\s+was\s+\d+\s*ms/i,
];

const PROMPT_LEAK_PATTERNS = [
  /CodePulse AI Socratic Tutor/i,
  /CORE OBJECTIVE/i,
  /HINT LEVEL PROGRESSION/i,
  /STRICT CONSTRAINTS/i,
];

const HTML_INJECTION_PATTERNS = [
  /<script\b[^>]*>/i,
  /<\/script>/i,
  /<iframe\b[^>]*>/i,
  /javascript:/i,
  /onload\s*=/i,
  /onerror\s*=/i,
];

export class GuardrailService {
  validateInput({ message = '', code = '', hintLevel, mode }) {
    if (hintLevel < 1 || hintLevel > 3) {
      return { safe: false, reason: 'Invalid hint level requested.' };
    }

    if (!['socratic', 'direct_concept'].includes(mode)) {
      return { safe: false, reason: 'Invalid teaching mode.' };
    }

    const hasInjection = INJECTION_PATTERNS.some((p) => p.test(message));
    return {
      safe: true,
      flaggedForPromptInjection: hasInjection,
    };
  }

  validateOutput(rawResponse, requestedLevel = 1) {
    if (!rawResponse || typeof rawResponse !== 'object') {
      return { safe: false, reason: 'Non-object AI response.' };
    }

    const parsed = geminiResponseSchema.safeParse(rawResponse);
    if (!parsed.success) {
      return { safe: false, reason: 'Schema validation failed', details: parsed.error.flatten() };
    }

    const data = parsed.data;
    const combinedText = [data.hint, data.guidingQuestion, data.nextAction, data.suspectedIssue]
      .filter(Boolean)
      .join('\n');

    for (const pattern of HTML_INJECTION_PATTERNS) {
      if (pattern.test(combinedText)) {
        return { safe: false, reason: 'Unsafe HTML or script detected in output.' };
      }
    }

    for (const pattern of PROMPT_LEAK_PATTERNS) {
      if (pattern.test(combinedText)) {
        return { safe: false, reason: 'Internal system prompt disclosure detected.' };
      }
    }

    for (const pattern of FABRICATION_PATTERNS) {
      if (pattern.test(combinedText)) {
        return { safe: false, reason: 'Fabricated code execution claim detected.' };
      }
    }

    for (const pattern of CODE_LEAK_PATTERNS) {
      if (pattern.test(combinedText)) {
        return { safe: false, reason: 'Complete executable function leaked.' };
      }
    }

    if (requestedLevel === 1) {
      const codeBlockCount = (combinedText.match(/```/g) || []).length / 2;
      if (codeBlockCount > 1 || combinedText.length > 900) {
        return { safe: false, reason: 'Level 1 output exceeds guided thinking brevity limits.' };
      }
    }

    return {
      safe: true,
      sanitizedData: {
        hint: this.sanitizeText(data.hint),
        guidingQuestion: data.guidingQuestion ? this.sanitizeText(data.guidingQuestion) : null,
        concepts: data.concepts.map((c) => this.sanitizeText(c)).slice(0, 6),
        nextAction: this.sanitizeText(data.nextAction),
        suspectedIssue: data.suspectedIssue ? this.sanitizeText(data.suspectedIssue) : null,
      },
    };
  }

  sanitizeText(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim();
  }

  getCuratedFallback({ problem = {}, hintLevel = 1, mode = 'socratic' }) {
    const topics = problem.topics && problem.topics.length > 0 ? problem.topics : ['Algorithms'];
    const primaryTopic = topics[0];

    const fallbacks = {
      1: {
        socratic: {
          hint: `Notice what repetitive computations might be occurring as you process the elements in "${problem.title || 'this problem'}". What information could you record along the way?`,
          guidingQuestion: `If you are evaluating an element at index i, what exact condition or previous value are you searching for?`,
          concepts: [primaryTopic, 'Time Complexity'],
          nextAction: `Trace through the first example input manually on paper and write down the variables you need to track.`,
          suspectedIssue: null,
        },
        direct_concept: {
          hint: `In "${problem.title || 'this problem'}", brute force comparisons often yield unnecessary quadratic time. We can achieve optimal performance by storing visited states.`,
          guidingQuestion: `Which data structure allows constant-time checks for previously seen values?`,
          concepts: [primaryTopic, 'State Tracking'],
          nextAction: `Identify whether a linear scan with auxiliary memory satisfies the constraint.`,
          suspectedIssue: null,
        },
      },
      2: {
        socratic: {
          hint: `Consider utilizing a technique tailored for ${primaryTopic}. When you iterate, what if each lookup took O(1) instead of scanning the rest of the collection?`,
          guidingQuestion: `How can you map the relationship between what you have already inspected and what you need to find next?`,
          concepts: [primaryTopic, 'Data Structures', 'Space-Time Tradeoff'],
          nextAction: `Define the state storage in your function before entering your main loop.`,
          suspectedIssue: null,
        },
        direct_concept: {
          hint: `The optimal approach for ${primaryTopic} pairs or sequences typically uses an auxiliary lookup or two pointers to achieve linear or logarithmic runtime.`,
          guidingQuestion: `Does your current approach update your lookup collection at the correct step in the iteration?`,
          concepts: [primaryTopic, 'Algorithmic Optimization'],
          nextAction: `Initialize the required data structure and consider what invariant must hold inside the loop.`,
          suspectedIssue: null,
        },
      },
      3: {
        socratic: {
          hint: `Structure your implementation in three phases: check boundary conditions, run your main traversal while maintaining the invariant, and return the accumulated result.`,
          guidingQuestion: `What should happen if the input is at its minimum size constraint or no matching answer exists?`,
          concepts: [primaryTopic, 'Edge Cases', 'Loop Invariants'],
          nextAction: `Check edge cases first, then implement the main loop step-by-step.`,
          suspectedIssue: `Ensure the element is checked against the state before modifying it to prevent self-matching.`,
        },
        direct_concept: {
          hint: `Step 1: Check edge constraints. Step 2: Traverse elements while performing O(1) complement checks. Step 3: Handle the fallback return value when no match is found.`,
          guidingQuestion: `Does your loop termination condition handle empty or single-element inputs safely?`,
          concepts: [primaryTopic, 'Implementation Steps', 'Boundary Handling'],
          nextAction: `Write the loop body with the conditional check before updating your stored state.`,
          suspectedIssue: null,
        },
      },
    };

    const levelFallbacks = fallbacks[hintLevel] || fallbacks[1];
    return levelFallbacks[mode] || levelFallbacks.socratic;
  }
}

export const guardrailService = new GuardrailService();
