import { describe, expect, it, vi } from 'vitest';

import { calcScalingFactorsForRect, canvasToGamePosition } from '@/game/drawing/drawUtil';
import { getItemCanvasRectInRoom } from '@/game/drawing/itemDrawUtil';
import { getCharacterCanvasRect } from '@/game/drawing/characterDrawUtil';
import { createGameState } from '@/game/gameUtil';
import levelText from '@/game/__tests__/fixtures/discovery-state.md?raw';
import { createRoomContentDisplayLayout } from '@/game/roomContentDisplayPositionUtil';
import { createCharacterKeyframeForTest } from '@/game/test/keyframeTestUtil';
import { placeRenderedCharacterForTest } from '@/game/test/renderedCharacterTestUtil';
import { createInitialTimelineSnapshot } from '@/game/timeline';
import { createDefaultCharacter } from '@/game/types/Character';
import { createDefaultItem } from '@/game/types/Item';
import { createDefaultRoom } from '@/game/types/Room';
import Timeline from '@/game/types/Timeline';
import { loadValidLevelForTest } from '@/levelLoading/__tests__/testLevelUtil';
import { findHoveredItem, findHoveredVisibleContent } from '../hoverStateUtil';
import { updateGameStateForMouseDown } from '../mouseDownHandler';
import { updateGameStateForMouseMove } from '../mouseMoveHandler';
import PlayerEventType from '../types/PlayerEventType';

