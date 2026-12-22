import { describe, expect, it } from 'vitest';
import { validateQuestionOptions } from '@icourses/validation';

describe('validateQuestionOptions', () => {
  const options = [{ content: 'A', isCorrect: true }, { content: 'B', isCorrect: false }];
  it('accepts valid single choice', () => expect(validateQuestionOptions('SINGLE_CHOICE', options)).toBeUndefined());
  it('requires one correct single choice option', () => expect(validateQuestionOptions('SINGLE_CHOICE', [{ content: 'A', isCorrect: false }, { content: 'B', isCorrect: false }])).toContain('exactly 1'));
  it('accepts multiple choice with one or more correct options', () => expect(validateQuestionOptions('MULTIPLE_CHOICE', options)).toBeUndefined());
  it('requires exactly two true false options', () => expect(validateQuestionOptions('TRUE_FALSE', options.slice(0, 1))).toContain('exactly 2'));
  it('requires one correct true false option', () => expect(validateQuestionOptions('TRUE_FALSE', [{ content: 'True', isCorrect: true }, { content: 'False', isCorrect: true }])).toContain('exactly 1'));
});
