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
    expect(level.timeline).toMatchObject({ startTime:0, endTime:14_000, fadeMarkerTimes:[1_500, 6_500, 12_500] });
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Morning', backgroundImageUrl:null });

    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
    updateGameState(gameState, [], 3_000, 1);
    const beforeFade = gameState.timelineSnapshot.activeCharacter.position.x;
    updateGameState(gameState, [], 3_200, 1);
    expect(gameState.time).toBe(3_100);
    expect(gameState.timelineSnapshot.fadeOutAmount).toBeCloseTo(0.025);
    expect(gameState.timelineSnapshot.activeCharacter.position.x).toBeGreaterThan(beforeFade);

    updateGameState(gameState, [], 7_600, 1);
    expect(gameState.time).toBe(7_500);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:null, activeRoom:{ id:'hall' }, activeCharacter:{ facingDirection:'left' } });

    updateGameState(gameState, [], 8_100, 1);
    expect(gameState.time).toBe(8_000);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:nightUrl, activeRoom:{ id:'closet' } });

    updateGameState(gameState, [], 9_100, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0.5, intertitle:'Later that day', backgroundImageUrl:nightUrl });
    updateGameState(gameState, [], 10_100, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0, intertitle:null, backgroundImageUrl:nightUrl });

    updateGameState(gameState, [], 14_100, 1);
    expect(gameState.time).toBe(14_000);
    expect(gameState.isPlaying).toBe(false);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'The end', backgroundImageUrl:nightUrl });

    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:7_999.5 }], 14_200, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day',
      backgroundImageUrl:null, activeRoom:{ id:'hall' } });
    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:2_000 }], 14_300, 1);
    expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0.5, intertitle:'Morning', backgroundImageUrl:null });
  });
});