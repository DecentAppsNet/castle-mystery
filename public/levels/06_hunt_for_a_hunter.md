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
* style=Old Castle

## North Stairwell
* style=Old Castle

```
....
.T..
....
```

* T=Toro
* exits=King's Quarters (locked, unlockable)

## Upper Hall
* style=Finished
* exits=South Stairwell

## Library
* style=Finished
* exits=Upper Hall | Study

```
.bc.
..R.
.h..
```

* b=Falconry Book | Parts of Animals
* c=Cookbook
* R=Roberto
* h=Chair Right #4

## Study
* style=Finished
* exits=North Stairwell (Closed) | Library (Closed)

```
..m.
....
....
```

* m=Unfinished Manuscript 

## Guest Chamber
* style=Finished
* exits=South Stairwell (Unlocked, lockable)
* obscured=true

```
....
..A.
....
```

* A=Alfonso

## Bathing Chamber
* style=Finished
* exits=Guest Chamber
* obscured=true

```
..G.
....
...s
```

* G=Bathtub | Garsenda
* s=Small Rug

## Royal Reception Hall
* style=Finished
* exits=North Stairwell
* obscured=true

```
..G.....
........
........
```

* G=Chair Right #5 | Gualtiero

## Dining Hall
* style=Finished
* exits=South Stairwell
* obscured=true

```
...JKA..
...t.r..
...GPU..
```

* t=Dining Table
* r=Right Dining Table
* J=Chair Right #1
* K=Chair Left #1
* A=Chair Left #2
* G=Chair Right #2
* P=Chair Right #3 | Pope
* U=Chair Left #3 | Ugolino

## Kitchen
* style=Old Castle
* exits=Dining Hall | Pantry (Closed)
* obscured=true

```
o.tc
....
....
```

* o=Lidded Basket
* c=Broth Cauldron | Flue
* t=Falcon's Hood

## Pantry
* style=Old Castle
* obscured=true

```
.r.s
..Mt
...u
```

* r=Affixed Parchment
* M=Maryam
* s=Storage Rack #2
* t=Storage Rack #3
* u=Storage Rack #4

## Entrance Vestibule
* style=Finished
* exits=North Stairwell | Outside (Unlocked)

```
....G...
........
....H...
```

* G=Guard 1
* H=Guard 4

## Falconer's Quarters
* style=Old Castle
* exits=South Stairwell
* obscured=true

## Falconry Chamber
* style=Old Castle
* exits=Falconer's Quarters (Closed) | Equipment Store (Closed)
* obscured=true

```
...f....
........
........
```

* f=Perching Stand|Furia Perched

## Equipment Store
* style=Old Castle
* exits=North Stairwell
* obscured=true

```
..fr
..B.
.g..
```

* B=Benedetto
* g=Glove
* r=Storage Rack | Net
* f=Storage Rack Fallen

## King's Quarters
* style=Finished
* exits=North Stairwell (Locked, Unlockable)

```
....m...
......F.
........
```

* F=King Frederick
* m=Unfinished Manuscript 2

## Game Room
* style=Finished
* exits=South Stairwell

```
....
....
b...
```

* b=Geometry Book

## Staff Quarters
* style=Old Castle
* exits=South Stairwell (Closed)

```
r...
....
....
```

* r=Rag

## Outside
* style=Courtyard
* title=
* outside=true

# Characters

## Garsenda
* description=A 28-year-old woman with mostly dry hair.
* appearsAs=Asleep
* orientation=laying
* facing=left

### Asleep
* description=She fell asleep in the bathtub.
* headImage=garsendaAsleep.png

## Gualtiero
* isTitleKnown=true
* items=Discarded Note
* orientation=sitting

## King Frederick
* description=A 13-year-old boy that acts nothing like one.
* isTitleKnown=true
* appearsAs=Asleep

### Asleep
* headImage=kingFrederickAsleep.png
* description=Sleeping peacefully late into the day.

## Pope
* isTitleKnown=true
* orientation=sitting
* visible=false

## Toro
* isTitleKnown=true
* facing=left

## Ugolino
* isTitleKnown=true
* orientation=sitting
* visible=false

# Items

