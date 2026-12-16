import { describe, expect, it } from 'vitest';
import { createLayout, findControlAtPoint, updateControlRect } from '@/canvasControls';
import { calcBottomControlGeometry } from '..';

describe('bottom canvas control hit targets', () => {
  it('keeps playback and timeline separately hittable on a narrow canvas', () => {
    const layout = createLayout(20, 600);
    const { playbackRect, sliderRect, centerY } = calcBottomControlGeometry(layout.canvasWidth, layout.canvasHeight);
    updateControlRect('playPause', playbackRect, layout);
    updateControlRect('timeSlider', sliderRect, layout);

    const playbackRight = playbackRect.x + playbackRect.width;
    expect(playbackRight).toBeLessThan(sliderRect.x);
    expect(findControlAtPoint(layout, playbackRect.x + playbackRect.width / 2, centerY)).toBe('playPause');
    expect(findControlAtPoint(layout, (playbackRight + sliderRect.x) / 2, centerY)).toBeNull();
    expect(findControlAtPoint(layout, sliderRect.x + sliderRect.width / 2, centerY)).toBe('timeSlider');
  });
});