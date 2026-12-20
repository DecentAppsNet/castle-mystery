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
* exits=South Stairwell (Unlocked)
* obscured=true

## Bathing Chamber
* exits=Guest Chamber (Closed)
* obscured=true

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
.rc.
....
...o
```

* r=Recipe
* o=Offal Basket
* c=Cauldron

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

* f=Furia Perched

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

## Unfinished Manuscript
* description=OF BIRDS AND DOORS | While a largely-sized bird could possess strength to grasp a knob firmly, and by its own weight supply force sufficent for rotation, it is not in the nature of birds to behave thusly. A bird does not apply its talents to the opening and closing of doors. Or at least, this has not entered my observations.
* image=letter.png

## Unfinished Manuscript 2
* title=Unfinished Manuscript
* description=ANATOMY OF BIRDS OF PREY | My dissection of several birds of prey showed consistency in the breast flesh of darkened color. From goshawk, gyrfalcon, and peregrine, I observe this. I suspect a bird's musculature allowing sustained flight contributes to this. Though in some smaller birds the same coloration may also be found.
* image=letter.png

## Falconry Book
* title=The Big Book of Falconry
* image=codex.png
* description=Jesses secure a falcon to its perch. A falcon may be moved on the arm, even by the untrained, provided the bird is well-manned and hooded. And of course, the bearer must be gloved. We do not recommend this practice, but it is conceivable.

## Cookbook
* title=Feasts of Fowl
* image=codex.png
* description=Wild Duck - Rich, dark meat. Fatty. | Grouse - Earthy, gamey flavor. | Pheasant - Lean meat. Mild flavor. | Partridge - Delicate, mild. | Wood pigeon - Dark, lean, gamey.

## Recipe
* title=Pastello of Wood Pigeons
* description=Four wood pigeons, drawn and seethed. Strip the flesh and mince with onions fried in oil. Bray cloves, pepper and a little cinnamon. Steep saffron in warm broth. Mingle all with salt, verjuice and good fat. Enclose in a crust of fine flour and bake until well coloured. For four at table.

## Parts of Animals
* title=Parts of Animals by Aristotle
* image=codex.png
* description=Dwarf-like again is the race of birds and fishes; and so in fact, as already has been said, is every animal that has blood. This is the reason why no other animal is so intelligent as man.

## Offal Basket
* description=Contains onion skins, gristle, feathers. 

## Cauldron
* description=A boiling pot of broth made from some remains of the meal preparation (bones, entrails) along with leeks, onions, garlic, and seasoning.

## Glove
* title=Falconer's Glove
* description=Made from pale, tawed goatskin leather designed to withstand the puncture of talons.

## Glove Stained
* title=Falconer's Glove (Stained)
* description=Made from pale, tawed goatskin leather. Yellow-stained at the cuff.
* image=gloveYellowStained.png

# itinerary

0:00:00 King Frederick goes to Royal Reception Hall
: goes Upper Hall
: goes Bathing Chamber
: goes Game Room
: goes Pantry
: goes Staff Quarters
: goes Entrance Vestibule

0:00:00 Toro @ North Stairwell
0:00:01 says "[yell]Cook![/]"
: Benedetto says, "What are you doing here?"
: Toro says "Herald."
: Benedetto says, "What are you heralding?"
: Toro says, "Guests."
: Benedetto says, "What guests?"
: Toro says, "Pope. Ugolini."
: Benedetto says, "[emphasis]Two[/] more people for dinner?"
: Toro says, "Agreement."
: goes to Entrance Vestibule
