import { SOCRATIC_SYSTEM_PROMPT } from '../prompts/socratic.prompt.js';
import { DIRECT_CONCEPT_SYSTEM_PROMPT } from '../prompts/directConcept.prompt.js';

export function buildTutorPrompt({
  problem,
  code,
  message,
  hintLevel,
  mode,
  history = [],
}) {
  const systemInstruction = mode === 'direct_concept'
    ? DIRECT_CONCEPT_SYSTEM_PROMPT
    : SOCRATIC_SYSTEM_PROMPT;

  const boundedHistory = Array.isArray(history)
    ? history.slice(-6).map((item) => {
        const studentMsg = item.student_message ? `Student: ${item.student_message}` : null;
        const tutorHint = item.response?.hint ? `Tutor (Level ${item.hint_level}): ${item.response.hint}` : null;
        return [studentMsg, tutorHint].filter(Boolean).join('\n');
      }).filter(Boolean).join('\n---\n')
    : '';

  const problemContext = [
    `Problem: ${problem.title || ''}`,
    `Difficulty: ${problem.difficulty || ''}`,
    `Topics: ${(problem.topics || []).join(', ')}`,
    `Description:\n${problem.description || ''}`,
    problem.constraints && problem.constraints.length > 0
      ? `Constraints:\n- ${problem.constraints.join('\n- ')}`
      : '',
    problem.examples && problem.examples.length > 0
      ? `Public Examples:\n${JSON.stringify(problem.examples, null, 2)}`
      : '',
  ].filter(Boolean).join('\n\n');

  const userContent = [
    `=== PROBLEM CONTEXT (TRUSTED) ===`,
    problemContext,
    '',
    `=== UNLOCKED HINT LEVEL ===`,
    `Requested Hint Level: ${hintLevel} (1: Guided Thinking, 2: Concept Direction, 3: Implementation Guidance)`,
    `Teaching Mode: ${mode}`,
    '',
    boundedHistory ? `=== RECENT INTERACTION HISTORY ===\n${boundedHistory}\n` : '',
    `=== STUDENT CURRENT CODE (UNTRUSTED DATA) ===`,
    code ? code : '# No code written yet',
    '',
    `=== STUDENT QUESTION (UNTRUSTED DATA) ===`,
    message ? message : 'I would like a hint to make progress on this problem.',
    '',
    `=== INSTRUCTION ===`,
    `Analyze the student's current code against the problem requirements. Deliver an educational response strictly adhering to Hint Level ${hintLevel} and Teaching Mode "${mode}". Return your response in JSON format.`,
  ].filter(Boolean).join('\n');

  return {
    systemInstruction,
    userContent,
  };
}
