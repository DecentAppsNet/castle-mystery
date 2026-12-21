import CharacterKeyframe from "@/game/types/CharacterKeyframe";
import TimelineKeyframe from "@/game/types/TimelineKeyframe";
import RoomKeyframe from "@/game/types/RoomKeyframe";

/**
 * A sparse keyframe for state the timeline editor owns. Pick keeps only the
 * timestamp and partial character and room changes without inheriting every
 * field from TimelineKeyframe.
 * Include fields that the editor needs to record or merge. Omit fields that
 * are computed after editing, such as fade opacity and intertitle text.
 */
type EditableTimelineKeyframe = Pick<TimelineKeyframe<
  Partial<CharacterKeyframe>,
  Partial<RoomKeyframe>
>, 'time'|'characters'|'rooms'>;

export default EditableTimelineKeyframe;