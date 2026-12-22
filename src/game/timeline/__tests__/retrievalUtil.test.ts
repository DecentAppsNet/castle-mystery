import { describe, expect, it } from 'vitest';

import { createCharacterKeyframeForTest } from '@/game/test/keyframeTestUtil';
import TimelineKeyframe from '@/game/types/TimelineKeyframe';
import { findPrecedingKeyframe } from '../retrievalUtil';
import {
	createCharacterKeyframeAtTime,
	createKeyframeAtTime,
	createKeyframeAtTimeWithSourceIndex,
	findKeyframeForTime
} from '@/game/timeline';

function _createKeyframe(time:number, positions:Array<{ x:number, y:number, z:number }>):TimelineKeyframe {
	return {
		time,
		fadeOutAmount:0, intertitle:null, backgroundImageUrl:null,
		characters:positions.map(position => ({
			...createCharacterKeyframeForTest(),
			position
		})),
		rooms:[{ items:[], exits:[] }]
	};
}

describe('retrievalUtil', () => {
	describe('findPrecedingKeyframe()', () => {
		it('returns null for empty input', () => {
			expect(findPrecedingKeyframe([], 1000)).toBeNull();
		});

		it('returns null at the first keyframe', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, [])];

			expect(findPrecedingKeyframe(keyframes, 1000)).toBeNull();
		});

		it('excludes the keyframe at the exact requested time', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, [])];

			expect(findPrecedingKeyframe(keyframes, 2000)).toBe(keyframes[0]);
		});

		it('includes the first keyframe when the requested time is between keyframes', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, [])];

			expect(findPrecedingKeyframe(keyframes, 1500)).toBe(keyframes[0]);
		});

		it('returns the immediate predecessor between later keyframes', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, []), _createKeyframe(3000, [])];

			expect(findPrecedingKeyframe(keyframes, 2500)).toBe(keyframes[1]);
		});

		it('accepts the immediate predecessor when it matches the predicate', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, []), _createKeyframe(3000, [])];

			expect(findPrecedingKeyframe(keyframes, 2500, keyframe => keyframe.time === 2000)).toBe(keyframes[1]);
		});

		it('searches earlier keyframes when the immediate predecessor fails the predicate', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, []), _createKeyframe(3000, [])];

			expect(findPrecedingKeyframe(keyframes, 2500, keyframe => keyframe.time === 1000)).toBe(keyframes[0]);
		});

		it('returns null when no preceding keyframe matches the predicate', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, [])];

			expect(findPrecedingKeyframe(keyframes, 2000, keyframe => keyframe.time === 2000)).toBeNull();
		});

		it('returns the final keyframe after the last keyframe time', () => {
			const keyframes = [_createKeyframe(1000, []), _createKeyframe(2000, [])];

			expect(findPrecedingKeyframe(keyframes, 3000)).toBe(keyframes[1]);
		});
	});

	describe('fade sampling through both keyframe APIs', () => {
		it.each([0, 12])('interpolates opacity and steps titles with an end position of %i', endX => {
			const start = { ..._createKeyframe(1000, [{ x:0, y:0, z:0 }]), intertitle:'Later' };
			const black = { ..._createKeyframe(2000, [{ x:endX, y:0, z:0 }]), fadeOutAmount:1, intertitle:'Meanwhile' };
			const visible = _createKeyframe(3000, [{ x:endX, y:0, z:0 }]);
			const keyframes = [start, black, visible];
			const original = structuredClone(keyframes);

			for (const [time, fadeOutAmount, intertitle, sourceKeyframeI, positionX] of [
				[1000, 0, 'Later', 0, 0], [1250, 0.25, 'Later', 0, endX / 4],
				[2000, 1, 'Meanwhile', 1, endX], [2500, 0.5, 'Meanwhile', 1, endX],
				[3000, 0, null, 2, endX], [3500, 0, null, 2, endX],
				[2500, 0.5, 'Meanwhile', 1, endX], [1750, 0.75, 'Later', 0, endX * 0.75],
				[1000, 0, 'Later', 0, 0]
			] as const) {
				const sampled = createKeyframeAtTime(keyframes, time);
				const indexed = createKeyframeAtTimeWithSourceIndex(keyframes, time);

				expect(sampled).toMatchObject({ time, fadeOutAmount, intertitle });
				expect(sampled.characters[0].position.x).toBe(positionX);
				expect(indexed).toEqual({ keyframe:sampled, sourceKeyframeI });
			}

			const fadeOnly = createKeyframeAtTime(keyframes, 2500);
			expect(fadeOnly.characters).toBe(black.characters);
			expect(fadeOnly.rooms).toBe(black.rooms);
			expect(keyframes).toEqual(original);
		});
	});

	describe('createKeyframeAtTime()', () => {
		it('returns a snapshot with interpolated positions for characters that moved by the requested time', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }, { x:20, y:20, z:20 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }, { x:20, y:20, z:20 }])
			];

			const snapshot = createKeyframeAtTime(keyframes, 1500);

			expect(snapshot.characters[0]?.position).toEqual({ x:5, y:5, z:5 });
			expect(snapshot.characters[1]?.position).toEqual({ x:20, y:20, z:20 });
			expect(keyframes[0]?.characters[0]?.position).toEqual({ x:0, y:0, z:0 });
		});

		it('returns the last keyframe when the requested time is past the last keyframe', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const lastKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const keyframes = [firstKeyframe, lastKeyframe];

			const snapshot = createKeyframeAtTime(keyframes, 5000);

			expect(snapshot).toEqual({...lastKeyframe, time:5000});
		});

		it('returns the last keyframe when the requested time is on the last keyframe', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const lastKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const keyframes = [firstKeyframe, lastKeyframe];

			const snapshot = createKeyframeAtTime(keyframes, 2000);

			expect(snapshot).toEqual(lastKeyframe);
		});

		it('interpolates only the characters that moved when the requested time falls between keyframes', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:3, y:4, z:5 }, { x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:3, y:4, z:5 }, { x:10, y:10, z:10 }])
			];

			const snapshot = createKeyframeAtTime(keyframes, 1500);

			expect(snapshot).not.toBe(keyframes[0]);
			expect(snapshot.characters[0]?.position).toEqual({ x:3, y:4, z:5 });
			expect(snapshot.characters[1]?.position).toEqual({ x:5, y:5, z:5 });
			expect(snapshot.characters[1]?.position).not.toBe(keyframes[0].characters[1].position);
		});

    it('does not interpolate when no characters moved between keyframes', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:3, y:4, z:5 }, { x:0, y:0, z:10 }]),
				_createKeyframe(2000, [{ x:3, y:4, z:5 }, { x:0, y:0, z:10 }])
			];

			const snapshot = createKeyframeAtTime(keyframes, 1500);

			expect(snapshot).toEqual({...keyframes[0], time:1500});
			expect(snapshot.characters[0]?.position).toEqual({ x:3, y:4, z:5 });
			expect(snapshot.characters[1]?.position).toEqual({ x:0, y:0, z:10 });
		});
	});

	describe('createKeyframeAtTimeWithSourceIndex()', () => {
		it('returns the earlier source index with an interpolated keyframe between keyframes', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const result = createKeyframeAtTimeWithSourceIndex(keyframes, 1500);

			expect(result.sourceKeyframeI).toBe(0);
			expect(result.keyframe.characters[0].position).toEqual({ x:5, y:5, z:5 });
			expect(result.keyframe).toEqual(createKeyframeAtTime(keyframes, 1500));
		});

		it('returns the matching source index at the first keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const result = createKeyframeAtTimeWithSourceIndex(keyframes, 1000);

			expect(result.sourceKeyframeI).toBe(0);
			expect(result.keyframe).toEqual(createKeyframeAtTime(keyframes, 1000));
		});

		it('returns the matching source index at an intermediate keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }]),
				_createKeyframe(3000, [{ x:20, y:20, z:20 }])
			];

			const result = createKeyframeAtTimeWithSourceIndex(keyframes, 2000);

			expect(result.sourceKeyframeI).toBe(1);
			expect(result.keyframe).toEqual(createKeyframeAtTime(keyframes, 2000));
		});

		it('returns the matching source index at the last keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const result = createKeyframeAtTimeWithSourceIndex(keyframes, 2000);

			expect(result.sourceKeyframeI).toBe(1);
			expect(result.keyframe).toEqual(createKeyframeAtTime(keyframes, 2000));
		});

		it('returns the final source index after the last keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const result = createKeyframeAtTimeWithSourceIndex(keyframes, 5000);

			expect(result.sourceKeyframeI).toBe(1);
			expect(result.keyframe).toEqual(createKeyframeAtTime(keyframes, 5000));
		});
	});

	describe('createCharacterKeyframeAtTime()', () => {
		it('returns an interpolated character keyframe for the requested character at the requested time', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const snapshot = createCharacterKeyframeAtTime(keyframes, 0, 1500);

			expect(snapshot.position).toEqual({ x:5, y:5, z:5 });
			expect(keyframes[0]?.characters[0]?.position).toEqual({ x:0, y:0, z:0 });
		});

		it('returns the last character keyframe when the requested time is past the last keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const snapshot = createCharacterKeyframeAtTime(keyframes, 0, 5000);

			expect(snapshot).toBe(keyframes[1].characters[0]);
			expect(snapshot.position).toEqual({ x:10, y:10, z:10 });
		});

		it('returns the last character keyframe when the requested time is on the last keyframe', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }])
			];

			const snapshot = createCharacterKeyframeAtTime(keyframes, 0, 2000);

			expect(snapshot).toBe(keyframes[1].characters[0]);
			expect(snapshot.position).toEqual({ x:10, y:10, z:10 });
		});

		it('returns the earlier character keyframe when the requested time is between frames with no position change', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:7, y:8, z:9 }]),
				_createKeyframe(2000, [{ x:7, y:8, z:9 }])
			];

			const snapshot = createCharacterKeyframeAtTime(keyframes, 0, 1500);

			expect(snapshot).toBe(keyframes[0].characters[0]);
			expect(snapshot.position).toEqual({ x:7, y:8, z:9 });
		});
	});

	describe('findKeyframeForTime()', () => {
		it('returns the keyframe at or immediately before the requested time', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const secondKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const keyframes = [firstKeyframe, secondKeyframe];

			const keyframe = findKeyframeForTime(keyframes, 1500);

			expect(keyframe).toBe(firstKeyframe);
		});

		it('returns the only keyframe when the timeline has a single keyframe', () => {
			const onlyKeyframe = _createKeyframe(1000, [{ x:1, y:2, z:3 }]);

			const keyframe = findKeyframeForTime([onlyKeyframe], 1000);

			expect(keyframe).toBe(onlyKeyframe);
		});

		it('returns the matching keyframe when the requested time lands exactly on a later keyframe', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const secondKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const thirdKeyframe = _createKeyframe(3000, [{ x:20, y:20, z:20 }]);
			const keyframes = [firstKeyframe, secondKeyframe, thirdKeyframe];

			const keyframe = findKeyframeForTime(keyframes, 2000);

			expect(keyframe).toBe(secondKeyframe);
		});

		it('returns the first keyframe when the requested time lands exactly on the first keyframe', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const secondKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const keyframes = [firstKeyframe, secondKeyframe];

			const keyframe = findKeyframeForTime(keyframes, 1000);

			expect(keyframe).toBe(firstKeyframe);
		});

		it('returns the last keyframe when the requested time is after the final keyframe', () => {
			const firstKeyframe = _createKeyframe(1000, [{ x:0, y:0, z:0 }]);
			const secondKeyframe = _createKeyframe(2000, [{ x:10, y:10, z:10 }]);
			const thirdKeyframe = _createKeyframe(3000, [{ x:20, y:20, z:20 }]);
			const keyframes = [firstKeyframe, secondKeyframe, thirdKeyframe];

			const keyframe = findKeyframeForTime(keyframes, 5000);

			expect(keyframe).toBe(thirdKeyframe);
		});

		it('returns the nearest earlier keyframe when the requested time falls between later keyframes in a longer timeline', () => {
			const keyframes = [
				_createKeyframe(1000, [{ x:0, y:0, z:0 }]),
				_createKeyframe(2000, [{ x:10, y:10, z:10 }]),
				_createKeyframe(3000, [{ x:20, y:20, z:20 }]),
				_createKeyframe(4000, [{ x:30, y:30, z:30 }]),
				_createKeyframe(5000, [{ x:40, y:40, z:40 }])
			];

			const keyframe = findKeyframeForTime(keyframes, 3500);

			expect(keyframe).toBe(keyframes[2]);
		});
	});
});
