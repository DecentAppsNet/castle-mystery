/* This file validates and resolves scene changes during level loading. */

import { assert, assertNonNullable } from "decent-portal";
import TimelineKeyframe from "@/game/types/TimelineKeyframe";
import Activity from "../activityLoading/types/Activity";
import ErrorCollector from "../errorCollection/ErrorCollector";

type FadeTransition = {
  readonly direction:'in'|'out';
  readonly startTime:number;
  readonly endTime:number;
  readonly intertitle:string|null;
};

type SceneState = 'visible'|'black'|FadeTransition;
type BackgroundChange = { readonly time:number; readonly url:string };
type IntertitleChange = { readonly time:number; readonly text:string|null };
type SceneChanges = {
  readonly fadeTransitions:readonly FadeTransition[];
  readonly backgroundChanges:readonly BackgroundChange[];
  readonly intertitleChanges:readonly IntertitleChange[];
};

/** Derives and validates load-only transitions in resolved time and source order. */
export function collectSceneChanges(activities:readonly Activity[], errors:ErrorCollector):SceneChanges|null {
  const orderedSceneActivities = activities.filter(({ verb }) => verb === 'fade' || verb === 'teleports' || verb === 'set')
    .sort((left, right) => left.startTime! - right.startTime! || left.lineI - right.lineI);
  const firstFade = orderedSceneActivities.find(activity => activity.verb === 'fade');
  let state:SceneState = firstFade?.parts.direction === 'in' ? 'black' : 'visible';
  const fadeTransitions:FadeTransition[] = [];
  const backgroundChanges:BackgroundChange[] = [];
  const intertitleChanges:IntertitleChange[] = [];

  for (const activity of orderedSceneActivities) {
    const { startTime } = activity;
    assertNonNullable(startTime);
    if (typeof state !== 'string' && state.endTime <= startTime) {
      if (state.direction === 'in') intertitleChanges.push({ time:state.endTime, text:null });
      state = state.direction === 'out' ? 'black' : 'visible';
    }
    if (activity.verb === 'set' && activity.parts.settingName === 'intertitle') {
      const { settingText } = activity.parts;
      assert(typeof settingText === 'string');
      intertitleChanges.push({ time:startTime, text:settingText });
      continue;
    }
    // At a shared timestamp, source order decides whether fade-in has already started.
    if (activity.verb !== 'fade') {
      if (state !== 'black') {
        const operation = activity.verb === 'teleports' ? 'teleport' : 'set background';
        errors.addAtLine(`Can't ${operation} unless the scene is fully black.`, activity.lineI);
        return null;
      }
      if (activity.verb === 'set') {
        const url = activity.parts.backgroundImageUrl;
        assert(typeof url === 'string');
        backgroundChanges.push({ time:startTime, url });
      }
      continue;
    }
    const { direction, intertitle, fadeEndTime } = activity.parts;
    assert(direction === 'in' || direction === 'out');
    assert(typeof fadeEndTime === 'number');
    const reason = typeof state !== 'string' ? `it overlaps a fade ${state.direction} already in progress`
      : direction === 'out' && state === 'black' ? 'the scene is already black'
      : direction === 'in' && state === 'visible' ? 'the scene is already visible' : null;
    if (reason) {
      errors.addAtLine(`Can't fade ${direction} because ${reason}.`, activity.lineI);
      return null;
    }

    const transition:FadeTransition = {
      direction, startTime, endTime:fadeEndTime, intertitle:typeof intertitle === 'string' ? intertitle : null
    };
    fadeTransitions.push(transition);
    if (transition.intertitle !== null) {
      intertitleChanges.push({ time:startTime, text:transition.intertitle });
    }
    state = transition;
  }
  if (typeof state !== 'string' && state.direction === 'in') {
    intertitleChanges.push({ time:state.endTime, text:null });
  }
  return { fadeTransitions, backgroundChanges, intertitleChanges };
}

export function resolveBackgroundKeyframes(keyframes:readonly TimelineKeyframe[], changes:readonly BackgroundChange[]):void {
  if (!changes.length) return;
  let changeI = 0;
  let backgroundImageUrl:string|null = null;
  for (const keyframe of keyframes) {
    while (changeI < changes.length && changes[changeI].time <= keyframe.time) {
      backgroundImageUrl = changes[changeI++].url;
    }
    keyframe.backgroundImageUrl = backgroundImageUrl;
  }
}

export function collectFadeMarkerTimes(transitions:readonly FadeTransition[], startTime:number, endTime:number):number[] {
  const markerTimes:number[] = [];
  let outStart = startTime;
  for (const transition of transitions) {
    if (transition.direction === 'out') outStart = transition.startTime;
    else markerTimes.push((outStart + transition.endTime) / 2);
  }
  if (transitions.at(-1)?.direction === 'out') markerTimes.push((outStart + endTime) / 2);
  return markerTimes;
}

/** Applies validated fades after all keyframe edits, including insertion of fade boundaries. */
export function resolveFadeKeyframes(keyframes:readonly TimelineKeyframe[], transitions:readonly FadeTransition[],
    intertitleChanges:readonly IntertitleChange[]):void {
  if (!transitions.length && !intertitleChanges.length) return;

  const openingFade = transitions[0]?.direction === 'in' ? transitions[0] : null;
  let restingOpacity = openingFade ? 1 : 0;
  let intertitle = openingFade?.intertitle ?? null;
  let intertitleI = 0;
  let transitionI = 0;
  for (const keyframe of keyframes) {
    const { time } = keyframe;
    let transition = transitions[transitionI];
    while (transition && transition.endTime <= time) {
      restingOpacity = transition.direction === 'out' ? 1 : 0;
      transition = transitions[++transitionI];
    }
    while (intertitleI < intertitleChanges.length && intertitleChanges[intertitleI].time <= time) {
      intertitle = intertitleChanges[intertitleI++].text;
    }

    let opacity = restingOpacity;
    if (transition && time >= transition.startTime) {
      const progress = (time - transition.startTime) / (transition.endTime - transition.startTime);
      opacity = transition.direction === 'out' ? progress : 1 - progress;
    }
    keyframe.fadeOutAmount = opacity;
    keyframe.intertitle = intertitle;
  }
}