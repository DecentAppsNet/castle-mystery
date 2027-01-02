const FIRST_REPEAT_DELAY_MS = 350;
const REPEAT_INTERVAL_MS = 90;

type KeyRepeatEvent = Pick<KeyboardEvent, 'code'|'repeat'|'timeStamp'>;

export function createKeyRepeatCheck() {
  const nextRepeatAtByCode = new Map<string, number>();

  return ({ code, repeat, timeStamp }:KeyRepeatEvent):boolean => {
    if (repeat) {
      const nextRepeatAt = nextRepeatAtByCode.get(code);
      if (nextRepeatAt === undefined || timeStamp < nextRepeatAt) return false;
    }

    nextRepeatAtByCode.set(code, timeStamp + (repeat ? REPEAT_INTERVAL_MS : FIRST_REPEAT_DELAY_MS));
    return true;
  };
}