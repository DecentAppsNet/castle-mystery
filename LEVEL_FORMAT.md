# Overview

The level format is still changing as we build the engine, but enough things have settled that it makes sense to document the format. Both for someone authoring a level or an AI writing code.

The level file has these sections:
* general - top-level section for settings applicable to the level.
* map - describes the coarse room layout of the level as a tile grid, plus a legend mapping map letters to room names.
* rooms - gives per-room details such as room-local grids, exits, character placement, and item placement.
* characters - declares characters and their descriptive metadata, including which items they begin with.
* items - declares items and their display metadata.
* itinerary - authors time-based character activities such as movement, speech, thoughts, item interactions, and door changes.
* conclusions - declares the conclusion prompts and answers used by the mystery-solving UI.

## Intended Audience for this Guide

This guide is for level authors and doesn't assume technical knowledge.

# "General" Section

The `general` section contains top-level name/value settings for the level.

## Name/value Pairs

* `title` (required) - the display name of the level.
* `activeCharacter` (optional) - the character selected when the level first opens. Default: the first loaded character; if no characters exist, level loading fails.
* `startTime` (optional) - the earliest time that the level uses when describing when events occur. Default: derived from `time` or the itinerary when possible, otherwise `0:00`.
* `time` (optional) - the time shown on the slider when the player first begins the level. Default: `startTime`.
* `endTime` (optional) - the latest time that the level uses when describing when events occur. Default: derived from the itinerary when possible, otherwise the resolved `startTime`.
* `groundFloorRoom` (optional) - identifies which room should define the level's ground-floor Y baseline. Accepts either room id or room title text. Default: the bottom edge of the full room bounds.
* `winSynopsis` (optional) - the text shown when the player completes the level. Default: `You completed the level.`

In practice, an author can think of these three fields as answering three questions:
* When does my story start? Use `startTime`.
* Where should the player begin on the slider? Use `time`.
* When does my story end? Use `endTime`.

`groundFloorRoom` is mainly useful for multi-level maps where vertical room placement matters. If provided, it must match an existing room (by id or title), otherwise level loading fails.

If a level crosses midnight, write the times with 24+ hours. For example, `startTime=19:30` and `endTime=31:00` means the level starts in the evening and ends the next morning.


## Example

```md
# general

* title=Feast of Poison
* activeCharacter=King
* startTime=8:30:00
* time=8:45:00
* endTime=11:00:00
* winSynopsis=You discovered who poisoned the feast.
```

# "Map" Section

The `map` section gives the broad layout of the level. Think of it as a simple floor plan made from text.

## What To Write

The section has two parts:
* a text grid showing the overall shape of the map
* a legend that says which room each map letter stands for

Each non-`.` letter in the grid represents a room. All matching letters belong to the same room. `.` means empty space. The size and shape of the room will match by scale what you put in the grid. Rooms must be rectangular (not L-shaped, for example).

This section is for the large-scale layout of the level, not the detailed inside of each room. Room interiors and connecting information belong in the `rooms` section.

## Example

```md
# map

AAA..
BBBCC
BBBCC

* A=Kitchen
* B=Hall
* C=Library
```

# "Rooms" Section

The `rooms` section fills in the inside of each room.

## What To Write

Write one subsection per room. The subsection name must match a room from the `map` legend.

Each room subsection can contain:
* room-level settings such as `title`, `exits`, and `obscured`
* an optional fenced grid showing the inside of the room. If present, it must match the room's expected dimensions exactly.
* a legend for people and items used inside that room

## Name/value Pairs

* `title` (optional) - the display name shown to the player. Default: the subsection name.
* `exits` (optional) - rooms directly connected to this one, separated by `|`. Default: no exits.
* `obscured` (optional) - whether the room begins hidden from the player. Default: `false`.

In the room grid:
* the fenced grid always has exactly 3 rows: back row, middle row, and front row
* the row count is fixed at 3, and the column count depends on the room width from the `map` section
* each map tile of room width contributes 4 columns to the room grid, so a 1-tile-wide room uses 4 columns, a 2-tile-wide room uses 8 columns, and so on
* `.` means empty walkable space
* `#` is ignored and behaves like empty walkable space
* any other letter must appear in the room legend

The 3 rows are interpreted like this:
* back row - the furthest row from the player
* middle row - the middle depth row
* front row - the closest row to the player

For authored placement, the column chooses horizontal position. The row chooses front-to-back depth. Characters and items do not use the row as a literal walking `y` target inside the room.

In the room legend:
* a known character name places that character in the room
* a known item name places that item in the room
* multiple known item names separated by `|` stack those items on one tile
* a stacked entry may end with one known character name, such as `Chair|Cushion|Hero`, which will result in the character being stacked on top of the items visually.
* a stacked entry may include at most one character, and if present it must be the final `|`-separated entry
* any other legend entry is an error

