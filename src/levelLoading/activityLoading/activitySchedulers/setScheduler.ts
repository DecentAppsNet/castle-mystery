/* This file parses and schedules changes to level-wide settings. */

import { assert, assertNonNullable } from "decent-portal";
import { getBackgroundImageAssetUrl } from "@/game/imageUrlUtil";
import { ErrorCollector } from "@/levelLoading/errorCollection";
import EditableTimeline from "@/levelLoading/timelineLoading/types/EditableTimeline";
import Level from "@/levelLoading/types/Level";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import { createParseFormat, makeLiteral, makeSequence, makeText, makeVariableLiteralOptions, makeVerb } from "../parseFormatUtil";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";

export function createSetParseFormat():ParseFormat {
  return createParseFormat(makeSequence([
    makeVerb('set'), makeVariableLiteralOptions('settingName', ['intertitle', 'background']),
    makeLiteral('to', true), makeText('settingText')
  ]));
}

export function scheduleSetActivity(_level:Level, _waypointContext:WaypointGenerationContext,
    activity:Activity, _timeline:EditableTimeline, errors:ErrorCollector):boolean {
  assertNonNullable(activity.startTime);
  const { settingName, settingText } = activity.parts;
  assert(settingName === 'background' || settingName === 'intertitle');
  assert(typeof settingText === 'string');
  if (settingName === 'background') {
    try {
      activity.parts.backgroundImageUrl = getBackgroundImageAssetUrl(settingText.trim(), 'set background');
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      errors.addAtLine(error.message, activity.lineI);
      return false;
    }
  }
  activity.endTime = activity.startTime;
  return true;
}