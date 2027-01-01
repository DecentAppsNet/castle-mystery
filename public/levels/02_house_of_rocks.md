# General

* title=House of Rocks
* activeCharacter=Pietro
* time=7:30
* background=countryside.png
* imports=items.md | characters.md | roomStyles.md
* description=Pietro's masonry shop was neither the best nor worst in Palermo. A place of mediocrity instills some flickering dream. It whispers, "You have something now. Why not a little more?"
* winSynopsis=Heinrich and the young King Frederick enjoyed an afternoon of friendship and falconing. Master Mason Pietro tolerated the apprentice leaving work, hoping for a future royal construction project. In a corner of the workshop yard, one man's angst began to form into a plan.

# Map

```
SSWW/AA\......
SSFF/KK\YYYYC.
SSMM/HH\YYYYTT
```

* S=Street
* M=Master's Hall
* K=Common Kitchen
* F=Family Quarters
* A=Apprentices' Chamber
* W=Workers' Dormitory
* /=Stairwell
* \=Stairwell 2
* C=Accounts Room
* Y=Workshop Yard
* T=Stone Store
* H=Tool Store

# Rooms

## Street

* outside=true
* exits=Master's Hall (unlocked, lockable)
* style=Town Street Day

```
...A....
.F......
........
```

* A=Amos
* F=King Frederick

## Master's Hall

* exits=Street (lockable) | Stairwell (closed)
* style=Old Castle


```
........
...P....
........
```

* P=Pietro

## Stairwell

* style=Old Castle
* title=
* exits=Workers' Dormitory (unlocked, lockable)


```
....
.A..
....
```

* A=Ahmad

## Family Quarters

* style=Old Castle
* exits=Stairwell (lockable, locked)

## Apprentices' Chamber

* exits=Stairwell (closed) | Stairwell 2 (closed)
* style=Old Castle

```
........
.....H..
........
```

* H=Heinrich

## Workers' Dormitory

* style=Old Castle
* exits=Stairwell (unlocked, lockable)


```
.Iw.....
........
....S...
```

* I=Giorgios
* S=Stefan
* w=Big Wineskin

## Common Kitchen

* exits=Stairwell | Stairwell 2
* style=Old Castle


```
..b..N.p
...M...A
........
```

* M=Maria
* A=Anna
* N=Niccolo
* b=bread roll
* p=painting

## Stairwell 2

* title=
* style=Old Castle
* exits=Tool Store (locked, lockable) | Workshop Yard (closed)

## Tool Store

* style=Old Castle

## Stone Store

* style=Old Castle

## Workshop Yard

* style=Yard
* exits=Stone Store (unlocked, lockable) | Accounts Room (unlocked, lockable)
* outside=true


```
.p.s...c.....u..
...A.Y.G........
................
```

* u=Cutting Station
* c=Masonry Station
* s=Carving Station
* p=Pedestal
* A=Andreas
* G=Giovanni
* Y=Yusuf

## Accounts Room

* style=Old Castle

```
..mc
..S.
....
```

* c=Yard Workers
* m=Monthly Wages
* S=Salomone

# Characters

## Amos
* isTitleKnown=true
* description=This guy seems like one of the more trusted guards.

## Giorgios

* orientation=sitting
* facing=right

## Giovanni

* items=Chisel

## Heinrich

* facing=left
* orientation=laying

## Niccolo

* orientation=sitting

## Pietro

* facing=left
* items=owner's key

## Maria

## King Frederick

* items=Furia Perched

## Salomone

* items=abacus

# Items

## Masonry Station

* image=cutLimestone.png
* description=Rough chunks of limestone are shaped into construction-ready blocks here.
* drawOffsetX=1
* drawOffsetZ=.07

## Pedestal
* drawOffsetX=2

## Cutting Station

* image=uncutLimestone.png
* description=Raw limestone that will be cut into chunks.
* drawOffsetX=1
* drawOffsetZ=.07

## Carving Station

* image=carvingStation.png
* description=Details are applied to ornamental stonework here.
* drawOffsetX=1
* drawOffsetY=.8
* drawOffsetZ=.07

## Owner's Key