## Affixed Parchment
* title=Pastello Recipe
* description=“Four wood pigeons, drawn and seethed. Strip the flesh and mince with onions fried in oil. Bray cloves, pepper and a little cinnamon. Steep saffron in warm broth. Mingle all with salt, verjuice and good fat. Enclose in a crust of fine flour and bake until well coloured. For four at table.”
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
* description=“Wild Duck - Rich, dark meat. Fatty. | Grouse - Earthy, gamey flavor. | Pheasant - Lean meat. Mild flavor. | Partridge - Delicate, mild. | Wood pigeon - Dark, lean, gamey.”

## Discarded Note
* image=letter.png
* description=“For the reception of Lord Alfonso, Count of Provence, and Lady Garsenda, his wife: | * Guest chambers prepared. | * One bed furnished with linen. | * Four wood pigeons, plucked, skinned, gutted and trimmed. | * Eight bottles of wine. | * Barley for four horses."

## Falcon's Hood
* visible=false
* imageScale=30
* stackOffsetY=2
* stackOffsetX=1

## Geometry Book
* title=Principles of Measurement by Thales of Maletus
* image=codex.png
* description=“Establish two well-separated points. From each, reckon the direction toward a distant thing. Where the two lines cross, there must the thing reside.”

## Falconry Book
* title=The Big Book of Falconry
* image=codex.png
* description=“A falcon may be moved on the arm, even by the untrained, provided the bird is well-manned and hooded. The bearer must be gloved to prevent injury. We do, of course, recommend only handlement by a trained and familiar falconer.”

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

## Net
* image=falconNet.png
* description=For capturing butterflies and birds of prey.

## Parts of Animals
* title=Parts of Animals by Aristotle
* image=codex.png
* description=“Dwarf-like again is the race of birds and fishes; and so in fact, as already has been said, is every animal that has blood. This is the reason why no other animal is so intelligent as man.”

## Right Dining Table
* image=diningTable.png
* imageScale=80
* drawOffsetZ=.2
* drawOffsetX=-.9

## Storage Rack
* description=A place to put supplies.

## Storage Rack Fallen
* title=Storage Rack (Fallen)
* description=Fallen on its side, but still capable of storing things on the floor.
* image=storageRackFallen.png
* imageScale=85
* drawOffsetY=.75
* drawOffsetX=-1.2
* visible=false

## Storage Rack #2
* description=

## Storage Rack #3
* description=

## Storage Rack #4
* description=

## Unfinished Manuscript
* description=OF BIRDS AND DOORS | “While a largely-sized bird could possess strength to grasp a knob firmly, and by its own weight supply force sufficent for rotation, it is not in the nature of birds to behave thusly. A bird does not apply its talents to the opening and closing of doors. Or at least, this has not entered my observations.”
* image=letter.png

## Unfinished Manuscript 2
* title=Unfinished Manuscript
* description=ANATOMY OF BIRDS OF PREY | “My dissection of several birds of prey showed consistency in the breast flesh of darkened color. From goshawk, gyrfalcon, and peregrine, I observe this. I suspect a bird's musculature allowing sustained flight contributes. Though in some smaller birds the same coloration may also be found.”
* image=letter.png

# itinerary

0:00:32 King Frederick @ King's Quarters
: waits 1
: appears as default
: thinks, "Something waked me."
: thinks, "I know not what."

0:00:00 Alfonso @ Guest Chamber
: faces left
: says, "We give him a wife twice his age."
: says, "And even named “[flourish]Constance[/]”!"
: says, "As though to replace his dead mother."
: faces right
: says, "How could he not be pleased?"
: Garsenda says, "[whisper]Zzzzz[/]"
: faces left
: Alfonso thinks, "When my best thoughts are voiced,"
: thinks, "Garsenda is somehow always sleeping."
: goes to Library (30%)

0:00:00 Toro @ North Stairwell
0:00:01 says "[yell]Benedetto![/]"
: Benedetto says, "What are you doing here?"
: Toro says "Herald."
: Benedetto says, "What are you heralding?"
: Toro says, "Guests."
: Benedetto says, "What guests?"
: Toro says, "Pope. Ugolino."
: Benedetto says, "[emphasis]Two[/] more people for dinner?"
: Toro says, "Agreement."
: goes to Entrance Vestibule

0:00:00 Maryam @ Pantry
: goes to Staff Quarters

0:00:01 Gualtiero @ Royal Reception Hall
: thinks, "I am in want of some snack before dinner."
: thinks, "Must I fetch it myself from the kitchen?"
: thinks, "If the maidservant would only make her rounds."
: thinks, "My request could be made upon her visit."
: drops Discarded Note
: thinks, "A small test for her."
: thinks, "If she stops by, she will collect the refuse."
: thinks, "And perhaps avoid scolding."

