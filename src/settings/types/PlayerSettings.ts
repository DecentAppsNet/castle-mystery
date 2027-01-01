import EpistemicStyle, { isValidEpistemicStyle } from "./EpistemicStyle";

// Keep this flat, with names of members matching setting names in SettingRowMapping.
// To simplify version migration in persistence, additive updates will be made, and names of members should stay the same.
type PlayerSettings = {
  showTimeOnSlider:boolean,
  epistemicStyle:EpistemicStyle
}

export function createDefaultPlayerSettings():PlayerSettings {
  return { showTimeOnSlider:false, epistemicStyle:'reasoner' };
}

export function duplicatePlayerSettings(from:PlayerSettings) {
  return {...from};
}

export function isValidPlayerSettings(value:unknown):value is PlayerSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const s = value as Partial<PlayerSettings>;
  if (typeof s.showTimeOnSlider !== 'boolean') return false;
  if (!isValidEpistemicStyle(s.epistemicStyle)) return false;
  return true;
}

export default PlayerSettings;