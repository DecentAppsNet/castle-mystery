# General

* title=Hunt for a Hunter
* activeCharacter=Toro
* time=0:00:00
* background=daySky.png
* imports=items.md | characters.md | roomStyles.md
* description=There was one pursuit the King favored above all others - falconry. His love for these birds of prey never waned.
* winSynopsis=Frederick found the falcon, of course. And he found a new falconer as well.

# Map

```
.A....B...
.ACCDEB...
.AFGHHBPPS
QAIIJKBLLS
RAMNNOBLLS
```

* A=South Stairwell
* B=North Stairwell
* C=Upper Hall
* D=Library
* E=Study
* F=Guest Chamber
* G=Bathing Chamber
* H=Royal Reception Hall
* I=Dining Hall
* J=Kitchen
* K=Pantry
* L=Entrance Vestibule
* M=Falconer's Quarters
* N=Falconry Chamber
* O=Equipment Store
* P=King's Quarters
* Q=Game Room
* R=Staff Quarters
* S=Outside

# Rooms

## South Stairwell

## North Stairwell

```
....
.T..
....
```

* T=Toro

## Upper Hall
* exits=South Stairwell

## Library
* exits=Upper Hall | Study

```
.bc.
..R.
....
```

* b=Falconry Book | Parts of Animals
* c=Cookbook
* R=Roberto

## Study
* exits=North Stairwell (Closed) | Library (Closed)

```
..m.
....
....
```

* m=Unfinished Manuscript 

## Guest Chamber
* exits=South Stairwell (Unlocked, lockable)
* obscured=true

## Bathing Chamber
* exits=Guest Chamber (Closed)
* obscured=true

```
..bs
....
....
```

* b=Bathtub
* s=Small Rug

## Royal Reception Hall
* exits=North Stairwell
* obscured=true

## Dining Hall
* exits=South Stairwell
* obscured=true

## Kitchen
* exits=Dining Hall | Pantry (Closed)
* obscured=true

```
ortc
....
....
```

* r=Affixed Parchment
* o=Lidded Basket
* c=Broth Cauldron | Flue
* t=Falcon's Hood

## Pantry
* obscured=true

## Entrance Vestibule
* exits=North Stairwell | Outside (Unlocked)

## Falconer's Quarters
* exits=South Stairwell
* obscured=true

## Falconry Chamber
* exits=Falconer's Quarters (Closed) | Equipment Store (Closed)
* obscured=true

```
...f....
........
........
```

* f=Perching Stand|Furia Perched

## Equipment Store
* exits=North Stairwell
* obscured=true

```
....
..B.
.g..
```

* B=Benedetto
* g=Glove

## King's Quarters
* exits=North Stairwell (Locked)

```
....m...
......F.
........
```

* F=King Frederick
* m=Unfinished Manuscript 2

## Game Room
* exits=South Stairwell

## Staff Quarters
* exits=South Stairwell (Closed)

## Outside
* title=
* outside=true

# Characters

## Toro
* isTitleKnown=true
* facing=left

## King Frederick
* description=A 13-year-old boy that acts nothing like one.
* isTitleKnown=true

## Gualtiero
* isTitleKnown=true

## Pope
* isTitleKnown=true

## Ugolino
* isTitleKnown=true

# Items

## Affixed Parchment
* title=Pastello Recipe
* description=Four wood pigeons, drawn and seethed. Strip the flesh and mince with onions fried in oil. Bray cloves, pepper and a little cinnamon. Steep saffron in warm broth. Mingle all with salt, verjuice and good fat. Enclose in a crust of fine flour and bake until well coloured. For four at table.
* drawOffsetY=-7
* drawOffsetX=2

## Bathtub
* drawOffsetY=1

## Broth Cauldron
* description=A boiling pot of broth made from some remains of the meal preparation (bones, entrails) along with leeks, onions, garlic, and seasoning.
* drawOffsetY=1

## Cookbook
* title=Feasts of Fowl
* image=codex.png
* description=Wild Duck - Rich, dark meat. Fatty. | Grouse - Earthy, gamey flavor. | Pheasant - Lean meat. Mild flavor. | Partridge - Delicate, mild. | Wood pigeon - Dark, lean, gamey.

## Falcon's Hood
* visible=false
* imageScale=30
* stackOffsetY=2
* stackOffsetX=1

## Falconry Book
* title=The Big Book of Falconry
* image=codex.png
* description=Jesses secure a falcon to its perch. A falcon may be moved on the arm, even by the untrained, provided the bird is well-manned and hooded. And of course, the bearer must be gloved. We do not recommend this practice, but it is conceivable.

## Flue
* drawOffsetY=-6

## Furia Dead
* title=Corpse of Furia
* description=Sadly, the King's prized falcon is dead. Her hood has been removed.
* image=furiaDead.png

## Glove Stained
* title=Falconer's Glove (Stained)
* description=Made from pale, tawed goatskin leather. Yellow-stained at the cuff.
* image=gloveYellowStained.png
* imageScale=50

## Lidded Basket
* title=Offal Basket
* description=Contains onion skins, gristle, feathers.
* imageScale=60

## Parts of Animals
* title=Parts of Animals by Aristotle
* image=codex.png
* description=Dwarf-like again is the race of birds and fishes; and so in fact, as already has been said, is every animal that has blood. This is the reason why no other animal is so intelligent as man.

## Unfinished Manuscript
* description=OF BIRDS AND DOORS | While a largely-sized bird could possess strength to grasp a knob firmly, and by its own weight supply force sufficent for rotation, it is not in the nature of birds to behave thusly. A bird does not apply its talents to the opening and closing of doors. Or at least, this has not entered my observations.
* image=letter.png

## Unfinished Manuscript 2
* title=Unfinished Manuscript
* description=ANATOMY OF BIRDS OF PREY | My dissection of several birds of prey showed consistency in the breast flesh of darkened color. From goshawk, gyrfalcon, and peregrine, I observe this. I suspect a bird's musculature allowing sustained flight contributes to this. Though in some smaller birds the same coloration may also be found.
* image=letter.png

# itinerary

0:00:00 Toro @ North Stairwell
0:00:01 says "[yell]Benedetto![/]"
: Benedetto says, "What are you doing here?"
: Toro says "Herald."
: Benedetto says, "What are you heralding?"
: Toro says, "Guests."
: Benedetto says, "What guests?"
: Toro says, "Pope. Ugolini."
: Benedetto says, "[emphasis]Two[/] more people for dinner?"
: Toro says, "Agreement."
: goes to Entrance Vestibule

0:00:15 Benedetto takes Glove
(need a skin later for Benedetto wearing a glove)
: Benedetto goes to Falconry Chamber

0:00:20 Benedetto takes Furia Perched in right hand
: goes to Kitchen

0:00:30 Benedetto @ Kitchen
: thinks, "One snap will do it."
: Furia Perched emits "[yell]SHRIEK![/]" loudly
: Furia Perched becomes Furia Dead
: Benedetto drops Furia Dead
: Glove becomes Glove Stained
: show Falcon's Hood
: thinks "I must point blame away from me."
: takes Falcon's Hood
: goes to Bathing Chamber

0:00:46 Benedetto @ Bathing Chamber
: drops Falcon's Hood on Small Rug
: drops Glove Stained on Small Rug
: goes to Kitchen
: thinks, "And now to prepare a meal for six!"

0:01:00 fade out with "Some Hours Later..."
: set background to "nightSky.png"
: fade in

0:01:05 Benedetto @ Kitchen
: thinks "With luck, it will suffice."
