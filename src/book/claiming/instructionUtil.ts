/* This file generates conclusion page instructions and hints.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert } from 'decent-portal';
import { countConclusionMistakes, isConclusionMissingAnswers } from '@/conclusions';
import Conclusion from '@/conclusions/types/Conclusion';
import ClozeBlank from '@/conclusions/types/ClozeBlank';
import { randIntInRange, setSeed } from '@/common/randUtil';
import { toEnglishNumber } from '@/common/numberTextUtil';
import ClozePart from '@/conclusions/types/ClozePart';
import { tag } from '@/common/tagCharUtil';
import ClozeText from '@/conclusions/types/ClozeText';

/** @internal Exported for tests to identify message branches without matching prose. */
export enum Codes {
  SINGLE_FALSE,

  MILD_TWO_BLANKS,
  MILD,

  MODERATE_ALL_FALSE,
  MODERATE_MOST_FALSE,
  MODERATE_MOST_TRUE,
  MODERATE_HALF_TRUE,
  
  GENEROUS_ALL_FALSE,
  GENEROUS_HALF_TRUE,
  GENEROUS_MOST_FALSE,
  GENEROUS_MOST_TRUE,
  GENEROUS_ONE_OF_TWO_TRUE,
  GENEROUS_ONE_TRUE,

  ANALYTICAL_TRUE_COMMON,
  ANALYTICAL_TRUE_UNUSED,
  ANALYTICAL_TRUE_PERFECT_PANGRAM,
  ANALYTICAL_FALSE_COMMON,
  ANALYTICAL_FALSE_UNUSED,
  ANALYTICAL_FALSE_NO_GENERALIZATION,

  INSTRUCTION_COMPLETE,
  INSTRUCTION_FIRST_CLAIM,
  INSTRUCTION_FIRST_RETRY,
  INSTRUCTION_LATER_RETRY,
  INSTRUCTION_FILL_BLANKS
}

function _areAllBlanksEmpty(conclusion:Conclusion):boolean {
  return conclusion.parts.every(p => p.type !== 'blank' || (p as ClozeBlank).playerAnswerIndex === -1);
}

function _countBlanks(conclusion:Conclusion):number {
  let count = 0;
  conclusion.parts.forEach(p => { if (p.type === 'blank') ++count });
  return count;
}

function _isPartTrueAnswer(part:ClozePart):boolean {
  if (part.type !== 'blank') return false;
  const blankPart = part as ClozeBlank;
  return blankPart.correctAnswerIndexes.includes(blankPart.playerAnswerIndex);
}

function _countTrueAnswers(conclusion:Conclusion, blankCount:number):number {
  const mistakeCount = countConclusionMistakes(conclusion);
  assert(mistakeCount <= blankCount);
  return blankCount - mistakeCount;
}

function _getAnswerText(part:ClozeBlank):string {
  assert(part.type === 'blank');
  return part.answerSet.answers[part.playerAnswerIndex];
}

function _findAnswers(conclusion:Conclusion, includeTrue:boolean):[includedAnswers:string[], excludedAnswers:string[]] {
  const includedAnswers:string[] = [], excludedAnswers:string[] = [];
  conclusion.parts.forEach(p => {
    if (p.type !== 'blank') return;
    const isTrue = _isPartTrueAnswer(p);
    const answerText = _getAnswerText(p as ClozeBlank);
    if (isTrue === includeTrue) {
      includedAnswers.push(answerText);
    } else {
      excludedAnswers.push(answerText);
    }
  });
  return [includedAnswers, excludedAnswers];
}

function _chooseRandomText(texts:string[]):string {
  const choiceI = randIntInRange(0, texts.length);
  return texts[choiceI];
}

