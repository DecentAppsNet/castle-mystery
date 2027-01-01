# General

* title=Hunt for a Hunter
* activeCharacter=Toro
* time=0:00:00
* background=huntingGroundsMorning.png
* imports=items.md | characters.md | roomStyles.md
* description=Dinner would be served when the sun held its highest point. King Frederick's guests arrived with aims to persuade him. He wanted only to play with his magnificent bird. But even at a young age, with power to do as he pleased, Frederick knew better than to neglect his affairs.
* winSynopsis=Frederick personally oversaw the investigation of Furia's disappearance and swiftly arrived at the truth. Roberto lost his job and reputation. And Benedetto received the exact treatment he had given to the King's beloved pet - plucked, skinned, gutted, and trimmed.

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
* exits=North Stairwell (closed)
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

* t=Dining Table | A Dinner Finished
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
ok.c
....
..l.
```

* o=Lidded Basket
* k=Kitchen Table | Wood Pigeon Chunks | Falcon's Hood
* c=Broth Cauldron | Flue
* l=Kitchen Table #2 | Mortar and Pestle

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
..m.....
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

## Benedetto
* items=Kitchen Knife | Furia Feathers | Furia Bones

## Garsenda
* description=A charming woman with mostly dry hair.
* appearsAs=Asleep
* orientation=laying
* facing=left

### Asleep
* description=She fell asleep in the bathtub.
* headImage=garsendaAsleep.png

## Gualtiero
* isTitleKnown=true
* description=He always looks about to say something clever.
* items=Discarded Note
* orientation=sitting

## King Frederick
* description=A 13-year-old boy that acts nothing like one.
* isTitleKnown=true
* appearsAs=Asleep
* orientation=laying
* facing=left

### Asleep
* headImage=kingFrederickAsleep.png
* description=Sleeping peacefully late into the day.

## Pope
* description=His eyes gleam with the fire of inner machinations.
* isTitleKnown=true
* orientation=sitting
* visible=false

## Toro
* description=Toro's limp shall heal no further. Perhaps his days of pushing heavy things to the ground are behind him.
* isTitleKnown=true
* facing=left

## Ugolino
* description=A careful and pleasant man who offers advice only when asked.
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
* description=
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
* description=“For the reception of Lord Alfonso, Count of Provence, and Lady Garsenda, his wife: | * Guest chambers prepared. | * One bed furnished with linen. | * Four wood pigeons, plucked, skinned, gutted, and trimmed. | * Eight bottles of wine. | * Barley for four horses.”

## Falcon's Hood
* visible=false
* imageScale=30
* stackOffsetY=2
* drawOffsetY=2.6

## Geometry Book
* title=Principles of Measurement by Thales of Maletus
* image=codex.png
* description=“Establish two well-separated points. From each, reckon the direction toward a distant thing. Where the two lines cross, there must the thing reside.”

## Falconry Book
* title=The Big Book of Falconry
* image=codex.png
* description=“A falcon may be moved on the arm, even by the untrained, provided the bird is well-manned and hooded. The bearer must be gloved to prevent injury. We do, of course, recommend only handlement by a trained and familiar falconer.”

## Flue
* description=
* drawOffsetY=-6

## Furia Dead
* title=Corpse of Furia
* description=Sadly, the King's prized falcon is dead. Her hood has been removed.
* image=furiaDead.png
* imageScale=60
* drawOffsetY=2.5
* drawOffsetX=-1.7

## Furia Plucked
* description=
* image=furiaPlucked.png
* imageScale=60
* drawOffsetY=2.5
* drawOffsetX=-1.7

## Furia Trimmed
* description=
* image=furiaTrimmed.png
* imageScale=60
* drawOffsetY=2.5
* drawOffsetX=-1.7

## Furia Gutted
* description=
* image=furiaGutted.png
* imageScale=60
* drawOffsetY=2.5
* drawOffsetX=-1.7

## Furia Chunked
* title=Furia (Chunked)
* description=Slightly darker than the wood pigeon meat, but similar texture.
* image=furiaChunked.png
* imageScale=60
* drawOffsetY=2.5
* drawOffsetX=-1.7

## Furia Feathers
* description=
* image=furiaFeathers.png
* imageScale=60
* visible=false

## Furia Bones
* description=
* image=furiaBones.png
* imageScale=40
* visible=false

## Glove Stained
* title=Falconer's Glove (Stained)
* description=Made from pale, tawed goatskin leather. Yellow-stained at the cuff.
* image=gloveYellowStained.png
* imageScale=50

## Kitchen Knife
* description=A beautiful knife - the kind a cook never lends.
* imageScale=70
* visible=false

## Kitchen Table
* description=

## Lidded Basket
* title=Offal Basket
* description=Contains onion skins.
* imageScale=60

## Lidded Basket Hood
* title=Offal Basket
* image=liddedBasket.png
* description=Contains onion skins, and a tiny leather hood.
* imageScale=60

## Lidded Basket Full
* title=Offal Basket (Full)
* image=liddedBasket.png
* description=Contains onion skins, gristle, feathers, and a tiny leather hood.
* imageScale=60

## Lidded Basket Empty
* title=Offal Basket (Empty)
* image=liddedBasket.png
* description=It smells less awfully of offal now.
* imageScale=60

## Mortar and Pestle
* image=mortarAndPestle.png
* description=The marble mortar contains yellow residue of saffron ground with the pestle.
* imageScale=60
* stackOffsetY=1
* stackOffsetX=2

## Net
* image=falconNet.png
* description=For capturing butterflies and birds of prey.

## Parts of Animals
* title=Parts of Animals by Aristotle
* image=codex.png
* description=“Dwarf-like again is the race of birds and fishes; and so in fact, as already has been said, is every animal that has blood. This is the reason why no other animal is so intelligent as man.”

## A Dinner Finished
* image=pigeonPieRemains.png
* description=Judging by the few morsels left, everyone enjoyed the meal.
* drawOffsetX=4
* drawOffsetY=-.5
* imageScale=80
* visible=false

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
* description=ANATOMY OF BIRDS OF PREY | “My dissection of several birds of prey (goshawk, gyrfalcon, peregrine) showed consistency in the breast flesh of darkened color. I suspect a bird's musculature allowing sustained flight contributes. Though in some smaller birds the same coloration may also be found.”
* image=letter.png

## Wood Pigeon Chunks
* description=The remains of four wood pigeons.
* image=woodPigeonChunks.png
* imageScale=60
* drawOffsetZ=-.18
* drawOffsetX=3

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
: thinks, "Was it a pigeon?"

0:00:30 Benedetto @ Kitchen
: thinks, "One snap will do it."
: Furia Perched emits "[yell]SHRIEK![/]" loudly
: Furia Perched becomes Furia Dead
: Benedetto drops Furia Dead on Kitchen Table
: Glove becomes Glove Stained
: show Falcon's Hood
: thinks "I must point blame away from me."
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

0:00:36 Maryam @ Game Room
: faces left
: thinks, "An item out of place."
: takes Geometry Book in right hand
: faces right
: waits 1
: thinks, "There goes Benedetto up the stairs."
: thinks, "For a book in the library?"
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

0:00:56 Maryam @ Library
: drops Geometry Book
: thinks, "He is not here."
: thinks, "My job is so dull, I am drawn..."
: thinks, "to the barest hint of intrigue."
: goes to Staff Quarters

0:01:00 Benedetto @ Kitchen
: faces left
: thinks, "I think noone saw me."
: faces right
: thinks, "And now to prepare a meal for six!"
: takes Falcon's Hood in left hand
: drops Falcon's Hood on Lidded Basket
: hide Falcon's Hood
: Lidded Basket becomes Lidded Basket Hood
: goes (50%)
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: Furia Dead becomes Furia Plucked
: takes Furia Feathers in left hand
: show Furia Feathers
: faces left
: drops Furia Feathers on Lidded Basket Hood
: hide Furia Feathers
: Lidded Basket Hood becomes Lidded Basket Full
: faces right
: show Kitchen Knife
: takes Kitchen Knife in right hand
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: Furia Plucked becomes Furia Trimmed
: goes (20%)
: goes (50%)
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: Furia Trimmed becomes Furia Gutted
: takes Furia Bones in left hand
: show Furia Bones
: goes (80%)
: faces left
: points at Broth Cauldron quickly
: hide Furia Bones
: drops Furia Bones on Broth Cauldron
: goes (50%)
: faces right
: points at Broth Cauldron quickly
: points at Broth Cauldron quickly
: Furia Gutted becomes Furia Chunked
: goes to Pantry

0:01:17 Benedetto @ Pantry
: thinks, "I could have used only the lesser amount."
: thinks, "But these nobles and high clergy..."
: thinks, "They complain of everything, especially stinginess."
: thinks, "And the King would find a new cook."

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
: Roberto says, "[whisper]Furia is missing[/]." to Toro
: Toro says, "[tense]Shock![/]"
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

0:01:33 Benedetto @ Pantry
: thinks, "What is happening down there?"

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
: Gualtiero says, "But my King, educated men are scarce."
: King Frederick says, "Must every man in my service be provided by the Church?" to Gualtiero
: Gualtiero says, "Where else can be found men learned in letters?"
: King Frederick says, "Capua, Salerno, across the sea..."
: says, "[flourish]The World is large[/], Gualtiero!"
: Gualtiero says, "Or Barcelona. Perhaps speak with the Count."
: King Frederick says, "Alfonso speaks of naught but my marriage."
: Gualtiero says, "A marriage is a negotiation."
: King Frederick says, "I could broaden the topic."
: Gualtiero says, "Surely. But on that specific point of staffing..."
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

0:01:49 Maryam @ Kitchen
0:01:49 Benedetto @ Pantry
: goes to Kitchen (80%)
: waits 2
: Maryam says, "The basket smells awful."
: Benedetto says, "It is an [emphasis]offal[/] basket, after all."
: Maryam says, "Shall I empty it?"
: Benedetto says, "Immediately!"
: Maryam takes Lidded Basket Full in left hand
: Maryam goes to Outside
: hide Maryam
: Lidded Basket Full becomes Lidded Basket Empty
: Maryam waits 17
: faces left
: show Maryam
: Maryam goes to Kitchen (20%)
: faces left
: drops Lidded Basket Empty
: goes (40%)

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

0:02:03 Benedetto @ Kitchen
: thinks, "She will cast it into the refuse pit."
: thinks, "Mixed with everyone's garbage."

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

0:02:10 Benedetto @ Kitchen
: says, "Supper soup is brewing, hungry dog." to Roberto
: waits 1
: says, "But you must wait for it elsewhere."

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

(no point to movements below other than to show Benedetto busy with meal preparation.)
0:02:21 Benedetto @ Kitchen
: goes to Pantry
: points to Storage Rack #3
: faces left
: waits
: faces right
: waits
: goes to Kitchen (20%)
: goes to Kitchen (50%)
: faces left
: waits
: goes to Pantry
: waits
: faces left
: waits
: faces right
: points to Storage Rack #3
: goes to Kitchen (80%)
: thinks, "I look guilty brandishing this knife."
: drops Kitchen Knife on Kitchen Table #2
: goes to Pantry
: thinks, "But I am a cook!"
: thinks, "It is not suspicious to have knife in hand."
: thinks, "And I really like my knife."
: goes to Kitchen (80%)
: takes Kitchen Knife in right hand
: goes (80%)
: faces left

(Witnessable by Roberto, just coming in to the Guest Chamber.)
0:02:22 Garsenda says, "[whisper]Zzzzz[/]"

0:02:23 Roberto @ Guest Chamber
: faces left
: waits .5
: goes to Bathing Chamber

0:02:25 Roberto @ Bathing Chamber
: says "[tense]The glove![/]"
: Roberto takes Glove Stained
: Roberto goes (30%)
: Roberto faces Garsenda
: Garsenda appears as default
: Roberto says "[yell]What have you done with her?[/]"
: Garsenda says, "You dare disturb my private bath?"
: Roberto says, "Remain here in the bathing tub!"
: Garsenda says, "I was already going to do that."
: Roberto says, "Then continue to do so."
: Garsenda says, "[yell]Get out![/]"
: Roberto goes to Upper Hall

0:02:46 Gualtiero @ Royal Reception Hall
: points to Discarded Note quickly
: thinks, "The refuse remains."
: thinks, "But perhaps the maidservant shall [tense]not[/]!"
: thinks, "...remain ...in the King's service?"
: thinks, "Hmm. The best wording eludes me."
: Gualtiero sits in Chair Right #5
: faces right
: thinks, "But perhaps, with respect to the remainment..."
: thinks, "in service to the King,..."
: thinks, "the maidservant shall not!"
: waits
: thinks, "Yes, that phrasing is perfect."

0:02:50 Toro faces right
0:02:51 Roberto @ Upper Hall
: faces left
: says "And?"
: Toro says "Nowhere."
: Roberto says "[tense]How could we miss her?[/]"
: says "Falcons are too noisy to hide."
: says "I fear her escape, but I must keep searching."
: Toro goes to Guest Chamber

0:02:52 Maryam @ Kitchen
0:02:52 Benedetto @ Kitchen
: says, "You look to me for your next task." to Maryam
: says, "But at all times, you [emphasis]must[/] know..."
: says, "five or fifty more things to do."
: says, "There shall be no fairness in..."
: says, "how you or I are measured."
: says, "So be busy! [tense]And be afraid.[/]"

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
: set background to "huntingGroundsNoon.png"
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
: hide Wood Pigeon Chunks
: hide Furia Chunked
: show A Dinner Finished
: fade in

0:03:17 Ugolino @ Dining Hall
: says, "The monks from Monreale shave the tops of their heads."
: Alfonso says, "Then I fear I must have insulted the poor falconer!"
: Pope goes (90%)
: Pope says, "Dear Count, I don't approve of clergymen pursuing hunting." to Alfonso
: says, "But Roberto's skill is my gift to his Highness."
0:03:28 Garsenda goes (20%)
: faces right
: waits 8
: Garsenda says, "I have [emphasis]always[/] adored falcons!"
: King Frederick says, "Then I shall show you my best!" 
: King Frederick says, "[yell]Maidservant![/]"
: Maryam goes to Dining Hall (10%)

0:03:48 Maryam @ Dining Hall (10%)
: King Frederick says, "Fetch the falconer, and..." to Maryam
: says, "have him bring Furia."
: Maryam says, "Yes, Highness."
: goes to Falconry Chamber
: faces Roberto
: waits .5

# Conclusions

* characters=King Frederick | Maryam bint Yūsuf | Matteo il Toro | Furia | Gualtiero di Palearia | Pope Innocent III | Garsenda II de Sabran | Alfonso of Aragon | Roberto di Monreale | Ugolino di Conti | Benedetto di Monreale
* senses=the overhead rafters | a manner of speaking | fear of recapture | a gilded cage | an unexpected disguise | the Chancellor's custody | the King's secret hiding place | a fit of rage
* items=glove | net | discarded note | kitchen knife | broth cauldron | manuscript

## A Furious Sound
* conclusion=[Furia] was in the [Kitchen] when people heard her cry.---A second loud noise emanated from the [Equipment Store] later.
* revealRooms=Dining Hall | Guest Chamber | Pantry | Falconer's Quarters | Royal Reception Hall
* unlockConclusions=Whereabouts

## Whereabouts
* conclusion=At dinner's end, Furia was located in the [Dining Hall] (in [a manner of speaking]).
* revealRooms=Bathing Chamber | Kitchen | Falconry Chamber
* unlockConclusions=A Loose End

## A Loose End
* conclusion=To remain employed, [Maryam bint Yūsuf] should examine the [Royal Reception Hall].
* unlockConclusions=The Investigation

## The Investigation
* conclusion=Your investigation differed from [King Frederick]'s, as he could not see all that you do. Still, examining the [glove] found by [Roberto di Monreale] would show that [Benedetto di Monreale] had used it. Scrutiny of the [broth cauldron]'s contents might follow. With the investigator's specialized knowledge, the ingredients would be quickly identified.
* isOptional=true