## Yard Workers
* image=codex.png
* description=Ahmad - Foreman | Heinrich - Apprentice | Giovanni - Journeyman Mason | Niccoló - Stone Cutter | Giorgios - Master carver | Andreas - Apprentice Carver | Yusuf - Builder and surveyor | Stefan - Quarry laborer

## Monthly Wages
* image=codex.png
* description=Apprentice - 1 denari|Servant (non-family) - 5 denari|Quarry Laborer - 15 denari|Cook/House Manager - 30 denari|Stone Cutter - 2 tari|Journeyman Mason - 3 tari|Journeyman Carver - 4 tari|Foreman - 4 tari|Master Carver - 5 tari|Master Mason - 4 tari|Builder and surveyor - 6 tari|Clerk/accountant - 6 tari

## Painting
* image=mariaPainting.png
* description=A rough drawing with the inscription, "Maria, my forever love -Tommaso"
* drawOffsetZ=-.5
* drawOffsetY=-3

# Itinerary

7:30:00 King Frederick takes Furia Perched in right hand
7:30:01 Stefan goes to Common Kitchen
7:30:02 Ahmad goes to Master's Hall (80%)
7:30:08 Anna goes to Master's Hall
7:30:12 Ahmad goes to Apprentices' Chamber

7:30:00 Pietro @ Master's Hall
7:30:03 Ahmad @ Master's Hall (80%)
7:30:03 Pietro faces right
: says, "Are they up and working, Ahmad?"
: Ahmad says, "I haven't checked yet."
: Pietro says, "Well, you better - that's your job."
: goes (20%)
(Ahmad leaves)
7:30:14 Anna @ Master's Hall
: Pietro faces right
: says, "Daughter, why do you disturb me?"
: Anna says, "You weren't doing anything."
: Pietro says, "I was thinking!"
: says, "A man like me must do a lot of thinking."
: thinks, "(thinking)"
: Anna thinks, "(thinking)"
: Pietro says, "What are you doing?"
: Anna says, "Papa, if both of us think,"
: says, "the work goes twice as fast!"
: Pietro says, "Okay, then think about masonry contracts."
: says, "But do it somewhere else."
7:30:40 Pietro faces left
7:30:40 Anna goes to Family Quarters

7:30:05 Yusuf thinks, "I *must* see Anna today."

7:30:06 Stefan @ Common Kitchen
: Maria faces Stefan
: says, "Good morning, my strong young man from Ragusa."
: Stefan faces left
: Stefan says, "Good morning."
: Maria says, "You remind me so much of my dead husband Tommaso."
7:30:12 Stefan goes to Workshop Yard (80%)

7:30:18 Ahmad @ Apprentices' Chamber
: says "Get up!"
: Heinrich stands
: Ahmad says, "I don't care about your royal friend."
: says, "In the House of Rocks, I am your King."
: says, "And the King says, *get to the yard*!"
: points right

7:30:20 Stefan @ Workshop Yard (80%)
7:30:36 faces left
: goes to Stone Store
7:30:39 @ Stone Store
: thinks, "I really don't want to talk to Niccoló."
: thinks, "He's going to complain about cracks again."
: waits 10
: goes Stone Store (30%)
: waits 20
: goes (70%)
: faces left
: waits 10
: goes (50%)
: waits 20
: goes (20%)
: waits 15
: goes (80%)
: waits 20
: goes (60%)

7:30:19 Giovanni goes to Workshop Yard (40%)
7:30:20 Giovanni @ Workshop Yard (40%)
: waits 20
: kneels
(continues working until Heinrich arrives below)

7:30:20 Maria @ Common Kitchen
: faces left
: says, "Niccolò, you know he's going to come"
: says, "and yell at you."
: Niccolo says, "[sneaky](sigh)[/]"
: stands
: says, "Time to chop rocks."
7:30:37 Maria faces right

7:30:26 Yusuf goes to Accounts Room
7:30:30 Yusuf @ Accounts Room
: says, "Good morning, my friend!"
: Salomone says, "Good morning."
: Yusuf says, "You know I can read, right?"
: Salomone says, "Of course."
: Yusuf says, "In the codex, you list me among the yard workers."
: Salomone says, "Why would I not?"
: Yusuf says, "I visit the yard. But I do not *work* there."
: Salomone says, "It is just a list."
: Yusuf says, "But is it a correct list?"
: Salomone says, "Correct enough."
: Yusuf says, "I will speak with Pietro about this."
(they both leave)