function _getMildHint(blankCount:number):string {
  const randNo = randIntInRange(0, 3);

  if (blankCount === 2) {
    const tagChar = tag(Codes.MILD_TWO_BLANKS);
    switch(randNo) {
      case 0: return `${tagChar}One or both of the answers were false.`;
      case 1: return  `${tagChar}At least one of the two answers was false.`;
      default: return `${tagChar}Both or just one of the answers were false.`;
    }
  }

  const tagChar = tag(Codes.MILD);
  switch(randNo) {
    case 0: return `${tagChar}At least one answer was false.`;
    case 1: return  `${tagChar}One or more answers were false.`;
    default: return `${tagChar}Your claim contained at least one false answer.`;
  }
}

function _initialCap(text:string):string {
  return text[0].toUpperCase() + text.substring(1);
}

function _getModerateHint(blankCount:number, trueCount:number):string {
  if (blankCount === 2) return _getMildHint(blankCount); // With only 2 blanks, easy to give too much away.
  
  const randNo = randIntInRange(0, 3);

  if (trueCount === 0) {
    const tagChar = tag(Codes.MODERATE_ALL_FALSE);
    switch(randNo) {
      case 0: return `${tagChar}All of your answers were false.`;
      case 1: return `${tagChar}None of your answers were true.`;
      default: return `${tagChar}Your claim claim was entirely false.`;
    }
  }

  const halfCount = blankCount / 2;
  if (trueCount < halfCount) {
    const tagChar = tag(Codes.MODERATE_MOST_FALSE);
    switch(randNo) {
      case 0: return `${tagChar}Most of your answers were false.`;
      case 1: return `${tagChar}More than half of your answers were false.`;
      default: return `${tagChar}Less than half of your answers were true.`;
    }
  }

  if (trueCount > halfCount) {
    const tagChar = tag(Codes.MODERATE_MOST_TRUE);
    switch(randNo) {
      case 0: return `${tagChar}Most of your answers were true.`;
      case 1: return `${tagChar}More than half of your answers were true.`;
      default: return `${tagChar}Less than half of your answers were false.`;
    }
  }

  assert(trueCount === halfCount);

  if (blankCount === 4) return _getMildHint(blankCount); // Too generous of a hint to announce exactly half (2).
  assert(blankCount >= 6); // Can't be 5, because incorrect guess count is an integer.
  const tagChar = tag(Codes.MODERATE_HALF_TRUE);
  switch(randNo) {
    case 0: return `${tagChar}Half of your answers were true.`;
    case 1: return `${tagChar}${_initialCap(toEnglishNumber(halfCount))} of your answers were true.`;
    default: return `${tagChar}Half of your answers were false.`;
  }
}

function _getGenerousHint(blankCount:number, trueCount:number):string {
  const randNo = randIntInRange(0, 3);

  if (trueCount === 0) {
    const tagChar = tag(Codes.GENEROUS_ALL_FALSE);
    switch(randNo) {
      case 0: return `${tagChar}Every answer in your claim was false.`;
      case 1: return `${tagChar}Not a single answer was true.`;
      default: return `${tagChar}Your claim contained no true answers.`;
    }
  }

  if (blankCount === 2) {
    assert(trueCount === 1);
    const tagChar = tag(Codes.GENEROUS_ONE_OF_TWO_TRUE);
    switch(randNo) {
      case 0: return `${tagChar}One of your answers was true.`;
      case 1: return `${tagChar}One of your answers was false`;
      default: return `${tagChar}One answer was true, and the other false.`;
    }
  }

  const halfCount = blankCount / 2;
  if (trueCount < halfCount) {
    if (trueCount === 1) {
      const tagChar = tag(Codes.GENEROUS_ONE_TRUE);
      switch(randNo) {
        case 0: return `${tagChar}One of your answers was true.`;
        case 1: return `${tagChar}All but one of your answers were false.`;
        default: return `${tagChar}You provided one true answer.`;
      }
    } else {
      const tagChar = tag(Codes.GENEROUS_MOST_FALSE);
      switch(randNo) {
        case 0: return `${tagChar}Most answers were false, but two or more were true.`;
        case 1: return `${tagChar}At least one answer was true, but most were false.`;
        default: return `${tagChar}More than half were false, with at least two true.`;
      }
    }
  }

  if (trueCount > halfCount) {
    const tagChar = tag(Codes.GENEROUS_MOST_TRUE);
    switch(randNo) {
      case 0: return `${tagChar}Most answers were true, but one or more were false.`;
      case 1: return `${tagChar}At least one answer was false, but most were true.`;
      default: return `${tagChar}More than half were true, with at least one false.`;
    }
  }

  assert(trueCount === halfCount);
  const tagChar = tag(Codes.GENEROUS_HALF_TRUE);
  switch(randNo) {
    case 0: return `${tagChar}Half of your answers were true.`;
    case 1: return `${tagChar}${_initialCap(toEnglishNumber(halfCount))} of your answers were false.`;
    default: return `${tagChar}Half of your answers were false.`;
  }
}

