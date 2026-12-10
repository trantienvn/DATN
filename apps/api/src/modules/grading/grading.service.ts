import type { QuestionType } from '@prisma/client';

export interface GradingResult {
  isCorrect: boolean;
  pointsAwarded: number;
  correctOptionIds: string[];
}

export function gradeQuestion(
  questionType: QuestionType,
  questionPoints: number,
  correctOptionIds: string[],
  selectedOptionIds: string[]
): GradingResult {
  const correctSet = new Set(correctOptionIds);
  const selectedSet = new Set(selectedOptionIds);

  if (questionType === 'SINGLE_CHOICE' || questionType === 'TRUE_FALSE') {
    if (selectedSet.size > 1) return { isCorrect: false, pointsAwarded: 0, correctOptionIds };
    const firstSelected = [...selectedSet][0];
    const isCorrect = selectedSet.size === 1 && firstSelected !== undefined && correctSet.has(firstSelected);
    return { isCorrect, pointsAwarded: isCorrect ? questionPoints : 0, correctOptionIds };
  }

  // MULTIPLE_CHOICE: all-or-nothing exact match
  const isCorrect = correctSet.size === selectedSet.size &&
                    [...correctSet].every(id => selectedSet.has(id)) &&
                    [...selectedSet].every(id => correctSet.has(id));
  return { isCorrect, pointsAwarded: isCorrect ? questionPoints : 0, correctOptionIds };
}

export function computeScore(
  questions: Array<{ points: number }>,
  gradingResults: Array<{ pointsAwarded: number }>
): number {
  const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
  const earnedPoints = gradingResults.reduce((sum, r) => sum + r.pointsAwarded, 0);
  if (totalPoints === 0) return 0;
  return Math.round((earnedPoints / totalPoints) * 10 * 100) / 100; // 2 decimal places
}
