const PlayerEventType = {
  CHANGE_TIME:"ChangeTime",
  NEXT_CHARACTER:"NextCharacter",
  PLAY_PAUSE:"PlayPause",
  MOUSEDOWN:"MouseDown",
  MOUSEMOVE:"MouseMove",
  MOUSEUP:"MouseUp",
  MOUSEWHEEL:"MouseWheel"
} as const;

type PlayerEventType = typeof PlayerEventType[keyof typeof PlayerEventType];

export default PlayerEventType;