function _getSingleAnswerHint(_conclusion:Conclusion):string {
  const tagChar = tag(Codes.SINGLE_FALSE);
  switch(randIntInRange(0, 3)) {
    case 0: return `${tagChar}Your chosen answer was false.`;
    case 1: return `${tagChar}The claim's answer was false.`;
    default: return `${tagChar}The answer you provided was false.`;
  }
}

const LATIN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function _findCommonLetters(answers:string[]):string[] {
  const letters = new Set<string>();
  for(let i = 0; i < LATIN_ALPHABET.length; ++i) {
    const letter = LATIN_ALPHABET[i].toUpperCase();
    if (answers.every(a => a.indexOf(letter) !== -1)) letters.add(letter); 
  }
  return [...letters];
}

function _findUnusedLetters(answers:string[]):string[] {
  const letters = new Set<string>(LATIN_ALPHABET);
  answers.forEach(a => {
    for(let i = 0; i < a.length; ++i) {
      const letter = a[i].toUpperCase();
      letters.delete(letter);
    }
  });
  return [...letters];
}

function _findAllLetters(answers:string[]):string[] {
  const letters = new Set<string>();
  answers.forEach(a => {
    for(let i = 0; i < a.length; ++i) {
      const letter = a[i].toUpperCase();
      letters.add(letter);
    }
  });
  return [...letters];
}

function _createLetterArrayIntersection(a:string[], b:string[]):string[] {
  return a.filter(letterA => b.includes(letterA));
}

function _analyzeAnswers(includedAnswers:string[], excludedAnswers:string[], isTrue:boolean):string {
  let commonLetters = _findCommonLetters(includedAnswers);
  if (commonLetters.length) {
    // Favor common letters that are also found in excluded answers so that hints aren't as easy as marking a bingo card.
    const excludedAnswerLetters = _findAllLetters(excludedAnswers);
    const intersection = _createLetterArrayIntersection(commonLetters, excludedAnswerLetters);
    commonLetters = intersection.length ? intersection : commonLetters;
    
    const letter = _chooseRandomText(commonLetters);
    const tagChar = tag(isTrue ? Codes.ANALYTICAL_TRUE_COMMON : Codes.ANALYTICAL_FALSE_COMMON);
    return `${tagChar}each contained the letter “${letter}”`;
  }

  let unusedLetters = _findUnusedLetters(includedAnswers);
  if (unusedLetters.length) {
    // Favor letters that are also found in excluded answers, because otherwise, the hint is often worthless.
    const excludedAnswerLetters = _findAllLetters(excludedAnswers);
    const intersection = _createLetterArrayIntersection(unusedLetters, excludedAnswerLetters);
    unusedLetters = intersection.length ? intersection : unusedLetters;

    const letter = _chooseRandomText(unusedLetters);
    const tagChar = tag(isTrue ? Codes.ANALYTICAL_TRUE_UNUSED : Codes.ANALYTICAL_FALSE_UNUSED);
    return `${tagChar}none contained the letter “${letter}”`;
  }

  // Possible only under very contrived inputs like "Mr. Jock", "TV quiz PhD", "bags few lynx".
  const tagChar = tag(isTrue ? Codes.ANALYTICAL_TRUE_PERFECT_PANGRAM : Codes.ANALYTICAL_FALSE_NO_GENERALIZATION);
  return `${tagChar}no generalizations could be made`;
}

