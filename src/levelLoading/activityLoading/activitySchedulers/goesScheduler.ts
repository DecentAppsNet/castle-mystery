/* This file parses and schedules start-time room-directed character movement activities.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert, assertNonNullable } from "decent-portal";
import { arePositionsEqual } from "@/game/types/Position";
import Level from "@/levelLoading/types/Level";
import { ErrorCollector } from "@/levelLoading/errorCollection";
import EditableTimeline from "@/levelLoading/timelineLoading/types/EditableTimeline";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";
import { scheduleCharacterMovementToRoom } from "../movementPlanningUtil";
import { createRoomMovementParseFormat, resolveRoomMovementDestination } from "./util/roomMovementDestinationUtil";

/** Creates the accepted syntax for start-time room movement activities. */
export function createGoesParseFormat():ParseFormat {
  return createRoomMovementParseFormat('goes');
}

/** Schedules start-time room-directed movement into an editable timeline. */
export function scheduleGoesActivity(level:Level, waypointContext:WaypointGenerationContext,
    activity:Activity, editableTimeline:EditableTimeline, errors:ErrorCollector):boolean {
  const characterId = activity.parts.characterId as string;
  assertNonNullable(characterId, 'implied subjects should have been resolved');
  activity.busyCharacterIds = [characterId];
  activity.busyItemIds = [];
  assertNonNullable(level.characters.find(character => character.id === characterId));

  const destination = resolveRoomMovementDestination(level.rooms, waypointContext, activity, editableTimeline, errors);
  if (!destination) return false;

  assert(activity.endTime === null);
  assertNonNullable(activity.startTime);
  const { characterI, fromRoom, fromPosition, facingDirection, toRoom, toPosition } = destination;
  if (fromRoom.id === toRoom.id && (activity.parts.horizontalTarget === undefined || arePositionsEqual(fromPosition, toPosition))) {
    activity.endTime = activity.startTime;
    return true;
  }

  const walkDuration = scheduleCharacterMovementToRoom(waypointContext, fromRoom, fromPosition, activity.startTime,
    toRoom, toPosition, characterI, facingDirection, editableTimeline);
  activity.endTime = activity.startTime + walkDuration;
  return true;
}