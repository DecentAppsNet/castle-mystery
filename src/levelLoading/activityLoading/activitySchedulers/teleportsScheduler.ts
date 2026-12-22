/* This file parses and schedules instantaneous room-directed movement. */

import { assertNonNullable } from "decent-portal";
import { ErrorCollector } from "@/levelLoading/errorCollection";
import { addCharacterPositionJump } from "@/levelLoading/timelineLoading";
import EditableTimeline from "@/levelLoading/timelineLoading/types/EditableTimeline";
import Level from "@/levelLoading/types/Level";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";
import { createRoomMovementParseFormat, resolveRoomMovementDestination } from "./util/roomMovementDestinationUtil";

export function createTeleportsParseFormat():ParseFormat {
  return createRoomMovementParseFormat('teleports');
}

export function scheduleTeleportsActivity(level:Level, waypointContext:WaypointGenerationContext,
    activity:Activity, timeline:EditableTimeline, errors:ErrorCollector):boolean {
  const destination = resolveRoomMovementDestination(level.rooms, waypointContext, activity, timeline, errors);
  if (!destination) return false;
  assertNonNullable(activity.startTime);
  const { characterI, toPosition } = destination;
  activity.busyCharacterIds = [timeline.characterIds[characterI]];
  activity.busyItemIds = [];
  activity.endTime = activity.startTime;
  addCharacterPositionJump(toPosition, characterI, activity.startTime, timeline);
  return true;
}