function _getAnalyticalHint(conclusion:Conclusion, blankCount:number, trueCount:number):string {
  // If all answers are false, an analytical hint provides no greater value.
  if (trueCount === 0) return _getGenerousHint(blankCount, trueCount); 

  const analyzeTrue = randIntInRange(0, 2) === 1; 
  const trueOrFalse = analyzeTrue ? 'true' : 'false';
  const [includedAnswers, excludedAnswers] = _findAnswers(conclusion, analyzeTrue);
  const analysis = _analyzeAnswers(includedAnswers, excludedAnswers, analyzeTrue);
  return `Of all ${trueOrFalse} answers, ${analysis}.`;
}

function _setConsistentRandomSeed(conclusion:Conclusion) {
  let seed = conclusion.incorrectGuessCount; // Allows variation in hints as more guesses are made.
  conclusion.parts.forEach(p => {
    if (p.type === 'text') seed += (p as ClozeText).text.length;
  });
  setSeed(seed);
}

export function getHintText(conclusion:Conclusion):string {
  assert(!isConclusionMissingAnswers(conclusion)); // Only pass completed conclusions.
  _setConsistentRandomSeed(conclusion);

  const blankCount = _countBlanks(conclusion);
  assert(blankCount > 0);
  if (blankCount === 1) return _getSingleAnswerHint(conclusion);
  const trueCount = _countTrueAnswers(conclusion, blankCount);

  switch(conclusion.incorrectGuessCount) {
    case 0: return _getMildHint(blankCount);
    case 1: return _getModerateHint(blankCount, trueCount);
    case 2: return _getGenerousHint(blankCount, trueCount);
    default: 
     // Alternate between analytical and generous hints. The former, while more precise, can be annoying for someone 
     // trying to guess with conventional solving. The intent of analytical hints is 1. to send a signal to the player that
     // their guessing implies they want to use a more abstract style of solving, and perhaps dissaude them from this style, or
     // 2. make the solution abstractly solvable, if that is what player wants. The effort in arriving at the solution may
     // be akin to completing a game of Mastermind, where a series of guesses are made and possibilities narrowed based on feedback.
     return (conclusion.incorrectGuessCount % 2 === 1) 
      ? _getAnalyticalHint(conclusion, blankCount, trueCount)
      : _getGenerousHint(blankCount, trueCount);
  }
}

export function getConclusionPageInstructionText(conclusion:Conclusion):string {
  // Completed conclusions no longer invite answer editing or another claim.
  if (conclusion.isComplete) return `${tag(Codes.INSTRUCTION_COMPLETE)}This conclusion is true.`;

  // Share the readiness check and distinguish first attempts from retries.
  if (!isConclusionMissingAnswers(conclusion)) {
    switch(conclusion.incorrectGuessCount) {
      case 0: return `${tag(Codes.INSTRUCTION_FIRST_CLAIM)}Claim this conclusion when you know truth.`;
      case 1: return `${tag(Codes.INSTRUCTION_FIRST_RETRY)}Claim when truth is known. No guessing needed.`;
      default: return `${tag(Codes.INSTRUCTION_LATER_RETRY)}Claim when truth is known from the story.`;
    }
  }

  if (!_areAllBlanksEmpty(conclusion) || !conclusion.lastGuessHintText) {
    return `${tag(Codes.INSTRUCTION_FILL_BLANKS)}Fill all remaining blanks of your claim.`;
  }

  // Player has not filled any blanks yet. Show a hint based on their last failed claim.
  return conclusion.lastGuessHintText;
}