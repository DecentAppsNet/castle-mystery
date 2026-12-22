/* This file schedules parsed activities into resolved timeline keyframes.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert, assertNonNullable } from "decent-portal";

import Level from "../types/Level";
import Timeline from "@/game/types/Timeline";
import { findLastActivityEndTime, isActivityRelativeTimestamp, sortActivitiesAfterStartTimeAssignment } from "../activityLoading";
import { scheduleAppearsActivity } from "../activityLoading/activitySchedulers/appearsScheduler";
import { scheduleAtActivity, validateAtActivities } from "../activityLoading/activitySchedulers/atScheduler";
import { scheduleBecomesActivity } from "../activityLoading/activitySchedulers/becomesScheduler";
import { scheduleDropsActivity } from "../activityLoading/activitySchedulers/dropsScheduler";
import { scheduleEmitsActivity } from "../activityLoading/activitySchedulers/emitsScheduler";
import { scheduleFacesActivity } from "../activityLoading/activitySchedulers/facesScheduler";
import { scheduleFadeActivity } from "../activityLoading/activitySchedulers/fadeScheduler";
import { scheduleGivesActivity } from "../activityLoading/activitySchedulers/givesScheduler";
import { scheduleGoesActivity } from "../activityLoading/activitySchedulers/goesScheduler";
import { scheduleHideActivity } from "../activityLoading/activitySchedulers/hideScheduler";
import { scheduleKneelsActivity } from "../activityLoading/activitySchedulers/kneelsScheduler";
import { scheduleLaysActivity } from "../activityLoading/activitySchedulers/laysScheduler";
import { scheduleLocksActivity } from "../activityLoading/activitySchedulers/locksScheduler";
import { scheduleSaysActivity } from "../activityLoading/activitySchedulers/saysScheduler";
import { scheduleSetActivity } from "../activityLoading/activitySchedulers/setScheduler";
import { scheduleShowActivity } from "../activityLoading/activitySchedulers/showScheduler";
import { scheduleSitsActivity } from "../activityLoading/activitySchedulers/sitsScheduler";
import { scheduleStandsActivity } from "../activityLoading/activitySchedulers/standsScheduler";
import { scheduleTakesActivity } from "../activityLoading/activitySchedulers/takesScheduler";
import { scheduleTeleportsActivity } from "../activityLoading/activitySchedulers/teleportsScheduler";
import { scheduleUnlocksActivity } from "../activityLoading/activitySchedulers/unlocksScheduler";
import { scheduleWaitsActivity } from "../activityLoading/activitySchedulers/waitsScheduler";
import Activity from "../activityLoading/types/Activity";
import ErrorCollector from "../errorCollection/ErrorCollector";
import { addTimeBoundary, createEditableTimeline } from "./editingUtil";
import EditableTimeline from "./types/EditableTimeline";
import WaypointGenerationContext from "../types/WaypointGenerationContext";
import { scheduleThinksActivity } from "../activityLoading/activitySchedulers/thinksScheduler";
import { doesActivityConflictWithScheduled } from "./activityConflictUtil";
import { collectFadeMarkerTimes, collectSceneChanges, resolveBackgroundKeyframes, resolveFadeKeyframes } from "./fadeValidationUtil";
import { validateSpeechSourceBeforeScheduling, validateSpeechSources } from "./speechSourceValidationUtil";
import { scheduleWalkingEffects } from "./walkingEffectSchedulingUtil";
import { finalizePointEffects, schedulePointsActivity } from '../activityLoading/activitySchedulers/pointsScheduler';

type FadeBoundaryTimes = { readonly startTime:number; readonly endTime:number };
type ScheduledLevelActivities = { timeline:Timeline; activityBackgroundImageUrls:readonly string[] };
type ActivityScheduler = (level:Level, waypointContext:WaypointGenerationContext, activity:Activity,
  timeline:EditableTimeline, errors:ErrorCollector, scheduledActivities:readonly Activity[]) => boolean;
const VERB_TO_ACTIVITY_SCHEDULER:Readonly<{[verb:string]:ActivityScheduler}> = {
  '@': scheduleAtActivity,
  'appears': scheduleAppearsActivity,
  'becomes': scheduleBecomesActivity,
  'takes': scheduleTakesActivity,
  'drops': scheduleDropsActivity,
  'emits': scheduleEmitsActivity,
  'faces': scheduleFacesActivity,
  'fade': scheduleFadeActivity,
  'gives': scheduleGivesActivity,
  'goes': scheduleGoesActivity,
  'hide': scheduleHideActivity,
  'kneels': scheduleKneelsActivity,
  'lays': scheduleLaysActivity,
  'locks': scheduleLocksActivity,
  'points': schedulePointsActivity,
  'says': scheduleSaysActivity,
  'set': scheduleSetActivity,
  'show': scheduleShowActivity,
  'sits': scheduleSitsActivity,
  'stands': scheduleStandsActivity,
  'teleports': scheduleTeleportsActivity,
  'thinks': scheduleThinksActivity,
  'unlocks': scheduleUnlocksActivity,
  'waits': scheduleWaitsActivity
}

function _scheduleActivity(level:Level, startTime:number, waypointContext:WaypointGenerationContext, activity:Activity,
  timeline:EditableTimeline, errors:ErrorCollector, scheduledActivities:readonly Activity[]):boolean {
  const activityScheduler = VERB_TO_ACTIVITY_SCHEDULER[activity.verb];
  assertNonNullable(activityScheduler, `Add scheduler for "${activity.verb}"`);
  if (activity.startTime === null) return false; // A preceding activity must be scheduled first.
  if (!validateSpeechSourceBeforeScheduling(activity, timeline, errors)) return false;

  if (!activityScheduler(level, waypointContext, activity, timeline, errors, scheduledActivities)) return false;

  // Successful scheduling should assign valid timing and busy-character participation.
  assert(Number.isFinite(activity.startTime) && Number.isFinite(activity.endTime));
  assertNonNullable(activity.startTime);
  assertNonNullable(activity.endTime);
  assert(activity.startTime <= activity.endTime);
  assert(activity.startTime >= startTime);
  assertNonNullable(activity.busyCharacterIds);
  assert(activity.busyCharacterIds.every(characterId => level.characters.some(character => character.id === characterId)));
  // The completed timeline end is not known until all scheduling is complete.

  return true;
}

function _editableTimelineToTimeline(editableTimeline:Readonly<EditableTimeline>, startTime:number, endTime:number,
    fadeMarkerTimes:readonly number[]):Timeline {
  const { keyframes, roomIdToI, characterIds, characterIdToI } = editableTimeline;
  return { keyframes, roomIdToI, characterIds, characterIdToI, startTime, endTime, fadeMarkerTimes };
}

function _addFadeBoundaryKeyframes(fadeTransitions:readonly FadeBoundaryTimes[], timeline:EditableTimeline):void {
  for (const { startTime, endTime } of fadeTransitions) {
    addTimeBoundary(startTime, timeline);
    addTimeBoundary(endTime, timeline);
  }
}

/** Schedules activities into a resolved timeline and collects asset references. */
export function scheduleActivities(level:Level, activities:Activity[], startTime:number, waypointContext:WaypointGenerationContext,
  errors:ErrorCollector):ScheduledLevelActivities|null {
  if (!activities.length) {
    const editable = createEditableTimeline(level.characters, level.rooms, 0);
    const timeline = _editableTimelineToTimeline(editable, startTime, startTime, []);
    return { timeline, activityBackgroundImageUrls:[] };
  }
  const originalErrorCount = errors.count;

  const timeline:EditableTimeline = createEditableTimeline(level.characters, level.rooms, startTime);
  // Track only activities that completed scheduling and conflict validation.
  const scheduledActivities:Activity[] = [];
  let toBeScheduled = [...activities];
  for(let attemptI = 0; attemptI < activities.length; ++attemptI) {
    assert(toBeScheduled.length > 0);
    const activity = toBeScheduled[0];
    if (!_scheduleActivity(level, startTime, waypointContext, activity, timeline, errors, scheduledActivities)) return null;

    // Reject authored overlap before accepting the activity as successfully scheduled.
    if (doesActivityConflictWithScheduled(activity, scheduledActivities, errors)) return null;
    scheduledActivities.push(activity);

    toBeScheduled.shift();
    // Resolve the next relative activity after this one completes.
    const nextActivity = activity.nextActivity;
    if (nextActivity && isActivityRelativeTimestamp(nextActivity)) {
      nextActivity.startTime = activity.endTime;
      const nextActivityI = toBeScheduled.indexOf(nextActivity);
      toBeScheduled = sortActivitiesAfterStartTimeAssignment(toBeScheduled, nextActivityI, startTime);
    }
  }

  // Perform second-pass validations and adjustments to scheduling that require information from the first pass.
  // Read ADR-023 before adding more second-pass handling below.
  assert(toBeScheduled.length === 0);
  validateAtActivities(level, waypointContext, activities, timeline, errors); // Requires positions of characters to be finalized.
  validateSpeechSources(level, activities, timeline, errors); // Requires character placement/visibility and item placement/visibility/ownership at speech start to be finalized, including same-timestamp edits.
  const sceneChanges = collectSceneChanges(scheduledActivities, errors); // Requires resolved relative timestamps and fade end times.
  if (!sceneChanges || errors.count > originalErrorCount) return null; // Try to perform all validation before exiting in order to collect more errors for an author to see.
  const { fadeTransitions, backgroundChanges, intertitleChanges } = sceneChanges;
  scheduleWalkingEffects(timeline); // Requires positions of characters to be finalized.
  if (!finalizePointEffects(level, scheduledActivities, timeline, errors)) return null; // Requires positions, facing directions, and body orientations to be finalized.
  _addFadeBoundaryKeyframes(fadeTransitions, timeline);
  for (const { time } of backgroundChanges) addTimeBoundary(time, timeline);
  for (const { time } of intertitleChanges) addTimeBoundary(time, timeline);
  resolveFadeKeyframes(timeline.keyframes, fadeTransitions, intertitleChanges);
  resolveBackgroundKeyframes(timeline.keyframes, backgroundChanges);
  
  const endTime = findLastActivityEndTime(activities) ?? startTime;
  assert(Number.isFinite(startTime) && Number.isFinite(endTime) && startTime <= endTime);
  const fadeMarkerTimes = collectFadeMarkerTimes(fadeTransitions, startTime, endTime);
  return {
    timeline:_editableTimelineToTimeline(timeline, startTime, endTime, fadeMarkerTimes),
    activityBackgroundImageUrls:backgroundChanges.map(({ url }) => url)
  };
}