7:30:32 Niccolo goes to Workshop Yard (90%)
7:30:33 Ahmad goes to Workers' Dormitory
7:30:37 Ahmad @ Workers' Dormitory
: says, "[yell]Drunken fool![/]"
: says, "Your apprentice starts work well before you."
: says, "And his hands are steady. Are yours?"
: Giorgios says, "My wine is watered." 
: stands
: takes Big Wineskin in right hand
: says, "And my hands are steady for carving."
(Giorgios leaves for Workshop Yard)

7:30:33 Heinrich goes to Common Kitchen (80%)
7:30:37 Heinrich @ Common Kitchen (80%)
: Maria says, "There's still breakfast left for you."
: Heinrich faces left
: Heinrich says, "No time. I'm late!"
: Maria says, "[yell]Wait![/]"
: takes bread roll in left hand
: gives bread roll to Heinrich
: says, "Take it with you."
: Heinrich says, "Thank you, ma'am."
: takes bread roll into inventory

7:30:40 Niccolo @ Workshop Yard (90%)
(Niccolo is always in front of the cutting station, working, while he is in the yard.)
: waits 10
: goes (80%)
: waits 20
: goes (90%)
: waits 10
: faces left
: waits 3
: goes (70%)
: waits 10
: goes (90%)
: faces left
: kneels
: waits 20
: thinks, "[sneaky](thinking dark thoughts)[/]"
: stands
: goes (80%)
: waits 10
: goes (90%)
: faces left
: kneels
: waits 10
: goes (70%)
: Niccolo thinks, "[sneaky]This is Stefan's fault.[/]"
7:32:36 Niccolo goes to Stone Store

7:30:44 Anna @ Family Quarters

7:30:54 Ahmad goes to Common Kitchen

7:31:00 Ahmad @ Common Kitchen
: says, "Did they linger today?"
: Maria says, "Linger, sir?"
: Ahmad says, "The workers shouldn't linger at breakfast."
: Maria says, "Shall I make my food less delicious?"
: Ahmad says, "No lingering after sun up!"
: Maria says, "Even for you?"
: Ahmad says, "[yell]I am not lingering![/]"
(Ahmad leaves for Workshop Yard)

7:31:04 Yusuf goes to Master's Hall
7:31:05 Salomone goes to Master's Hall (60%)
7:31:19 Yusuf @ Master's Hall
7:31:20 Salomone @ Master's Hall
: Pietro faces left
7:31:21 Pietro says, "What?"
: Yusuf says, "The clerk lists me with the yard workers."
: says, "But I go to churches and bridges and castles."
: says, "My work is there - not in the yard."
: Pietro says, "Then we shall make a new list."
: Yusuf says, "Good."
: Pietro says, "And only your name will be on it."
: Yusuf says, "Very good. What is this list?"
: Pietro says, "A list of [flourish]People Who Complain[/]."
: Yusuf says, "[tense]Oh no no no,[/] sir."
: says, "I only wanted your records to be in order."
: Pietro says, "Get back to work."
(Yusuf leaves for tool store)
7:31:54 Salomone says, "Master, I must share some numbers with you."
: Pietro faces Salomone
: Pietro says, "Always with the numbers."
: Salomone says, "Just two numbers."
: says, "The first is 58 tari."
: says, "The second is 0."
: Pietro says "The first number is our income?"
: Salomone says, "No, that is the second number. The first number-"
: Pietro says "Our expenses."
: Salomone says, "Yes."
: Pietro says "Don't worry! More jobs are coming."
: Salomone says, "May we all prosper, sir."
7:32:29 Salomone goes to Accounts Room
7:32:30 Pietro goes (60%)
: faces left

7:31:38 Maria @ Common Kitchen
: thinks, "Where is that girl?"
: thinks, "She takes her servant duties too lightly."
: thinks, "A father is too forgiving a master, perhaps."

