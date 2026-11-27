# CodePulse AI — Socratic AI Tutor & Guardrail Engine

CodePulse AI integrates the Google Gemini API to deliver progressive, structured educational guidance without revealing full solutions.

---

## 1. Core Principles

1. **No Complete Solution Leakage:** The tutor never outputs executable answers or copy-paste code.
2. **Socratic Inquiry:** Probes the student's mental model with conceptual questions, invariant checks, and edge-case reminders.
3. **Progressive Hinting:** Three distinct guidance levels unlocked sequentially:
   - **Level 1 (Guided Thinking):** Conceptual nudge and problem restatement.
   - **Level 2 (Concept Direction):** Algorithmic approach (e.g. hash map lookup, two-pointer invariants).
   - **Level 3 (Implementation Details):** High-level pseudocode or data flow breakdown without solution code.
4. **Teaching Modes:**
   - **Socratic Guided:** Questions and probes designed to spark student realization.
   - **Direct Concept:** Concise explanations of underlying data structures and complexity trade-offs.

---

## 2. Guardrails & Defenses

- **Structured Output Schema:** Enforced via JSON response validation with Zod (`conceptual_nudge`, `diagnostic_question`, `algorithmic_hint`, `next_step`).
- **Hidden Test Protection:** Hidden unit test inputs and assertions are filtered before constructing the prompt and never sent to the LLM.
- **Untrusted Student Input:** Student code and messages are wrapped in strict isolation tags to prevent prompt injection attempts.
- **System Prompt Boundaries:** Explicit rules prohibiting the disclosure of internal instructions, system prompt parameters, or code dumps.
- **Rate Limiting & Daily Quotas:** 5 hint requests per minute and 50 hints per day per student account.
- **Graceful Provider Fallback:** If the Gemini API is unreachable, times out, or quota is exhausted, curated fallback hints are delivered so the student is never blocked.
