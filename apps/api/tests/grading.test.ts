import { describe, expect, it } from 'vitest';
import { gradeQuestion, computeScore } from '../src/modules/grading/grading.service.js';

describe('grading', () => {
  describe('gradeQuestion', () => {
    it('grades SINGLE_CHOICE correctly', () => {
      const correct = ['opt1'];
      expect(gradeQuestion('SINGLE_CHOICE', 1, correct, ['opt1']))
        .toEqual({ isCorrect: true, pointsAwarded: 1, correctOptionIds: correct });
      expect(gradeQuestion('SINGLE_CHOICE', 1, correct, ['opt2']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('SINGLE_CHOICE', 1, correct, ['opt1', 'opt2']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('SINGLE_CHOICE', 1, correct, []))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
    });

    it('grades TRUE_FALSE correctly', () => {
      const correct = ['optTrue'];
      expect(gradeQuestion('TRUE_FALSE', 1, correct, ['optTrue']))
        .toEqual({ isCorrect: true, pointsAwarded: 1, correctOptionIds: correct });
      expect(gradeQuestion('TRUE_FALSE', 1, correct, ['optFalse']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('TRUE_FALSE', 1, correct, ['optTrue', 'optFalse']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
    });

    it('grades MULTIPLE_CHOICE with all-or-nothing exact match', () => {
      const correct = ['opt1', 'opt3'];
      expect(gradeQuestion('MULTIPLE_CHOICE', 2, correct, ['opt1', 'opt3']))
        .toEqual({ isCorrect: true, pointsAwarded: 2, correctOptionIds: correct });
      expect(gradeQuestion('MULTIPLE_CHOICE', 2, correct, ['opt1']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('MULTIPLE_CHOICE', 2, correct, ['opt1', 'opt2']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('MULTIPLE_CHOICE', 2, correct, ['opt1', 'opt3', 'opt4']))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
      expect(gradeQuestion('MULTIPLE_CHOICE', 2, correct, []))
        .toEqual({ isCorrect: false, pointsAwarded: 0, correctOptionIds: correct });
    });
  });

  describe('computeScore', () => {
    it('computes 10‑point scale with two decimal rounding', () => {
      const questions = [{ points: 1 }, { points: 2 }, { points: 1 }];
      const results = [{ pointsAwarded: 1 }, { pointsAwarded: 0 }, { pointsAwarded: 1 }];
      expect(computeScore(questions, results)).toBe(5); // (2/4) * 10 = 5
    });

    it('returns 0 when total points is zero', () => {
      expect(computeScore([], [])).toBe(0);
    });

    it('rounds to two decimals', () => {
      const questions = [{ points: 3 }, { points: 6 }];
      const results = [{ pointsAwarded: 1 }, { pointsAwarded: 2 }];
      // (3/9) * 10 = 3.333333... → 3.33
      expect(computeScore(questions, results)).toBe(3.33);
    });
  });
});
