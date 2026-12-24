# Milestones

What each batch of work added to the codex or corrected in it, oldest first, with its rows and pull requests.
The text moved here from `CLAUDE.md` on 2026-12-24. **When a batch closes, its entry goes at the end of this
file, never in `CLAUDE.md`**, which every session loads whole.

An entry says what was believed when the batch landed. The sources pass later corrected many of the older rows, so
for what a row says now, read the row in the page or its game's digest in [`research/`](research/). Most later parts of
the app are dated in [`ARCHITECTURE.md`](ARCHITECTURE.md); for the rest, use `git log`.

## The first games (M001-M132)

The first rows were FF7 Rebirth,
Elden Ring, FFX, Persona 5 Royal, Xenoblade Chronicles 3, DQ11, Tears of the Kingdom,
Chained Echoes, Sea of Stars, the PS1 Squaresoft/Enix catalog (FF7/8/9, Chrono Cross,
Xenogears, Vagrant Story, Legend of Mana, SaGa Frontier, Parasite Eve, Threads of
Fate, Brave Fencer Musashi, DQ7, Star Ocean 2, Valkyrie Profile), The Witcher 3.

## 2026-07-20 — PS1 cult classics (M133-M159)

The **PS1 cult-classic batch** (M133-M159): The Legend of Dragoon, Suikoden II, Grandia,
Breath of Fire IV, Legend of Legaia, Wild ARMs, Alundra, Final Fantasy Tactics, Jade
Cocoon — added 2026-07-20, 3 mechanics each, wiki-verified via scripts/wiki_fetch.py.

## 2026-07-20 — Clair Obscur: Expedition 33 (M160-M162)