Example for a 1-tile-wide room:

```md
## Guard Room

```
....
.G..
K...
```

* G=Guard
* K=Purple Key
```

In that example:
* the first line is the back row
* the second line is the middle row
* the third line is the front row
* `Guard` begins in the middle row
* `Purple Key` begins in the front row

## Door Modifiers

In `exits`, a plain room name such as `Kitchen` creates an open doorway.

Adding modifiers in parentheses changes what kind of connection it is:
* `closed` or `open` creates a door
* `locked`, `unlocked`, `lockable`, or `unlockable` creates a lockable door
* `lockable with Item Name` or `unlockable with Item Name` creates a lockable door that requires that item to operate from this side

The supported modifiers are:
* `open` - the door starts open
* `closed` - the door starts closed
* `locked` - the lockable door starts locked
* `unlocked` - the lockable door starts unlocked
* `lockable` - the door can be locked or unlocked from this side
* `unlockable` - also marks the door as lockable from this side (interchangable with "lockable")
* `lockable with Item Name` - the door can be locked or unlocked from this side, but only by a character currently carrying the named item
* `unlockable with Item Name` - same as `lockable with Item Name`; `unlockable` and `lockable` are interchangeable here too

Modifiers from both sides are merged. That lets you control whether a lockable door can be operated from one side or both:
* put `lockable` or `unlockable` on one side only to make it operable from that side only
* put `lockable` or `unlockable` on both sides to make it operable from both sides
* add `with Item Name` on a side to require that item when operating the door from that side

The item named in `lockable with ...` or `unlockable with ...` must match an item defined in the `items` section. It can be written using either the item id form or the item title.

Examples:
* `Study` means an open doorway
* `Study (closed)` means a non-lockable closed door
* `Study (lockable, locked)` means a lockable door that starts locked and can be operated from this side
* `Study (lockable with Iron Key, locked)` means a lockable door that starts locked and requires `Iron Key` to operate from this side
* `Bedroom (locked, unlockable)` on one side and `Bedroom (locked)` on the other means the same locked door, operable from only the first side
* `Bedroom (locked, unlockable with Iron Key)` on one side and `Bedroom (locked)` on the other means the same locked door, operable only from the first side and only with `Iron Key`
* `Bedroom (lockable, locked)` on one side and `Bedroom (locked, unlockable)` on the other means a locked door operable from both sides

If both sides mention the same connection, they should describe the same door. Conflicting states such as `locked, open` cause a load error.

## Example

````md
# rooms

## Hall

* exits=Kitchen|Study (lockable, locked)

```
..B..
..#..
..H..
.....
```

* H=Butler
* B=Master Key

## Kitchen

* obscured=true
````

# "Characters" Section

The `characters` section defines who the people in the mystery are.

## What To Write

Write one subsection per character. The subsection name is the character's name.

## Name/value Pairs

* `title` (optional) - the display name shown to the player. Default: the subsection name.
* `description` (optional) - a short description of the character. Default: empty.
* `items` (optional) - items the character begins with, separated by `|`. Default: no starting items.
* `leftHand` (optional) - item character begins with in left hand. Default: no starting item.
* `rightHand` (optional) - item character begins with in right hand. Default: no starting item.
* `headImage` (optional) - head artwork and portrait filename from `public/assets/bodies/`. Default: a vector head, unless a skin supplies artwork. See Raster Bodies below for full-body authoring.
* `appearsAs` (optional) - the character's initial appearance, referencing a skin heading belonging to that character. Default: `default` (the base appearance).
* `alive` (optional) - whether the character begins alive. Must be `true` or `false`. Default: `true`.
* `facing` (optional) - which way the character initially faces. Must be `left` or `right`. Default: `right`.
* `orientation` (optional) - the character's initial body pose. Must be `standing`, `sitting`, or `laying`. Default: `standing`.
* `isTitleKnown` (optional) - `true` if the player should already know this character's identity when the level begins. Default: `false`.
* `visible` (optional) - whether the character is drawn at the start of the level. Must be `true` or `false`. Default: `true`. Use `show` and `hide` in the itinerary to change visibility over time.

This section defines the character, but it does not place them on the map. Character placement belongs in the `rooms` section.

## Example

```md
# characters

## Butler

* title=Edgar Flint
* description=A careful old servant who notices more than he says.
* items=Master Key|Notebook
* headImage=butlerFace.png
* isTitleKnown=true

## Lady Marlowe

* description=The lady of the house, calm in public and furious in private.
```

## Raster Bodies

Characters support two configurations: the existing vector body with optional head artwork, or a complete six-part raster body. Supply all 23 properties below on the base character to activate a raster body:

