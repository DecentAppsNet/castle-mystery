import { describe, expect, it, vi } from 'vitest';
import { createDefaultPlayerSettings } from '@/settings/types/PlayerSettings';
import { loadPlayerSettings, setPlayerSettings } from '../playerSettings';
import { deleteByKey, getText, setText } from '../pathStore';

vi.mock('../pathStore', () => ({ deleteByKey:vi.fn(), getText:vi.fn(), setText:vi.fn() }));

describe('player settings persistence', () => {
  it('fills missing developer settings without replacing existing preferences', async () => {
    vi.mocked(getText).mockResolvedValueOnce(JSON.stringify({ showTimeOnSlider:true, epistemicStyle:'purist' }));
    expect(await loadPlayerSettings()).toEqual({ ...createDefaultPlayerSettings(), showTimeOnSlider:true, epistemicStyle:'purist' });
    expect(deleteByKey).not.toHaveBeenCalled();
  });

  it('round-trips developer settings that differ from their defaults', async () => {
    const defaults = createDefaultPlayerSettings();
    const settings = { ...defaults, drawReservedRects:true, drawCharacterDiagnostics:true,
      drawItemDiagnostics:true, drawFpsCounter:!defaults.drawFpsCounter };
    await setPlayerSettings(settings);
    expect(setText).toHaveBeenCalledExactlyOnceWith('/playerSettings.json', JSON.stringify(settings));
    vi.mocked(getText).mockResolvedValueOnce(JSON.stringify(settings));
    expect(await loadPlayerSettings()).toEqual(settings);
  });
});