**Clair Obscur: Expedition 33** (M160-M162, added 2026-07-20): Pictos/Lumina
(master a Picto over 4 battles -> the ability goes PARTY-WIDE and frees the item slot),
reactive timing defense (parry the whole attack string -> AP refund + free counter), and
companion-bound traversal (Esquie's rocks: swim -> break coral -> fly). The owner
specifically loves the LoD -> Sea of Stars -> Clair Obscur timing-combat lineage.

## 2026-07-28 — The PS2 golden age (M163-M191)

The **PS2 golden-age batch** (M163-M191, added 2026-07-28): Shadow Hearts: Covenant
(Judgement Ring — the timing-lineage node), Dark Cloud 2 (Georama town-building + weapon
evolution + photograph-to-invent), Dragon Quest VIII (Alchemy Pot + Monster Arena),
Rogue Galaxy (weapon fusion + bounty hunts), SMT Nocturne (Press Turn + Magatama +
fusion), Odin Sphere (seed/Phozon cultivation), Star Ocean 3 (Item Creation + 300 Battle
Trophies), Radiata Stories (176-NPC schedule recruitment), Suikoden V (war battles +
Battle Formations), Persona 4 (weather-deadline + Shuffle Time), Wild ARMs 3 (Personal
Skills + Search System). 2-3 mechanics each; the 3 "sequel" picks (Suikoden V / P4 / WA3)
were scoped to only what DIFFERS from their predecessor already in the codex.

## 2026-07-28 — The popular classics (M192-M224)

The **popular-classics batch** (M192-M224, added 2026-07-28) which also CLEARED the
research queue: Chrono Trigger (sidequests that pay story+gear; Millennial Fair), FF6
(relics, esper level-up sculpting, World of Ruin, the wager-an-item Colosseum), Super
Mario RPG (the 1996 ORIGIN of the timed-hit lineage; hidden chests; Super Jump 30/100 ->
Attack Scarf/Super Suit), Terranigma (world resurrection as the progression track),
Yakuza 0 (money-as-XP; business sims that unlock combat styles), FF12 (45 Hunts; License
Board; loot->bazaar), Skies of Arcadia (89 Discoveries sold to guilds with DECAYING
value; 22 crew who upgrade your island), Golden Sun (Djinn: set->unleash->summon->recover,
four systems from one collectible), DQ5 (the pre-Pokemon monster recruiting), Paper Mario
TTYD (Badge Points budget; the audience as a resource), Trails in the Sky (quartz feeding
elemental values into orbment LINES), Xenoblade 1 (Colony 6 rebuild; 157 Unique Monsters),
Bravely Default (Brave/Default turn banking; Norende village).

## 2026-07-28 — The modern hits (M225-M243, g084-g087)

The **modern-hits batch** (M225-M242, added 2026-07-28): Metaphor: ReFantazio
(Archetypes rank on their OWN A-EXP track; Follower bonds gate class LINEAGES and
scarce skill-inheritance slots), Yakuza: Like a Dragon (Poundmates — a summon roster
built from substories), Octopath Traveler II (Path Actions: a DAY and a NIGHT verb per
traveler, 16 total, usable on any NPC; some townsfolk become battle summons), Ys VIII
(**the batch standout**: rescued castaways become the village's shops AND a headcount the
world reads — blocked routes clear only at 5/8/14/20/21/23 villagers, so saving people IS
the traversal upgrade; map-completion rewards that upgrade the ACT of exploring; one hidden
Reputation meter absorbing every side activity and gating the ending. M233-M234+M243,
g084-g087 — two agents cross-checked, the second correcting the first), NieR: Automata (Plug-in Chips as a
spatial storage budget with fusion + 'diamond' per-copy quality), Ni no Kuni (familiars
whose FINAL metamorphosis is a choice; a cauldron that rewards undocumented experiment),
CrossCode (elemental modes gate puzzles but an Overload gauge locks you out if you lean
on one), Fire Emblem: Three Houses (the monastery week as point-allocation; cross-house
recruits earned by training into someone they'd respect).

## Minigames up to the popular classics (g001-g083)

g081 was retired into g006 on 2026-09-15. The Final Fantasy series (g001-g054)
plus the PS1 batch (g055-g067), PS2 batch (g068-g079) and popular-classics batch
(g080, g082 and g083: Chrono Trigger's Millennial Fair and Yakuza 0's two business
sims; FF6's Colosseum, g081, was a copy of g006 and is retired), each with a highlighted Rewards field and a
design lesson. The 9 substantive FFIX entries (g027-g035) and the 13 PS1-batch entries
carry concrete `rt` reward tables — the exemplar standard for future minigame research.
As of 2026-07-20 the FFIX entries were verified row-by-row directly against the Final
Fantasy Wiki via scripts/wiki_fetch.py (no longer snippet-sourced); that pass corrected
5 facts, notably: "Master Hunter" is the Hunt winner's TITLE, not a key item; FFIX's
Rebirth Ring is the card game's only item reward but is also obtainable 3 other ways (not
missable); Ragtime Mouse's Protect Ring depends on answering the FINAL question, not a
score threshold; Green Plains grants the "Sea" ability (not "Ocean").

## 2026-08-29 — Clearing the research queue (M244-M261, g088-g089)

The **queue-clearing batch** (M244-M261, g088-g089, added 2026-08-29), which
emptied the research queue: EarthBound (the rolling HP odometer — damage arrives as a
RATE so you can out-heal a killing blow; the Sound Stone's eight melodies; the phone
economy where Dad banks your money and homesickness is cured by calling Mum), Mother 3
(Sound Battles — combos timed to the ENEMY'S battle theme, 16 hits max, tempo learnable
by putting the foe to sleep; Battle Memory, a found item that unlocks a risk-free
practice mode), Kingdom Hearts II (**the standout**: five Drive Forms each levelling on
a DIFFERENT verb — hits landed, Heartless killed, Drive Orbs collected, Nobodies slain —
and each paying out a permanent TRAVERSAL ability for base Sora; plus a Moogle shop that
gains EXP from the items it makes for you, which is the owner's "shops have upgrades too"
pillar built), Lost Odyssey (Skill Link — immortals learn only by standing next to
mortals, so party composition IS the skill tree; 33 dreams triggered by places, not plot;
the Aim Ring, whose miss costs the BONUS not the turn), Baten Kaitos (Magnus that change
while carried — lava hardens to a hot rock then cools to a pebble; a healing item can rot
into a damaging one), Live A Live (eight chapters with eight different VERBS over one
rigid spine — a boss-rush chapter where you learn techniques by BEING HIT by them, a
stealth chapter completable at 0 or 100 kills, a combat-free chapter that is trap prep
against a clock).

## 2026-09-05 — The GameFAQs pilot: Threads of Fate (M262-M265, g090-g092)

The **GameFAQs pilot** (M262-M265, g090-g092, added 2026-09-05): Threads of Fate
re-researched through the new flow (`docs/research/README.md`) from two GameFAQs guides
by different authors plus the wiki — a three-use monster-coin economy, a legendary set
that is really an NPC's cookware converting monster coins into stats, a hidden wine that
cuts the upgrade shop's prices sixfold, Mint's spell effects hidden five different ways
(against Rue's forms all in the open), and three minigames with reward tables. The
first rows to carry `refs`; the digest is `docs/research/threads-of-fate.md`.

## 2026-09-06 to 2026-09-14 — The GameFAQs rollout (M266-M294, g093-g103)

The **GameFAQs rollout** (owner-approved 2026-09-06: the 15 roster games with ≤2
mechanics rows and no minigame rows, in five waves of three).

### Wave 1

**The Witcher 3**
(M266-M269) — the game has no in-depth GameFAQs guide at all, so its systems came from
one 19-page formatted walkthrough plus the Witcher wiki: Scavenger Hunts where finding a
diagram is what CREATES the quest, witcher gear as six pieces × five tiers with 3- and
6-piece set bonuses, Hidden Treasure whose real payload is the note that starts the next
quest, and Places of Power paying one permanent Skill Point on first activation.

**Golden Sun** (M270-M272, g093-g094) — the Artifact List, where selling or dropping rare
gear files it permanently in every artifact shop's menu; Game Tickets (given free for
expensive purchases) and Lucky Medals (found in jars, dropped by Mimics) as two tokens
with two venues holding gear sold nowhere else; Unleashes and breakable artifact powers.
Both venues came with real reward tables (g093 Lucky Wheels, g094 the Tolbi Spring).

**Paper Mario: TTYD** (M273-M275, g095) — 100 hidden Star Pieces whose only sink is
trading for badges; Charlieton, a shop that rerolls its stock every time you leave and
the only route to a complete badge set; and the Glitz Pit's per-fight battle CONDITIONS,
where winning without obeying pays a flat consolation fee and no rank (g095's table).

### Wave 2

**Xenogears** (M276-M278, g096): Deathblows as a combo alphabet that trains
itself (seven moves per character, hidden per-move experience, and a percentage bar that
weights components equally though their costs differ tenfold); Gears whose stats are
bought PARTS multiplying the pilot's own numbers, with fuel spent by Booster and bought
back by a guarding Charge; Hyper Mode, whose odds are literally the fraction of health
missing; and the Kislev Battling arena, a real-time fight paying a fixed purse plus a
bonus for speed and damage avoided.

**Parasite Eve** (M279-M280, M115/M116 sharpened):
Bonus Points discounted by how much each fight hurt, with battle COUNT deliberately
irrelevant so grinding pays nothing; and Wayne's two uncounted collections — 300 junk for
an Ultimate Weapon, and rare cards counted by USE for a toolkit that turns the tuning
system's scarcest consumable infinite. The two guides disagree on the toolkit threshold
and one explains the other's error; the digest keeps both.

**Suikoden V** (M281, M187
sharpened): a trade economy whose CATALOGUE widens with use — sell enough staples and the
shops start stocking their refined forms (soybeans→miso, wheat→beer, fruit→wine,
rice→sake), which is the shop-upgrades pillar as an economy. Its two guides disagree on
whether prices move meaningfully at all, and both readings are kept. The brief's
castle-facility question came back THIN and is recorded as such.

### Wave 3

**Persona 4** (M282-M283, g097): Daidara's smithy, where nearly every weapon is a
recipe paid for in Shadow materials sold to the smith, who hints at what he is short of (the
legible version of FF12's bazaar, M208); a fox whose in-dungeon SP healing falls from 60 to 15
yen a point as the town's wishes are granted, until the offerings restore its shrine; and the
old man's monthly fishing prizes (g097, an 18-row table), settled across three walkthroughs that
disagreed on item names. It is the first digest whose Triage table records every guide listed.

**Trails in the Sky** (M284-M285): a recipe book filled only by tasting (58 dishes, first eaten
at bars, stands, a border gate's mess hall or read from a lab's cookbook), and eleven hidden guild
jobs that exist only between two story beats, found by noticing things, graded in Bracer Points
by how they were done and carried into the sequel. Fishing and the casino came back thin.

**Xenoblade Chronicles** (M286-M288): the Collectopaedia, where every row and page of an area's
collection book pays a gem or gear and the last page can only be traded for; gem crafting, where
a pair's affinity sets the turns and the best gems come from refining a quality into 99% cylinders
first; and trading, whose stock widens with each region's affinity and pays a fixed bonus item for
overpaying. Wave 3 is complete.

### Wave 4

**Ni no Kuni** (M289, g098): merit awards, where every errand and bounty pays stamps
toward cards spent on passive abilities in three tiers that must each be bought out, the cheapest
tier being movement (a jump, world-map and ship speed, foraging) and the dearest award an
eight-card +100 HP and MP for Oliver; and the Crypt Casino (g098, a 16-row table), whose prize
ranks open with the story and end on a 99,999-chip familiar. The walkthroughs disagree on two
tier-one prices and on the chip price, and the wiki's casino text turned out to be one guide's, so
the individual prize prices rest on a single reading and only the tickets' total is confirmed apart.

On 2026-09-15 the walkthrough GameFAQs recommends added the Solosseum (g104), whose six ranks each pay
an item and gold, up to a ticket for the familiar Mandragorer, confirmed by a second walkthrough's table.

**Bravely Default** (M290, M224 sharpened): special moves grown in Norende, where one shop unlocks
26 finishers over ten levels and four parts shops make the modifiers slotted into each (element,
monster family, a 10–50% power boost, status, healing or extra turns), chained by firing the next
before the music ends; and the Norende rebuild made concrete, six blocked areas and eleven shops of
eleven levels whose times divide by the villagers assigned and climb to 99 hours, with the Golden
and Growth Eggs at the Accessory Shop's ninth and tenth levels. Three readings of the shop tables
disagree on three cells, and all three readings are kept.

**NieR: Automata** (M291, g099, M235 sharpened): weapon stories, where each of a weapon's four
levels adds attack and the next part of its written history, with abilities at levels 2 and 4, the
first upgrade shop reopened by a quest and the last level sold only by Masamune; fishing with the
Pod (g099), whose catches are mostly sale fish but include the Iron Pipe and Pod B; and chip fusion
made concrete, with its cost formula, a +6 ceiling at the camp's merchant and a machine merchant a
quest unlocks for the last two levels. Wave 4 is complete.

### Wave 5

**CrossCode** (M292, g100): traders whose every trade asks for named materials plus
credits, supplied by the botanics breakable in every area, with trophies counting traders found and
plants analysed a quarter at a time; and Emilie's dungeon races (g100), judged against a hidden limit
per temple (90 minutes for the Temple Mine, 30 for Grand Krys'kajo's second half) and paying only a
trophy. The arena's coin payouts per medal came back THIN, on the wiki alone.

**Fire Emblem: Three Houses** (M293, g101, g102, M241 sharpened): the Professor Level made concrete,
ten ranks that raise Activity Points from 1 to 10 and the greenhouse to five seeds, fed by nearly
every activity including the free ones; the greenhouse (M293), whose permanent stat booster is
rolled at planting; fishing (g101), with its shadows and professor experience per fish tabled; and
tea time (g102), which pays support and +1 Charm to both for a Great or Perfect finish.

**Yakuza: Like a Dragon** (M294, g103): Part-Time Hero, a city quest board whose support and rescue
quests pay points toward four rank-ups, each collected as gear (at 15, 70, 150 and 300 points), while
challenge quests pay personality stats; and Can Quest (g103), whose Eco Points buy 100,000-point
manuals and boosters at Kan-san's shop. The business payouts and Sujimon came back THIN. Wave 5 is
complete, and with it the rollout: all 15 games.

## 2026-09-07 — A page, a cover and GameFAQs details for every game

The **game pages** (2026-09-07): every roster row carries its box art (Wikipedia,
`covers/`), a Wikipedia link, and its GameFAQs page — platform, genre, developer,
publisher, release, franchise, the user rating / difficulty / length, and the five games
GameFAQs pairs it with — harvested from the original release's page in four batches
(PRs #23–#26). Twenty-odd of those related titles are not in the codex and sit ranked in
the Games tab's "Suggested by GameFAQs" panel as the research queue's next candidates.

## 2026-09-13 — Facets

The **facets** (2026-09-13, PRs #30–#32): every platform, genre, studio, series, year,
credit, theme, feature and award on a game is a filter (`#games=<query>`). Platforms and
credits come from each game's Wikipedia infobox (`infobox`). Themes, features and awards come
from its categories (`wpcats`, picked by the page's `CATEGORY_FACETS`), and every row carries
its Wikidata id (`wd`). The same day's audit of unused research data offered three more
options; the owner declined them on 2026-09-14 (recorded as rejected in `docs/DECISIONS.md`).

## 2026-09-14 — The order chosen on 2026-09-07, finished

The order the owner chose on 2026-09-07 is finished: the analysis layer (#27–#29, #33), the facets
(#30–#32), the Final Fantasy reward tables (#49–#59) and the GameFAQs rollout. GitHub shows #29 CLOSED, not
merged: its merge call returned 502 after moving `main`, so its content is squash `e5143de`.

## 2026-09-15 — The recommended walkthroughs read for the older digests

Since 2026-09-14 a GameFAQs pass always reads the Full Game Guide that `pick()` names (the rule is in
[`research/README.md`](research/README.md)). The 25 older digests
were brought under the rule on 2026-09-15: 18 read their pick, and 7 have none because every one of the
game's own Full Game Guides is HTML (NieR: Automata, CrossCode, Fire Emblem: Three Houses, Yakuza: Like a
Dragon, The Witcher 3, Final Fantasy XV and Final Fantasy XIV; Yakuza's page also files two plain-text
Super Hang-On guides, which `pick()` named and the digest left out).

## 2026-09-16 — The sources pass, batch 1 (M001-M085)

The **sources pass, batch 1** (2026-09-16, PRs #83–#93): the original nine games' 85 mechanics
rows (M001–M085) were each checked against two sources and given `refs`, with one digest per game.
Each row was rewritten in place to what its sources support. Claims no second source backed were cut
and recorded in the digest's Unverified section: Elden Ring's "no quest markers", Xenoblade 3's 250%
Unique Monster EXP (the wiki gives it to Elite Monsters), Dragon Quest XI's mounts guarding treasure,
Chained Echoes' deals naming where their loot drops. Two rows lost a discovery-verb tag whose quote no
source supported (M054 *Visible but unreachable*, M068 *The wanderer*), and Chained Echoes' M073 and
M078 were renamed. Where a game's wiki and Game8 ran thin, the second source was a GameFAQs guide
(Dragon Quest XI, Persona 5 Royal, Tears of the Kingdom's counts), or Game Rant, TheGamer and Steam
Community guides (Chained Echoes, Sea of Stars). Those three hosts are outside `REF_HOSTS`, so they
are cited in the digests only, and Chained Echoes' M075–M077 render a single link.

## 2026-09-17 — The sources pass, batch 2 (M086-M114, M119-M132, g027-g035)

The **sources pass, batch 2** (2026-09-17, PRs #94–#101): the PS1 Squaresoft/Enix catalog and The Witcher 3's
Gwent, 43 mechanics rows (M086–M114, M119–M132) and Final Fantasy IX's nine tabled minigames (g027–g035), with nine new
digests and blocks added to five existing ones. Several PS1-era wikis have no pages for the systems (SaGa Frontier, Brave
Fencer Musashi, Valkyrie Profile, Xenogears), so those rows rest on two GameFAQs authors; Gwent's second source is Game8.
Corrections that changed what a row says: Stellazzio's verses lead only to the thirteenth coin; the Ragtime Mouse quizzes
on Final Fantasy IX's own world; Final Fantasy VIII's Weapons Monthly issues are optional (M096 renamed); Musashi holds
one stolen technique at a time and his rescued palace members help from the castle rather than reopening shops;
Valkyrie Profile's crystal shot makes footholds, not frozen-enemy platforms. Three rows were renamed for claims no second
source backed (M111's 68 events, M114's "no levels") or that were wrong (M096). The Ragtime Mouse's prize, whether
Valkyrie Profile's sent warriors return and Master Hunter's type are recorded as contradictions.

## 2026-09-18 — The sources pass, batch 3 (M133-M159, g055-g067)

The **sources pass, batch 3** (2026-09-18, PRs #102–#110): the PS1 cult classics, 27 mechanics rows (M133–M159)
and 13 minigames (g055–g067) across nine games, with nine new digests. Every game's own wiki answered except Legend of
Legaia's and Alundra's, which have no pages for the Muscle Dome, the disco or the Riverside pub's rooms, so those minigames
rest on two or three GameFAQs authors. Corrections that changed what a row says: a Legend of Dragoon Addition levels every
20 completions, not at 20 and 80; its Dragoon Level is not a choice between transforming and banking, since every SP counts
either way; Suikoden II's unite attacks run from two characters to six, not pairs and trios, and its cook-off judges score
1 to 5; Grandia has six weapon skills and its moves unlock at thresholds rather than being bought; Breath of Fire IV's
fishing points cannot buy dragon upgrades; Wild ARMs' Cecilia has no Rod; Final Fantasy Tactics units have five ability
slots and poaching a Wild Boar pays its Ribbon as the COMMON result. Reward tables that rested on no source were cut
(Breath of Fire IV's fish payouts, the Muscle Dome's Expert and Master purses, Jade Cocoon's level-54 merge cap), and two
claims took a verb tag with them: Alundra's "demonstrate, then invert" (M153 lost *Inscription deduction*) and Grandia's
camera, re-quoted to what the guides show. Contradictions recorded: the Speed Chain's effect, the dance score that pays it,
what Master strips in the Muscle Dome, and who waits on the Deep Dungeon's tenth floor.

## 2026-09-21 — The PS1 expansion (M295-M306, g105)

The **PS1 expansion** (2026-09-21, PRs #111–#116, at the owner's request "expand on the PS1 games"): twelve new
mechanics rows (M295–M306) and one minigame (g105) on ten of the 23 PS1 games, and two rows sharpened, added only where
two sources already supported them — no floor per game and no new games (the AskUserQuestion is in `docs/DECISIONS.md`).
Threads of Fate gained Tonio's bracer and belt ladder, whose tiers replace rather than stack, and the one-off treasures
that two NPCs each want (one pays something permanent, the trader pays gold). Final Fantasy VII, the thinnest game on the
roster at two rows, gained the Level 4 Limit manuals — hidden in the world and refusing to work until everything below
them has been used — and the trade every weapon and armour makes between attack power and materia growth. Suikoden II
gained a weapon system with no loot in it: one weapon per character, sharpened to 16, with four found hammers raising how
far the castle smith can go. Wild ARMs gained Rudy's eight ARMs, each upgraded on three axes to its own ceiling. Final
Fantasy Tactics gained Move-Find Item, whose odds on the rare item are 100 minus the unit's Brave, and Propositions, the
bench earning the JP the job system runs on. Brave Fencer Musashi gained its Legendary Armour, movement verbs that arrive
as unappraised junk; Vagrant Story its Break Arts, learned by the killing blow and paid for in HP; Chrono Cross its forge,
where every piece of gear is also its raw materials and the smith becomes a portable Smith Spirit; Dragon Quest VII its
TinyMedals, a public prize ladder with a shard and a monster heart on its rungs; and Final Fantasy IX its nine friendly
monsters (g105), each paying AP and the next one's gem, with Ozma opened to physical attacks at the end. M114 now covers
SaGa Frontier's mecs, and g024 Final Fantasy VIII's Card Club, whose members return playing every rare card you refined
away. M303 and M306 joined two lineages. Twice the wiki had moved to a remaster's vocabulary (Final Fantasy Tactics' The
Ivalice Chronicles, Dragon Quest VII's 3DS release), and the PlayStation guide set the names instead. Eleven games were
probed and came back thin, each recorded in its own digest's Codex delta so the next pass does not redo them: Parasite
Eve, Breath of Fire IV, Grandia, Jade Cocoon, Legend of Mana, Valkyrie Profile, Xenogears, Legend of Legaia, The Legend
of Dragoon, Alundra and Star Ocean: The Second Story (its Fun City arena is real, but no source tables the prizes).

## 2026-09-21 — The sources pass, batch 4 (M160-M162)

The **sources pass, batch 4** (2026-09-21, PR #117): Clair Obscur: Expedition 33's three rows (M160–M162), against
the Clair Obscur Wiki, Game8, chris-williams's formatted GameFAQs walkthrough and a CNET tips article, with a new digest.
Both of the game's Full Game Guides are HTML, so `pick()` names none; the walkthrough was read by chapter, and its
sections live inside the Act pages (`/faqs/82352/act-1-gustave`), so guessing a place's slug 404s. Corrections: a
character carries only three Pictos, and mastery shares the passive, never the stats; M161's "expedition counter" rests
on the wiki alone and was cut; Esquie has a FOURTH rock, Urrie (diving), a relationship favour rather than a story beat;
and the flight rock goes unnamed, since only the wiki calls it Soarrie.

## 2026-09-21 — The sources pass, batch 5 (M163-M186, M188-M191, g068-g079)

The **sources pass, batch 5** (2026-09-21, PRs #119–#125): the PS2 batch for ten of its eleven games, 25 mechanics
rows and 11 minigames (M163–M173, M177–M186, M188–M191, g068–g075, g077–g079), with eight new digests and blocks added to
Suikoden V's and Persona 4's. Three sources describe another edition (Dragon Quest VIII's wiki the 3DS release, Odin
Sphere's wiki the remake Leifthrasir, a Star Ocean 3 FAQ the Japanese original), so only what holds for the PlayStation 2
release is used. Corrections that changed what a row says: Dragon Quest VIII's casinos have no poker; Odin Sphere's
Alchemy row described the remake (in the PS2 game a Material's number picks the potion, not its strength) and was renamed;
Star Ocean 3's best weapons are dropped, not invented; Dark Cloud 2's residents' demands were wrong; Radiata Stories'
recruit count is 176 or 177 by source, so M183 was renamed; Suikoden V lost a definition of the Victory+ no source gives;
Persona 4's Shuffle Time lost an All-Out Attack guarantee that belongs to Persona 3; and Wild ARMs 3's EX File Key buys
extras, not a New Game+. Tables now list every prize for Shadow Hearts: Covenant's nineteen trials, Dragon Quest VIII's
twelve casino prizes, Star Ocean 3's arena and bunny races and Wild ARMs 3's 20 Millennium Puzzles. Shin Megami Tensei:
Nocturne (M174–M176, g076) followed on 2026-09-28 (#128), under a new day's entry since M176 had been edited on the 21st:
a dodged or voided attack costs two Press Turn icons and a reflected or absorbed one ends the turn, the bosses' second
icon rests on the wiki alone and was cut, and there are 25 Magatama, the other 24 opening the way to Masakados.

## 2026-09-28 — The sources pass, batch 6 (M192-M223, g080, g082, g083)

The **sources pass, batch 6** (2026-09-28, PRs #129–#134): the popular-classics batch, 32 mechanics rows and three
minigames (M192–M223, g080, g082, g083) across thirteen games, with six new digests and blocks added to seven existing ones.
Several pages file another release beside the original: Chrono Trigger's pick is written for the DS, Skies of Arcadia's for
the GameCube's Legends and Dragon Quest V's for the PlayStation 2 remake, and Yakuza 0's page files guides for other games,
so each row says only what holds for the release the codex names. Terranigma has no wiki that answers and rests on two
GameFAQs authors and the Nintendo Wiki; Yakuza 0's walkthrough is HTML and chaptered, one page per topic. Corrections that
changed what a row says: Chrono Trigger's recharged Sun Stone is collected in 2300 A.D., and reforging the Masamune is main
story, not Frog's side quest; Dual Techs have formulas of their own, not a sum times a bonus; Skies of Arcadia has 64
Discoveries on the Dreamcast, not the 89 of Legends, and no source gives them a decaying value; Terranigma's towns grow one
or two levels each, not from villages into cities; Xenoblade's Unique Monsters are not the only source of Affinity Coins.
Claims only one wiki makes were cut, among them the 157 Unique Monsters, the Super Famicom wagon's five places and the
chapter that opens Real Estate Royale, which the two sources give differently. M203 was renamed The inner world, and the
verb and lineage ledgers re-quote M192, M203, M221 and M222.

## 2026-12-24 — A full audit of the app, the gates and the rows (PRs #135-#150)

Every row was read, against its game's research digest where there is one (nine games, holding 33 rows, have none
yet), and 58 rows that stated something the digest contradicts, or contradicted themselves, were corrected (#139,
#140); six were renamed: M005, M029, M072, M083, M120 and M249. M175 and M209, owed since the same day, were among
them. So were 26 games' briefs, which still repeated claims the sources passes had cut from the rows (#140). Another
157 statements in 35 games rested on a single recorded source. The same day 99 of them were settled, confirmed by a
second source or changed in the row (#142-#150), and the 58 left wait in
[`ONE-SOURCE-CLAIMS.md`](ONE-SOURCE-CLAIMS.md), each with its reason.

The app stopped losing the owner's saved work, and gained tests that run it in a real Chrome (#135, #137). Two open
tabs merge their work (#140). My Game can be exported as a design brief (#141). Searches match all their words in any
order, and the app can be used from the keyboard (#136). The gates closed several gaps, every script writes the page
whole or not at all, and `edit_rows.mjs` now rewrites and logs existing rows (#138).
