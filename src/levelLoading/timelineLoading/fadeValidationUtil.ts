/* This file validates scene transitions in resolved itinerary order. */

import { assert, assertNonNullable } from "decent-portal";
import Activity from "../activityLoading/types/Activity";
import ErrorCollector from "../errorCollection/ErrorCollector";

type FadeTransition = {
  readonly direction:'in'|'out';
  readonly startTime:number;
  readonly endTime:number;
  readonly intertitle:string|null;
};

type SceneState = 'visible'|'black'|FadeTransition;

/** Derives and validates load-only transitions in resolved time and source order. */
export function collectFadeTransitions(activities:readonly Activity[], errors:ErrorCollector):readonly FadeTransition[]|null {
  const orderedFades = activities.filter(activity => activity.verb === 'fade')
    .sort((left, right) => left.startTime! - right.startTime! || left.lineI - right.lineI);
  let state:SceneState = orderedFades[0]?.parts.direction === 'in' ? 'black' : 'visible';
  const transitions:FadeTransition[] = [];

  for (const activity of orderedFades) {
    const { startTime, endTime } = activity;
    assertNonNullable(startTime);
    if (typeof state !== 'string' && state.endTime <= startTime) {
      state = state.direction === 'out' ? 'black' : 'visible';
    }
    const { direction, intertitle } = activity.parts;
    assert(direction === 'in' || direction === 'out');
    assertNonNullable(endTime);
    const reason = typeof state !== 'string' ? `it overlaps a fade ${state.direction} already in progress`
      : direction === 'out' && state === 'black' ? 'the scene is already black'
      : direction === 'in' && state === 'visible' ? 'the scene is already visible' : null;
    if (reason) {
      errors.addAtLine(`Can't fade ${direction} because ${reason}.`, activity.lineI);
      return null;
    }

    const transition:FadeTransition = { direction, startTime, endTime, intertitle:typeof intertitle === 'string' ? intertitle : null };
    transitions.push(transition);
    state = transition;
  }
  return transitions;
}