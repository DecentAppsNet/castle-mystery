import { afterEach, describe, expect, it } from 'vitest';
import { clearSeed } from '@/common/randUtil';
import { hasTag } from '@/common/tagCharUtil';
import { createAnswerSet } from '@/conclusions';
import ClozeBlank from '@/conclusions/types/ClozeBlank';
import { createDefaultConclusion } from '@/conclusions/types/Conclusion';
import { Codes, getHintText } from '../instructionUtil';

function createGuess(incorrectGuessCount:number, selections:readonly string[], correctForFirst:number, prefix:string = '') {
  const answerSet = createAnswerSet([...new Set(selections), 'Not selected'], 'test');
  const blanks:ClozeBlank[] = selections.map((selection, blankI) => {
    const playerAnswerIndex = answerSet.answers.indexOf(selection);
    return { type:'blank', answerSet, playerAnswerIndex,
      correctAnswerIndexes:[blankI < correctForFirst ? playerAnswerIndex : answerSet.answers.length - 1] };
  });
  return { ...createDefaultConclusion(), incorrectGuessCount, parts:[{ type:'text' as const, text:prefix }, ...blanks] };
}

const analyticalPrefixes = [
  'I saw ', 'I heard ', 'The note named ', 'The witness recalled ', 'The records mentioned ',
  'The detective remembered ', 'The report identified ', 'The letter pointed to '
];

function analyticalCodesFor(selections:readonly string[], correctForFirst:number):Set<Codes> {
  const codes = Object.values(Codes).filter((code):code is Codes => typeof code === 'number');
  const hints = analyticalPrefixes.map(prefix => getHintText(createGuess(3, selections, correctForFirst, prefix), 'experimenter'));
  return new Set(codes.filter(code => hints.some(hint => hasTag(hint, code))));
}

afterEach(clearSeed);

describe('getHintText()', () => {
  it.each([
    { incorrectGuessCount:0, blankCount:1, correctCount:0, code:Codes.SINGLE_FALSE },
    { incorrectGuessCount:3, blankCount:1, correctCount:0, code:Codes.SINGLE_FALSE },
    { incorrectGuessCount:0, blankCount:2, correctCount:1, code:Codes.MILD_TWO_BLANKS },
    { incorrectGuessCount:0, blankCount:3, correctCount:0, code:Codes.MILD },
    { incorrectGuessCount:1, blankCount:2, correctCount:0, code:Codes.MILD_TWO_BLANKS },
    { incorrectGuessCount:1, blankCount:3, correctCount:0, code:Codes.MODERATE_ALL_FALSE },
    { incorrectGuessCount:1, blankCount:3, correctCount:1, code:Codes.MODERATE_MOST_FALSE },
    { incorrectGuessCount:1, blankCount:3, correctCount:2, code:Codes.MODERATE_MOST_TRUE },
    { incorrectGuessCount:1, blankCount:4, correctCount:2, code:Codes.MILD },
    { incorrectGuessCount:1, blankCount:6, correctCount:3, code:Codes.MODERATE_HALF_TRUE },
    { incorrectGuessCount:2, blankCount:2, correctCount:0, code:Codes.GENEROUS_ALL_FALSE },
    { incorrectGuessCount:2, blankCount:2, correctCount:1, code:Codes.GENEROUS_ONE_OF_TWO_TRUE },
    { incorrectGuessCount:2, blankCount:3, correctCount:1, code:Codes.GENEROUS_ONE_TRUE },
    { incorrectGuessCount:2, blankCount:4, correctCount:2, code:Codes.GENEROUS_HALF_TRUE },
    { incorrectGuessCount:2, blankCount:5, correctCount:2, code:Codes.GENEROUS_MOST_FALSE },
    { incorrectGuessCount:2, blankCount:3, correctCount:2, code:Codes.GENEROUS_MOST_TRUE },
    { incorrectGuessCount:3, blankCount:3, correctCount:0, code:Codes.GENEROUS_ALL_FALSE },
    { incorrectGuessCount:4, blankCount:3, correctCount:1, code:Codes.GENEROUS_ONE_TRUE },
  ])('selects hint $code after $incorrectGuessCount failures with $correctCount of $blankCount correct',
    ({ incorrectGuessCount, blankCount, correctCount, code }) => {
      const selections = ['Alice', 'Bob', 'Carol', 'Dan', 'Eve', 'Frank'].slice(0, blankCount);
      expect(hasTag(getHintText(createGuess(incorrectGuessCount, selections, correctCount), 'experimenter'), code)).toBe(true);
    });

  it('counts a repeated selection as a mistake even when both blanks accept it', () => {
    const guess = createGuess(2, ['ALICE', 'ALICE'], 2);
    expect(hasTag(getHintText(guess, 'experimenter'), Codes.GENEROUS_ONE_OF_TWO_TRUE)).toBe(true);
  });

  it('caps late hints at the level allowed by the epistemic style', () => {
    const guess = createGuess(3, ['CAT', 'CAR', 'BOAT', 'BAT'], 2);
    expect(hasTag(getHintText(guess, 'purist'), Codes.MILD)).toBe(true);
    expect(hasTag(getHintText(guess, 'reasoner'), Codes.GENEROUS_HALF_TRUE)).toBe(true);
  });

  it('offers common-letter hints for either answer group when each has a shared letter', () => {
    expect(analyticalCodesFor(['CAT', 'CAR', 'BOAT', 'BAT'], 2))
      .toEqual(new Set([Codes.ANALYTICAL_TRUE_COMMON, Codes.ANALYTICAL_FALSE_COMMON]));
  });

  it('offers unused-letter hints for either answer group when neither has a shared letter', () => {
    expect(analyticalCodesFor(['CAT', 'DOG', 'EEL', 'PIG'], 2))
      .toEqual(new Set([Codes.ANALYTICAL_TRUE_UNUSED, Codes.ANALYTICAL_FALSE_UNUSED]));
  });

  it('offers no letter generalization when each group covers A–Z but shares no letter', () => {
    expect(analyticalCodesFor(['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', 'ACEGIKMOQSUWY', 'BDFHJLNPRTVXZ'], 2))
      .toEqual(new Set([Codes.ANALYTICAL_TRUE_NO_GENERALIZATION, Codes.ANALYTICAL_FALSE_NO_GENERALIZATION]));
  });

  it('treats shared lowercase letters as common letters', () => {
    expect(analyticalCodesFor(['Crane', 'Slate', 'Maple', 'Grape'], 2))
      .toEqual(new Set([Codes.ANALYTICAL_TRUE_COMMON, Codes.ANALYTICAL_FALSE_COMMON]));
  });

  it('groups a repeated selection with the mistakes when analyzing letters', () => {
    expect(analyticalCodesFor(['ALICE', 'ALICE', 'XYZ'], 2))
      .toEqual(new Set([Codes.ANALYTICAL_TRUE_COMMON, Codes.ANALYTICAL_FALSE_UNUSED]));
  });
});