describe('hoverStateUtil', () => {
  describe('updateGameStateForMouseMove()', () => {
    it('hovers a scaled item beyond the active room bounds before level completion', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:256, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:20, y:30, width:200, height:170 },
        occupancyGrid:{ columnCount:1, rowCount:1, occupiedCells:new Uint32Array([1]) }
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height - 0.1, z:0.85 };
      const item = { ...createDefaultItem(), id:'scaled-item', description:'Interactive.', position, imageScale:0.5 };
      const targetRoom = { ...room, items:[item] };
      const layout = createRoomContentDisplayLayout(targetRoom, []);
      const displayPosition = layout.itemLayoutById.get(item.id)?.displayPosition;
      expect(displayPosition).toBeDefined();
      const rect = getItemCanvasRectInRoom(item, displayPosition!, state.scalingFactors, state.imageSet);
      const [gameX, gameY] = canvasToGamePosition(rect.x + rect.width / 2, rect.y + rect.height / 2, state.scalingFactors);

      expect(gameY).toBeGreaterThan(room.rect.y + room.rect.height);
      const hoverState = { ...state, isLevelComplete:false, baseRooms:[targetRoom],
        timelineSnapshot:{ ...state.timelineSnapshot, activeRoom:targetRoom, rooms:[targetRoom], characters:[] } };
      hoverState.discoveryState.discoveredRoomIds.add(room.id);
      updateGameStateForMouseMove(hoverState, [], { type:PlayerEventType.MOUSEMOVE, x:gameX, y:gameY });

      expect(hoverState.hoveredItemId).toBe(item.id);
    });

    it('hovers a scaled item beyond its room bounds after level completion', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:256, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:20, y:30, width:200, height:170 },
        occupancyGrid:{ columnCount:1, rowCount:1, occupiedCells:new Uint32Array([1]) }
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height - 0.1, z:0.85 };
      const item = { ...createDefaultItem(), id:'scaled-item', description:'Interactive.', position, imageScale:0.5 };
      const targetRoom = { ...room, items:[item] };
      const layout = createRoomContentDisplayLayout(targetRoom, []);
      const displayPosition = layout.itemLayoutById.get(item.id)?.displayPosition;
      expect(displayPosition).toBeDefined();
      const rect = getItemCanvasRectInRoom(item, displayPosition!, state.scalingFactors, state.imageSet);
      const [gameX, gameY] = canvasToGamePosition(rect.x + rect.width / 2, rect.y + rect.height / 2, state.scalingFactors);

      expect(gameY).toBeGreaterThan(room.rect.y + room.rect.height);
      const hoverState = { ...state, isLevelComplete:true, baseRooms:[targetRoom],
        timelineSnapshot:{ ...state.timelineSnapshot, activeRoom:targetRoom, rooms:[targetRoom], characters:[] } };
      hoverState.discoveryState.discoveredRoomIds.add(room.id);
      updateGameStateForMouseMove(hoverState, [], { type:PlayerEventType.MOUSEMOVE, x:gameX, y:gameY });

      expect(hoverState.hoveredItemId).toBe(item.id);
    });
  });

  describe('findHoveredVisibleContent()', () => {
    it('lets an extended foreground limb win on artwork and exposes the item through its gaps', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      const character = { ...state.timelineSnapshot.activeCharacter, description:'Interactive.' };
      const item = { ...createDefaultItem(), id:'behind', description:'Interactive.',
        imageUrl:'/assets/items/back.png', imageScale:8, position:character.position };
      const limbUrl = '/assets/bodies/arm.png';
      const asset = { image:{ width:256, height:256, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:0, y:0, width:256, height:256 },
        occupancyGrid:{ columnCount:2, rowCount:1, occupiedCells:new Uint32Array([0b11]) } };
      vi.spyOn(state.imageSet, 'findImage').mockImplementation(url => url === limbUrl
        ? { ...asset, occupancyGrid:{ ...asset.occupancyGrid, occupiedCells:new Uint32Array([0b01]) } } : asset);
      const targetRoom = { ...room, items:[item] };
      state.timelineSnapshot.activeRoom = targetRoom;
      state.timelineSnapshot.rooms = state.timelineSnapshot.rooms.map(candidate => candidate.id === room.id ? targetRoom : candidate);
      const { x, y, width, height } = getItemCanvasRectInRoom(item, item.position, state.scalingFactors, state.imageSet);
      const [inkX, inkY] = canvasToGamePosition(x + width / 8, y + height / 2, state.scalingFactors);
      const [gapX, gapY] = canvasToGamePosition(x + width * 3 / 8, y + height / 2, state.scalingFactors);
      const base = getCharacterCanvasRect(character, character.position, state.scalingFactors, state.time);
      expect(x + width / 8).toBeLessThan(base.x);
      expect(findHoveredVisibleContent(state, [character], inkX, inkY)).toMatchObject({ item:{ id:item.id } });

      const limb = {
        part:{ ...character.rootBodyPart, kind:'nearArm' as const, width:width / 2, height, imageUrl:limbUrl },
        transform:{ horizontalX:1, horizontalY:0, verticalX:0, verticalY:1, translateX:x, translateY:y }
      };
      state.renderedCharacterPartsById.set(character.id, [limb]);
      expect(findHoveredVisibleContent(state, [character], inkX, inkY)).toMatchObject({ character:{ id:character.id } });
      expect(findHoveredVisibleContent(state, [character], gapX, gapY)).toMatchObject({ item:{ id:item.id } });

      updateGameStateForMouseMove(state, [character], { type:PlayerEventType.MOUSEMOVE, x:inkX, y:inkY });
      expect(state.hoveredCharacterId).toBe(character.id);
      expect(state.viewedItemIds.size).toBe(0);
      updateGameStateForMouseDown(state, [character], { type:PlayerEventType.MOUSEDOWN, x:inkX, y:inkY }, 100);
      expect(state.characterMetaTimeEffectsByCharacterId.get(character.id)).toEqual([
        expect.objectContaining({ kind:'characterSelection', startTime:100 })
      ]);

      state.renderedCharacterPartsById.set(character.id, [{
        ...limb, transform:{ ...limb.transform, translateX:x + width / 4 }
      }]);
      updateGameStateForMouseMove(state, [character], { type:PlayerEventType.MOUSEMOVE, x:inkX, y:inkY });
      expect(state.hoveredCharacterId).toBeNull();
      expect(state.hoveredItemId).toBe(item.id);
      expect(state.viewedItemIds).toEqual(new Set([item.id, item.title]));
      updateGameStateForMouseDown(state, [character], { type:PlayerEventType.MOUSEDOWN, x:inkX, y:inkY }, 200);
      expect(state.characterMetaTimeEffectsByCharacterId.get(character.id)).toHaveLength(1);
      updateGameStateForMouseMove(state, [character], { type:PlayerEventType.MOUSEMOVE, x:gapX, y:gapY });
      expect(state.hoveredCharacterId).toBe(character.id);
    });

    it('picks through empty cells of a scaled foreground unknown-item icon', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height, z:0.5 };
      const backItem = { ...createDefaultItem(), id:'behind', title:'Behind', description:'Interactive.',
        imageUrl:'/assets/items/back.png', imageScale:0.75, position };
      const frontItem = { ...backItem, id:'in-front', title:'In front', imageUrl:null };
      const backAsset = {
        image:{ width:256, height:640, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:90, y:27, width:128, height:512 },
        occupancyGrid:{ columnCount:2, rowCount:1, occupiedCells:new Uint32Array([0b11]) }
      };
      const frontAsset = { ...backAsset, occupancyGrid:{ ...backAsset.occupancyGrid, occupiedCells:new Uint32Array([0b10]) } };
      const findImage = vi.spyOn(state.imageSet, 'findImage').mockImplementation(url => {
        if (url === '/assets/ui/unknownItem.png') return frontAsset;
        return url === backItem.imageUrl ? backAsset : null;
      });
      const targetRoom = { ...room, items:[backItem, frontItem] };
      state.timelineSnapshot.activeRoom = targetRoom;
      const { itemLayoutById } = createRoomContentDisplayLayout(targetRoom, []);
      const frontPosition = itemLayoutById.get(frontItem.id)?.displayPosition;
      expect(frontPosition).toBeDefined();
      const frontRect = getItemCanvasRectInRoom(frontItem, frontPosition!, state.scalingFactors, state.imageSet);
      const backRect = getItemCanvasRectInRoom(backItem, position, state.scalingFactors, state.imageSet);
      const overlapTop = Math.max(frontRect.y, backRect.y);
      const overlapBottom = Math.min(frontRect.y + frontRect.height, backRect.y + backRect.height);
      expect(overlapBottom).toBeGreaterThan(overlapTop);
      const canvasY = (overlapTop + overlapBottom) / 2;
      const [gapX, gapY] = canvasToGamePosition(frontRect.x + frontRect.width / 4, canvasY, state.scalingFactors);
      const [inkX, inkY] = canvasToGamePosition(frontRect.x + frontRect.width * 0.75, canvasY, state.scalingFactors);

      updateGameStateForMouseMove(state, [], { type:PlayerEventType.MOUSEMOVE, x:gapX, y:gapY });
      expect(state.hoveredItemId).toBe(backItem.id);
      expect(state.viewedItemIds).toEqual(new Set([backItem.id, backItem.title]));
      expect(findImage).toHaveBeenCalledWith('/assets/ui/unknownItem.png');
      expect(findHoveredVisibleContent(state, [], inkX, inkY)).toMatchObject({ item:{ id:frontItem.id } });

      findImage.mockReturnValue({ ...frontAsset, visibleSourceRect:null, occupancyGrid:null });
      expect(findHoveredVisibleContent(state, [], inkX, inkY)).toBeNull();
      findImage.mockReturnValue(null);
      expect(findHoveredVisibleContent(state, [], inkX, inkY)).toBeNull();
    });

    it('hits an interactive item behind an overlapping decorative item', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 1000);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:512, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:0, y:0, width:256, height:512 },
        occupancyGrid:{ columnCount:1, rowCount:1, occupiedCells:new Uint32Array([1]) }
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height, z:0.5 };
      const backItem = { ...createDefaultItem(), id:'behind', description:'Interactive.', position };
      const frontItem = { ...backItem, id:'in-front' };
      const rect = getItemCanvasRectInRoom(backItem, position, state.scalingFactors, state.imageSet);
      const [x, y] = canvasToGamePosition(rect.x + rect.width / 2, rect.y + rect.height / 4, state.scalingFactors);

      state.timelineSnapshot.activeRoom = { ...room, items:[backItem, frontItem] };
      expect(findHoveredVisibleContent(state, [], x, y))
        .toMatchObject({ type:'item', item:{ id:frontItem.id } });
      state.timelineSnapshot.activeRoom = { ...room, items:[backItem, { ...frontItem, description:'' }] };
      expect(findHoveredVisibleContent(state, [], x, y))
        .toMatchObject({ type:'item', item:{ id:backItem.id } });
    });
  });

  it('only lets both handlers target another room’s rendered character after completion and discovery', () => {
    const state = createGameState(loadValidLevelForTest(levelText));
    state.scalingFactors = calcScalingFactorsForRect({ x:0, y:0, width:100, height:100 }, 1000, 1000);
    const { characters } = state.timelineSnapshot;
    const pat = characters.find(character => character.id === 'pat');
    expect(pat).toBeDefined();
    const point = placeRenderedCharacterForTest(state, pat!);
    const hover = { type:PlayerEventType.MOUSEMOVE, ...point };
    const press = { type:PlayerEventType.MOUSEDOWN, ...point };

    updateGameStateForMouseMove(state, characters, hover);
    updateGameStateForMouseDown(state, characters, press, 100);
    expect(state.hoveredCharacterId).toBeNull();
    expect(state.activeCharacterId).toBe('sam');

    state.isLevelComplete = true;
    updateGameStateForMouseMove(state, characters, hover);
    updateGameStateForMouseDown(state, characters, press, 200);
    expect(state.hoveredCharacterId).toBeNull();
    expect(state.activeCharacterId).toBe('sam');

    state.discoveryState.discoveredRoomIds.add('study');
    updateGameStateForMouseMove(state, characters, hover);
    expect(state.hoveredCharacterId).toBe('pat');
    updateGameStateForMouseDown(state, characters, press, 300);
    expect(state.activeCharacterId).toBe(state.hoveredCharacterId);
  });

  describe('findHoveredItem()', () => {
    it('does not resolve a retained hover ID to an invisible item without a layout', () => {
      const item = { ...createDefaultItem(), description:'An interactive item.', isVisible:false };
      const room = { ...createDefaultRoom(), items:[item] };

      expect(createRoomContentDisplayLayout(room, []).itemLayoutById.has(item.id)).toBe(false);
      expect(findHoveredItem([room], item.id, false, new Set([room.id]))).toBeNull();
    });

    it('keeps retained hover targets consistent with layouts when repeatedly seeking in both directions', () => {
      const item = { ...createDefaultItem(), description:'An interactive item.' };
      const room = { ...createDefaultRoom(), rect:{ x:0, y:0, width:10, height:10 }, items:[item] };
      const character = { ...createDefaultCharacter(), position:{ x:5, y:5, z:0 } };
      const characters = [{ ...createCharacterKeyframeForTest(), position:character.position }];
      const timeline:Timeline = {
        startTime:1000, endTime:2000,
        characterIds:[character.id], characterIdToI:{ [character.id]:0 }, roomIdToI:{ [room.id]:0 }, fadeMarkerTimes:[],
        keyframes:[
          { time:1000, characters, rooms:[{ items:[item], exits:[] }],
            fadeOutAmount:0, intertitle:null, backgroundImageUrl:null },
          { time:2000, characters, rooms:[{ items:[{ ...item, isVisible:false }], exits:[] }],
            fadeOutAmount:0, intertitle:null, backgroundImageUrl:null }
        ]
      };

      for (const time of [1000, 2000, 1500, 2000, 1000, 2000, 1000]) {
        const snapshot = createInitialTimelineSnapshot([character], [room], timeline, character.id, time, new Set());
        const target = findHoveredItem(snapshot.rooms, item.id, false, new Set([room.id]));
        const layout = createRoomContentDisplayLayout(snapshot.rooms[0], []);

        expect(target !== null).toBe(time < 2000);
        if (target) expect(layout.itemLayoutById.has(target.item.id)).toBe(true);
      }
    });
  });
});