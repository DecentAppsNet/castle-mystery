type EpistemicStyle = 'purist'|'reasoner'|'experimenter';

export function isValidEpistemicStyle(value:any):value is EpistemicStyle {
  if (typeof value !== 'string') return false;
  return (value === 'purist' || value === 'reasoner' || value === 'experimenter');
}

export default EpistemicStyle;