| Part | Image filename | Dimensions | Local pivot |
| --- | --- | --- | --- |
| Head | `headImage` | `headDimensions` | `headPivot` |
| Far arm | `farArmImage` | `farArmDimensions` | `farArmPivot` |
| Near arm | `nearArmImage` | `nearArmDimensions` | `nearArmPivot` |
| Left leg | `leftLegImage` | `leftLegDimensions` | `leftLegPivot` |
| Right leg | `rightLegImage` | `rightLegDimensions` | `rightLegPivot` |
| Torso | `torsoImage` | `torsoDimensions` | `torsoPivot` |

The five remaining properties are `torsoHeadConnection`, `torsoFarArmConnection`, `torsoNearArmConnection`, `torsoLeftLegConnection`, and `torsoRightLegConnection`. Each connection locates the corresponding child pivot within the torso image.

Image values must be filenames only, such as `duchessTest_farArm.png`, without directories, URLs, query strings, or fragments. Place the files in `public/assets/bodies/`; stored runtime URLs use `/assets/bodies/`. The old arm names are not aliases. See the complete [Duchess example](public/levels/characters.md) and the [Krita exporter](kritaPlugin/README.md).

Dimensions use `width,height`; pivots and connections use `x,y`. Every pair must contain exactly two nonempty finite numbers. Dimensions must be strictly positive. Coordinates may be negative or outside the image rectangle. Origins are image top-left corners; positive X is rightward and positive Y is downward. For example, `* farArmDimensions=193,158` and `* torsoFarArmConnection=360,149`.

Optional `nearHandConnection` and `farHandConnection` properties locate held-item attachment points relative to the top-left of the corresponding arm source image, not its pivot. For example, `* nearHandConnection=63,176` and `* farHandConnection=40,165`. These are not part of the 23 required raster properties. Each omitted property independently uses `[arm.width * 0.75, arm.height]` in source pixels. A supplied value must contain exactly two finite numbers; blank values and empty coordinates are errors for complete raster anatomy. Zero, negative, and out-of-image coordinates are allowed. The connections scale with anatomy but do not affect its measured height. Vector bodies, including those with raster heads or incomplete raster geometry, ignore both properties and retain their fixed code-defined hand points.

If any required property is missing or blank, the entire body uses the unchanged default vector geometry, with only the optional base head artwork applied. Partial numeric geometry is ignored, including malformed pairs; partial limb images are not used. Supplied nonblank image filenames are still validated. A complete set with malformed numeric geometry fails level loading rather than falling back. Omitting the base head image also selects the default-body configuration.

Author every image and coordinate in the standing, right-facing rest pose. The loader assembles the full image rectangles, including transparent padding, and applies one uniform scale to their union's height. The current target is `DEFAULT_BODY_HEIGHT = MAP_TILE_SIZE * 0.4` in game units. Dimensions, pivots, connections, and hand points all use that same scale; there is no independent part/axis scaling or alpha-bound measurement. Other poses are not height-clamped.

Left-facing reflects the whole raster pose without exchanging arm assets: the far arm stays behind the torso and the near arm stays in front. Leg names remain anatomical. Gameplay hand ownership stays character-relative: right-facing maps the far arm to the left hand and the near arm to the right hand; left-facing reverses that mapping. Raster hand anchors use the optional authored connections or their per-arm defaults described above. The vector fallback retains its existing attachments and hand behavior.

For both raster and vector bodies, the center of the held item's visible bounds attaches to the hand, excluding transparent padding. Artwork follows arm rotation, posture, facing reflection, and current-frame animation; original bitmap width still determines 256-pixel column sizing, while visible bounds determine aspect ratio. Before/after-body layering is preserved. Emission bubbles sit above the transformed visible image bounds. Hand takes/drops meet the room image center at handoff; gives retain the recipient's body-center target. Visible bounds are calculated once at image load. No per-item translation/rotation properties or fixed/inherited rotation modes are provided.

Raster heads paint and measure against their exact part rectangle. Vector-body heads retain aspect-preserving, width-driven fitting; without artwork they retain the circular head. A configured body or skin image that cannot be fetched or decoded causes a useful application loading error naming the failed URL, even for an unused skin. Omitted artwork is not a load failure. Optional punch masks and unrelated assets keep their existing failure policies.

## Initial Appearance

Define custom skins with level-three headings inside a character subsection. A skin may override `headImage` and `description`; omitted skin values fall back to the character's base values.

Skin head images use the same filename-only body bucket. They replace only the head artwork, retaining the base dimensions, pivot, and connections. Full-raster skins stretch into the base head rectangle, so different image proportions can distort or misalign. Skins cannot define body geometry or replace other parts. An initial skin does not supply a missing base `headImage` for full-raster completeness.

`appearsAs` references the skin heading name, ignoring case and surrounding whitespace, not a complete skin ID. Omission or explicit `appearsAs=default` selects the base appearance. `default` is reserved and cannot be a custom skin heading. Empty, unknown, complete-ID, or other-character-only references fail loading with an authoring error located at the `appearsAs` line.

