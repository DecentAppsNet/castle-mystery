/* This file parses and schedules global fade activities. */

import { assertNonNullable } from "decent-portal";
import Level from "@/levelLoading/types/Level";
import WaypointGenerationContext from "@/levelLoading/types/WaypointGenerationContext";
import { createParseFormat, makeLiteral, makeSequence, makeText, makeVariableLiteralOptions, makeVerb } from "../parseFormatUtil";
import Activity from "../types/Activity";
import ParseFormat from "../types/ParseFormat";

const DEFAULT_FADE_MSECS = 500;
const SLOW_FADE_MSECS = 2_000;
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
  const { speed } = activity.parts;
  const duration = speed === 'slowly' ? SLOW_FADE_MSECS : speed === 'quickly' ? QUICK_FADE_MSECS : DEFAULT_FADE_MSECS;
  activity.endTime = activity.startTime + duration;
  return true;
}