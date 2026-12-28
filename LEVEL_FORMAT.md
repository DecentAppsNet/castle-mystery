# Preamble for Agents - Will Be Deleted Later

For agents editing this file - there is an anti-pattern of adding technical specification to this file that is really hard to get you to stop doing. This is a file meant to give instruction to level authors, who should be assumed to be non-technical people that don't care about the inner workings of the game. Think of this as a "How To" document for people that want to write level files. And consider that being exhaustive in describing the implications of different commands is actually discouraging to readers. So be concise. Don't worry about specifying things that are easily observable by the author - for example, that a "fade out" command will be depicted in the time slider as a hatched area. The author can simply observe that - it's nothing that is needed for authoring.

# Overview

Use this guide to write a level file: lay out the rooms, place people and objects, script what happens, and write the questions the player will solve.

# "General" Section

The `general` section contains top-level name/value settings for the level.

## Name/value Pairs

* `title` (required) - the display name of the level.
* `activeCharacter` (optional) - the character selected when the level first opens. Default: the first loaded character; if no characters exist, level loading fails.
* `startTime` (optional) - the earliest time that the level uses when describing when events occur. Default: derived from `time` or the itinerary when possible, otherwise `0:00`.
* `time` (optional) - the time shown on the slider when the player first begins the level. Default: `startTime`.
* `endTime` (optional) - the latest time that the level uses when describing when events occur. Default: derived from the itinerary when possible, otherwise the resolved `startTime`.
* `groundFloorRoom` (optional) - name the room that should sit at ground level. By default, the bottom of the map is ground level.
* `background` (optional) - the starting background image, for example `daySky.png`. Put the image in `public/assets/backgrounds/` and use just its filename.
* `winSynopsis` (optional) - the text shown when the player completes the level. Default: `You completed the level.`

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

Write three rows, from back to front, with four columns for each map tile across the room. Use `.` for empty space (`#` also counts as empty). Define every other letter in the room legend.

A legend entry names a character or item. To stack items in one spot, separate them with `|`. You can put one character at the end of the stack, as in `Chair|Cushion|Hero`.

Example for a 1-tile-wide room:

````md
## Guard Room

```
....
.G..
K...
```

* G=Guard
* K=Purple Key
````

## Door Modifiers

In `exits`, a plain room name such as `Kitchen` creates an open doorway.

Use `Study (open)` or `Study (closed)` to add a door. Use `locked` or `unlocked` for a door with a lock, and add `lockable` (or `unlockable`) on each side where characters may operate it. For example, `Study (locked, lockable with Iron Key)` starts locked and requires the character to carry `Iron Key` to operate it from this side. Define the key in `items`.

If you list the same door in both rooms, give it the same starting state on both sides.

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

See the [Duchess example](public/levels/characters.md) for a complete body, or use the [Krita exporter](kritaPlugin/README.md). Put artwork in `public/assets/bodies/` and write filenames without paths. Prepare the parts in a standing, right-facing pose, with the far arm behind the torso.

Write dimensions as positive `width,height` pairs. Write pivots and connections as `x,y` pairs measured from the top left of the relevant image, rightward and downward. Use `nearHandConnection` or `farHandConnection` to adjust where a held item sits, measuring from the top left of that arm image, for example `* nearHandConnection=63,176`.

For a custom head on the standard body, supply only `headImage`. An incomplete set of body parts also uses the standard body.

## Initial Appearance

Define custom skins with level-three headings inside a character subsection. A skin may override `headImage` and `description`; omitted skin values fall back to the character's base values.

Put skin images in the same folder as the base head. For a full illustrated body, match the proportions of the base head image.

Set `appearsAs` to a skin heading under that character. Omit it or use `appearsAs=default` to start with the base appearance. Don't name a custom skin `default`.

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

Define `## Chair` once, then use `Chair #1` and `Chair #2` to place two matching chairs. Use one space before `#` and one number at the end. Use the same numbered name in the itinerary to refer to that chair later. Give each separate object its own name or number rather than placing the same object twice.

Numbered copies use the base item's properties and display title. To customize `Chair #2`, write `## Chair #2` and list only the properties to override. Omitted properties still come from `Chair`, including properties inherited from imports. Use `* description=` or `* image=` to explicitly clear either field. If there is no `Chair` definition, an explicit `## Chair #2` works as a standalone item with the usual defaults.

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

You can write absolute timestamps out of order. An omitted name and a relative `:` still follow the order of lines in the file. A `:` can follow another character's activity, which is useful when writing a conversation.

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

Use `@ Room` or `@ Room (50%)` to specify where a character should be. Use a whole percentage from `0` to `100` to choose a spot across the room. Omit the room to use the current room, as in `@ (50%)`.

Examples:
* `0:15:03 John @ Library`
* `0:15:03 John @ Library (0%)`
* `0:15:03 John @ Library (50%)`
* `0:15:03 John @ Library (100%)`

With `goes`, an absolute timestamp is when the character starts walking. With `@`, it's when they should arrive. A relative `:` starts either activity after the preceding line finishes.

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

The source must be visible and in a room when the sound starts. An item can emit from the floor or from a character's hand, but not from inventory.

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

Choose `left`, `right`, `up`, `down`, `upleft`, `upright`, `downleft`, or `downright`. Or name a visible person or object in the same room when the gesture starts. An object in inventory can't be a target. Don't use the direction or speed words as character or item names.

Pointing takes 1 second by default, 0.5 seconds with `quickly`, or 2 seconds with `slowly`. The pointing character is busy until the gesture ends.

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

A fade takes 2 seconds by default, 4 seconds with `slowly`, or 0.2 seconds with `quickly`. Other activities can continue during a fade, and the fade doesn't change which character an omitted name refers to.

Start with `fade in` to open on black, or end with `fade out` to close on black. Don't overlap fades. A title carries into the next fade-in unless you supply a new one.

Use `fade out with "Text"` to pause on black long enough to read the title. A following `:` waits for both the fade and the pause; an absolute timestamp can still start a scene change as soon as the screen is black. To control the pause yourself, use `set intertitle` before a plain `fade out`, then choose when to `fade in`.

### Teleports

Use `teleports` with the same destinations as `goes` to move a character instantly, even to a room with no connecting door. Teleport only while the scene is fully black and the character isn't busy.

Example:
* `0:15:03 fade out`
* `: John teleports to Study (80%)`
* `: faces left`
* `: fade in`

Put the teleport before any `fade in` at the same time.

### Set Background

Write `set background "Filename.png"` or `set background to "Filename.png"`, without a character name. Use a quoted filename without a path. Change the background only while the scene is fully black, before any `fade in` at the same time.

Example combining a teleport and background change:
* `0:15:03 fade out with "Later that evening"`
* `: John teleports to Study`
* `: set background to "nightSky.png"`
* `: fade in`

Neither the teleport nor the background change takes time. To set the starting background, use `background=daySky.png` in General.

### Set Intertitle

Write `set intertitle [to] "Text"` without a character name, for example `: set intertitle to "And more hours passed"`. You can change the title at any time without delaying the next activity. The title is only visible when the scene is faded out or fading.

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

Use filenames without paths.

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