```md
## Sam
* description=A traveler.
* headImage=sam.png
* appearsAs=Masked

### Masked
* headImage=mask.png
* description=A masked traveler.
```

This selects the initial skin without changing the character's base image or description. Later itinerary activities such as `Sam appears default` or `Sam appears Masked` change the appearance normally.

Generated `Identities` portraits use the authored initial skin's image, falling back to the base character image, then to the unknown-character icon if neither has an image. Later itinerary appearances and the configured opening `time` do not change these portraits.

## Discoverable Appearances

The calculated character discovery total counts distinct appearances selected initially or by itinerary appearance activities for placed interactive characters. Default counts only when initially selected or explicitly reached. Repeated selections count once; unused skin definitions, unplaced characters, and non-interactive characters are excluded. An authored `discoverableCharacterCount` in the `general` section still overrides the calculated total.

## Initial Pose And Facing

The `characters` section can set a character's initial visual state before the itinerary changes it.

Examples:
* `* alive=false`
* `* facing=left`
* `* orientation=sitting`

These values control only the starting state. Later itinerary lines such as `faces left`, `sits`, `stands`, or `lays` can change them over time.

# "Items" Section

The `items` section defines the objects that can appear in rooms or be carried by characters.

## What To Write

Write one subsection per item. The subsection name is the item's name.

## Name/value Pairs

* `title` (optional) - the display name shown to the player. Default: the subsection name.
* `description` (optional) - a short description of the item. Default: empty.
* `imageScale` (optional) - the sprite's width and height as a percentage of its normal size, retaining its aspect ratio. Whole or decimal values greater than 0 and up to 1000 inclusive are allowed. Default: `100` (normal size). For example, `* imageScale=150` draws the sprite at 150% size in rooms, in hands, and during transfers. This does not change item placement, stacking, or inventory and popover images.
* `visible` (optional) - whether the item is drawn at the start of the level. Must be `true` or `false`. Default: `true`. Use `show` and `hide` in the itinerary to change visibility over time.

In practice, an author can think of this section as answering three questions:
* What is this object called? Use the subsection name and, if needed, `title`.
* What should the player learn when examining it? Use `description`.

This section defines the item, but it does not place the item anywhere. Item placement belongs in the `rooms` section, and starting carried items belong in the `characters` section.

## Numbered Instances

Define an item once, such as `## Chair`, then refer to `Chair #1` and `Chair #2` wherever item references are supported: room legends (including `|`-separated stacks), character `items`, `leftHand`, and `rightHand` values, and itinerary item subjects or targets. Each complete ID names one concrete object. `Chair`, `Chair #1`, and `Chair #2` are three distinct objects; repeating `Chair #1` refers to that same object, not another copy.

The automatic numbered form has these rules:
* The suffix is one separating space, `#`, and one or more ASCII digits at the end of the name, such as `Chair #20`.
* Zero and leading zeros are allowed and preserved: `Chair #0`, `Chair #01`, and `Chair #1` name different objects.
* Numbers do not need to be consecutive and have no numeric limit. Referencing `Chair #20` does not create `Chair #1` through `Chair #19`.
* Existing name matching ignores case and surrounding whitespace. No new whitespace normalization is added; do not insert extra spaces before `#`.
* Only one suffix can be generated, and its base must be explicitly defined. `Chair #2 #3` is not generated from either `Chair` or an explicit `Chair #2` definition.

Imports are combined before item references are resolved. An exact definition for the complete ID always wins, even for names outside the automatic form. Otherwise, a numbered reference inherits all authored properties from its unsuffixed definition: title, description, image, image scale, visibility, draw offsets, and stack offsets. Placement remains independent. With `## Chair` and no `title`, every generated chair is displayed as `Chair`; with `title=Wooden Seat`, every generated chair is displayed as `Wooden Seat`, without the numbered suffix.

An explicitly authored `## Chair #2` is a complete replacement definition, not a partial property override on `Chair`. Its own normal defaults apply: without `title`, it displays as `Chair #2`, and omitted properties do not inherit from `Chair`.

Generating a definition does not place an object. Place it in a room or give it to a character normally. Existing activity availability rules still apply; for example, an unplaced item cannot be a pointing target, while a `becomes` replacement target may begin unplaced. Numbered references do not generate characters or rooms, and numbered names inside speech or descriptions remain ordinary text.

Each numbered object retains its own discovery identity and counts separately under the usual discovery rules, even when several objects share a displayed title. An unused base definition does not become discoverable merely because it supplied numbered instances.

