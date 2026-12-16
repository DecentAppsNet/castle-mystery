/* This module groups player-event queue helpers used to accumulate and consume UI-driven game actions.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import ChangeTimeEvent from "./playerEvents/types/ChangeTimeEvent";
import PlayerEventType from "./playerEvents/types/PlayerEventType";
import PlayerEvent from "./playerEvents/types/PlayerEvent";
import PlayPauseEvent from "./playerEvents/types/PlayPauseEvent";
import MouseDownEvent from "./playerEvents/types/MouseDownEvent";
import MouseMoveEvent from "./playerEvents/types/MouseMoveEvent";
import MouseWheelEvent from "./playerEvents/types/MouseWheelEvent";
import NextCharacterEvent from "./playerEvents/types/NextCharacterEvent";

let thePlayerEvents:PlayerEvent[] = [];

function _replaceOrAddEventOfType(events:PlayerEvent[], newEvent:PlayerEvent) {
  let eventIndex = events.length - 1;
  for (; eventIndex >= 0; --eventIndex) {
    const { type } = events[eventIndex];
    if (type === newEvent.type || type === PlayerEventType.MOUSEDOWN || type === PlayerEventType.MOUSEUP) break;
  }
  if (events[eventIndex]?.type !== newEvent.type) {
    events.push(newEvent);
  } else if (newEvent.type === PlayerEventType.MOUSEWHEEL) {
    const existingEvent = events[eventIndex] as MouseWheelEvent;
    const wheelEvent = newEvent as MouseWheelEvent;
    events[eventIndex] = { ...existingEvent, deltaY:existingEvent.deltaY + wheelEvent.deltaY };
  } else {
    events[eventIndex] = newEvent;
  }
}

export function changeTime(time:number) {
  const event:ChangeTimeEvent = {type:PlayerEventType.CHANGE_TIME, time};
  _replaceOrAddEventOfType(thePlayerEvents, event);
}

export function playPause(isPlaying:boolean) {
  const event:PlayPauseEvent = {type:PlayerEventType.PLAY_PAUSE, isPlaying};
  _replaceOrAddEventOfType(thePlayerEvents, event);
}

export function nextCharacter() {
  const event:NextCharacterEvent = { type:PlayerEventType.NEXT_CHARACTER };
  _replaceOrAddEventOfType(thePlayerEvents, event);
}

export function mouseDown(x:number, y:number, scrubFraction?:number) {
  const event:MouseDownEvent = {type:PlayerEventType.MOUSEDOWN, x, y, scrubFraction};
  thePlayerEvents.push(event);
}

export function mouseMove(x:number, y:number, scrubFraction?:number, outsideCanvas = false) {
  const event:MouseMoveEvent = {type:PlayerEventType.MOUSEMOVE, x, y, scrubFraction, outsideCanvas};
  if (thePlayerEvents.at(-1)?.type === event.type) thePlayerEvents[thePlayerEvents.length - 1] = event;
  else thePlayerEvents.push(event);
}

export function mouseUp(x:number, y:number, outsideCanvas = false, releasedOverSlider = false) {
  const event:MouseMoveEvent = {type:PlayerEventType.MOUSEUP, x, y, outsideCanvas, releasedOverSlider};
  thePlayerEvents.push(event);
}

export function discardCanvasScrubEvents() {
  thePlayerEvents = thePlayerEvents.filter(event => !(event.type === PlayerEventType.MOUSEUP
    || ((event.type === PlayerEventType.MOUSEDOWN || event.type === PlayerEventType.MOUSEMOVE)
      && (event as MouseDownEvent | MouseMoveEvent).scrubFraction !== undefined)));
}

export function mouseWheel(deltaY:number) {
  const event:MouseWheelEvent = {type:PlayerEventType.MOUSEWHEEL, deltaY};
  _replaceOrAddEventOfType(thePlayerEvents, event);
}

export function popPlayerEvents():PlayerEvent[] {
  const events = thePlayerEvents;
  thePlayerEvents = [];
  return events;
}

export function clearPlayerEvents() {
  thePlayerEvents = [];
}