0:00:10 Maryam @ Staff Quarters
: thinks, "A moment of peace."
: thinks, "Before Benedetto starts yelling at me."
: waits 2
: says, "[whisper](sigh)[/]"
: takes rag in left hand
: goes to Game Room

0:00:15 Benedetto takes Glove
(need a skin later for Benedetto wearing a glove)
: Benedetto goes to Falconry Chamber

0:00:20 Benedetto takes Furia Perched in right hand
: goes to Kitchen

0:00:26 Alfonso @ Library (30%)
: Roberto faces Alfonso
: Alfonso says "You look like me, but with..." to Roberto
: says "less hair and more anxiety."
: waits 5
: thinks, "What a horrific noise!"
: thinks, "I choose not to think of it further."
: goes to Study

0:00:26 Maryam @ Game Room
: goes (20%)
: waits
: goes (50%)
: waits 2
: faces left
0:00:32 Maryam faces right
: says, "[whisper](gasp)[/]"
: thinks, "A wood pigeon?"
: thinks, "Odd."

0:00:30 Benedetto @ Kitchen
: thinks, "One snap will do it."
: Furia Perched emits "[yell]SHRIEK![/]" loudly
: Furia Perched becomes Furia Dead
: Benedetto drops Furia Dead
: Glove becomes Glove Stained
: show Falcon's Hood
: thinks "I must point blame away from me."
: takes Falcon's Hood
: goes to Guest Chamber (90%)