An item ID may have only one initial room placement. Reusing the same ID across rooms, in multiple cells of one room, or more than once in a stack is a loading error identifying both placements. Use distinct numbered IDs for separate objects. Repeated itinerary references and later take/drop/give transfers remain valid; inventory and hand ownership rules are unchanged. Repeating a room's map tile to make a larger room is also still valid.

## Example

```md
# items

## Master Key

* description=A heavy brass key that opens the servant passages.

## Torn Letter

* title=Half-Burned Letter
* description=A singed page with only a few lines still readable.
```

# "Itinerary Section"

## Overview

The `itinerary` section is where you script what characters do over time.

Each line usually describes one action for one character at one time. Different characters can have interleaved actions, so the file reads more like a story timeline than a per-character checklist.

Typical examples are:
* moving to a room with `goes`
* moving to a precise floor position in a room
* speaking or thinking
* taking, dropping, or giving an item
* locking or unlocking a door

## Activity Format

Most lines use this shape:

`TIMESTAMP CHARACTER ACTIVITY`

Examples:
* `0:00:10 Butler says "Someone was here."`
* `0:00:20 Lady Marlowe goes to Study`
* `: Butler takes Master Key`

You may also omit the `CHARACTER` part:

`TIMESTAMP ACTIVITY`

Examples:
* `0:00:05 says "Who am I?"`
* `: faces left`
* `: takes Master Key`

When the character is omitted, the loader uses the last character referenced earlier in the file. This follows file order, not chronological time order. If the first itinerary line in the file omits the character, the loader uses the level's `activeCharacter` from the `general` section.

There are two kinds of timestamps:
* an absolute timestamp such as `0:00:10`, which places the activity at a specific time
* a relative timestamp written as `:`, which means "after the immediately previous authored activity in file order finishes".

Relative timestamps are useful when you want one action to wait for the previous one without calculating the exact time yourself.

Absolute-timestamp lines do not have to be written in time order. The loader reorders them correctly by time when the level loads.

This is useful when you want to group together a set of activities that happen at the same moment but involve different characters. In practice, that often makes the itinerary easier to read and edit.

## File Order And Time Order

Absolute timestamps are reordered by time when the level loads, so these two lines can appear in either order in the file:
* `0:00:10 Butler says "Someone was here."`
* `0:00:20 Lady Marlowe @ Study`

Relative `:` timestamps are different. They follow the immediately previous authored activity in the file, even if that previous line belongs to a different character.

That means file order is still important when you use `:`. A common pattern is to group a short multi-character exchange together in the file and use `:` to make each line follow the one above it.

Implied characters also follow file order. For example:
* `0:00:03 Steve @ Bakery`
* `0:00:05 faces right`
* `0:00:07 says "Boy, does it smell delicious in here!"`
* `0:00:06 Baker faces left`

In that example, the `:05` and `:07` lines both still refer to Steve, because Steve was the most recently referenced character earlier in the file at those lines. The later `Baker` line does not retroactively change the earlier implied character.

## Activities

The itinerary loader currently supports these activity verbs and forms:
* `goes [to] Room [(50%)]` / `goes [to] (50%)`
* `@ Room [(50%)]` / `@ (50%)`
* `says ...`
* `thinks ...`
* `Item emits ...`
* `faces left|right|Target`
* `stands`
* `sits`
* `kneels`
* `lays`
* `takes Item ...`
* `drops Item ...`
* `gives Item to Character`
* `points [at|to] Direction|Character|Item [quickly|slowly]`
* `locks Room`
* `unlocks Room`
* `show Character|Item`
* `hide Character|Item`
* `waits` / `waits seconds`

### Goes

`goes` produces character movement. Its timestamp always identifies when movement starts: an absolute timestamp starts walking at that exact time, and a relative `:` timestamp starts walking when the previous authored activity completes.

`to` is optional syntax with no semantic effect. A room-only destination uses the default horizontal target. A percentage selects a floor waypoint near that horizontal percentage; without a room it moves within the character's current room.

Examples:
* `0:15:03 John goes Library`
* `0:15:03 John goes to Library`
* `: goes Library (80%)`
* `: goes to (50%)`

The character is busy while walking, and a following relative activity begins when that movement finishes. If the character is already in a room-only destination, `goes` has zero duration.

### @

`@ Room` is the legacy room-positioning activity. You can also target a floor waypoint by percentage with `@ Room (50%)`.

`@ (50%)` (without a room name) means "move within the current room" to the closest floor waypoint near that horizontal percentage.

`Room (50%)` means: look at the room's floor waypoints, ignore any that are currently claimed by other characters if possible, and choose the one whose `x` position is closest to 50% of the room width. Any whole number from `0` through `100` is allowed.

Examples:
* `0:15:03 John @ Library`
* `0:15:03 John @ Library (0%)`
* `0:15:03 John @ Library (50%)`
* `0:15:03 John @ Library (100%)`

