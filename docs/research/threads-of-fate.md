# Threads of Fate — research digest

Codex: `Threads of Fate` (1999, PlayStation) · GameFAQs: `/ps/197110-threads-of-fate`
confirmed 2026-09-05 (platform PS; 1999 JP release, matching the BASE_GAMES year) ·
digest started 2026-09-05

> Facts only, in our own words. Item names and numbers may be quoted; guide prose may not.
> Every fact carries a pointer: `[gf:<id> §<section>, <author> v<ver>]` or `[wiki:<host>/<Page>]`.

## Sources

| id | title | author | version | updated | category | KB | url |
|---|---|---|---|---|---|---|---|
| 38095 | Power-Up/Item FAQ | SIMSteven | 1.0 | 07/26/2005 | In-Depth Guides | 29 | https://gamefaqs.gamespot.com/ps/197110-threads-of-fate/faqs/38095 |
| 8585 | Secrets Guide | d0wner | 1.1 | 02/11/2001 | Codes and Secrets | 30 | https://gamefaqs.gamespot.com/ps/197110-threads-of-fate/faqs/8585 |
| 8509 | Guide and Walkthrough | krystalklyr | 1.3 | 06/25/2002 | Full Game Guides | 380 | https://gamefaqs.gamespot.com/ps/197110-threads-of-fate/faqs/8509 |
| wiki | Threads of Fate · Rue · Arc Edge · Dual Rings · Carona | — | — | — | threadsoffate.fandom.com | — | https://threadsoffate.fandom.com/wiki/Threads_of_Fate |
| web | Items; Magic; Side Quests | RPGClassics shrine | — | — | tartarus.rpgclassics.com | — | https://tartarus.rpgclassics.com/tof/ |

Triage (2026-09-05, `__gf.triage()` on 10 guides): Power-Up/Item FAQ 10 · Secrets Guide 6 ·
Rue Walkthrough / Mint Mini-FAQ 4 · the three full walkthroughs (380/132/138KB) kept for
grep only · Game Script and Translation Guide skipped. The wiki has 28 pages, nearly all
characters — usable for the two existing rows, not for items. The Secrets Guide boxes its
headings as `//-=-=\\ … \\-=-=//`, which the probe did not read as sections until this
pilot taught it to (fixture added); `grep` and `lines()` carried the reading meanwhile.