0:00:33 Roberto @ Library
(He hears Furia's loud shriek)
: faces right
: thinks, "That can only be... [tense]Furia![/]"
: goes to Falconry Chamber

0:00:33 Toro @ Entrance Vestibule
: faces left
: Guard 1 faces left
: Guard 4 faces left
: Toro waits
: Toro goes to North Stairwell

0:00:33 Gualtiero thinks, "Curious."

0:00:45 Roberto @ Falconry Chamber
: faces right
: waits
: faces left
: thinks, "[tense]She is gone![/]"
: thinks, "Perhaps loose in the palace."
: goes to Entrance Vestibule (20%)

0:00:45 Benedetto @ Guest Chamber
0:00:46 Garsenda says "[whisper]Zzzzz[/]"
: Benedetto goes to Bathing Chamber

0:00:48 Benedetto @ Bathing Chamber
: drops Falcon's Hood on Small Rug
: drops Glove Stained on Small Rug
: goes to Kitchen

0:00:50 Alfonso @ Study
: faces left
: takes Unfinished Manuscript in right hand
: thinks, "Ah! An early draft of Frederick's."
: thinks, "Perhaps, I shall add annotation."
: thinks, "Or lewd marginalia!"
: drops Unfinished Manuscript
: goes to Library
: takes Cookbook in right hand
: sits in Chair Right #4
: faces right
: waits 3
: thinks "This book just makes me hungry for a dinner hours away."
: drops Cookbook
: goes to Study

0:00:41 Maryam @ Game Room
: thinks, "There he goes upstairs."
: thinks, "For a book in the library?"
: takes Geometry Book in right hand
: goes to Library

(As Benedetto leaves the Bathing Chamber)
0:00:51 Garsenda says "[whisper]ZzzZzzz[/]"

0:00:55 Roberto @ Entrance Vestibule
: says "Keep the outer door closed!"
: Toro faces right
: Guard 1 faces Roberto
: Guard 4 faces Roberto
: Guard 1 says, "That is what we always do."
: Roberto says, "Good! Continue to do so."
: Guard 4 says, "Why would we leave the door open?"
: Roberto says, "[yell]Just keep it shut![/]"
: Guard 1 says, "We don't take orders from you."
: Roberto says, "Then do what you were already planning to do!"
: Guard 4 says, "Maybe we don't want to."
: Roberto goes to Equipment Store

0:00:55 Maryam @ Library
: drops Geometry Book
: thinks, "He is not here."
: thinks, "My job is so dull, I am drawn..."
: thinks, "to the barest hint of intrigue."
: goes to Staff Quarters

0:01:07 Benedetto @ Kitchen
: thinks, "And now to prepare a meal for six!"

0:01:20 Roberto @ Equipment Store
: faces right
: waits .5
: faces left
: thinks, "Someone took the glove."
: faces right
: thinks, "I may need that net."
: says, "Toro!"
: Toro goes to Equipment Store (80%)
: Roberto points at Net
: Roberto says, "Get the net!"
: Roberto says, "It is too high for me to reach."
: Toro says, "[yell]Toro! Toro! Toro![/]"
: hide Storage Rack
: show Storage Rack Fallen
: Storage Rack Fallen emits "[yell]Smash![/]" loudly.
: Roberto takes Net in right hand
: Toro faces Roberto
: Roberto says, "Furia is missing!" to Toro
: Toro says, "[yell]Shock![/]"
: Roberto says, "Go up the stairwell and..."
: says, "wait for me in the Upper Hall."
: says, "Search every room along the way."
: Roberto goes to Falconer's Quarters
0:01:47 Toro goes to North Stairwell

0:01:25 Maryam @ Staff Quarters
: says, "I suppose I should help Benedetto."
0:01:33 faces right
: thinks, "Such a racket!"
: thinks, "Best not to investigate,"
: thinks, "when I'll be asked for in the kitchen."
: goes to Kitchen

0:01:25 King Frederick @ King's Quarters
: stands
: goes (10%)
: unlocks North Stairwell
: goes to Royal Reception Hall
0:01:29 Gualtiero goes (30%)
: says, "Good Terce to you, Sire."
: King Frederick says, "Let us speak in my quarters."
: goes to King's Quarters (10%)
0:01:36 Gualtiero goes to King's Quarters
: King Frederick locks North Stairwell
: goes (80%)

(Alfonso must be in Study to establish positioning of the 2nd crash)
0:01:35 Alfonso @ Study
: thinks, "It is a day for loud noises, apparently."
: thinks, "I am bored."
: goes to Entrance Vestibule

0:01:48 Alfonso @ Entrance Vestibule
: says "I will take some air..." to Guard 1, 
: says "And arrive back by Sext for dinner."
: Guard 1 says, "We are guards."
: Guard 4 says, "Nobody really checks with us on these things."
: Alfonso says, "Could you not notify someone?"
: Guard 1 says, "We're really bad at notifying, though."
: Guard 4 says, "Yeah, especially me!"
: Alfonso says, "(sigh)"
: goes to Outside (90%)
: hide Alfonso

0:01:48 Gualtiero @ King's Quarters
: King Frederick says, "My cook, my falconer, even you..."
: faces Gualtiero
: says, "all men of the cloth."
: says, "Formerly, in your case."
: Gualtiero says, "But my King, educated men are scarce."
: King Frederick says, "Must every man in my service be provided by the Church?" to Gualtiero
: Gualtiero says, "Where else can be found men learned in letters?"
: King Frederick says, "Capua, Salerno, across the sea..."
: says, "The World is large, Gualtiero!"
: Gualtiero says, "Or Barcelona. Perhaps speak with the Count."
: King Frederick says, "Alfonso speaks of naught but my marriage."
: Gualtiero says, "A marriage is a negotiation."
: King Frederick says, "I could broaden the topic."
: Gualtiero says, "Surely. But perhaps on that specific point of staffing..."
: King Frederick says, "I should not speak of it before the Holy Father."
: Gualtiero says, "Such a master of tact you are, Sire!"
: King Frederick faces right
: waits 2
: says, "Thank you, Chancellor. You are dismissed."
: Gualtiero goes to Royal Reception Hall

0:01:49 Toro @ North Stairwell
: faces left
: waits .5
: faces right
: goes to Royal Reception Hall

0:01:50 Roberto @ Falconer's Quarters
: faces right
: waits .5
: goes to South Stairwell

0:01:52 Roberto @ South Stairwell
: faces right
: waits .5
: goes to Staff Quarters

0:01:55 Roberto @ Staff Quarters
: faces right
: waits .5
: goes to Game Room

0:01:56 Toro @ Royal Reception Hall
: faces right
: waits .5
: faces left
: thinks "Furia. Absence."
: goes to Study

0:02:00 Roberto @ Game Room
: thinks, "This will be my job, [tense]if not my head[/]!"
: goes to Dining Hall

0:02:03 Toro @ Study
: faces right
: waits .5
: faces left
: thinks "Disappointment."
: goes to Library

0:02:07 Toro @ Library
: faces right
: waits .5
: faces left
: thinks "Continuation. Disappointment."
: goes to Upper Hall

0:02:08 Roberto @ Dining Hall
: faces left
: waits .5
: goes to Kitchen

0:02:11 Roberto @ Kitchen
: faces left
: waits .5
: goes to Pantry

0:02:13 Toro @ Upper Hall
: faces right
: waits .5
: thinks "Failure."
: faces left

0:02:13 Roberto @ Pantry
: waits .5
: goes to Guest Chamber

(Witnessable by Roberto, just coming in to the Guest Chamber.)
0:02:22 Garsenda says, "[whisper]Zzzzz[/]"

0:02:23 Roberto @ Guest Chamber
: faces left
: waits .5
: goes to Bathing Chamber

0:02:25 Roberto @ Bathing Chamber
: says "[tense]The glove![/]"
: Roberto takes Glove Stained
: says "[tense]The hood![/]"
: Roberto takes Falcon's Hood
: Roberto goes (30%)
: Roberto faces Garsenda
: Garsenda appears as default
: Roberto says "[yell]What have you done with her?[/]"
: Garsenda says, "You dare disturb my private bath?"
: Roberto says, "A bird's life is at stake, Madam."
: Roberto says, "Remain here in the bathing tub."
: Garsenda says, "I was already going to do that."
: Roberto says, "Then continue to do so."
: Garsenda says, "[yell]Get out![/]"
: Roberto goes to Upper Hall

0:02:49 Gualtiero @ Royal Reception Hall
: thinks, "The refuse remains."
: thinks, "But perhaps the maidservant shall [tense]not[/]!"
: thinks, "...remain ...in the King's service?"
: thinks, "Hmm. It could be worded better."
: Gualtiero sits in Chair Right #5
: faces right

0:02:53 Toro faces right
0:02:54 Roberto @ Upper Hall
: faces left
: says "And?"
: Toro says "Nowhere."
: Roberto says "Guard the Countess."
: says "She must not leave the bathing chamber."
: says "I will keep searching."
: Toro goes to Guest Chamber (80%)

0:03:05 Roberto goes to Library
: faces left
: waits .5
: faces right
: waits .5
: goes to Study
: faces left
: waits .5
: faces right

0:03:10 fade out with "Some Hours Later..."
: set background to "nightSky.png"
: Roberto teleports to Falconry Chamber
: sits
: Gualtiero teleports to Dining Hall (80%)
: sits in Chair Left #2
: faces left
: King Frederick teleports to Dining Hall (50%)
: sits in Chair Left #1
: faces left
: Garsenda teleports to Dining Hall (30%)
: sits in Chair Right #2
: Alfonso teleports to Dining Hall (30%)
: sits in Chair Right #1
: faces right
: show Alfonso
: show Pope
: faces left
: show Ugolino
: faces left
: Toro teleports to Entrance Vestibule (20%)
: Maryam teleports to South Stairwell
: faces right
: fade in

0:03:17 Ugolino @ Dining Hall
: says, "The monks from Monreale shave the tops of their heads."
: Alfonso says, "Then I fear I must have insulted the poor falconer!"
: Pope says, "Dear Count, I don't approve of clergymen pursuing hunting."
: says, "But Roberto's skill is my gift to his Highness."
: Garsenda says, "I have always admired falcons."
: King Frederick says, "Then I shall show you my best!" 
: King Frederick says, "[yell]Maidservant![/]"
: Maryam goes to Dining Hall (20%)

0:03:47 Maryam @ Dining Hall (20%)
: King Frederick says, "Fetch the falconer, and..." to Maryam
: says, "have him bring Furia."
: Maryam says, "Yes, Highness."
: goes to Falconry Chamber
: faces Roberto
: waits .5

# Conclusions

* characters=King Frederick | Maryam bint Yūsuf | Matteo il Toro | Furia | Gualtiero of Masala | Pope Innocent III | Garsenda II de Sabran | Alfonso of Aragon | Roberto di Monreale | Ugolino di Conti | Benedetto di Monreale
* senses=the overhead rafters | a manner of speaking | fear of recapture | a gilded cage | an unexpected disguise | the Chancellor's custody | the King's secret hiding place | a fit of rage

## A Furious Sound
* conclusion=[Furia] was in the [Kitchen] when people heard her cry.---A second loud noise emanated from the [Equipment Store] later.

* revealRooms=Dining Hall | Guest Chamber | Royal Reception Hall | Pantry

## Whereabouts
* conclusion=At dinner's end, Furia was located in the [Dining Hall] (in [a manner of speaking]).