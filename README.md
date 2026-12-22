# HarnMaster-3-FoundryVTT

![GitHub release (latest by date)](https://img.shields.io/github/v/release/HeroicLands/HarnMaster-3-FoundryVTT)  
![GitHub issues](https://img.shields.io/github/issues-raw/HeroicLands/HarnMaster-3-FoundryVTT)
![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fhm3)
[![GitHub downloads (latest)](https://img.shields.io/github/downloads/HeroicLands/HarnMaster-3-FoundryVTT/latest/total?label=Downloads%40latest&color=green)](https://github.com/HeroicLands/HarnMaster-3-FoundryVTT/releases/latest)

This is a game system definition of the H&acirc;rnMaster 3 RPG for [Foundry Virtual Tabletop](http://foundryvtt.com/).

# Documentation

If you are looking for the official documentation, please see the [H&acirc;rnMaster 3 for Foundry VTT](https://www.heroiclands.org/hm3/) page.

# H&acirc;rnMaster Copyright Notice

This is an unofficial H&acirc;rnFanon work. It is a derivative work from material created by N. Robin Crossby and is released for free distribution and personal use without the permission or endorsement of N. Robin Crossby or his estate.

H&acirc;rn, H&acirc;rnMaster, and H&acirc;rnWorld are all &copy; 1987-2020 N. Robin Crossby and Columbia Games Inc. Their works are available for sale on the [Columbia Games Ltd website](http://columbiagames.com/harn/).

# Features

The following features are included in this system.

- Characters, Creatures, and Containers sheets
- Tracking of all abilities and functional characteristics
- Separate tracking of Description (publicly apparent information) and Biography (private information and backstory)
- Tracking of all skills, convocations, religion(s), spells, ritual invocations, psionics, etc.
- Support for "limited" permission on characters (so only basic readily-apparent information is viewable)
- Injury tracking and Fatigue tracking
- Automatic calculation of EML based on UP and PP
- Automatic dice rolls (skills, spells, ritual invocations, healing, shock, fumble, stumble, attack/defend, weapon damage, and injury)
- Compatible with "Dice So Nice" module.
- Automated combat system to make running combats much easier
- Effects allowing use of "buffs" and "debuffs" (such as Outnumbered, melee attack modifiers, UP/PP modifiers, etc) for either indefinite or a specified duration, that can be enabled/disabled as desired
- Flexible macro support for extending with your own custom capabilities

# Recommended Modules

There are a number of modules that extend the H&acirc;rnMaster system by providing new functionality or ready-made content for you to use in your campaign. See the [Modules](https://github.com/HeroicLands/HarnMaster-3-FoundryVTT/wiki/Modules) page for more information.

# System Walkthrough

See the [Walkthrough](https://github.com/HeroicLands/HarnMaster-3-FoundryVTT/wiki/FoundryVTT-HarnMaster-Walkthrough) page for a detailed review of the system (with screenshots).

# Usage

Although most parts of this system should be self-explanatory to those familiar with H&acirc;rnMaster 3, there are some peculiarities that will be described here.

## Missing Components of H&acirc;rnMaster Rules

This system requires the user to have a copy of the H&acirc;rnMaster rules in order to play effectively. Skill descriptions and rules descriptions have been intentionally left out. This system is not intended to be used as a character generator; for that you will need a copy of the H&acirc;rnMaster rules.

## Actors Supported

The following actors are supported:

- **Character:** A standard humanoid character, such as a Human, Khuzdul, or Sindarin. This can also be used for other humanoid creatures, such as Gargun. A character has the following features:
  1. Ability Scores
  2. Public Description (characteristics others can observe about you, your behavior, and your public backstory)
  3. Basic Skills (Physical, Communication, Combat, and Craft)
  4. Esoteric Skills/Talents (Convocations, Rituals, and Psionics)
  5. Combat (Weapons, Injuries, Armor Locations)
  6. Inventory (Armor/Clothing, Misc. Gear)
  7. Biography (your personal/real characteristics, story, motivations, and attributes)

- **Creature:** Any being not a "character" (e.g., animals, Ivashu, etc.). A creature has the following features:
  1. Ability Scores (except no Comeliness or Morality)
  2. Basic Skills
  3. Combat (Weapons, Injuries, Armor Locations)
  4. Misc. Gear
  5. Description

- **Container:** A token (such as a chest, a wagon, or a shop) that can contain items and can be placed separately on the canvas.

Note that when creating a character, you will be prompted whether to install standard skills and standard humanoid armor locations. When creating a creature, no armor locations will be preloaded, since each creature will have different armor locations (although a few basic combat skills are preloaded).

## Supported Capabilities

The following capabilities are supported in both characters and creatures:

- Automatic Dice Rolls (click on the dice icon next to the item). Holding SHIFT, ALT, or CTRL keys while clicking the icon will use defaults and bypass the dialog (except for damage rolls which always require the dialog). All of these are available as macros as well.
  - Skill check rolls
  - Spell success rolls (character only)
  - Ritual Invocation success rolls (character only)
  - Psionic Talent success rolls (character only)
  - Shock roll
  - Fumble roll
  - Stumble roll
  - General Damage roll (Non-weapon-specific)
  - Weapon Damage roll (weapon-specific)
  - Weapon Attack roll
  - Weapon Defense roll
  - Injury roll (calculates location and Injury Level)

- Automatic Calculations
  - Automatic Skill Base calculation based on Formula
  - Total Injury Levels
  - Total Gear Weight
  - Encumbrance (characters only)
  - Universal Penalty (UP)
  - Physical Penalty (PP)
  - All skill EMLs (based on ML minus UP or PP)
  - Endurance (based on Condition skill if present, otherwise calculated from abilities)
  - Move rate (characters only)
  - Spell EML and Ritual Invocation EML (accounting for spell level or invocation circle)
  - Weapon Attack ML (AML) and Defense ML (DML)

## Automatic Blind Rolls

A GM can have chosen rolls made blind without the roller asking. In the system settings, turn on **Automatic Blind Rolls** and list the names in **Automatic Blind Roll Names**, separated by commas (for example `Stealth, Awareness`). Skill, spell, ritual invocation and psionic talent rolls are matched by the item's name, and the other d100 and d6 rolls by their type (`shock`, `stumble`, `fumble`, `dodge`, `healing`, and `<ability>-d6` or `<ability>-d100` for ability tests). Matching ignores case and surrounding spaces.

A roll becomes blind only when it was made as a Public Roll; Self, GM and Blind rolls are never changed. Attack, damage and injury rolls are not affected.

## Special Considerations

There are a few things to keep in mind as you are filling out your characters.

### Movement and range

A character with automatic movement uses base Agility multiplied by five. Enter a movement value to use a manual base; zero is a valid manual value. Enter movement and missile weapon ranges in feet. Each point of physical penalty reduces effective movement by five feet, to a minimum of zero. Combat measurement recognizes feet, meters, centimeters, kilometers, yards, and miles. When scene units or token positions cannot be measured, choose missile range or confirm melee reach manually. Theatre of the Mind allows players to choose range. Melee reach is one grid space on a gridded scene and five feet on a gridless scene.

### Description and Biography

The Description represents readily-apparent information about your character; this information is available to anyone who observes or interacts with your character. Any information you would share with others (even if untrue) can be placed in this area, and anyone with even limited access to your character sheet can observe it.

Your Biography represents your personal characteristics and backstory; those things that are not apparent to others unless you choose to share it. This may contain personal motivations as well as personal characteristics. Your biography will only be available to those will full access to your character, not to those with only limited access.

### Deity and Piety

The assumption is that a character may have one or more religions, and a piety associated with each one. If a character is initiated into a religion, they are assumed to have a base ML in the religion (presumably opening at SBx1) representing basic understanding of the rituals and requirements of the religion.

Piety is therefore assocated with the religion/deity, and is indicated as part of the ritual skill for that deity. If you choose to not require characters to have any Ritual skill to get piety, you may simply leave the SB/ML at 0.

### Weapon Associated Skill

A skill in a type of weapon is distinct from the weapon itself. For example, you might have skill in Dagger, but you actually have a Knife weapon. For a Knife, you use the Dagger skill. In the details for each weapon, you will see an input for the Associated Skill. This should default to the same name as the weapon, but in many cases you will need to change this to refer to the actual skill used (for example, a Staff might use the "Spear" Associated Skill; or, alternatively, you may have a specific Staff skill that should be used instead).

Only combat skills may be chosen as an "Associated Skill" for a weapon.

### Armor Locations Probability Weight (Prob. Weight)

Hit locations play a big part in the H&acirc;rnMaster combat system. In order to correctly calculate hit location, each armor location is designated with a Probability Weight. You can think of this as the percentage chance of that location getting hit. In that case, the total of all armor location probability weights must add up to 100.

There are separate probability weights for High, Mid, and Low aiming points. For humanoid characters, if you chose to have the armor locations pre-loaded, these will already be setup to default values. For creatures, no armor locations are available so you will need to enter your own armor locations and the probability weights for those.

# Building

The system is built by npm scripts; nothing is assembled by hand.

```bash
npm install          # first time
npm run build:local  # compile styles, stage assets, build packs, write system.json
```

The result is a complete, loadable system in `build/stage/`. **That, not the
repository root, is what Foundry loads** — `system.json`, the compiled CSS and
the compendium packs are all build output and none of them exist in the
checkout. Install it with `npm run deploy:dev`, or copy `build/stage/` into
`$FOUNDRY_DATA_DIR/systems/hm3`.

## Compendium content

The source of truth is per-document JSON under `assets/packs/<name>/`. The
LevelDB directories Foundry reads are built from it into `build/stage/packs/`
and are **never committed** — `npm run lint:packs` fails the build if any are
tracked, and CI runs it.

To take changes you made inside Foundry back into the source:

```bash
npm run build:unpackdb   # extract build/stage/packs/ back to assets/packs/
git diff                 # review what changed
```

Round-tripping without editing produces no diff, so anything `git diff` shows
is a change you made.

## Releasing

Releases are cut by CI from changesets, not by hand. See
[CONTRIBUTING.md](CONTRIBUTING.md).

# Credits

The following images were taken from [The Noun Project](https://thenounproject.com/) and [Game-Icons](https://game-icons.net/) under the [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) license:

- Axe by Deemak Daksina
- Crossbow by Creaticca Creative Agency
- Fire by Nabilauzwa
- Fishing by Vectors Point
- Flameworking by Jasmine Rae Friedrich
- Ink by Justicon
- Law by Denis Shumaylov
- Mummy by Eucalyp
- Perfume by Binpodo
- Round Shield by Hea Poh Lin
- Ship by jenya
- Sword by Kamal
- Tree by kareemov1000
- Viking Ship by Ben Davis
- Water by Bhuvan
- Water mill by Ben Davis
- Wind by Andi Nur Abdillah
- acting by Flatart
- advice by Adrien Coquet
- astrology by abderraouf omara
- brewery by Made x Made
- cattle by Gleb Khorunzhiy
- dagger by iconcheese
- dodge by Rflor
- herb by ProSymbols
- initiative by Maxim Basinski
- jewel by pejyt
- leather by Amy Schwartz
- mathematics by annes curnio
- mental by Ragesh PP
- musician by corpus delicti
- ninja by Adrien Coquet
- padlock by thirddesign
- pot boiling by Weltenraser
- punch by Phạm Thanh Lộc
- rune by Miroslava
- singing by Andrejs Kirma
- speaking by Azam Ishaq
- staff by ATOM
- steering by Edit Pongrácz
- survival knife by Ben Davis
- tarot by monkik
- textiles by ArmOkay
- timber by jauhari
- whip by lastspark
- woodworker by Pham Duy Phuong Hung
- sack by Andrejs Kirma
- Torch by Pixelicatom
- Candle by Martin
- boxes by Sarah
- Injury by HAMEL KHALED
- break by ibrandify
- hit by Guilherme Furtado
- Man Fainted by Gan Khoon Lay
- bullseye by Creative Stall
- blowgun by Peter Selinger
- chest by Toli

A number of icons were also produced by:

- delapouite
- lorc
- skol
- willdabeast

## Heroic Lands artwork

The following icons are copies of the Heroic Lands art masters, version 0.1.6, drawn by Tom Rodriguez and released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each has a `<name>.svg.yaml` record that names the master it copies.

| Icon               | Master                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `agriculture.svg`  | [agriculture](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/agriculture.svg)   |
| `alchemy.svg`      | [alchemy](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/alchemy.svg)           |
| `animalcraft.svg`  | [animalcraft](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/animalcraft.svg)   |
| `anvil.svg`        | [anvil](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/anvil.svg)               |
| `armor.svg`        | [armor](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/armor.svg)               |
| `arrow.svg`        | [arrow](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/arrow.svg)               |
| `book.svg`         | [book](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/book.svg)                 |
| `brewing.svg`      | [brewing](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/brewing.svg)           |
| `cap.svg`          | [cap](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/cap.svg)                   |
| `ceramics.svg`     | [ceramics](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/ceramics.svg)         |
| `circle.svg`       | [circle](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/circle.svg)             |
| `club.svg`         | [club](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/club.svg)                 |
| `dance.svg`        | [dance](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/dance.svg)               |
| `divination.svg`   | [divination](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/divination.svg)     |
| `drawing.svg`      | [drawing](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/drawing.svg)           |
| `engineering.svg`  | [engineering](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/engineering.svg)   |
| `fangs.svg`        | [fangs](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/fangs.svg)               |
| `flail.svg`        | [flail](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/flail.svg)               |
| `glassworking.svg` | [glassworking](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/glassworking.svg) |
| `hammer.svg`       | [hammer](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/hammer.svg)             |
| `harp.svg`         | [harp](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/harp.svg)                 |
| `heraldry.svg`     | [heraldry](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/heraldry.svg)         |
| `hidework.svg`     | [hidework](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/hidework.svg)         |
| `hood.svg`         | [hood](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/hood.svg)                 |
| `horns.svg`        | [horns](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/horns.svg)               |
| `horseriding.svg`  | [horseriding](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/horseriding.svg)   |
| `hunting.svg`      | [hunting](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/hunting.svg)           |
| `juggler.svg`      | [juggler](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/juggler.svg)           |
| `jump.svg`         | [jump](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/jump.svg)                 |
| `lance.svg`        | [lance](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/lance.svg)               |
| `longbow.svg`      | [longbow](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/longbow.svg)           |
| `lore.svg`         | [lore](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/lore.svg)                 |
| `love.svg`         | [love](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/love.svg)                 |
| `mace.svg`         | [mace](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/mace.svg)                 |
| `masonry.svg`      | [masonry](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/masonry.svg)           |
| `muscle.svg`       | [muscle](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/muscle.svg)             |
| `net.svg`          | [net](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/net.svg)                   |
| `pegasus.svg`      | [pegasus](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/pegasus.svg)           |
| `pentacle.svg`     | [pentacle](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/pentacle.svg)         |
| `piloting.svg`     | [piloting](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/piloting.svg)         |
| `polearm.svg`      | [polearm](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/polearm.svg)           |
| `psionics.svg`     | [psionics](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/psionics.svg)         |
| `rhetoric.svg`     | [rhetoric](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/rhetoric.svg)         |
| `runecraft.svg`    | [runecraft](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/runecraft.svg)       |
| `scroll.svg`       | [scroll](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/scroll.svg)             |
| `shield.svg`       | [shield](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/shield.svg)             |
| `shoe.svg`         | [shoe](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/shoe.svg)                 |
| `ski.svg`          | [ski](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/ski.svg)                   |
| `spear.svg`        | [spear](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/spear.svg)               |
| `stones.svg`       | [stones](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/stones.svg)             |
| `swimming.svg`     | [swimming](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/swimming.svg)         |
| `throw.svg`        | [throw](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/throw.svg)               |
| `tracking.svg`     | [tracking](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/tracking.svg)         |
| `unicorn.svg`      | [unicorn](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/unicorn.svg)           |
| `warhammer.svg`    | [warhammer](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/warhammer.svg)       |
| `weather.svg`      | [weather](https://github.com/HeroicLands/art/blob/v0.1.6/assets/masters/non-ai/icons/weather.svg)           |

## Font Awesome artwork

The following unmodified icons are from [Font Awesome Free](https://fontawesome.com/) by Fonticons, Inc., under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Icon          | Source                                                                                                                                           | Artist          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| `diced20.svg` | [Font Awesome Free](https://raw.githubusercontent.com/FortAwesome/Font-Awesome/57005cea6da7d1c67f3466974aecd25485f60452/svgs/solid/dice-d20.svg) | Fonticons, Inc. |
| `diced6.svg`  | [Font Awesome Free](https://raw.githubusercontent.com/FortAwesome/Font-Awesome/57005cea6da7d1c67f3466974aecd25485f60452/svgs/solid/dice-d6.svg)  | Fonticons, Inc. |

## Game-Icons artwork

The following icons are adapted from [Game-Icons](https://game-icons.net/) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Except for Sling, the icons have a black foreground on a transparent background; their source drawings are white on black. Sling preserves the source colors and differs in its SVG wrapper and display sizing. The names link to the exact source drawings.

| Shipped icon             | Original drawing                                                                                                                              | Creator     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `abbotmeeple.svg`        | [abbot-meeple](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/abbot-meeple.svg)                 | Delapouite  |
| `abdominalarmor.svg`     | [abdominal-armor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/abdominal-armor.svg)           | Delapouite  |
| `acrobatic.svg`          | [acrobatic](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/acrobatic.svg)                      | DarkZaitzev |
| `ages.svg`               | [ages](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/ages.svg)                                 | Delapouite  |
| `anatomy.svg`            | [anatomy](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/anatomy.svg)                                 | Lorc        |
| `anchor.svg`             | [anchor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/anchor.svg)                                   | Lorc        |
| `anvilimpact.svg`        | [anvil-impact](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/anvil-impact.svg)                       | Lorc        |
| `armbandage.svg`         | [arm-bandage](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/arm-bandage.svg)                   | Delapouite  |
| `armorvest.svg`          | [armor-vest](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/armor-vest.svg)                           | Lorc        |
| `armsling.svg`           | [arm-sling](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/arm-sling.svg)                       | Delapouite  |
| `arrowed.svg`            | [arrowed](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/arrowed.svg)                                 | Lorc        |
| `atlas.svg`              | [atlas](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/atlas.svg)                               | Delapouite  |
| `aura.svg`               | [aura](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/aura.svg)                                       | Lorc        |
| `awareness.svg`          | [awareness](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/awareness.svg)                             | Lorc        |
| `backpain.svg`           | [back-pain](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/back-pain.svg)                             | Lorc        |
| `backstab.svg`           | [backstab](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/backstab.svg)                               | Lorc        |
| `backup.svg`             | [backup](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/backup.svg)                                   | Lorc        |
| `bandageroll.svg`        | [bandage-roll](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bandage-roll.svg)                       | Lorc        |
| `barbute.svg`            | [barbute](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/barbute.svg)                                 | Lorc        |
| `battleaxe.svg`          | [battle-axe](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/battle-axe.svg)                           | Lorc        |
| `beamsaura.svg`          | [beams-aura](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/beams-aura.svg)                           | Lorc        |
| `bellshield.svg`         | [bell-shield](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bell-shield.svg)                         | Lorc        |
| `biceps.svg`             | [biceps](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/biceps.svg)                             | Delapouite  |
| `blackknighthelm.svg`    | [black-knight-helm](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/black-knight-helm.svg)       | Delapouite  |
| `blacksmith.svg`         | [blacksmith](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/blacksmith.svg)                     | Delapouite  |
| `boatfishing.svg`        | [boat-fishing](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/boat-fishing.svg)                 | Delapouite  |
| `bodybalance.svg`        | [body-balance](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/body-balance.svg)                 | Delapouite  |
| `bodyheight.svg`         | [body-height](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/body-height.svg)                   | Delapouite  |
| `bodyswapping.svg`       | [body-swapping](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/body-swapping.svg)                     | Lorc        |
| `bolas.svg`              | [bolas](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bolas.svg)                                     | Lorc        |
| `boneknife.svg`          | [bone-knife](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bone-knife.svg)                           | Lorc        |
| `bookcover.svg`          | [book-cover](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/book-cover.svg)                           | Lorc        |
| `boots.svg`              | [boots](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/boots.svg)                                     | Lorc        |
| `bottlevapors.svg`       | [bottle-vapors](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bottle-vapors.svg)                     | Lorc        |
| `bowman.svg`             | [bowman](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bowman.svg)                                   | Lorc        |
| `bracer.svg`             | [bracer](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/bracer.svg)                             | Delapouite  |
| `braindump.svg`          | [brain-dump](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/brain-dump.svg)                     | Delapouite  |
| `brandybottle.svg`       | [brandy-bottle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/brandy-bottle.svg)                     | Lorc        |
| `breastplate.svg`        | [breastplate](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/breastplate.svg)                         | Lorc        |
| `brickpile.svg`          | [brick-pile](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/brick-pile.svg)                     | Delapouite  |
| `brickwall.svg`          | [brick-wall](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/brick-wall.svg)                     | Delapouite  |
| `brightexplosion.svg`    | [bright-explosion](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bright-explosion.svg)               | Lorc        |
| `broaddagger.svg`        | [broad-dagger](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/broad-dagger.svg)                       | Lorc        |
| `bubblingflask.svg`      | [bubbling-flask](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/bubbling-flask.svg)                   | Lorc        |
| `buffalohead.svg`        | [buffalo-head](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/buffalo-head.svg)                 | Delapouite  |
| `burningdot.svg`         | [burning-dot](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/burning-dot.svg)                         | Lorc        |
| `burningmeteor.svg`      | [burning-meteor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/burning-meteor.svg)                   | Lorc        |
| `caduceus.svg`           | [caduceus](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/caduceus.svg)                         | Delapouite  |
| `campcookingpot.svg`     | [camp-cooking-pot](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/camp-cooking-pot.svg)         | Delapouite  |
| `campfire.svg`           | [campfire](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/campfire.svg)                               | Lorc        |
| `candleflame.svg`        | [candle-flame](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/candle-flame.svg)                       | Lorc        |
| `candleholder.svg`       | [candle-holder](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/candle-holder.svg)                     | Lorc        |
| `cartwheel.svg`          | [cartwheel](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cartwheel.svg)                             | Lorc        |
| `cash.svg`               | [cash](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cash.svg)                                       | Lorc        |
| `cauldron.svg`           | [cauldron](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cauldron.svg)                               | Lorc        |
| `cavalry.svg`            | [cavalry](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/cavalry.svg)                           | Delapouite  |
| `caveman.svg`            | [caveman](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/caveman.svg)                           | Delapouite  |
| `celebrationfire.svg`    | [celebration-fire](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/celebration-fire.svg)               | Lorc        |
| `centaur.svg`            | [centaur](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/centaur.svg)                           | Delapouite  |
| `ceremonialmask.svg`     | [ceremonial-mask](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/ceremonial-mask.svg)           | Delapouite  |
| `chainmail.svg`          | [chain-mail](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/willdabeast/chain-mail.svg)                    | Willdabeast |
| `chalkoutlinemurder.svg` | [chalk-outline-murder](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/chalk-outline-murder.svg) | Delapouite  |
| `character.svg`          | [character](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/character.svg)                       | Delapouite  |
| `chemicaldrop.svg`       | [chemical-drop](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/chemical-drop.svg)                     | Lorc        |
| `chestarmor.svg`         | [chest-armor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/chest-armor.svg)                   | Delapouite  |
| `closedbarbute.svg`      | [closed-barbute](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/closed-barbute.svg)             | Delapouite  |
| `cobweb.svg`             | [cobweb](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cobweb.svg)                                   | Lorc        |
| `coilingcurl.svg`        | [coiling-curl](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/coiling-curl.svg)                       | Lorc        |
| `coins.svg`              | [coins](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/coins.svg)                               | Delapouite  |
| `coma.svg`               | [coma](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/coma.svg)                                       | Lorc        |
| `concentrationorb.svg`   | [concentration-orb](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/concentration-orb.svg)             | Lorc        |
| `confrontation.svg`      | [confrontation](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/confrontation.svg)               | Delapouite  |
| `conqueror.svg`          | [conqueror](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/conqueror.svg)                       | Delapouite  |
| `contortionist.svg`      | [contortionist](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/contortionist.svg)               | Delapouite  |
| `convict.svg`            | [convict](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/convict.svg)                           | Delapouite  |
| `convince.svg`           | [convince](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/convince.svg)                         | Delapouite  |
| `cook.svg`               | [cook](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/cook.svg)                                 | Delapouite  |
| `cookingpot.svg`         | [cooking-pot](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/cooking-pot.svg)                   | Delapouite  |
| `cornerexplosion.svg`    | [corner-explosion](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/corner-explosion.svg)               | Lorc        |
| `crestedhelmet.svg`      | [crested-helmet](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/crested-helmet.svg)                   | Lorc        |
| `crossedaxes.svg`        | [crossed-axes](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/crossed-axes.svg)                       | Lorc        |
| `crossedswords.svg`      | [crossed-swords](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/crossed-swords.svg)                   | Lorc        |
| `crossmark.svg`          | [cross-mark](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cross-mark.svg)                           | Lorc        |
| `crystalwand.svg`        | [crystal-wand](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/crystal-wand.svg)                       | Lorc        |
| `cultist.svg`            | [cultist](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/cultist.svg)                                 | Lorc        |
| `curlingvines.svg`       | [curling-vines](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/curling-vines.svg)                     | Lorc        |
| `curlymask.svg`          | [curly-mask](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/curly-mask.svg)                           | Lorc        |
| `daemonskull.svg`        | [daemon-skull](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/daemon-skull.svg)                       | Lorc        |
| `deadlystrike.svg`       | [deadly-strike](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/deadly-strike.svg)                     | Lorc        |
| `deertrack.svg`          | [deer-track](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/deer-track.svg)                     | Delapouite  |
| `despair.svg`            | [despair](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/despair.svg)                                 | Lorc        |
| `digdug.svg`             | [dig-dug](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/dig-dug.svg)                                 | Lorc        |
| `distraction.svg`        | [distraction](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/distraction.svg)                  | DarkZaitzev |
| `dodging.svg`            | [dodging](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/dodging.svg)                                 | Lorc        |
| `dorsalscales.svg`       | [dorsal-scales](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/dorsal-scales.svg)                     | Lorc        |
| `doublefacemask.svg`     | [double-face-mask](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/double-face-mask.svg)               | Lorc        |
| `doubleringedorb.svg`    | [double-ringed-orb](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/double-ringed-orb.svg)             | Lorc        |
| `dramamasks.svg`         | [drama-masks](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/drama-masks.svg)                         | Lorc        |
| `duality.svg`            | [duality](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/duality.svg)                                 | Lorc        |
| `egyptianwalk.svg`       | [egyptian-walk](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/egyptian-walk.svg)               | Delapouite  |
| `elbowpad.svg`           | [elbow-pad](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/elbow-pad.svg)                       | Delapouite  |
| `embrassedenergy.svg`    | [embrassed-energy](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/embrassed-energy.svg)               | Lorc        |
| `emerald.svg`            | [emerald](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/emerald.svg)                                 | Lorc        |
| `energyarrow.svg`        | [energy-arrow](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/energy-arrow.svg)                       | Lorc        |
| `enrage.svg`             | [enrage](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/enrage.svg)                             | Delapouite  |
| `entangledtyphoon.svg`   | [entangled-typhoon](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/entangled-typhoon.svg)             | Lorc        |
| `explosionrays.svg`      | [explosion-rays](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/explosion-rays.svg)                   | Lorc        |
| `facetoface.svg`         | [face-to-face](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/face-to-face.svg)                 | Delapouite  |
| `falling.svg`            | [falling](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/sbed/falling.svg)                                 | sbed        |
| `farmer.svg`             | [farmer](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/farmer.svg)                             | Delapouite  |
| `fat.svg`                | [fat](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/skoll/fat.svg)                                        | Skoll       |
| `feather.svg`            | [feather](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/feather.svg)                                 | Lorc        |
| `fireball.svg`           | [fireball](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/fireball.svg)                               | Lorc        |
| `firedash.svg`           | [fire-dash](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/fire-dash.svg)                             | Lorc        |
| `firesilhouette.svg`     | [fire-silhouette](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/fire-silhouette.svg)                 | Lorc        |
| `fishscales.svg`         | [fish-scales](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/fish-scales.svg)                   | Delapouite  |
| `flangedmace.svg`        | [flanged-mace](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/flanged-mace.svg)                 | Delapouite  |
| `flatpawprint.svg`       | [flat-paw-print](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/flat-paw-print.svg)                   | Lorc        |
| `flax.svg`               | [flax](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/flax.svg)                                 | Delapouite  |
| `flute.svg`              | [flute](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/flute.svg)                               | Delapouite  |
| `footprint.svg`          | [footprint](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/footprint.svg)                             | Lorc        |
| `frozenbody.svg`         | [frozen-body](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/frozen-body.svg)                   | Delapouite  |
| `fullwoodbucket.svg`     | [full-wood-bucket](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/full-wood-bucket.svg)         | Delapouite  |
| `galleon.svg`            | [galleon](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/galleon.svg)                                 | Lorc        |
| `gauntlet.svg`           | [gauntlet](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/gauntlet.svg)                         | Delapouite  |
| `gemchain.svg`           | [gem-chain](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/gem-chain.svg)                             | Lorc        |
| `gempendant.svg`         | [gem-pendant](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/gem-pendant.svg)                         | Lorc        |
| `gems.svg`               | [gems](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/gems.svg)                                       | Lorc        |
| `ghostally.svg`          | [ghost-ally](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/ghost-ally.svg)                           | Lorc        |
| `giant.svg`              | [giant](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/giant.svg)                               | Delapouite  |
| `glaive.svg`             | [glaive](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/glaive.svg)                             | Delapouite  |
| `gloves.svg`             | [gloves](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/gloves.svg)                             | Delapouite  |
| `greaves.svg`            | [greaves](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/greaves.svg)                           | Delapouite  |
| `guards.svg`             | [guards](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/guards.svg)                             | Delapouite  |
| `halfbodycrawling.svg`   | [half-body-crawling](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/half-body-crawling.svg)     | Delapouite  |
| `headshot.svg`           | [headshot](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/headshot.svg)                               | Lorc        |
| `heartinside.svg`        | [heart-inside](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/heart-inside.svg)                       | Lorc        |
| `heartorgan.svg`         | [heart-organ](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/heart-organ.svg)                         | Lorc        |
| `heavyhelm.svg`          | [heavy-helm](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/heavy-helm.svg)                           | Lorc        |
| `highkick.svg`           | [high-kick](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/high-kick.svg)                       | Delapouite  |
| `highpunch.svg`          | [high-punch](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/high-punch.svg)                     | Delapouite  |
| `hoodedassassin.svg`     | [hooded-assassin](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/hooded-assassin.svg)          | DarkZaitzev |
| `hoodedfigure.svg`       | [hooded-figure](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/hooded-figure.svg)              | DarkZaitzev |
| `humanpyramid.svg`       | [human-pyramid](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/human-pyramid.svg)               | Delapouite  |
| `iciclesaura.svg`        | [icicles-aura](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/icicles-aura.svg)                       | Lorc        |
| `imprisoned.svg`         | [imprisoned](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/imprisoned.svg)                           | Lorc        |
| `innerself.svg`          | [inner-self](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/inner-self.svg)                           | Lorc        |
| `internalinjury.svg`     | [internal-injury](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/internal-injury.svg)                 | Lorc        |
| `invisible.svg`          | [invisible](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/invisible.svg)                       | Delapouite  |
| `jeweledchalice.svg`     | [jeweled-chalice](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/jeweled-chalice.svg)                 | Lorc        |
| `jumpacross.svg`         | [jump-across](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/jump-across.svg)                   | Delapouite  |
| `jumpingrope.svg`        | [jumping-rope](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/jumping-rope.svg)                 | Delapouite  |
| `key.svg`                | [key](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/key.svg)                                         | Lorc        |
| `king.svg`               | [king](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/king.svg)                                       | Lorc        |
| `knapsack.svg`           | [knapsack](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/knapsack.svg)                               | Lorc        |
| `kneebandage.svg`        | [knee-bandage](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/knee-bandage.svg)                 | Delapouite  |
| `kneeling.svg`           | [kneeling](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/kneeling.svg)                         | Delapouite  |
| `kneepad.svg`            | [knee-pad](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/knee-pad.svg)                         | Delapouite  |
| `lamellar.svg`           | [lamellar](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/lamellar.svg)                               | Lorc        |
| `lantern.svg`            | [lantern](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/lantern.svg)                                 | Lorc        |
| `lanternflame.svg`       | [lantern-flame](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/lantern-flame.svg)                     | Lorc        |
| `leatherarmor.svg`       | [leather-armor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/leather-armor.svg)               | Delapouite  |
| `leatherboot.svg`        | [leather-boot](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/leather-boot.svg)                       | Lorc        |
| `leathervest.svg`        | [leather-vest](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/leather-vest.svg)                       | Lorc        |
| `legarmor.svg`           | [leg-armor](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/leg-armor.svg)                       | Delapouite  |
| `lighthelm.svg`          | [light-helm](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/light-helm.svg)                     | Delapouite  |
| `lockedchest.svg`        | [locked-chest](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/locked-chest.svg)                       | Lorc        |
| `lockpicks.svg`          | [lockpicks](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/lockpicks.svg)                       | Delapouite  |
| `lovers.svg`             | [lovers](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/lovers.svg)                             | Delapouite  |
| `lyre.svg`               | [lyre](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/lyre.svg)                                       | Lorc        |
| `magicportal.svg`        | [magic-portal](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/magic-portal.svg)                       | Lorc        |
| `magicshield.svg`        | [magic-shield](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/magic-shield.svg)                       | Lorc        |
| `magnifyingglass.svg`    | [magnifying-glass](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/magnifying-glass.svg)               | Lorc        |
| `mailedfist.svg`         | [mailed-fist](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/mailed-fist.svg)                         | Lorc        |
| `mailshirt.svg`          | [mail-shirt](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/mail-shirt.svg)                           | Lorc        |
| `manacles.svg`           | [manacles](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/manacles.svg)                               | Lorc        |
| `masterofarms.svg`       | [master-of-arms](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/master-of-arms.svg)                   | Lorc        |
| `medallist.svg`          | [medallist](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/medallist.svg)                       | Delapouite  |
| `meditation.svg`         | [meditation](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/meditation.svg)                           | Lorc        |
| `meeple.svg`             | [meeple](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/meeple.svg)                             | Delapouite  |
| `metalbar.svg`           | [metal-bar](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/metal-bar.svg)                             | Lorc        |
| `metalskirt.svg`         | [metal-skirt](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/metal-skirt.svg)                   | Delapouite  |
| `mightyforce.svg`        | [mighty-force](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/mighty-force.svg)                 | Delapouite  |
| `miner.svg`              | [miner](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/miner.svg)                               | Delapouite  |
| `mining.svg`             | [mining](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/mining.svg)                                   | Lorc        |
| `minions.svg`            | [minions](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/minions.svg)                                 | Lorc        |
| `mountedknight.svg`      | [mounted-knight](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/skoll/mounted-knight.svg)                  | Skoll       |
| `musclefat.svg`          | [muscle-fat](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/muscle-fat.svg)                           | Lorc        |
| `muscleup.svg`           | [muscle-up](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/muscle-up.svg)                             | Lorc        |
| `musculartorso.svg`      | [muscular-torso](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/muscular-torso.svg)             | Delapouite  |
| `musicalnotes.svg`       | [musical-notes](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/musical-notes.svg)               | Delapouite  |
| `ninjaheroicstance.svg`  | [ninja-heroic-stance](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/ninja-heroic-stance.svg)  | DarkZaitzev |
| `nunchaku.svg`           | [nunchaku](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/nunchaku.svg)                         | Delapouite  |
| `oldlantern.svg`         | [old-lantern](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/old-lantern.svg)                   | Delapouite  |
| `oppression.svg`         | [oppression](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/oppression.svg)                           | Lorc        |
| `padlockopen.svg`        | [padlock-open](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/padlock-open.svg)                 | Delapouite  |
| `panflute.svg`           | [pan-flute](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/pan-flute.svg)                       | Delapouite  |
| `pauldrons.svg`          | [pauldrons](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/skoll/pauldrons.svg)                            | Skoll       |
| `perfumebottle.svg`      | [perfume-bottle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/perfume-bottle.svg)                   | Lorc        |
| `person.svg`             | [person](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/person.svg)                             | Delapouite  |
| `piercedbody.svg`        | [pierced-body](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/pierced-body.svg)                       | Lorc        |
| `pikeman.svg`            | [pikeman](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/pikeman.svg)                           | Delapouite  |
| `poisonbottle.svg`       | [poison-bottle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/poison-bottle.svg)                     | Lorc        |
| `potionball.svg`         | [potion-ball](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/potion-ball.svg)                         | Lorc        |
| `prayer.svg`             | [prayer](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/prayer.svg)                                   | Lorc        |
| `prisoner.svg`           | [prisoner](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/prisoner.svg)                         | Delapouite  |
| `psychicwaves.svg`       | [psychic-waves](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/psychic-waves.svg)                     | Lorc        |
| `publicspeaker.svg`      | [public-speaker](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/public-speaker.svg)             | Delapouite  |
| `pull.svg`               | [pull](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/pull.svg)                                 | Delapouite  |
| `punchblast.svg`         | [punch-blast](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/punch-blast.svg)                         | Lorc        |
| `push.svg`               | [push](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/push.svg)                                 | Delapouite  |
| `quillink.svg`           | [quill-ink](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/quill-ink.svg)                             | Lorc        |
| `quiver.svg`             | [quiver](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/quiver.svg)                             | Delapouite  |
| `robber.svg`             | [robber](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/robber.svg)                             | Delapouite  |
| `robe.svg`               | [robe](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/robe.svg)                                       | Lorc        |
| `rogue.svg`              | [rogue](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/rogue.svg)                                     | Lorc        |
| `roundbottomflask.svg`   | [round-bottom-flask](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/round-bottom-flask.svg)           | Lorc        |
| `run.svg`                | [run](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/run.svg)                                         | Lorc        |
| `runningninja.svg`       | [running-ninja](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/darkzaitzev/running-ninja.svg)              | DarkZaitzev |
| `sai.svg`                | [sai](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/sai.svg)                                   | Delapouite  |
| `scalemail.svg`          | [scale-mail](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/scale-mail.svg)                           | Lorc        |
| `scales.svg`             | [scales](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/scales.svg)                                   | Lorc        |
| `screaming.svg`          | [screaming](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/screaming.svg)                             | Lorc        |
| `scrollunfurled.svg`     | [scroll-unfurled](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/scroll-unfurled.svg)                 | Lorc        |
| `scythe.svg`             | [scythe](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/scythe.svg)                                   | Lorc        |
| `sensuousness.svg`       | [sensuousness](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sensuousness.svg)                       | Lorc        |
| `sewingneedle.svg`       | [sewing-needle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sewing-needle.svg)                     | Lorc        |
| `shatteredglass.svg`     | [shattered-glass](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/shattered-glass.svg)                 | Lorc        |
| `shieldbash.svg`         | [shield-bash](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/shield-bash.svg)                   | Delapouite  |
| `shieldreflect.svg`      | [shield-reflect](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/shield-reflect.svg)                   | Lorc        |
| `shoulderscales.svg`     | [shoulder-scales](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/shoulder-scales.svg)                 | Lorc        |
| `shouting.svg`           | [shouting](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/shouting.svg)                               | Lorc        |
| `shrug.svg`              | [shrug](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/shrug.svg)                               | Delapouite  |
| `sickle.svg`             | [sickle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/sickle.svg)                             | Delapouite  |
| `sing.svg`               | [sing](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sing.svg)                                       | Lorc        |
| `skeleton.svg`           | [skeleton](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/skoll/skeleton.svg)                              | Skoll       |
| `skier.svg`              | [skier](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/skier.svg)                               | Delapouite  |
| `skills.svg`             | [skills](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/skills.svg)                             | Delapouite  |
| `slaverywhip.svg`        | [slavery-whip](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/slavery-whip.svg)                       | Lorc        |
| `sleepingbag.svg`        | [sleeping-bag](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/sleeping-bag.svg)                 | Delapouite  |
| `sleepy.svg`             | [sleepy](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sleepy.svg)                                   | Lorc        |
| `sling.svg`              | [sling](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/sling.svg)                               | Delapouite  |
| `sly.svg`                | [sly](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sly.svg)                                         | Lorc        |
| `smallfire.svg`          | [small-fire](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/small-fire.svg)                           | Lorc        |
| `smart.svg`              | [smart](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/smart.svg)                               | Delapouite  |
| `smitten.svg`            | [smitten](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/smitten.svg)                                 | Lorc        |
| `spellbook.svg`          | [spell-book](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/spell-book.svg)                     | Delapouite  |
| `spiderweb.svg`          | [spider-web](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/spider-web.svg)                           | Lorc        |
| `spikedmace.svg`         | [spiked-mace](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/spiked-mace.svg)                         | Lorc        |
| `spikedwall.svg`         | [spiked-wall](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/spiked-wall.svg)                   | Delapouite  |
| `spiralbottle.svg`       | [spiral-bottle](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/spiral-bottle.svg)                     | Lorc        |
| `sprint.svg`             | [sprint](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sprint.svg)                                   | Lorc        |
| `standingpotion.svg`     | [standing-potion](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/standing-potion.svg)                 | Lorc        |
| `steeltoeboots.svg`      | [steeltoe-boots](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/steeltoe-boots.svg)                   | Lorc        |
| `stiletto.svg`           | [stiletto](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/stiletto.svg)                               | Lorc        |
| `stoneaxe.svg`           | [stone-axe](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/stone-axe.svg)                             | Lorc        |
| `stonebust.svg`          | [stone-bust](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/stone-bust.svg)                     | Delapouite  |
| `stonespear.svg`         | [stone-spear](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/stone-spear.svg)                         | Lorc        |
| `strikingarrows.svg`     | [striking-arrows](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/striking-arrows.svg)                 | Lorc        |
| `strikingballs.svg`      | [striking-balls](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/striking-balls.svg)                   | Lorc        |
| `strikingsplinter.svg`   | [striking-splinter](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/striking-splinter.svg)             | Lorc        |
| `strong.svg`             | [strong](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/strong.svg)                                   | Lorc        |
| `strongman.svg`          | [strong-man](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/strong-man.svg)                     | Delapouite  |
| `sunpriest.svg`          | [sun-priest](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/sun-priest.svg)                     | Delapouite  |
| `surprised.svg`          | [surprised](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/surprised.svg)                             | Lorc        |
| `surroundedshield.svg`   | [surrounded-shield](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/surrounded-shield.svg)             | Lorc        |
| `suspicious.svg`         | [suspicious](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/suspicious.svg)                           | Lorc        |
| `swordman.svg`           | [swordman](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/cathelineau/swordman.svg)                        | Cathelineau |
| `swordsmithing.svg`      | [sword-smithing](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/sword-smithing.svg)                   | Lorc        |
| `swordwoman.svg`         | [swordwoman](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/cathelineau/swordwoman.svg)                    | Cathelineau |
| `teacher.svg`            | [teacher](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/teacher.svg)                           | Delapouite  |
| `teamdowngrade.svg`      | [team-downgrade](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/team-downgrade.svg)             | Delapouite  |
| `teamupgrade.svg`        | [team-upgrade](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/team-upgrade.svg)                 | Delapouite  |
| `telepathy.svg`          | [telepathy](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/telepathy.svg)                             | Lorc        |
| `teleport.svg`           | [teleport](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/teleport.svg)                               | Lorc        |
| `terror.svg`             | [terror](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/terror.svg)                                   | Lorc        |
| `thirdeye.svg`           | [third-eye](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/third-eye.svg)                             | Lorc        |
| `threefriends.svg`       | [three-friends](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/three-friends.svg)               | Delapouite  |
| `throneking.svg`         | [throne-king](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/throne-king.svg)                   | Delapouite  |
| `tiedscroll.svg`         | [tied-scroll](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/tied-scroll.svg)                         | Lorc        |
| `tightrope.svg`          | [tightrope](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/tightrope.svg)                       | Delapouite  |
| `tornado.svg`            | [tornado](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/tornado.svg)                                 | Lorc        |
| `treasuremap.svg`        | [treasure-map](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/treasure-map.svg)                       | Lorc        |
| `treebranch.svg`         | [tree-branch](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/tree-branch.svg)                         | Lorc        |
| `tribunaljury.svg`       | [tribunal-jury](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/tribunal-jury.svg)               | Delapouite  |
| `trident.svg`            | [trident](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/trident.svg)                                 | Lorc        |
| `trousers.svg`           | [trousers](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/trousers.svg)                               | Lorc        |
| `twoshadows.svg`         | [two-shadows](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/two-shadows.svg)                         | Lorc        |
| `uncertainty.svg`        | [uncertainty](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/uncertainty.svg)                         | Lorc        |
| `uprising.svg`           | [uprising](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/uprising.svg)                         | Delapouite  |
| `vampirecape.svg`        | [vampire-cape](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/vampire-cape.svg)                 | Delapouite  |
| `venusofwillendorf.svg`  | [venus-of-willendorf](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/venus-of-willendorf.svg)   | Delapouite  |
| `visoredhelm.svg`        | [visored-helm](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/visored-helm.svg)                       | Lorc        |
| `vortex.svg`             | [vortex](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/vortex.svg)                                   | Lorc        |
| `walk.svg`               | [walk](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/walk.svg)                                 | Delapouite  |
| `wavecrest.svg`          | [wave-crest](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/wave-crest.svg)                           | Lorc        |
| `waves.svg`              | [waves](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/waves.svg)                                     | Lorc        |
| `weightliftingup.svg`    | [weight-lifting-up](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/weight-lifting-up.svg)       | Delapouite  |
| `whirlwind.svg`          | [whirlwind](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/whirlwind.svg)                             | Lorc        |
| `wisdom.svg`             | [wisdom](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/delapouite/wisdom.svg)                             | Delapouite  |
| `wizardstaff.svg`        | [wizard-staff](https://github.com/game-icons/icons/blob/82d948812bfe3f269ef8f731dcdb07b08160edc4/lorc/wizard-staff.svg)                       | Lorc        |

Lakise and Runic Fonts are copyright N. Robin Crossby, redistributed under the terms of the [CC BY-NC-SA 3.0 AU](https://creativecommons.org/licenses/by-nc-sa/3.0/au/legalcode) license.

Lankorian Blackhand font is copyright 2020 by Mitch Gore, redistributed under the terms of [CC BY-NC-SA 3.0 AU](https://creativecommons.org/licenses/by-nc-sa/3.0/au/legalcode) license
