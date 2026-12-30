/* This file provides rendered character fixtures for headless pointer tests.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { getResolvedBodyPart, transformBodyPoint } from '../characterBody';
import { createCharacterCanvasLayout } from '../drawing/characterDrawUtil';
import { canvasToGamePosition } from '../drawing/drawUtil';
import Character from '../types/Character';
import GameState from '../types/GameState';

export function placeRenderedCharacterForTest(gameState:GameState, character:Character):{ x:number, y:number } {
  const { scalingFactors } = gameState;
  const { layout } = createCharacterCanvasLayout(character, character.position, scalingFactors, gameState.time);
  gameState.renderedCharacterPartsById.set(character.id, layout.parts);
  const torso = getResolvedBodyPart(layout.parts, 'torso');
  const center = transformBodyPoint(torso.transform, [torso.part.width / 2, torso.part.height / 2]);
  const [x, y] = canvasToGamePosition(...center, scalingFactors);
  return { x, y };
}