Unlike `goes`, an absolute `@` timestamp means when the character must arrive. The loader back-plans movement so the character reaches the destination by that time. This temporary distinction remains while existing `@` uses are migrated under a later plan.

With a relative timestamp `:`, `@` movement starts as soon as the previous authored activity has finished.

### Says

`says "..."` makes the character speak. The text may be quoted or unquoted, though quotes are usually clearer.

Example: `0:15:03 John says "I found the note."`

Different characters may speak simultaneously. Use playtesting to evaluate whether overlapping dialogue is understandable and intentional.

### Thinks

`thinks "..."` creates an internal thought. Like speech, the text may be quoted or unquoted.

Example: `0:15:03 John thinks "This does not look right."`

Thoughts are private. They do not need to respect audible speech in the room, but one character still cannot overlap their own thought lines.

### Emits

`emits "..."` displays a sound or other emitted text from a character or item. Add the optional trailing `loudly` modifier to make the emission audible from every room.

Examples:
* `0:15:03 Bell emits "GONG"`
* `0:15:03 Master Key emits "clink"`
* `0:15:03 John emits "Help!" loudly`
* `: emits "Ahem"`

An explicit item subject is the source of the emission; `loudly` does not change it to the implied character. Without an explicit subject, the source is the implied character resolved by the usual itinerary rules.

At the emission's start time, a character source must be visible and placed in a room. An item source must be visible and either on a room floor or held in a character's hand. Inventory and unplaced items are not valid sources. Invalid sources produce a level-loading error and no emission.

When its source is currently presented, an emission bubble appears attached above that character, floor item, or held item. Otherwise, a loud emission appears near the top center of the active room. Its tip indicates the source room's approximate cardinal or diagonal direction; an obscured source in the active room has no tip. A non-loud emission without an attached source appears only when the source is audible through an open exit to an adjacent room.

### Text Animations

Use `[tense]...[/]` or `[tense]...[/tense]` inside `says`, `thinks`, or any `emits` text, including item emissions and emissions marked `loudly`:

```text
: Sam says "It will be your [tense]doom[/]."
: Sam thinks "[tense]Not again[/tense]."
: Bell emits "[tense]GONG[/tense]" loudly
```

Only `tense` is currently supported. Names are case-sensitive.

### Faces

`faces ...` sets a character's facing direction.

Examples:
* `0:15:03 John faces left`
* `0:15:03 John faces right`
* `0:15:03 John faces Mary`
* `0:15:03 John faces Master Key`

When the target is a character or item, the facing direction is inferred from that target's position at that time.

### Body Orientation

These verbs set a character's body pose at the activity time:
* `stands`
* `sits`
* `kneels`
* `lays`

Examples:
* `0:15:03 John stands`
* `0:15:03 John sits`
* `0:15:03 John kneels`
* `0:15:03 John lays`

### Locks

`locks Room` makes the character lock the exit from their current room to the named adjacent room.

Example: `0:15:03 John locks Study`

If the character is not already near that exit, the loader adds the short walk needed to reach it first.

### Unlocks

`unlocks Room` is the matching action for a lockable exit to the named adjacent room.

Example: `0:15:03 John unlocks Study`

Like `locks`, this only works from the side of the door where locking or unlocking is allowed.

### Drops

`drops Item` makes the character drop a carried item in their current room.

Example: `0:15:03 John drops Note`

The item can be referred to by its id or title.

### Takes

`takes Item` makes the character pick up an item from the current room.

Example: `0:15:03 John takes Note`

By default, a bare `takes Item` puts the item into the character's inventory, where it is not visible to the player.

You can also choose where the item goes:
* `takes Item in left hand`
* `takes Item in right hand`
* `takes Item in hand`
* `takes Item in inventory`

Examples:
* `0:15:03 John takes Note in left hand`
* `0:15:03 John takes Note in right hand`
* `0:15:03 John takes Note in inventory`

`in hand` means the right hand.

If the item is elsewhere in the room, the loader adds the needed walk first. The item can be referred to by its id or title. A `takes` activity can also move an item the character is already carrying between inventory and hand positions.

### Gives

`gives Item to Character` makes the character hand a carried item to another character in the same room.

Example: `0:15:03 John gives Note to Mary`

If the two characters are too far apart, the loader adds the short walk needed to get close enough first.

### Points

`points` makes the character raise their front arm, hold the gesture, then lower it. It does not turn or move them, or change their posture.

Examples:
* `0:15:03 John points left`
* `: points at Mary slowly`
* `: points to Note quickly`

`at` and `to` are optional. The usual omitted-character and relative-timestamp rules apply.

Choose a direction: `left`, `right`, `up`, `down`, `upleft`, `upright`, `downleft`, or `downright`. These mean directions on the room view, regardless of which way the character faces. Diagonals are halfway between their neighboring directions. These words, along with `points`, `quickly`, and `slowly`, cannot be character or item IDs.