Coverage 8509: **read on 2026-09-15 as `pick()`'s choice** (the largest plain-text Full Game Guide; the
listing flags none) — single page, 379,580 chars, 9,728 lines, 341 sections. `lines()` windows: 483–498
(Transform), 536–551 (Game Over), 560–607 (Increasing Parameters, its meal table and a reader's tip),
862–871 (Carona's tavern), 1152–1183 (Hobbs's and Tonio's shops) and 4144–4169 (Arena I). Greps:
threshold (131 hits), rewards (47), hidden (83), upgrades (118), economy (444), coin (210), Legendary or
wine (54) and minigame (27). The 2026-09-05 pass had cited its magic primer, Town of Carona, Mel's
Atelier and Arena I. Largest unread: 2. Mid-level Elevation (16,261 chars), the Cursed Crossways
chapters (9,610 and 6,908), the Magic List (6,590) and the Ghost Temple (6,074).
Read again on 2026-09-21 for the expansion pass: `lines()` windows 8960–8999 (the per-hero item
checklists), 9040–9084 (the town's shops, the non-stacking note and the bracer/belt table) and
2858–2869 (Rod and the book); greps Bracer (30 hits), Brooch (8), Marcum (3), Last Hero (13) and
Mysterious Statue (11). Largest unread is unchanged.

## Triage

`__gf.triage()` and `__gf.pick()` on 2026-09-15: 10 guides listed (3 Full Game Guides, 5 In-Depth
Guides, 2 under other headings: d0wner's Secrets Guide under Codes and Secrets, read on 2026-09-05, and
a demo walkthrough, not read). The listing carries no flags at all, so `pick()` falls back to the largest
plain-text Full Game Guide, krystalklyr's 8509, which moved from grep only to read under the owner's
rule. The 2026-09-05 pass predates this record, so its decisions are taken from its Sources table and
summary above.

| id | title | author | category | KB | score | decision | flags |
|---|---|---|---|---|---|---|---|
| 38095 | Power-Up/Item FAQ | SIMSteven | In-Depth Guides | 29 | 10 | read | — |
| 5153 | Rue Walkthrough | JTKauffman | In-Depth Guides | 190 | 4 | skipped — Rue's campaign walkthrough; the item FAQ and the secrets guide answered first | — |
| 5152 | Mint Mini-FAQ/Walkthrough | Sim_Yee_Chiang | In-Depth Guides | 27 | 4 | skipped — Mint's campaign notes; the secrets guide covered her spell effects | — |
| 8509 | Guide and Walkthrough | krystalklyr | Full Game Guides | 380 | 2 | read | — |
| 52233 | Guide and Walkthrough | Shotgunnova | Full Game Guides | 138 | 2 | skipped — a second walkthrough | — |
| 19341 | Guide and Walkthrough | Sky_Render | Full Game Guides | 132 | 2 | skipped — a third walkthrough | — |
| 52232 | Game Script | Shotgunnova | In-Depth Guides | 387 | -1 | skipped — a game script | — |
| 5151 | Translation Guide | JTKauffman | In-Depth Guides | 17 | -2 | skipped — a translation guide | — |

## Mechanics candidates

### Monster coins: one drop, three uses (continue, sell, transform)
cat: Economy & Currency
how: Every monster drops its coin. A coin is a continue token (better coins restart with more MP), a sellable whose gold buys permanent stat boosts at Hobbs's shop, and — for Rue — the key to transforming into that monster. The rare Platinum Coin forces the design's choice out loud: use it in the field for stat raises, or sell it for three upgrades' worth of gold.
loop: kill → pocket the coin → choose: spend it, sell it, or wear it → every fight funds an upgrade
notes: Three currencies collapsed into one drop with no conversion menu — the player decides at the moment of use, not in a shop. The transferable part for the owner's pillar: the SAME collectible feeds traversal (transformation), survival (continues) and progression (stat shop), so nothing found is ever dead weight. The church selling coins for donations is the pressure valve that keeps the continue economy from starving a struggling player.
pointers: [gf:38095 §Coins, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1] [gf:38095 §Stones, SIMSteven v1.0] [gf:8585 §Rue's Sidequests, d0wner v1.1]
row: M262
- Sell values: Bronze Coin 50 G, Silver 500 G, Gold 2,500 G, Platinum 15,000 G; with the Rare Wine discount an upgrade is 5,000 G, so two Gold Coins or one Platinum buy upgrades outright [gf:38095 §Coins, SIMSteven v1.0] [web:tartarus.rpgclassics.com/tof/items.shtml]
- Continuing with a better coin restarts with more MP; a Platinum Coin used to continue also adds a permanent +1 to base attack and defense [gf:8585 §Useless/Useful Items, d0wner v1.1]; the walkthrough gives the steps: a Bronze Coin restores full HP and a quarter of MP, Silver half, Gold all, Platinum all plus +1 base Strength and Defense [gf:8509 §Game Over, krystalklyr v1.3]
- Roughly three Platinum Coins exist per playthrough; in the field one gives two stat raises, sold it funds three [gf:38095 §Coins, SIMSteven v1.0]
- Coins sit at shiny ground spots around Carona that change with story progress, in chests (three Gold Coins in one Tower of Maya room), and as minigame prizes [gf:38095 §Coins, SIMSteven v1.0]
- Coins can be bought at the church by praying and then donating: 1,000 G → 10 Bronze, 5,000 G → 5 Silver, 10,000 G → 2 Gold, 30,000 G → 1 Platinum [gf:8585 §Useless/Useful Items, d0wner v1.1] [web:tartarus.rpgclassics.com/tof/items.shtml]
- Rue's transformations are keyed by specific coins; both guides walk the same chains (Mandola → Ootang for a tree climb, Bubba + Stinger for a rock and a crawl-hole) [gf:38095 §Stones, SIMSteven v1.0] [gf:8585 §Rue's Sidequests, d0wner v1.1]

### Legendary set → an NPC kitchen that turns monster coins into permanent stats
cat: Progression & Upgrades
how: A sword, shield and helmet are found in three dungeons. Given to the barman Jergen, they turn out to be cookware, and a new "Today's Special" appears on his menu: four stat-raising meals that cost no gold but are paid in stacks of specific monster coins. After around ten meals the set breaks and he hands over a Platinum Coin.
loop: find three set pieces → unlock a converter NPC → farm the named monsters → eat +2 STR / +2 DEF meals the shop cannot sell → the set expires into one last payout
notes: A collection that unlocks a SERVICE rather than an item, and a converter with a built-in expiry so it cannot be farmed forever. The double-strength STR/DEF meals versus the shop's HP/MP ones is the incentive that makes the detour worth it — "everything has upgrades" needs converters like this between its currencies. Both guides read it as a wink at Brave Fencer Musashi's Legendary gear.
verbs: Traded
pointers: [gf:38095 §Legendary Items, SIMSteven v1.0] [gf:8585 §Legendary Stuff, d0wner v1.1]
row: M263
- Legendary Sword: Underground Ruins, on the ledge across the platform room after the boulder; Legendary Shield: Raging Mountain, third pillar after the Belle & Duke fight; Legendary Helmet: Tower of Maya, across the moving-platform room by the door [gf:38095 §Legendary Items, SIMSteven v1.0] [gf:8585 §Legendary Stuff, d0wner v1.1]
- Meal table: Minced Fire Blob = 50 Fire Blob coins → Max HP +10; Mushroom Soup = 60 Fungie coins → Max MP +10; Pollywog Souffle = 50 Pollywog coins → Strength +2; Goudon Liver Soup = 30 Goudon coins → Defense +2 [gf:38095 §Legendary Items, SIMSteven v1.0] [gf:8585 §Legendary Stuff, d0wner v1.1] [gf:8509 §Increasing Parameters, krystalklyr v1.3]
- Fungies for the soup come from one of the games at Mel's Atelier (the "big balls" one) [gf:8585 §Legendary Stuff, d0wner v1.1]
- The set breaks after ten meals of any mix and Jergen gives a Platinum Coin — 13 to 23 stat points in total depending on the mix [gf:38095 §Legendary Items, SIMSteven v1.0]

### Rare Wine: a hidden item that permanently discounts the upgrade shop
cat: Exploration & Rewards
how: Three ice blocks near the end of the Underground Ruins hide the Rare Wine (and, for Mint, the Super spell effect); melting them needs a fire attack and about 110 MP. Given to the shopkeeper Hobbs for free, it drops his Strength / Defense / HP / MP upgrade items from 30,000 G to 5,000 G each for the rest of the game.
loop: notice the ice → come back with fire → refuse Marcum's cash and give it away → every future upgrade costs a sixth
notes: The shop itself is the thing that gets upgraded — the owner's exact phrase. The refusal is the design's teeth: selling the wine to the trader forfeits the discount. Pair with a visible "30,000 G" price tag early so the player feels the wall before the key.
verbs: Tool-gated, Traded
pointers: [gf:38095 §Rare Wine, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1] [gf:8585 §Magic Colors/Effects, d0wner v1.1]
row: M264
- Fire source: Burner (Mint) or a Goudon's flame attack (Rue); the MP is earned by casting early, which also raises max MP [gf:38095 §Rare Wine, SIMSteven v1.0]
- The three blocks need about 110 MP; 106 is possible with no misses [gf:8585 §Magic Colors/Effects, d0wner v1.1] [web:tartarus.rpgclassics.com/tof/magic.shtml]
- Hobbs's shop is in the back alley to the right of the pub; the discount applies to everything he sells [gf:8585 §Useless/Useful Items, d0wner v1.1]

### Mint's spell effects are hidden collectibles — and each one hides differently
cat: Exploration & Rewards
how: Mint's magic is a grid of seven colours and seven effects; a spell is a named pair (Graviton = Black + Power). The colours arrive automatically with the story, but five of the seven effects must be found: behind melted ice, on a boss's body after returning to a cleared dungeon, under a cliff rock blown up with a specific spell and then a pixel-perfect jump, by rematching a dragon in a narrow story window, and one by the plot.
loop: learn a colour for free → hunt an effect → every new effect multiplies the whole grid → the hardest hunts unlock the best spells
notes: One collectible family, five different discovery verbs — exactly the "variety of discovery" the owner asked for, inside a single system. Rue's campaign is the deliberate opposite: all of his forms are in the open, and item sidequests fill the gap. Note the multiplicative payoff — an effect is worth seven spells, not one.
verbs: Tool-gated, Guarded, A second layer
pointers: [gf:8585 §Magic Colors/Effects, d0wner v1.1] [gf:8585 §Rue's Sidequests, d0wner v1.1] [gf:8509 §Magic, krystalklyr v1.3]
row: M265
- Colours after the two starting ones arrive in story order: Red, Green, Black, Yellow, Gold — none hidden [gf:8585 §Magic Colors/Effects, d0wner v1.1]
- The walkthrough's own magic primer lists the same seven effects and says effects come from chests and events while colours come from the story [gf:8509 §Magic, krystalklyr v1.3]
- Effects: Normal and Wide at the start; Super behind the three ice blocks (with the Rare Wine); Power on Skull Beast's body at the bottom of the spiral staircase after returning to the Underground Ruins; Circle in a chest under a cliff rock on the Carona Forest descent, blown up with Graviton, then a jump with almost no margin; Hyper from a rematch with Wygraf on Raging Mountain after the Tower of Maya and before Valen's Fortress; Cosmos from the story [gf:8585 §Magic Colors/Effects, d0wner v1.1] [web:tartarus.rpgclassics.com/tof/magic.shtml]
- Rue's abilities (monster forms) are never hidden; his campaign gets item sidequests instead — the Star Stone behind a rock (Bubba to smash, Stinger to crawl, then kill the Little Bats) and the Moon Stone up the Ootang's tree [gf:8585 §Rue's Sidequests, d0wner v1.1]

### Bracers and belts (the shop IS the equipment ladder)
cat: Progression & Upgrades
how: Each hero carries one weapon for the whole game — Rue's Arc Edge, Mint's Dual Rings — and its attack power rises only by buying bracers in Carona. Tonio's shop sells those bracers for Strength and matching belts for Defense in six tiers that appear as the story advances, from the +4 pair at 1,000 G to a Brave Bracer and a Black Belt at +24 for 6,500 G, and he buys your monster coins, stones and rare finds across the same counter. A tier REPLACES the last rather than adding to it — buy the +8 bracer over the +4 and the bonus is +8, not +12 — and the models you have outgrown drop off his list.
loop: Sell your coins and finds at Tonio's counter → buy the tier the story has just opened → the weapon you have carried since the first hour hits harder → and what you outgrew leaves the list, so the next rung is the only thing in view.
notes: The tidiest form of "everything has upgrades": the weapon never changes, so every point of attack and defence the player can feel is something a merchant sold them, and story progress is what widens the stock. Two details worth stealing — replacing rather than stacking keeps the numbers legible with no inventory screen to manage, and retiring the inferior models turns a price list into a progress bar. Each shop in town owns one kind of growth: Tonio the gear ladder, Hobbs the base stats (M262, M264), Jergen the meals (M263).
verbs: Shop stock
pointers: [gf:38095 §Tonio's Armor, SIMSteven v1.0] [gf:8509 §Item | Cost | Description, krystalklyr v1.3] [wiki:threadsoffate.fandom.com/Carona] [wiki:threadsoffate.fandom.com/Arc Edge]
row: M295
- Both heroes have one weapon all game, and each wiki page says its attack power is raised by buying bracers in Carona [wiki:threadsoffate.fandom.com/Arc Edge] [wiki:threadsoffate.fandom.com/Dual Rings]
- The walkthrough's own table gives the same six tiers as the item FAQ: Bronze +4 1,000 G, Silver +8 3,000 G, Gold +12 3,500 G, Platinum +16 4,500 G, Mythril +20 5,500 G, Brave Bracer / Black Belt +24 6,500 G, bracers for Strength and belts for Defense [gf:8509 §Item | Cost | Description, krystalklyr v1.3] [gf:38095 §Tonio's Armor, SIMSteven v1.0]
- The bonuses do not add up: buying the +8 bracer after the +4 leaves the bonus at +8 [gf:8509 §Donation | Coins | Description, krystalklyr v1.3] [web:tartarus.rpgclassics.com/tof/items.shtml]
- Once a tier is bought, every inferior model is dropped from the shop's list [wiki:threadsoffate.fandom.com/Carona]
- The old piece is sold back automatically, at half its price, when the next is bought [web:tartarus.rpgclassics.com/tof/items.shtml]
- The later tiers turn up as the story moves: the Gold pair back in Carona, the Platinum pair by Raging Mountain, the Mythril pair at Maya's arrival and the Brave Bracer and Black Belt last [gf:8509 §Item | Cost | Description, krystalklyr v1.3] [gf:38095 §Tonio's Armor, SIMSteven v1.0]
- The same counter buys monster coins, stones and rare finds [gf:8509 §Donation | Coins | Description, krystalklyr v1.3] [wiki:threadsoffate.fandom.com/Carona]

### One-off treasures with two buyers (keep the gain or take the gold)
cat: Exploration & Rewards
how: Three treasures exist once each, and each hides a different way: The Last Hero, a book at the end of a dream (sleep at the hotel, watch an Ootang jump into a hollow stump, then find that stump in Carona Forest), which either hero can reach; the Mysterious Statue, in a room that only opens once Rue has cleared the Ghost Temple; and the Brooch, at the end of a Gamul Forest lever puzzle where Mint loses it for good by hitting the wrong switch. Each has someone who wants it and pays in something permanent — Rod hands over four Strength Ups for the book, Klaus gives Max MP +10 for the statue, Annette cuts the tavern's drinks from 50 / 120 / 220 G to 10 / 30 / 50 G for the brooch — and the trader Marcum will instead buy the statue or the brooch for 4,000 G, or 6,000 G if his first offer is refused once, and no more.
loop: Find a treasure that exists once → learn that two people want it → take the permanent stat, the standing discount, or the gold you need now → the choice is the reward, and it is made once.
notes: Three items, three kinds of search — a dream to interpret, a room that has changed since you were last in it, and a puzzle that can be failed permanently — which is the variety of discovery the owner asked for at the smallest possible scale. Each one then prices a permanent gain against cash with no take-backs, the same teeth the Rare Wine has (M264). For our own version: make the trader's offer genuinely tempting early, and have the NPC who wants it say what they mean to do with it, so the player is choosing between two futures rather than between a number and a number.
verbs: Traded, Vista sketch
pointers: [gf:38095 §Unique Items, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1] [gf:8585 §The Dream Sequence, d0wner v1.1] [gf:8509 §Mint, krystalklyr v1.3]
row: M296
- The book is on both heroes' lists, and Rod pays for it with four Strength Ups he had bought from Hobbs, raising base Strength by 4 [gf:8509 §'Town of Carona', krystalklyr v1.3] [gf:38095 §Unique Items, SIMSteven v1.0]
- The walkthrough's per-hero checklist writes each treasure's two payoffs as one line: the statue as "+10 MP / 6,000 G" and the Brooch as "Discount at the Tavern / 6,000 G" [gf:8509 §Mint, krystalklyr v1.3]
- Klaus takes the Mysterious Statue for Max MP +10, and the statue is Rue's alone [gf:8509 §Mint, krystalklyr v1.3] [gf:38095 §Unique Items, SIMSteven v1.0]
- In Gamul Forest's two-switch room only the left switch may be hit; hitting the right one puts the Brooch out of reach, and Annette gives the discount for it at the tavern [gf:8509 §2 Switch Area Map, krystalklyr v1.3] [gf:8509 §Dragon battle, krystalklyr v1.3]

## Minigame candidates

### Rod's duels
p: Rod the Blade Star waits in the grass field between the inn and Klaus's house and duels for a 100 G stake, paying ten to one. He fights with four successive weapons, five bouts each; after every win his Strength and Defense rise by 4 and his HP by 40, so the duel scales with the player's own upgrades.
r: 1,000 G per win; a coin after each weapon's fifth win, Platinum for the last two; after twenty wins he announces his stats before each bout.
l: A rival who levels with you is a self-balancing money sink AND source — and a prize on every fifth win turns a grind into a ladder with rungs.
pointers: [gf:38095 §Rod, SIMSteven v1.0] [gf:8585 §Rod the Blade Star, d0wner v1.1]
row: g090

| at | get | src |
|---|---|---|
| each win, on a 100 G stake | 1,000 G (ten to one) | [gf:38095 §Rod, SIMSteven v1.0] [gf:8585 §Rod the Blade Star, d0wner v1.1] [gf:8509 §Town of Carona, krystalklyr v1.3] |
| 5 wins vs Silver Breeze | Gold Coin | [gf:38095 §Rod, SIMSteven v1.0] |
| 5 wins vs Golden Gale | Gold Coin | [gf:38095 §Rod, SIMSteven v1.0] |
| 5 wins vs Black Tornado | Platinum Coin | [gf:38095 §Rod, SIMSteven v1.0] [gf:8585 §Rod the Blade Star, d0wner v1.1] |
| 5 wins vs Dark Hurricane | Platinum Coin | [gf:38095 §Rod, SIMSteven v1.0] [gf:8585 §Rod the Blade Star, d0wner v1.1] |
| 10 / 15 / 20 wins vs Dark Hurricane | Gold, Silver, Bronze Coin | [gf:38095 §Rod, SIMSteven v1.0] |

### Valen's Fortress arenas (timed)
p: Each arena room in the final dungeon runs a timer; the exit marker pays a coin sized by the time left and restores HP — the walkthrough's maps mark a Gold / Silver / Bronze Coin at every arena exit.
r: Gold / Silver / Bronze Coin by remaining time, nothing on a timeout.
l: A single timer converts a combat room into a graded minigame with no extra content — the reward tier IS the score screen.
pointers: [gf:38095 §Coins, SIMSteven v1.0] [gf:8509 §Arena I, krystalklyr v1.3]
row: g091

| at | get | src |
|---|---|---|
| more than 75% of the timer left | Gold Coin | [gf:38095 §Coins, SIMSteven v1.0] |
| 50–75% left | Silver Coin | [gf:38095 §Coins, SIMSteven v1.0] |
| 25–50% left | Bronze Coin | [gf:38095 §Coins, SIMSteven v1.0] |
| timer runs out | nothing | [gf:38095 §Coins, SIMSteven v1.0] |

### Poppul Purrel games at Mel's Atelier
p: Mel's mushroom-like helpers run three timed courses outside her atelier — Blow Trumpet, Big Swings and Giant Balls — each ending in a bonus game (stomp trumpets to keep cockadoos off your head; collect coloured balls, streaks score extra, black ones don't count; whack the Fungies). Hurrying the course banks extra time for the bonus round.
r: Beat the high score for a Silver Coin; fail and still get a Bronze Coin. The Giant Balls game is where Fungie coins for Jergen's soup come from.
l: Even the consolation prize is a real currency item, and one game doubles as the farm for a crafting ingredient.
pointers: [gf:38095 §Coins, SIMSteven v1.0] [gf:8509 §Mel's Atelier, krystalklyr v1.3] [gf:8585 §Legendary Stuff, d0wner v1.1]
row: g092

| at | get | src |
|---|---|---|
| bonus game score of 500 or more | Silver Coin | [gf:38095 §Coins, SIMSteven v1.0] [gf:8509 §Mel's Atelier, krystalklyr v1.3] |
| below 500 | Bronze Coin | [gf:38095 §Coins, SIMSteven v1.0] [gf:8509 §Mel's Atelier, krystalklyr v1.3] |

## Exploration & upgrade facts

### Hidden
- The Last Hero (book): stay at the hotel (500 G), take the Dream Stone from the room's corner and dream of an Ootang jumping into a hollow tree stump; in Carona Forest jump into that stump, water the wilted Mandola (Mint's Blue magic, or Rue as a Spectre), climb the grown flower to the chest; Rod trades the book for Strength +4 [gf:38095 §Unique Items, SIMSteven v1.0] [gf:8585 §The Dream Sequence, d0wner v1.1]
- Mysterious Statue (Rue only): after clearing the Ghost Temple, a wall near the Duke fight room is gone; the room behind holds three chests including the statue; Klaus gives MP +10 for it, or Marcum pays 4,000 G — 6,000 G if the first offer is refused, and no higher [gf:38095 §Unique Items, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1]
- Brooch (Mint only): a Gamul lever puzzle — at the pair of adjacent levers hit only the left one so they face each other; Annette gives a drink discount for it (Milk 10 G, Rootbeer 30 G, Tropical Delight 50 G), or Marcum pays 4,000 / 6,000 G [gf:38095 §Unique Items, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1]
- Star Stone (Rue only): Bubba coin from Raging Mountain to smash the cliff rock in Carona Forest, Stinger coin to fit the hole behind it, then about 20 Little Bats — a chest drops a Star Stone [gf:38095 §Stones, SIMSteven v1.0] [gf:8585 §Rue's Sidequests, d0wner v1.1]
- Moon Stone (Rue only): become a Mandola, use Bloom to lure the Ootang and shoot it for its coin; as an Ootang climb the ruins' tree to a trampoline branch and a chest [gf:38095 §Stones, SIMSteven v1.0] [gf:8585 §Rue's Sidequests, d0wner v1.1]
- Going back to town after a defeat keeps the stats and monster coins held at the moment of death, but the items picked up in that area are lost [gf:8509 §Game Over, krystalklyr v1.3]

### Upgrades
- Tonio's shop sells bracers (Strength) and belts (Defense) in tiers unlocked by story milestones: Bronze +4 (1,000 G), Silver +8 (3,000 G, or 2,500 G if the Bronze is owned), Gold +12 (3,500 G), Platinum +16 (3,500 G), Mythril +20 (5,500 G), Brave Bracer / Black Belt +24 (6,500 G) [gf:38095 §Tonio's Armor, SIMSteven v1.0]; the walkthrough's first stock agrees on the Bronze and Silver pairs at 1,000 and 3,000 G [gf:8509 §Town of Carona, krystalklyr v1.3]
- There are no levels and no experience: max HP rises with the damage taken (the amount, not the number of hits) and max MP with casting, while Strength and Defense come from Hobbs's shop and Tonio's bonus items, and Jergen's meals raise all four [gf:8509 §Increasing Parameters, krystalklyr v1.3]
- A reader's tip in the walkthrough: losing to Rod raises max HP by about 2 a bout while it is low, for his 100 G stake, against 5,000 G for +10 at Hobbs's shop; being beaten up by Arena I's Behemoths is its other suggestion [gf:8509 §Increasing Parameters, krystalklyr v1.3] [gf:8509 §Arena I, krystalklyr v1.3]
- The wiki agrees bracers raise the weapons' attack power for both heroes [wiki:threadsoffate.fandom.com/Arc Edge] [wiki:threadsoffate.fandom.com/Dual Rings]
- Stones sell for: Night Stone 500 G, Moon Stone 1,000 G, Dream Stone 2,000 G, Star Stone 3,000 G [gf:8585 §Useless/Useful Items, d0wner v1.1] [gf:38095 §Stones, SIMSteven v1.0]
- Monster-coin farming in Valen's Fortress is the fastest money: the guide's own run of ~999 coins each of four late monsters sold for ~760,000 G, about 152 upgrades [gf:38095 §Monster Hunting, SIMSteven v1.0]

### Shops & exchange
- Hobbs's shop sells the permanent stat items (base Strength, base Defense, max HP, max MP, +10 each) at 30,000 G until the Rare Wine is given away, then 5,000 G [gf:38095 §Rare Wine, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1] [gf:8509 §Town of Carona, krystalklyr v1.3]
- Marcum the trader buys the Mysterious Statue or the Brooch: 4,000 G, or 6,000 G after refusing his first offer [gf:38095 §Unique Items, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1]
- The church sells continues: donate 1,000 / 5,000 / 10,000 / 30,000 G for 10 Bronze / 5 Silver / 2 Gold / 1 Platinum Coin [gf:8585 §Useless/Useful Items, d0wner v1.1]
- Carona's tavern sells Milk for 50 G (10% MP), Rootbeer for 120 G (25%) and Tropical Delight for 220 G (50%), the prices the Brooch cuts to 10, 30 and 50 G [gf:8509 §Town of Carona, krystalklyr v1.3] [gf:38095 §Unique Items, SIMSteven v1.0]

## Unverified or contradicted
- **What the Rare Wine sells for.** M264's note named 6,000 G, which is Marcum's second offer for the statue or the brooch. The shrine has him offer 2,000 G for the wine and 4,000 G after a refusal; the note no longer names a figure [web:tartarus.rpgclassics.com/tof/sidequests.shtml]
- **The jump to the Circle effect and the timing of Hyper.** d0wner calls the jump almost without margin; the shrine calls it a bit tricky. Both put the Hyper rematch after the Tower of Maya, and only d0wner gives it an end [gf:8585 §Magic Colors/Effects, d0wner v1.1] [web:tartarus.rpgclassics.com/tof/magic.shtml]
- Tonio's Armor table lists the Gold, Platinum, Mythril and Brave BRACERS as "Defense +"; the section's own opening and the wiki say bracers raise attack — read as a copy error [gf:38095 §Tonio's Armor, SIMSteven v1.0]
- The set breaks after "ten meals" in one guide and "about a dozen" in the other [gf:38095 §Legendary Items, SIMSteven v1.0] [gf:8585 §Legendary Stuff, d0wner v1.1]
- The barman is "Jergen" in one guide and "Jargen"/"Jargon" in the other; the codex uses Jergen [gf:38095 §Legendary Items, SIMSteven v1.0] [gf:8585 §Legendary Stuff, d0wner v1.1]
- Rod's per-win growth (+4 STR/DEF, +40 HP) and the music changes at 999/244/220 and 999/444/420 are one author's own observations [gf:38095 §Rod, SIMSteven v1.0]
- The Valen's Fortress arena timer PERCENTAGES have one source; the walkthrough confirms a tiered Gold / Silver / Bronze Coin at each arena exit but not the cut-offs [gf:38095 §Coins, SIMSteven v1.0] [gf:8509 §Arena I, krystalklyr v1.3]
- **What Hobbs's stat items add.** The walkthrough gives +1 base Strength and +1 base Defense but +10 max HP and MP, while this digest's shop line, citing the item FAQ and the secrets guide, says +10 for each [gf:8509 §Town of Carona, krystalklyr v1.3] [gf:38095 §Rare Wine, SIMSteven v1.0] [gf:8585 §Useless/Useful Items, d0wner v1.1]
- **Whether a sold coin still transforms Rue.** The item FAQ and the secrets guide key each form to its coin, while the walkthrough says a monster once killed stays a form Rue can take even with its coins sold, up to four forms held at a time [gf:8509 §Transform, krystalklyr v1.3] [gf:38095 §Stones, SIMSteven v1.0] [gf:8585 §Rue's Sidequests, d0wner v1.1]
- **The Platinum pair's price.** The item FAQ prices the Platinum Bracer and Belt at 3,500 G, the same as the Gold pair; the walkthrough gives 4,500 G in four separate places, including two of its own tables. The row names the ladder's ends (1,000 G for the +4 pair, 6,500 G for the +24) and leaves the middle prices to this digest [gf:38095 §Tonio's Armor, SIMSteven v1.0] [gf:8509 §Item | Cost | Description, krystalklyr v1.3]
- **The Silver bracer's loyalty discount.** The item FAQ prices the Silver pair at 3,000 G, or 2,500 G for an owner of the Bronze; the walkthrough gives 3,000 G flat in every table. The row gives neither figure as a discount [gf:38095 §Tonio's Armor, SIMSteven v1.0] [gf:8509 §Item | Cost | Description, krystalklyr v1.3]
- **No levels, and max HP rising with damage taken.** The walkthrough states both — there is no experience, max HP grows with the amount of damage taken and max MP with casting. It is the only source read that says so (its own FAQ section repeats it, same author), so the claim stays out of the bracers row, which says only what two sources carry [gf:8509 §Increasing Parameters, krystalklyr v1.3]

## Codex rows

```text
// Spliced straight into JRPG_Design_Codex.html on 2026-09-05 (the rows there are the
// source of truth; this block is the map from candidate to row).
// M262  Monster coins: one drop, three uses            Economy & Currency      refs: gf:38095 gf:8585
// M263  Legendary set → Jergen's kitchen               Progression & Upgrades  refs: gf:38095 gf:8585   verbs: Traded
// M264  Rare Wine: a hidden shop discount              Exploration & Rewards   refs: gf:38095 gf:8585   verbs: Tool-gated, Traded
// M265  Spell effects as hidden collectibles           Exploration & Rewards   refs: gf:8585 gf:8509    verbs: Tool-gated, Guarded, A second layer
// g090  Rod's duels                                    rt: 6 rows              refs: gf:38095 gf:8585
// g091  Valen's Fortress arenas (timed)                rt: 4 rows              refs: gf:38095 gf:8509
// g092  Poppul Purrel games at Mel's Atelier           rt: 2 rows              refs: gf:38095 gf:8509 gf:8585
// M117  (existing) notes sharpened + refs: wiki, gf:8585
// M118  (existing) notes sharpened + refs: wiki, gf:38095, gf:8585
```

The 2026-09-21 expansion pass adds two rows:

```js
// Spliced into JRPG_Design_Codex.html on 2026-09-21 by
// scripts/splice_rows.mjs (the rows there are the source of truth; this is the map).
// M295  Bracers and belts (the shop IS the equipment ladder)                Progression & Upgrades
// M296  One-off treasures with two buyers (keep the gain or take the gold)  Exploration & Rewards
```

## Codex delta
- 2026-09-05: M262–M265 and g090–g092 added; M117 and M118 given `refs` and a sharper note. Threads of Fate goes from 2 mechanics / 0 minigames to 6 / 3.
- 2026-09-15: the largest plain-text walkthrough, 8509, read under the owner's rule (the listing flags no guide); its Coverage line says what was read. It confirms three facts as a third author, adds how parameters grow without levels, and disagrees on two points recorded above. No row was edited.
- 2026-09-21: the expansion pass adds M295 (Tonio's bracer and belt ladder) and M296 (the three one-off treasures with two buyers each). The walkthrough was read again for both; it gives the whole equipment ladder as a second author, states that the tiers do not stack, and lists each treasure's two payoffs on one line. Threads of Fate goes from 6 mechanics / 3 minigames to 8 / 3.
- 2026-12-24: the one-source pass. The RPGClassics shrine backs M262's prices, M264's 110 MP, M265's hiding places and M295's rule that a tier replaces the last. Rod's growth and coins in g090 and the arena cut-offs in g091 still rest on the item FAQ.