7:30:50 Heinrich goes to Workshop Yard
7:30:55 Giorgios goes to Workshop Yard (20%)
7:30:56 Heinrich @ Workshop Yard
(Giovanni is always in front of the masonry station, working, while he is in the yard.)
: Heinrich faces Giovanni
: Giovanni says, "Apprentice, you're finally here." to Heinrich
: says, "Oil my tool!"
: Andreas says, "[whisper](snickers)[/]"
: Giovanni says, "Oh, shut up."
: takes chisel in right hand
: gives chisel to Heinrich
: Heinrich takes chisel in right hand
(Giovanni follows Heinrich to the Tool Store)

7:31:06 Giorgios @ Workshop Yard (20%)
(Giorgios is always in front of the carving station, while he is in the yard. Andreas is there as well.)
: says, "Boy, your carves are fair."
: Andreas faces Giorgios
: Giorgios says, "But bring the blade toward your body"
: says, "with a fast jerking motion."
: says, "It is safer."
: says, "Also, do you want some wine?"
: Andreas says, "I *am* thirsty. Do you have water?"
: Giorgios says, "The wine has some water in it."
: Andreas says, "No, thank you, sir."
: Giorgios goes (10%)
: drops Big Wineskin on Pedestal
: goes (30%)
: faces left
: waits 10
: takes Big Wineskin in right hand
: Big Wineskin emits "(glug, glug)"
: drops Big Wineskin on Pedestal
: goes (30%)
: faces left
: waits 10
: takes Big Wineskin in right hand
: Big Wineskin emits "(glug, glug)"
: drops Big Wineskin on Pedestal
: goes (30%)
: faces left
: sits
: says, "Yer doon... sho good!"
: Andreas faces Giorgios
: says, "Sorry, sir?"
: Giorgios says, "I shed..."
: Giorgios says, "Yer doon sho good!"
: Andreas faces left
: says, "Thank you, sir."
: Giorgios takes Big Wineskin in right hand
: Big Wineskin emits "(glug, glug)"
: drops Big Wineskin on Pedestal
: goes (30%)
: lays
: waits
: says, "Ish a byooty full..."
: says, "Byooty full day!"

7:31:03 Heinrich goes to Tool Store (30%)
7:31:05 Giovanni goes to Tool Store (60%)
7:31:09 Heinrich @ Tool Store (30%)
7:31:10 Giovanni @ Tool Store (60%)
: says, "Listen,"
: Heinrich faces Giovanni
: Giovanni says, "Kings don't make good friends."
: says "But a good rock?" 
: says "It will never let you down!"
: says "Set your mind on rocks."
: Heinrich says, "Thank you for your guidance, sir."
(Giovanni leaves for workshop yard)

7:31:16 Ahmad goes to Workshop Yard
7:31:23 Ahmad @ Workshop Yard
(Ahmad paces to different positions in the Workshop Yard, sometimes near each of three stations.)
: Ahmad waits 20
: goes (80%)
: waits 20
: goes (50%)
: waits 5
: goes (40%)
: faces Giorgios
: says, "[sneaky]Take yourself and[/]"
: says, "[yell]your ridiculously large wineskin out of my yard![/]"
: says, "No pay for today."
: Giorgios waits
: takes Big Wineskin in right hand
: Big Wineskin emits "(glug, glug)"
7:32:24 Giorgios goes to Workers' Dormitory (10%)
7:32:25 Ahmad thinks, "That drunk is paid *one tari* more than I!"
: faces right
: waits 20
: goes (30%)
7:32:52 Ahmad faces right

7:31:23 Giovanni goes to Workshop Yard
7:31:28 Giovanni @ Workshop Yard
(Giovanni has returned to his position in front of the masonry station.)
: waits 20
: goes (40%)
: kneels
: faces right
: thinks, "(thinks about rocks)"
: waits 20
: goes (55%)
: waits 10
: goes (40%)
: kneels
: faces right
: waits 30
: goes (60%)
: thinks, "(thinks about rocks some more)"

