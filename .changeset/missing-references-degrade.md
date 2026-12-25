---
"hm3": patch
---

**Characters and sheets**

- An actor or item that names a missing skill, item, ability, container, journal page, compendium pack or active effect still loads, prepares its data and opens its sheet. The missing part is left out, and one warning names the missing reference. A portrait or item image whose file is missing shows a placeholder.
- A spell or invocation whose convocation or ritual skill is missing or unassigned shows a dash in place of its mastery level. Casting it from the sheet or a macro is refused with a warning.
- An item sheet keeps a stored skill, convocation, deity or container that is missing as a "(missing)" choice, so saving another field no longer overwrites it.

**Rules and combat**

- A roll, hotbar macro or combat action whose item, token, actor or combatant is gone does nothing and warns once, naming the missing reference. It never acts for a different actor, item or token instead.
- Adding a combatant whose token or actor is missing leaves its initiative unset for the referee to fill in.
- The skill development flag macro and the missile quantity macro work again.
