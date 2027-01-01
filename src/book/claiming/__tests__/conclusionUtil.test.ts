import { describe, expect, it } from 'vitest';
import Conclusion, { createDefaultConclusion } from '@/conclusions/types/Conclusion';
import { areAllRequiredConclusionsComplete, countRemainingRequiredConclusions, countShameMarks } from '../conclusionUtil';

function _createConclusion(isComplete:boolean = false, isOptional:boolean = false, incorrectGuessCount:number = 0):Conclusion {
  return { ...createDefaultConclusion(), id:'test', title:'Test', isComplete, isOptional, incorrectGuessCount };
}

describe('conclusionUtil', () => {
  describe('countRemainingRequiredConclusions()', () => {
    it('counts no remaining conclusions in an empty chapter', () => {
      expect(countRemainingRequiredConclusions([])).toBe(0);
    });

    it('counts only incomplete required conclusions, including locked ones', () => {
      const locked = { ..._createConclusion(), isLocked:true };
      expect(countRemainingRequiredConclusions([_createConclusion(), locked,
        _createConclusion(true), _createConclusion(false, true), _createConclusion(true, true)])).toBe(2);
    });
  });

  describe('areAllRequiredConclusionsComplete()', () => {
    it('considers an empty chapter complete', () => {
      expect(areAllRequiredConclusionsComplete([])).toBe(true);
    });

    it('allows incomplete optional conclusions', () => {
      expect(areAllRequiredConclusionsComplete([_createConclusion(true), _createConclusion(false, true)])).toBe(true);
    });

    it('requires every required conclusion to be complete', () => {
      expect(areAllRequiredConclusionsComplete([_createConclusion(true), _createConclusion()])).toBe(false);
    });
  });

  describe('countShameMarks()', () => {
    it('counts zero marks without failures and one mark for a first failure', () => {
      expect(countShameMarks([])).toBe(0);
      expect(countShameMarks([_createConclusion()])).toBe(0);
      expect(countShameMarks([_createConclusion(), _createConclusion(false, false, 1)])).toBe(1);
    });

    it('sums all failed claims, including completed and optional conclusions', () => {
      expect(countShameMarks([_createConclusion(true, false, 2), _createConclusion(false, true, 4)])).toBe(6);
    });
  });
});