Alternatively, name a visible character or item in the same room when the gesture starts:
* A character target aims toward their head.
* An item in the room aims toward its center, including draw offsets and stacking.
* An item held in someone's hand aims toward the holder's body center, not the item itself.
* Items in inventory cannot be targeted. Unavailable targets and targets exactly at the pointing shoulder are reported as level errors.

The character aims at where the target is when pointing starts. They do not follow later movement. Aiming ignores front-to-back depth and does not compensate for bent arms or the apparent angle of custom artwork.

| Speed | Raising | Holding | Lowering | Total |
| --- | --- | --- | --- | --- |
| `quickly` | 0.1 s | 0.3 s | 0.1 s | 0.5 s |
| Omitted | 0.2 s | 0.6 s | 0.2 s | 1 s |
| `slowly` | 0.4 s | 1.2 s | 0.4 s | 2 s |

The pointing character is busy for the entire gesture, including lowering their arm. A following `:` activity starts after that. The target character or item remains free for other activities.

A pointing character may already be holding an item. That item remains centered on its hand and follows the animated arm's movement and orientation. This is separate from pointing at somebody else's held item.

### Waits

`waits` delays that activity chain without creating a movement/speech/thought event.

Examples:
* `0:15:03 John waits`
* `0:15:03 John waits 2`
* `0:15:03 John waits 0.5`

If no duration is provided, `waits` defaults to 1 second. This only has an effect if the next activity line in the file has a relative timestamp (`:`). If the next activity line has an absolute timestamp (`0:00:00`), the wait activity will be ignored in favor of the timestamp.

### Fade

Write `fade (out|in) [slowly|quickly] [with "Text"]` after the timestamp, without a character name.

Examples:
* `0:15:03 fade out slowly with "Later that evening"`
* `: fade in quickly`

A fade lasts 0.5 seconds by default, 2 seconds with `slowly`, or 0.2 seconds with `quickly`. A following `:` activity starts after the fade ends. Fades count toward the timeline end but do not reserve a character or change the implied character for later lines.

Fades are checked in timeline order, using source order for activities at the same timestamp. If the first fade is `in`, the scene starts black; otherwise it starts visible. A fade out requires a visible scene, and a fade in requires a black scene. Fades cannot overlap, but one may start exactly when another ends. Other activities continue normally during fades, and a final fade out may be left unpaired.

An opening fade in holds its intertitle from the start of the timeline. A fade out sets its intertitle at its start, or clears it if no text is supplied. The title stays through the black interval and into the next fade in unless that fade supplies a replacement. A fade in clears the title when it ends. A final unpaired fade out holds black and its title through the timeline end.

The fade covers the entire scene, including the background. The intertitle is centered and fades with the scene. World popovers and pointer interactions are unavailable while any part of the fade is visible; playback, the time slider, and the book remain available.

The time slider marks each scene change with a dashed line halfway from the start of the fade out to the end of the fade in. An opening fade uses the timeline start in place of the fade out; an unpaired closing fade uses the timeline end in place of the fade in. These markers are the same for every character.

### Teleports

Write `[CharacterId] teleports [to] [RoomId] [(HorizontalTarget%)]` after the timestamp. Destinations use the same room and horizontal target rules as `goes`, but the character arrives instantly and no route is required. A horizontal target without a room uses the character's current room.

Example:
* `0:15:03 fade out`
* `: John teleports to Study (80%)`
* `: faces left`
* `: fade in`

A teleport is allowed only while the scene is fully black, including an opening blackout. At the same timestamp, it must appear before a fade in in source order. It takes no time, so the next `:` activity starts at the arrival time. The character cannot teleport in the middle of another activity that makes them busy.

### Set Background

Use `set background "Filename.png"` or `set background to "Filename.png"`. The quoted value is a filename, not a path or URL, and follows the same filename rules as the initial `background` in General.

This global activity does not change the implied character or advance time. It is allowed only while the scene is fully black, including an opening blackout. At a shared timestamp, it must appear before a fade in in source order.

Example combining a teleport and background change:
* `0:15:03 fade out with "Later that evening"`
* `: John teleports to Study`
* `: set background to "nightSky.png"`
* `: fade in`

The teleport and background change both happen when the fade out ends. The fade in starts at that same time, after both changes, so the first visible frame shows the new scene.

Each referenced image is preloaded with the level, even if another change at the same timestamp supersedes it. The background changes at the activity's timestamp and holds until the next change. Seeking earlier restores the background for that time, including the General background (or black if none is set) before the first change.

### Show

`show Character|Item` makes a character or item visible at that time.

Examples:
* `0:15:03 John show Bookcase`
* `0:15:03 John show Mary`

