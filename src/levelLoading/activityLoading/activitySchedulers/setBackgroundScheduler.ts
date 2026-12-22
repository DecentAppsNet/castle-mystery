/* This file parses and schedules global background changes. */

import { assert, assertNonNullable } from "decent-portal";
import { getBackgroundImageAssetUrl } from "@/game/imageUrlUtil";
import { ErrorCollector } from "@/levelLoading/errorCollection";
import EditableTimeline from "@/levelLoading/timelineLoading/types/EditableTimeline";
import Level from "@/levelLoading/types/Level";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import { createParseFormat, makeLiteral, makeSequence, makeText, makeVerb } from "../parseFormatUtil";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";

export function createSetBackgroundParseFormat():ParseFormat {
  return createParseFormat(makeSequence([
    makeVerb('set'), makeLiteral('background'), makeLiteral('to', true), makeText('filename')
  ]));
}

export function scheduleSetBackgroundActivity(_level:Level, _waypointContext:WaypointGenerationContext,
    activity:Activity, _timeline:EditableTimeline, errors:ErrorCollector):boolean {
  assertNonNullable(activity.startTime);
  const { filename } = activity.parts;
  assert(typeof filename === 'string');
  try {
    activity.parts.backgroundImageUrl = getBackgroundImageAssetUrl(filename.trim(), 'set background');
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    errors.addAtLine(error.message, activity.lineI);
    return false;
  }
  activity.endTime = activity.startTime;
  return true;
}