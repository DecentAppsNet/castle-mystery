/* This file parses and schedules global fade activities. */

import { assertNonNullable } from "decent-portal";
import Level from "@/levelLoading/types/Level";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import { createParseFormat, makeLiteral, makeSequence, makeText, makeVariableLiteralOptions, makeVerb } from "../parseFormatUtil";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";
import { calcSpeechDuration } from "./util/speechUtil";

const DEFAULT_FADE_MSECS = 2_000;
const SLOW_FADE_MSECS = 4_000;
const QUICK_FADE_MSECS = 200;

/** Creates the accepted syntax for global fades. */
export function createFadeParseFormat():ParseFormat {
  const direction = makeVariableLiteralOptions('direction', ['out', 'in']);
  const speed = makeVariableLiteralOptions('speed', ['slowly', 'quickly'], true);
  const intertitle = makeSequence([makeLiteral('with'), makeText('intertitle')], true);
  return createParseFormat(makeSequence([makeVerb('fade'), direction, speed, intertitle]));
}

/** Assigns fade timing without reserving any characters or items. */
export function scheduleFadeActivity(_level:Level, _waypointContext:WaypointGenerationContext, activity:Activity):boolean {
  assertNonNullable(activity.startTime);
  const { direction, speed, intertitle } = activity.parts;
  const duration = speed === 'slowly' ? SLOW_FADE_MSECS : speed === 'quickly' ? QUICK_FADE_MSECS : DEFAULT_FADE_MSECS;
  const fadeEndTime = activity.startTime + duration;
  const holdDuration = direction === 'out' && typeof intertitle === 'string' ? calcSpeechDuration(intertitle) : 0;
  activity.parts.fadeEndTime = fadeEndTime;
  activity.endTime = fadeEndTime + holdDuration;
  return true;
}