7:31:58 Yusuf goes to Tool Store (60%)
7:32:08 Yusuf @ Tool Store (60%)
: goes (80%)
: goes (40%)
: goes (60%)
: faces Heinrich
: Yusuf says "Have you seen my abacus?"
: Heinrich says "Not in here."
: Yusuf says "[tense]Don't you understand I need it?[/]"
: Heinrich says "Pardon, sir. I will look for it."
: Yusuf says "Sorry. I'm just in a bad mood."
: says "It's that *Salomone*."
: says "He always acts superior to me."
: says "Yet we are paid exactly the same!"
: Heinrich says "I will look for the abacus."
7:32:32 Heinrich goes to Accounts Room (90%)
7:32:29 Yusuf goes to Apprentices' Chamber

7:32:28 Maria @ Common Kitchen
: thinks, "He's had too much again."
: thinks, "It's not fair to Andreas."

7:32:29 King Frederick goes to Master's Hall (30%)
7:32:32 King Frederick @ Master's Hall (30%)
: Pietro kneels
: says, "Your Majesty. [flourish]Such an honor[/] to receive you!"
: King Frederick says, "Please rise, Master Mason."
: Pietro stands
: King Frederick says, "Is Heinrich here?"
: Pietro says, "Of course. Shall I fetch him for you?"
: King Frederick says, "Yes, I thought we'd go falconing."
: Pietro says, "Majesty, did I ever show you my stones?"
: King Frederick says, "I've seen many stones. They are all the same."
: Pietro says, "Oh, no, Majesty. My stones are *quite* special."
: says, "I would love to show them to you."
: King Frederick says, "I shall ask my falcon."
: says, "Furia, do you wish to see this man's special stones?"
: Furia Perched emits "[yell](squawk)[/]"
: King Frederick says, "She prefers to fly in the air and hunt."
: Pietro says "I shall return with Heinrich shortly, my King."

7:32:35 Yusuf @ Apprentices' Chamber
: goes to Family Quarters
: Anna says, "[tense]You cannot be here![/]"
: Yusuf says, "I needed to be near you."
: Anna faces Yusuf.
: Anna says, "I am spurning you, do you understand?"
: says, "[yell]Spurn, spurn, spurn![/]"
: Yusuf says, "But I'm having a really bad day."
: Anna says, "You have been spurned."
: Yusuf says, "But can I just-"
: Anna says, "[yell]No! Get out![/]"
: says, "[yell]I'm busy helping my father think![/]"
: thinks, "(thinking)"
: thinks, "(thinking very hard)"
7:33:05 Yusuf goes to Apprentices' Chamber

7:32:35 Giorgios @ Workers' Dormitory (10%)
: drops Big Wineskin
: lays

7:32:41 Heinrich @ Accounts Room (90%)
7:32:44 Salomone @ Accounts Room
: says, "What are you doing here?"
: Heinrich faces Salomone
: Heinrich says, "Looking for the abacus, sir."
: Salomone says, "Does the surveyor need it again?"
: Heinrich says, "Yes."
: Salomone gives abacus to Heinrich
: Heinrich takes abacus in left hand
: Salomone says, "There you have it."
: Heinrich says, "Thank you, sir."
7:32:57 Heinrich goes to Workshop Yard

7:32:39 Niccolo @ Stone Store
: Niccolo says, "What kind of garbage limestone is this?"
: Stefan faces Niccolo
: Stefan says, "What? It's fine."
: Niccolo says, "It's full of cracks."
: Stefan says, "So use them. Easier to cut, right?"
: Niccolo says, "I'll be lucky to cut three blocks out of it."
: Stefan says, "Look, Pietro bought from Monte Pellegrino."
: Niccolo says, "The worst quarry in Palermo."
: says, "Even the most simple things"
: says, "are done cheaply and poorly now."
: says, "There is no love of craft!"
: Stefan says, "I..."
: Stefan says, "would like to stop talking to you now."

7:33:01 Heinrich @ Workshop Yard

7:33:10 Yusuf @ Apprentices' Chamber
: says, "She is *insane*!"

# Conclusions

## Identities

* unlockConclusions=Labor Costs

## Labor Costs

* conclusion=We don't know how much [Pietro di Ruggero di Palermo ] pays himself.---And it's unclear what [Anna di Pietro] is paid, though possibly 5 denari.---But of those whose wages we know, two are paid the most - [Salomone ben David di Palermo | Yusuf ibn Khalaf al-Balarmi] and [Salomone ben David di Palermo | Yusuf ibn Khalaf al-Balarmi].
* isOptional=true