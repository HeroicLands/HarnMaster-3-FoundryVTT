# hm3

## 1.7.2

Update package-build to 25.13.34.

Update package-build to 25.13.35.

Update the file headers to 2027.

**Icons** — Skills, equipment, and other items display updated Heroic Lands icons.

## 1.7.1

**Characters and sheets**

- An actor or item that names a missing skill, item, ability, container, journal page, compendium pack or active effect still loads, prepares its data and opens its sheet. The missing part is left out, and one warning names the missing reference. A portrait or item image whose file is missing shows a placeholder.
- A spell or invocation whose convocation or ritual skill is missing or unassigned shows a dash in place of its mastery level. Casting it from the sheet or a macro is refused with a warning.
- An item sheet keeps a stored skill, convocation, deity or container that is missing as a "(missing)" choice, so saving another field no longer overwrites it.

**Rules and combat**

- A roll, hotbar macro or combat action whose item, token, actor or combatant is gone does nothing and warns once, naming the missing reference. It never acts for a different actor, item or token instead.
- Adding a combatant whose token or actor is missing leaves its initiative unset for the referee to fill in.
- The skill development flag macro and the missile quantity macro work again.

## 1.7.0

**Characters and sheets**

- The system requires Foundry 14.359 or newer.
- A new armor item named "crested helm" gets the crested helmet icon instead of a broken image.
- Endurance taken from the Condition skill is rounded to the nearest whole number on the character sheet, matching the value encumbrance uses.
- The Actors directory's right-click menu can show an actor's façade artwork, with Show Players.
- Typing in a sheet's filter no longer swallows the next click, and the filter stays applied.
- An item whose description points to a journal page shows that page's text on its sheet.
- Character and item descriptions use the current rich text editor, with drafts protected when sheets refresh or close.
- Spells, invocations, and psionic abilities open for editing from their character sheet entries.
- Character movement can use automatic Agility-based movement or an explicitly entered value, including zero.
- Item shortcuts reuse matching executable hotbar macros.

**Compendiums**

- Invocations retain their deity on sheets and chat cards and use the matching ritual skill for their roll targets.
- Psionic talents in the standard items compendium show their fatigue cost in brackets, such as Hex [F2], and gain no specialty bonus on development rolls.

**Rules and combat**

- Active Effect bonuses to Weapon Attack ML, Melee Attacks or Missile Attacks apply to attack rolls and Eff AML on the attack card.
- An Active Effect bonus to Melee Defenses applies to a block's defense roll.
- An attack aimed High or Low now takes a -10 modifier to the attacker's effective AML, shown on the attack card; Mid carries none.
- A GM can list skills whose public rolls are made blind automatically.
- d6 ability rolls post their chat cards, complete without an error and run the actor's custom roll macro.
- An attribute roll made on d6 now shows a positive modifier with a plus sign, as the d100 roll does.
- A d6 ability test uses its target as it is: an ability of 2 no longer succeeds on a roll of 5, and the card no longer reports the target as capped.
- Choosing a defense for a token you do not control, or one that is not on the scene, shows a warning instead of doing nothing.
- Attacking with a weapon that is not equipped, or dismissing the weapon choice, shows a message.
- Combat attack and defense rolls finish and post their results even when Dice So Nice fails to show its 3D dice.
- Choosing Dodge opens a dialog with an additional modifier, as Block does.
- Dodging a high-velocity missile rolls against half the dodge skill.
- Dodge takes the outnumbered penalty of 10 per whole attacker beyond the first, the same as Block and Counterstrike, instead of a part-way figure for a fractional count.
- Movement and missile ranges use feet. Combat accounts for scene units and asks for guidance when distance cannot be measured.
- With two weapons of the same name, a damage roll uses the aspects of the weapon rolled for.

## 1.6.5

### Patch Changes

- fe4ea86: **Compendiums** — A module that pins this release resolves the system's items by shortcode; nothing changes for a player or referee.

## 1.6.4

### Patch Changes

Requires Foundry VTT 14. The system does not load on v12 or v13.

**Compendiums**

- The `character`, `possessions` and `esoteric` packs are one pack named
  `items`. A world, macro or journal that links to a compendium item must
  change `Compendium.hm3.<character|possessions|esoteric>.Item.<id>` to
  `Compendium.hm3.items.Item.<id>`; the ids themselves are unchanged.
- 832 new items: armour and clothing, containers, craft tools and trade kits,
  and the trade goods of the Cities price list — food, tack, lighting, scribe
  supplies, instruments, spirits, raw materials and the rest.
- The 24 standard armour locations, Skull through the feet, are compendium
  items that drag onto a character or restore one whose locations were deleted.
- Halea has a full set of 32 rituals, and Ritual skills for Christian, Eder,
  K'orr, Nalma, Sha, Urklam and Yavanna join the ten already there. The
  Halea-specific rituals and the seven skills ship with empty descriptions.
- Everything sits under three top-level folders — Esoteric, Possessions and
  Skills — and Foundry's compendium browser shows both packs inside the
  HârnMaster 3 System folder.
- Weapon and armour shortcodes follow the abbreviated scheme Song of Heroic
  Lands uses (`BstdSwd`, `RShHbk`), and every compendium document carries a
  shortcode unique within its type.

**Characters and sheets**

- Rich text is edited in ProseMirror; the Highlight block is under the editor's
  Custom insert menu, and the Hârnic fonts are still in its font list.
- Every sheet and dialog sits in Foundry's current window chrome and looks and
  behaves as before.

**Fixes**

- A weapon finds its associated skill, ability rolls work, and dropdowns on
  every sheet and dialog show the value they hold and save it rather than a
  number.
- Chat-card buttons respond, roll messages arrive with their roll attached, and
  active effects can be created and offer HârnMaster's list of effect keys.
- The Theatre of the Mind checkbox is back in scene configuration, and a message
  posted on another player's behalf keeps its attribution.
- A container moves between actors and deleting one takes its contents with it,
  the missile damage dialog preselects the right range, the missile macro's
  Attack and Damage buttons work, and the armour sheet's Add Location button
  adds the location you picked.
- The links in the installed README resolve, and its documentation link lands on
  the system's page.

**Website**

- The system's page is at www.heroiclands.org/hm3/ — what it is, the manifest
  URL to paste into Foundry, and what you need alongside it.

## 1.6.3

Releases up to and including this one were cut by hand, and their notes live on
the [GitHub releases
page](https://github.com/HeroicLands/HarnMaster-3-FoundryVTT/releases). This
file records every release from the next one onwards, written from the
changesets each pull request declares.
