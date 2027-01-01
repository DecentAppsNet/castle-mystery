/* This file creates animated give-item transfer effects between characters.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clamp, interpolateNumberPair } from "@/common/numberUtil";
import { drawItemAtCanvasPositionInRoom } from "@/game/drawing/itemDrawUtil";
import { CharacterOwnedItemPlacement, INVENTORY, LEFT_HAND } from "@/game/itemOwnershipUtil";
import Item, { duplicateItem } from "@/game/types/Item";
import ScalingFactors from "@/game/types/ScalingFactors";
import { assertNonNullable } from "decent-portal";
import ItemTransferEffect from "./types/ItemTransferEffect";
import EffectDrawCall from "./types/EffectDrawCall";

const GIVE_EFFECT_TIME = 500;

type CharacterDrawCall = Extract<EffectDrawCall, { stage:'beforeCharacter'|'afterCharacter' }>;

function _handleCharacterGive(drawCall:CharacterDrawCall, item:Item, sourcePlacement:CharacterOwnedItemPlacement,
    receivingCharacterId:string, startTime:number, endTime:number, scalingFactors:ScalingFactors,
    time:number, context:CanvasRenderingContext2D):void {
  // Resolve both endpoints from current room-local character anatomy.
  const sourceAnatomy = drawCall.characterContext.characterAnatomy;
  const destinationAnatomy = drawCall.characterContext.characterAnatomyById.get(receivingCharacterId);
  assertNonNullable(destinationAnatomy, `missing anatomy for receiving character ${receivingCharacterId}`);
  const source = sourceAnatomy.characterCenterCanvasPoint;
  const destination = destinationAnatomy.characterCenterCanvasPoint;
  const progress = clamp((time - startTime) / (endTime - startTime), 0, 1);
  const animated = interpolateNumberPair(source, destination, progress);

  // Directly draw inventory items only after the giving character.
  if (sourcePlacement === INVENTORY) {
    if (drawCall.stage === 'beforeCharacter') return;
    drawItemAtCanvasPositionInRoom(item, animated[0], animated[1], scalingFactors, context,
      drawCall.characterContext.imageSet);
  }

}

function _handleGive(drawCall:EffectDrawCall, item:Item, sourcePlacement:CharacterOwnedItemPlacement,
    receivingCharacterId:string, startTime:number, endTime:number, scalingFactors:ScalingFactors,
    time:number, context:CanvasRenderingContext2D):void {
  if (drawCall.stage === 'beforeCharacter' || drawCall.stage === 'afterCharacter') {
    return _handleCharacterGive(drawCall, item, sourcePlacement, receivingCharacterId, startTime,
      endTime, scalingFactors, time, context);
  }
}

/** Creates an item effect that moves from its giver placement to a receiving character's center. */
export function createGiveEffect(item:Item, sourcePlacement:CharacterOwnedItemPlacement,
    receivingCharacterId:string, startTime:number):ItemTransferEffect {
  const endTime = startTime + GIVE_EFFECT_TIME;
  const effectItem = duplicateItem(item);
  return {
    kind:'giveItem',
    itemId:item.id,
    startTime,
    endTime,
    anatomyHandler:sourcePlacement === INVENTORY ? null : (context, time) => {
      if (time < startTime || time > endTime) return [];
      const destination = context.baseCharacterCenterById.get(receivingCharacterId);
      assertNonNullable(destination, `missing base center for receiving character ${receivingCharacterId}`);
      return [{
        spriteKind:sourcePlacement === LEFT_HAND ? context.leftHandPartKind
          : context.leftHandPartKind === 'nearHand' ? 'farHand' : 'nearHand',
        transformType:'deferredHandDisplacement',
        destinationCanvasPoint:destination,
        weight:clamp((time - startTime) / (endTime - startTime), 0, 1)
      }];
    },
    drawHandler:sourcePlacement !== INVENTORY ? null : (drawCall, scalingFactors, time, _metaTime, context) =>
      _handleGive(drawCall, effectItem, sourcePlacement, receivingCharacterId, startTime, endTime,
        scalingFactors, time, context)
  };
}