The target can be an item or a character, referenced by name or id. The change takes effect at the given timestamp and is reflected when the player scrubs to that time.

### Hide

`hide Character|Item` makes a character or item invisible at that time.

Examples:
* `0:15:03 John hide Bookcase`
* `0:15:03 John hide Mary`

Like `show`, the target can be an item or a character. An invisible character or item is completely excluded from drawing. Use `visible=false` in the `characters` or `items` section if you want a character or item to start invisible before the timeline has a chance to show it.

# "Conclusions" Section

The `conclusions` section controls the answer panels shown in the mystery-solving UI.

Keep this section simple: each conclusion is usually a sentence with one or more blanks.

## What To Write

The section can contain:
* optional category lists at the top
* one subsection per conclusion

Category lists are useful for populating blanks with options. Category lists for characters, rooms, and items are automatically generated.

## Category Lists

Write category lines before any `##` conclusion subsections.

Format:
* `* category name=Option 1|Option 2|Option 3`

Each blank uses one category's complete list of options, in the order shown in that list. Every correct alternative must belong to that same category.

Writing `characters=`, `items=`, or `rooms=` replaces that automatic list completely. Options are literal display text, not references to character or item names; for example, `Nobody` is allowed. Use a character's displayed title rather than a shorter name used elsewhere in the level.

An option must appear only once and in only one category, including automatic categories, even when no blank uses it. Capitalization and surrounding spaces do not make options different. Repeated titles in automatic lists contribute just one option.

For example, if you create a `suspects` list and an error says it overlaps `characters`, remove or rename the overlap, or write a complete `characters=` replacement containing your intended options instead of a separate overlapping list.

Example:

```md
# conclusions

* characters=King|Queen|Butler
* rooms=Library|Kitchen|Study
```

## Conclusion Subsections

Write one `##` subsection per conclusion.

Useful lines inside a conclusion subsection:
* `* conclusion=...` - the cloze sentence that must be solved by the player
* `* title=...` - optional display title; default is the subsection name
* `* revealRooms=Room A|Room B` - optional; completing this conclusion reveals the named rooms
* `* unlockConclusions=Conclusion A|Conclusion B` - optional; completing this conclusion unlocks the named conclusions
* `* isOptional=true` - optional boolean metadata; defaults to `false`. Currently this does not change completion or unlocking behavior.

`revealRooms` can match room ids or room titles. `unlockConclusions` can match conclusion ids or conclusion titles.

Conclusions named by `unlockConclusions` begin locked until one of their prerequisite conclusions is completed.

## Writing Blanks

Put a blank answer inside square brackets:
* `[Butler]` - one correct answer
* `[searched|looked]` - multiple correct answers

Answers inside a blank are separated by `|`.

Every answer must appear in a category; an empty blank or an answer outside all categories prevents the level from loading. Matching ignores capitalization and surrounding spaces, but players see the category's original spelling.

Within one conclusion, the player must use a different answer for each blank. To mention the same person again, use ordinary text or a pronoun rather than another blank.

Interchangeable blanks are allowed: `[Jack|Jill] and [Jill|Jack]` accepts either order, but not the same name twice. Their alternative lists must contain exactly the same choices, and there must be enough different choices for all those blanks. Repeating an alternative does not add another choice. Partial overlaps such as `[Jack|Jill] ... [Jack]` are not allowed. Separate conclusions may reuse answers freely.

## Images And Separators

Inside a `conclusion=` line, you can also use:
* `(imageFileName.png)` for an image
* `---` for a visual separator between parts

Image references are authored as filenames, not paths. The engine resolves them against the supported asset folders at load time.

This is most useful for identity-style conclusions.

## Secret Identities

The engine automatically generates an `Identities` conclusion for placed, interactive characters whose titles are not already known. By default, character options on the `Identities` conclusion exclude titles marked `isTitleKnown=true`. Other conclusions use the full character category.

An authored `characters=` list replaces the default options and is used as written, even if it includes known titles. Include every displayed title needed by the identity blanks. Two generated identity blanks cannot require the same title.

If you want to customize only the metadata for that generated conclusion, add an `## identities` subsection without a `conclusion=` line. In that special case, the generated identity blanks are kept, while authored metadata such as `title`, `revealRooms`, `unlockConclusions`, and `isOptional` is applied.

If you do author a `conclusion=` line inside `## identities`, that authored conclusion replaces the generated one.

## Example

```md
# conclusions

* characters=King|Queen|Butler
* actions=searched|looked|hid

## The Missing Book

* title=The Missing Book
* revealRooms=Library
* unlockConclusions=Secret Identities
* conclusion=[Butler] [searched|looked] the Library.

## Secret Identities

* conclusion=(kingFace.png) = [King] --- (queenFace.png) = [Queen]

## identities

* revealRooms=Study|Vault
* unlockConclusions=Final Accusation
```