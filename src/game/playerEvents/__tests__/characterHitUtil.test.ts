import { expect, it, vi } from 'vitest';
import { createDefaultCharacterBody, createVisualBodyLayout, getResolvedBodyPart, transformBodyPoint } from '@/game/characterBody';
import ResolvedBodyPart from '@/game/characterBody/types/ResolvedBodyPart';
import { createCharacterCanvasLayout } from '@/game/drawing/characterDrawUtil';
import { calcScalingFactorsForRect } from '@/game/drawing/drawUtil';
import { createDefaultCharacter } from '@/game/types/Character';
import { ImageSet } from '@/imageLoading';
import { isCharacterPositionOccupied } from '../characterHitUtil';

it('picks the occupied side of a reflected and rotated bitmap without stretching its crop', () => {
  const angle = 0.7;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const resolved:ResolvedBodyPart = {
    part:{ ...createDefaultCharacterBody(), kind:'torso', width:10, height:10, imageUrl:'/assets/bodies/test.png' },
    transform:{ horizontalX:-cosine, horizontalY:-sine, verticalX:-sine, verticalY:cosine, translateX:83, translateY:91 }
  };
  const imageSet = new ImageSet();
  vi.spyOn(imageSet, 'findImage').mockReturnValue({
    image:{ width:10, height:10, close() {} }, punchMaskImage:null,
    visibleSourceRect:{ x:4, y:1, width:4, height:6 },
    occupancyGrid:{ columnCount:2, rowCount:2, occupiedCells:new Uint32Array([0b1001]) }
  });

  expect(isCharacterPositionOccupied([resolved], transformBodyPoint(resolved.transform, [4.5, 2]), imageSet)).toBe(true);
  expect(isCharacterPositionOccupied([resolved], transformBodyPoint(resolved.transform, [6.5, 2]), imageSet)).toBe(false);
  expect(isCharacterPositionOccupied([resolved], transformBodyPoint(resolved.transform, [1, 2]), imageSet)).toBe(false);
});

it('uses the vector-body head fit and continues past transparent or attachment-only parts', () => {
  const torso:ResolvedBodyPart = {
    part:{ ...createDefaultCharacterBody(), kind:'torso', width:10, height:10 },
    transform:{ horizontalX:1, horizontalY:0, verticalX:0, verticalY:1, translateX:30, translateY:30 }
  };
  const head:ResolvedBodyPart = { ...torso, part:{ ...torso.part, kind:'head', imageUrl:'/assets/bodies/head.png' } };
  const hand:ResolvedBodyPart = { ...torso, part:{ ...torso.part, kind:'nearHand', imageUrl:null, width:0, height:0 } };
  const imageSet = new ImageSet();
  const asset = { image:{ width:10, height:20, close() {} }, punchMaskImage:null,
    visibleSourceRect:{ x:0, y:0, width:10, height:20 },
    occupancyGrid:{ columnCount:2, rowCount:2, occupiedCells:new Uint32Array([0b1001]) } };
  const findImage = vi.spyOn(imageSet, 'findImage').mockReturnValue(asset);

  expect(isCharacterPositionOccupied([head, torso], [32, 27], imageSet)).toBe(true);
  expect(isCharacterPositionOccupied([head, torso], [38, 27], imageSet)).toBe(false);
  expect(isCharacterPositionOccupied([head, torso], [38, 32], imageSet)).toBe(true);
  expect(isCharacterPositionOccupied([hand, head, torso], [45, 45], imageSet)).toBe(false);

  findImage.mockReturnValue({ ...asset, visibleSourceRect:null, occupancyGrid:null });
  expect(isCharacterPositionOccupied([head], [32, 32], imageSet)).toBe(false);
  expect(isCharacterPositionOccupied([head, torso], [32, 32], imageSet)).toBe(true);
});

it('follows inherited torso motion and misses the arm’s vacated position', () => {
  const character = createDefaultCharacter();
  const scaling = calcScalingFactorsForRect({ x:0, y:0, width:100, height:100 }, 1000, 1000);
  const { layout } = createCharacterCanvasLayout(character, character.position, scaling, 0);
  const visual = createVisualBodyLayout(layout, [{ spriteKind:'torso', transformType:'rotate', rotateRadians:Math.PI }],
    character.facingDirection);
  const baseArm = getResolvedBodyPart(layout.parts, 'nearArm');
  const visualArm = getResolvedBodyPart(visual.parts, 'nearArm');
  const localCenter = [baseArm.part.width / 2, baseArm.part.height / 2] as const;
  const basePoint = transformBodyPoint(baseArm.transform, localCenter);
  const visualPoint = transformBodyPoint(visualArm.transform, localCenter);
  const imageSet = new ImageSet();

  expect(isCharacterPositionOccupied([baseArm], basePoint, imageSet)).toBe(true);
  expect(isCharacterPositionOccupied([visualArm], basePoint, imageSet)).toBe(false);
  expect(isCharacterPositionOccupied([visualArm], visualPoint, imageSet)).toBe(true);
});