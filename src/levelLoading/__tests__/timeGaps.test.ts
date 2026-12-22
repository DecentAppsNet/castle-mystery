import { describe, expect, it } from 'vitest';

import { createGameState } from '@/game/gameUtil';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import PlayerEventType from '@/game/playerEvents/types/PlayerEventType';
import timeGapsText from './fixtures/time-gaps.md?raw';
import { loadValidLevelForTest } from './testLevelUtil';

describe('time gaps', () => {
  it('preserves story time and resolves the same scenes during playback and reverse seeks', () => {
    const level = loadValidLevelForTest(timeGapsText, 'time-gaps.md');
    const gameState = createGameState(level);
    const nightUrl = '/assets/backgrounds/nightSky.png';

    expect(level.backgroundImageUrl).toBe('/assets/backgrounds/daySky.png');
    expect(level.activityBackgroundImageUrls).toEqual([nightUrl]);
    expect(level.timeline).toMatchObject({ startTime:0, endTime:8_500, fadeMarkerTimes:[750, 4_750, 8_250] });
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Morning', backgroundImageUrl:null });

    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
    updateGameState(gameState, [], 3_000, 1);
    const beforeFade = gameState.timelineSnapshot.activeCharacter.position.x;
    updateGameState(gameState, [], 3_200, 1);
    expect(gameState.time).toBe(3_100);
    expect(gameState.timelineSnapshot.fadeOutAmount).toBeCloseTo(0.05);
    expect(gameState.timelineSnapshot.activeCharacter.position.x).toBeGreaterThan(beforeFade);

    updateGameState(gameState, [], 5_600, 1);
    expect(gameState.time).toBe(5_500);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:null, activeRoom:{ id:'hall' }, activeCharacter:{ facingDirection:'left' } });

    updateGameState(gameState, [], 6_100, 1);
    expect(gameState.time).toBe(6_000);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:nightUrl, activeRoom:{ id:'closet' } });

    updateGameState(gameState, [], 6_350, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0.5, intertitle:'Later that day', backgroundImageUrl:nightUrl });
    updateGameState(gameState, [], 6_600, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0, intertitle:null, backgroundImageUrl:nightUrl });

    updateGameState(gameState, [], 8_600, 1);
    expect(gameState.time).toBe(8_500);
    expect(gameState.isPlaying).toBe(false);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'The end', backgroundImageUrl:nightUrl });

    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:5_999.5 }], 8_700, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:null, activeRoom:{ id:'hall' } });
    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:1_500 }], 8_800, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0, intertitle:null, backgroundImageUrl:null });
  });
});