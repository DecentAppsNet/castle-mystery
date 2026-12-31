# ADR 025: Rendering and Gameplay State

## Status

Accepted

## Context

Some interactions depend on the frame actually displayed, not just the timeline snapshot. For example, confirming a hover over a moving character requires the geometry used to draw that character. The renderer can provide that evidence without owning the gameplay rule that acts on it.

## Decision

The renderer produces evidence; gameplay commits progress. `drawGameState()` may maintain presentation state, including caches, animation history, and rendered geometry retained for hit testing. It may report observations from the rendered frame, but does not advance gameplay, track discovery dwell, or write saved progress.

`updateAndDraw()` updates the scene, draws it, applies hover discovery using the returned observation, and then notifies the state observer. Room discovery remains in the simulation update because it depends on the active room, not on what was drawn.

## Consequences

The observer can see hover discoveries in the frame that earned them; scene markers and counters reflect them on the next draw. The renderer remains stateful for presentation without requiring a separate render-state object or duplicate hit testing.