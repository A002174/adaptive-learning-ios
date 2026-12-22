import { Activity } from './types';

export type ObjectiveResult = { correct: boolean; expected: string };

/** Deterministic local scoring only; rubric/open responses never become verified. */
export function evaluateObjective(activity: Activity, answer: string): ObjectiveResult {
  const assessment = activity.assessment;
  if (!assessment || assessment.method !== 'objective') return { correct: false, expected: '' };
  const normalized = answer.trim().toLocaleLowerCase();
  const correct = assessment.correctOptionIds.includes(answer)
    || assessment.acceptedAnswers.some((candidate) => candidate.toLocaleLowerCase() === normalized);
  const optionText = assessment.correctOptionIds
    .map((id) => activity.options.find((option) => option.id === id)?.text)
    .filter((value): value is string => Boolean(value));
  return { correct, expected: [...optionText, ...assessment.acceptedAnswers].join(' · ') };
}
