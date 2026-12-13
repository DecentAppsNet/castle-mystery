/* This module groups shared room-space constants for depth rows, character placement, and room geometry.
	If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

export const ROOM_BACK_Z = 0;
export const ROOM_ROW_DEPTH = 0.3333;
export const ROOM_MIDDLE_ROW_MIN_Z = 0.3333;
export const ROOM_FRONT_ROW_MIN_Z = 0.6667;
export const ROOM_BACK_ROW_CENTER_Z = 0.1667;
export const ROOM_MIDDLE_ROW_CENTER_Z = 0.5;
export const ROOM_FRONT_ROW_CENTER_Z = 0.8333;
export const ROOM_FULL_DEPTH = 1;
export const ROOM_DEPTH_ROW_COUNT = 3;
export const ROOM_DEPTH_Y_WORLD_UNITS = 4;

// This offset is applied to Y value of all waypoints that are aligned with floors. It allows a
// simpler check for character positions within rooms, where room rect y + height is exclusive,
// avoiding ambiguity for which room a character is in when they are at y + height.
export const FLOOR_WAYPOINT_Y_OFFSET = 0.001;