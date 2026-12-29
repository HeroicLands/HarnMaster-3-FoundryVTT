// This file is part of HeroicLands.
// Copyright (c) 2024-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { DiceHM3 } from "./dice-hm3.js";
import * as combat from "./combat.js";
import { outnumberedModifier } from "./combat-logic.js";
import * as utility from "./utility.js";
import { HM3 } from "./config.js";
import { warnMissingReference } from "./missing-refs.js";

/**
 * Create a script macro from an Item drop.
 * Get an existing item macro if one exists, otherwise create a new one.
 * @param {Object} data     The dropped data
 * @param {number} slot     The hotbar slot to use
 * @returns {Promise}
 */
export function createHM3Macro(data, slot) {
    if (data.type !== "Item") return true; // Continue normal processing for non-Item documents
    handleItemMacro(data, slot);
    return false;
}

async function handleItemMacro(data, slot) {
    const item = await fromUuid(data.uuid);
    if (!item) {
        warnMissingReference("item", data.uuid ?? "", { notify: true, once: false });
        return null;
    }
    if (!item.system) {
        ui.notifications.warn("No macro exists for that type of object.");
        return null;
    }

    let title = item.name;
    if (item.actor) {
        title = `${item.actor.name}'s ${item.name}`;
    }

    let cmdSuffix;
    switch (item.type) {
        case "skill":
            cmdSuffix = `skillRoll("${item.uuid}");`;
            break;

        case "psionic":
            cmdSuffix = `usePsionicRoll("${item.uuid}");`;
            break;

        case "spell":
            cmdSuffix = `castSpellRoll("${item.uuid}");`;
            break;

        case "invocation":
            cmdSuffix = `invokeRitualRoll("${item.uuid}");`;
            break;

        case "weapongear":
            return await askWeaponMacro(item.uuid, slot, item.img);

        case "missilegear":
            return await askMissileMacro(item.uuid, slot, item.img);

        case "injury":
            cmdSuffix = `healingRoll("${item.name}");`;
            break;

        default:
            return null; // Unhandled item, so ignore
    }

    return await applyMacro(title, `await game.hm3.macros.${cmdSuffix}`, slot, item.img, {
        "hm3.itemMacro": false,
    });
}

async function applyMacro(name, command, slot, img, flags) {
    let macro = Array.from(game.macros.values()).find(
        (m) => m.type === "script" && m.canExecute && m.name === name && m.command === command,
    );
    if (!macro) {
        macro = await Macro.create({
            name: name,
            type: "script",
            img: img,
            command: command,
            flags: flags,
        });
    }
    game.user.assignHotbarMacro(macro, slot);
    return null;
}

function askWeaponMacro(weaponUuid, slot, img) {
    const item = fromUuidSync(weaponUuid);
    if (!item) {
        warnMissingReference("weapon", weaponUuid, { notify: true, once: false });
        return null;
    }

    const dlghtml = "<p>Select the type of weapon macro to create:</p>";

    let actorName = "";
    if (item.actor) {
        actorName = `${item.actor.name}'s `;
    }

    // Create the dialog window
    return foundry.applications.api.DialogV2.wait({
        window: { title: "Select Weapon Macro" },
        content: dlghtml.trim(),
        buttons: [
            {
                action: "enhAttackButton",
                label: "Automated Combat",
                default: true,
                callback: async () =>
                    applyMacro(
                        `${item.name} Automated Combat`,
                        `await game.hm3.macros.weaponAttack("${weaponUuid}");`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
            {
                action: "attackButton",
                label: "Attack",
                callback: async () =>
                    applyMacro(
                        `${actorName}${item.name} Attack Roll`,
                        `await game.hm3.macros.weaponAttackRoll("${weaponUuid}");`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
            {
                action: "defendButton",
                label: "Defend",
                callback: async () =>
                    applyMacro(
                        `${actorName}${item.name} Defend Roll`,
                        `await game.hm3.macros.weaponDefendRoll("${weaponUuid}");`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
            {
                action: "damageButton",
                label: "Damage",
                callback: async () =>
                    applyMacro(
                        `${actorName}${item.name} Damage Roll`,
                        `await game.hm3.macros.weaponDamageRoll("${weaponUuid}");`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
        ],
    });
}

function askMissileMacro(name, slot, img, actorSuffix = "", actorName = "") {
    const dlghtml = "<p>Select the type of missile macro to create:</p>";

    // Create the dialog window
    return foundry.applications.api.DialogV2.wait({
        window: { title: "Select Missile Macro" },
        content: dlghtml.trim(),
        buttons: [
            {
                action: "enhAttackButton",
                label: "Automated Combat",
                default: true,
                callback: async () =>
                    applyMacro(
                        `${name} Automated Combat`,
                        `game.hm3.macros.missileAttack("${name}");`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
            {
                action: "attackButton",
                label: "Attack",
                callback: async () =>
                    applyMacro(
                        `${actorName}${name} Attack Roll`,
                        `game.hm3.macros.missileAttackRoll("${name}"${actorSuffix});`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
            {
                action: "damageButton",
                label: "Damage",
                callback: async () =>
                    applyMacro(
                        `${actorName}${name} Damage Roll`,
                        `game.hm3.macros.missileDamageRoll("${name}"${actorSuffix});`,
                        slot,
                        img,
                        { "hm3.itemMacro": false },
                    ),
            },
        ],
    });
}

/**
 * Resolve the item a roll uses and the actor that rolls it.
 *
 * @param {string} itemName The item's UUID, or its name on `myActor`
 * @param {Actor|null} myActor The actor to search by name
 * @param {string} type The item type the roll needs
 * @returns {Promise<{actor: Actor, item: Item, speaker: object} | null>} `null`, after a
 *   warning, when the item or the actor cannot be resolved.
 */
async function getItemAndActor(itemName, myActor, type) {
    const named = await resolveActorArgument(myActor);
    if (!named) return null;
    let result = { actor: named.actor, item: null, speaker: ChatMessage.getSpeaker() };
    // combat.getItem warns about an item it cannot find.
    result.item = await combat.getItem(itemName, type, named.actor);
    if (!result.item) return null;

    if (result.item.type !== type) {
        ui.notifications.warn(
            `Ignoring ${HM3.ITEM_TYPE_LABEL[type].singular} test because ${result.item.name} is not a ${HM3.ITEM_TYPE_LABEL[type].singular}`,
        );
        return null;
    }

    result = getActor(result);
    if (!result) {
        return null;
    }

    return result;
}

export async function skillRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "skill");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const stdRollData = {
        type: `skill-${item.name}`,
        label: `${item.name} Skill Test`,
        target: item.system.effectiveMasteryLevel,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            eml: item.system.effectiveMasteryLevel,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase.value,
            si: item.system.skillIndex,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preSkillRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            item.runCustomMacro(result);
            callOnHooks("hm3.onSkillRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function castSpellRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "spell");
    if (!found) return null;
    const { actor, item, speaker } = found;
    if (item.system.skillMissing) {
        warnUnavailableSkill(item, item.system.convocation, "convocation skill", actor);
        return null;
    }

    const stdRollData = {
        type: `spell-${item.name}`,
        label: `Casting ${item.name}`,
        target: item.system.effectiveMasteryLevel,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            eml: item.system.effectiveMasteryLevel,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase,
            si: item.system.skillIndex,
            spellName: item.name,
            convocation: item.system.convocation,
            level: item.system.level,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preSpellRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            item.runCustomMacro(result);
            callOnHooks("hm3.onSpellRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function invokeRitualRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "invocation");
    if (!found) return null;
    const { actor, item, speaker } = found;
    if (item.system.skillMissing) {
        warnUnavailableSkill(item, item.system.deity, "ritual skill", actor);
        return null;
    }

    const stdRollData = {
        type: `invocation-${item.name}`,
        label: `Invoking ${item.name} Ritual`,
        target: item.system.effectiveMasteryLevel,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            eml: item.system.effectiveMasteryLevel,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase,
            si: item.system.skillIndex,
            invocationName: item.name,
            deity: item.system.deity,
            circle: item.system.circle,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preInvocationRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            item.runCustomMacro(result);
            callOnHooks("hm3.onInvocationRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function usePsionicRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "psionic");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const stdRollData = {
        type: `psionic-${item.name}`,
        label: `Using ${item.name} Talent`,
        target: item.system.effectiveMasteryLevel,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            eml: item.system.effectiveMasteryLevel,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase.value,
            si: item.system.skillIndex,
            psionicName: item.name,
            fatigueCost: item.system.fatigue,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.prePsionicsRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            item.runCustomMacro(result);
            callOnHooks("hm3.onPsionicsRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function testAbilityD6Roll(ability, noDialog = false, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    // Read the ability names off the actor itself. They used to come from
    // `game.model`, the template.json registry, which is empty now that the
    // system declares data models instead.
    if (!actorInfo.actor.system.abilities) {
        ui.notifications.warn(`${actorInfo.actor.name} does not have ability scores.`);
        return null;
    }
    const abilities = Object.keys(actorInfo.actor.system.abilities);
    if (!ability || !abilities.includes(ability)) {
        warnMissingReference("ability", ability ?? "", {
            owner: actorInfo.actor,
            notify: true,
            once: false,
        });
        return null;
    }

    const stdRollData = {
        type: `${ability}-d6`,
        label: `d6 ${ability[0].toUpperCase()}${ability.slice(1)} Roll`,
        target: actorInfo.actor.system.abilities[ability].effective,
        numdice: 3,
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preAbilityRollD6", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d6Roll(stdRollData);
        if (result) {
            actorInfo.actor.runCustomMacro(result);
            callOnHooks("hm3.onAbilityRollD6", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function testAbilityD100Roll(
    ability,
    noDialog = false,
    myActor = null,
    multiplier = 5,
) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    // Read the ability names off the actor itself. They used to come from
    // `game.model`, the template.json registry, which is empty now that the
    // system declares data models instead.
    if (!actorInfo.actor.system.abilities) {
        ui.notifications.warn(`${actorInfo.actor.name} does not have ability scores.`);
        return null;
    }
    const abilities = Object.keys(actorInfo.actor.system.abilities);
    if (!ability || !abilities.includes(ability)) {
        warnMissingReference("ability", ability ?? "", {
            owner: actorInfo.actor,
            notify: true,
            once: false,
        });
        return null;
    }

    const stdRollData = {
        type: `${ability}-d100`,
        label: `d100 ${ability[0].toUpperCase()}${ability.slice(1)} Roll`,
        target: Math.max(5, actorInfo.actor.system.abilities[ability].effective * multiplier),
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preAbilityRollD100", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            actorInfo.actor.runCustomMacro(result);
            callOnHooks("hm3.onAbilityRollD100", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function weaponDamageRoll(itemName, aspect = null, myActor = null) {
    if (aspect) {
        if (!HM3.allowedAspects.includes(aspect)) {
            ui.notifications.warn(`Invalid aspect requested on damage roll: ${aspect}`);
            return null;
        }
    }

    const found = await getItemAndActor(itemName, myActor, "weapongear");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const rollData = {
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            weaponName: item.name,
        },
        weapon: item.name,
        weaponId: item.id,
        data: actor,
        speaker: speaker,
        aspect: aspect ? aspect : null,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        rollData.token = actor.token.id;
    } else {
        rollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preDamageRoll", rollData, actor);
    if (hooksOk) {
        const result = await DiceHM3.damageRoll(rollData);
        if (result) {
            callOnHooks("hm3.onDamageRoll", actor, result, rollData);
        }
        return result;
    }
    return null;
}

export async function missileDamageRoll(itemName, range = null, myActor = null) {
    if (range) {
        if (!HM3.allowedRanges.includes(range)) {
            ui.notifications.warn(`Invalid range requested on damage roll: ${range}`);
            return null;
        }
    }

    const found = await getItemAndActor(itemName, myActor, "missilegear");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const rollData = {
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            missileName: item.name,
            aspect: item.system.weaponAspect,
        },
        name: item.name,
        aspect: item.system.weaponAspect,
        defaultRange: range,
        impactShort: item.system.impact.short,
        impactMedium: item.system.impact.medium,
        impactLong: item.system.impact.long,
        impactExtreme: item.system.impact.extreme,
        data: actor,
        speaker: speaker,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        rollData.token = actor.token.id;
    } else {
        rollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preMissileDamageRoll", rollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.missileDamageRoll(rollData);
        if (result) {
            callOnHooks("hm3.onMissileDamageRoll", actor, result, rollData);
        }
        return result;
    }
    return null;
}

export async function weaponAttackRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "weapongear");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const stdRollData = {
        label: `${item.name} Attack`,
        target: item.system.attackMasteryLevel,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase,
            si: item.system.skillIndex,
            weaponName: item.name,
            attack: item.system.attack,
            atkMod: item.system.attackModifier,
            aml: item.system.attackMasteryLevel,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preWeaponAttackRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            callOnHooks("hm3.onWeaponAttackRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function weaponDefendRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "weapongear");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const outnumberedMod = outnumberedModifier(actor.system?.eph?.outnumbered);

    const stdRollData = {
        label: `${item.name} Defense`,
        target: item.system.defenseMasteryLevel,
        modifier: outnumberedMod,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            ml: item.system.masteryLevel,
            sb: item.system.skillBase,
            si: item.system.skillIndex,
            weaponName: item.name,
            defense: item.system.defense,
            dml: item.system.defenseMasteryLevel,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preWeaponDefendRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            callOnHooks("hm3.onWeaponDefendRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function missileAttackRoll(itemName, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "missilegear");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const rollData = {
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            missileName: item.name,
        },
        name: item.name,
        target: item.system.attackMasteryLevel,
        aspect: item.system.weaponAspect,
        rangeShort: item.system.range.short,
        rangeMedium: item.system.range.medium,
        rangeLong: item.system.range.long,
        rangeExtreme: item.system.range.extreme,
        data: item,
        speaker: speaker,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        rollData.token = actor.token.id;
    } else {
        rollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preMissileAttackRoll", rollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.missileAttackRoll(rollData);
        if (result) {
            callOnHooks("hm3.onMissileAttackRoll", actor, result, rollData, item);
        }
        return result;
    }
    return null;
}

export async function injuryRoll(myActor = null, rollData = {}) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    rollData.notesData = {};
    rollData.actor = actorInfo.actor;
    rollData.speaker = actorInfo.speaker;
    rollData.name = actorInfo.actor.token ? actorInfo.actor.token.name : actorInfo.actor.name;
    rollData.notes = "";

    const hooksOk = Hooks.call("hm3.preInjuryRoll", rollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.injuryRoll(rollData);
        if (result) {
            callOnHooks("hm3.onInjuryRoll", actorInfo.actor, result, rollData);
        }
        return result;
    }
    return null;
}

export async function healingRoll(itemName, noDialog = false, myActor = null) {
    const found = await getItemAndActor(itemName, myActor, "injury");
    if (!found) return null;
    const { actor, item, speaker } = found;

    const stdRollData = {
        type: "healing",
        label: `${item.name} Healing Roll`,
        target: item.system.healRate * actor.system.endurance,
        notesData: {
            up: actor.system.universalPenalty,
            pp: actor.system.physicalPenalty,
            il: actor.system.eph.totalInjuryLevels || 0,
            fatigue: actor.system.eph.fatigue,
            endurance: actor.system.endurance,
            injuryName: item.name,
            healRate: item.system.healRate,
        },
        speaker: speaker,
        fastforward: noDialog,
        notes: item.system.notes,
    };
    if (actor.isToken) {
        stdRollData.token = actor.token.id;
    } else {
        stdRollData.actor = actor.id;
    }

    const hooksOk = Hooks.call("hm3.preHealingRoll", stdRollData, actor, item);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        item.runCustomMacro(result);
        if (result) {
            callOnHooks("hm3.onHealingRoll", actor, result, stdRollData, item);
        }
        return result;
    }
    return null;
}

export async function dodgeRoll(noDialog = false, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    const stdRollData = {
        type: "dodge",
        label: `Dodge Roll`,
        target: actorInfo.actor.system.dodge,
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preDodgeRoll", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d100StdRoll(stdRollData);
        if (result) {
            callOnHooks("hm3.onDodgeRoll", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function shockRoll(noDialog = false, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    let hooksOk = false;
    let stdRollData = null;
    stdRollData = {
        type: "shock",
        label: `Shock Roll`,
        target: actorInfo.actor.system.endurance,
        numdice: actorInfo.actor.system.universalPenalty,
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    hooksOk = Hooks.call("hm3.preShockRoll", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d6Roll(stdRollData);
        actorInfo.actor.runCustomMacro(result);
        if (result) {
            callOnHooks("hm3.onShockRoll", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function stumbleRoll(noDialog = false, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    const stdRollData = {
        type: "stumble",
        label: `${actorInfo.actor.isToken ? actorInfo.actor.token.name : actorInfo.actor.name} Stumble Roll`,
        target: actorInfo.actor.system.eph.stumbleTarget,
        numdice: 3,
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preStumbleRoll", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d6Roll(stdRollData);
        if (result) {
            actorInfo.actor.runCustomMacro(result);
            callOnHooks("hm3.onStumbleRoll", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function fumbleRoll(noDialog = false, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    const stdRollData = {
        type: "fumble",
        label: `${actorInfo.actor.isToken ? actorInfo.actor.token.name : actorInfo.actor.name} Fumble Roll`,
        target: actorInfo.actor.system.eph.fumbleTarget,
        numdice: 3,
        notesData: {},
        speaker: actorInfo.speaker,
        fastforward: noDialog,
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        stdRollData.token = actorInfo.actor.token.id;
    } else {
        stdRollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preFumbleRoll", stdRollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.d6Roll(stdRollData);
        if (result) {
            actorInfo.actor.runCustomMacro(result);
            callOnHooks("hm3.onFumbleRoll", actorInfo.actor, result, stdRollData);
        }
        return result;
    }
    return null;
}

export async function genericDamageRoll(myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    const rollData = {
        weapon: "",
        data: actorInfo.actor,
        speaker: actorInfo.speaker,
        notesData: {},
        notes: "",
    };
    if (actorInfo.actor.isToken) {
        rollData.token = actorInfo.actor.token.id;
    } else {
        rollData.actor = actorInfo.actor.id;
    }

    const hooksOk = Hooks.call("hm3.preDamageRoll", rollData, actorInfo.actor);
    if (hooksOk) {
        const result = await DiceHM3.damageRoll(rollData);
        if (result) {
            callOnHooks("hm3.onDamageRoll", actorInfo.actor, result, rollData);
        }
        return result;
    }
    return null;
}

export async function changeFatigue(newValue, myActor = null) {
    const actorInfo = getActor({ actor: myActor, item: null, speaker: ChatMessage.getSpeaker() });
    if (!actorInfo) {
        return null;
    }

    const updateData = {};
    if (/^\s*[+-]/.test(newValue)) {
        // relative change
        const changeValue = parseInt(newValue, 10);
        if (!isNaN(changeValue))
            updateData["system.fatigue"] = Math.max(
                actorInfo.actor.system.fatigue + changeValue,
                0,
            );
    } else {
        const value = parseInt(newValue, 10);
        if (!isNaN(value)) updateData["system.fatigue"] = value;
    }
    if (typeof updateData["system.fatigue"] !== "undefined") {
        await actorInfo.actor.update(updateData);
    }

    return true;
}

export async function changeMissileQuanity(missileName, newValue, myActor = null) {
    const named = await resolveActorArgument(myActor);
    if (!named) return null;
    const missile = await combat.getItem(missileName, "missilegear", named.actor);
    // combat.getItem warns about a missile it cannot find.
    if (!missile) return null;
    if (!isActionTarget(missile, "missilegear", named.actor, missileName)) return null;

    // getActor checks that the user owns the actor holding the missile.
    const actorInfo = getActor({ actor: null, item: missile, speaker: null });
    if (!actorInfo) {
        return null;
    }

    const updateData = {};
    if (/^\s*[+-]/.test(newValue)) {
        // relative change
        const changeValue = parseInt(newValue, 10);
        if (!isNaN(changeValue))
            updateData["system.quantity"] = Math.max(missile.system.quantity + changeValue, 0);
    } else {
        const value = parseInt(newValue, 10);
        if (!isNaN(value)) updateData["system.quantity"] = value;
    }

    if (typeof updateData["system.quantity"] !== "undefined") {
        await missile.update(updateData);
    }
    return true;
}

export async function setSkillDevelopmentFlag(skillName, myActor = null) {
    const named = await resolveActorArgument(myActor);
    if (!named) return null;
    const skill = await combat.getItem(skillName, "skill", named.actor);
    // combat.getItem warns about a skill it cannot find.
    if (!skill) return null;
    if (!isActionTarget(skill, "skill", named.actor, skillName)) return null;

    const actorInfo = getActor({ actor: null, item: skill, speaker: null });
    if (!actorInfo) {
        return null;
    }
    const actor = actorInfo.actor;

    if (!actor.isOwner) {
        ui.notifications.warn(
            `You are not an owner of ${actor.name}, so you may not set the skill development flag.`,
        );
        return null;
    }

    if (!skill.system.improveFlag) {
        const updateData = { "system.improveFlag": true };
        await skill.update(updateData);
    }

    return true;
}

/*--------------------------------------------------------------*/
/*        AUTOMATED COMBAT                                      */
/*--------------------------------------------------------------*/

export async function weaponAttack(
    itemName = null,
    noDialog = false,
    myToken = null,
    forceAllow = false,
) {
    const combatant = getTokenInCombat(myToken, forceAllow);
    if (!combatant) return null;

    const targetToken = getUserTargetedToken(combatant);
    if (!targetToken) return null;

    let weapon = null;
    if (itemName) {
        // combat.getItem warns about a weapon it cannot find.
        weapon = await combat.getItem(itemName, "weapongear", combatant.actor);
        if (!weapon) return null;
    }

    const hooksOk = Hooks.call("hm3.preMeleeAttack", combatant, targetToken, weapon);
    if (hooksOk) {
        const result = await combat.meleeAttack(combatant.token, targetToken, weapon);
        Hooks.call("hm3.onMeleeAttack", result, combatant, targetToken, weapon);
        return result;
    }
    return null;
}

export async function missileAttack(
    itemName = null,
    noDialog = false,
    myToken = null,
    forceAllow = false,
) {
    const combatant = getTokenInCombat(myToken, forceAllow);
    if (!combatant) return null;

    const targetToken = getUserTargetedToken(combatant);
    if (!targetToken) return null;

    let missile = null;
    if (itemName) {
        // combat.getItem warns about a missile it cannot find.
        missile = await combat.getItem(itemName, "missilegear", combatant.actor);
        if (!missile) return null;
    }

    const hooksOk = Hooks.call("hm3.preMissileAttack", combatant, targetToken, missile);
    if (hooksOk) {
        const result = await combat.missileAttack(combatant.token, targetToken, missile);
        Hooks.call("hm3.onMissileAttack", result, combatant, targetToken, missile);
        return result;
    }
    return null;
}

/**
 * Resume the attack with the defender performing the "Counterstrike" defense.
 * Note that this defense is only applicable to melee attacks.
 *
 * @param {*} atkTokenId Token representing the attacker
 * @param {*} defTokenId Token representing the defender/counterstriker
 * @param {*} atkWeaponName Name of the weapon the attacker is using
 * @param {*} atkEffAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} atkAim Attack aim ("High", "Mid", "Low")
 * @param {*} atkAspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} atkImpactMod Additional modifier to impact
 */
export async function meleeCounterstrikeResume(
    atkTokenId,
    defTokenId,
    atkWeaponName,
    atkEffAML,
    atkAim,
    atkAspect,
    atkImpactMod,
) {
    const atkToken = canvas.tokens.get(atkTokenId);
    if (!atkToken) {
        ui.notifications.warn(`Attacker ${atkTokenId} could not be found on canvas.`);
        return null;
    }

    const defToken = canvas.tokens.get(defTokenId);
    if (!defToken) {
        ui.notifications.warn(`Defender ${defTokenId} could not be found on canvas.`);
        return null;
    }

    const hooksOk = Hooks.call(
        "hm3.preMeleeCounterstrikeResume",
        atkToken,
        defToken,
        atkWeaponName,
        atkEffAML,
        atkAim,
        atkAspect,
        atkImpactMod,
    );
    if (hooksOk) {
        const result = await combat.meleeCounterstrikeResume(
            atkToken,
            defToken,
            atkWeaponName,
            atkEffAML,
            atkAim,
            atkAspect,
            atkImpactMod,
        );
        Hooks.call(
            "hm3.onMeleeCounterstrikeResume",
            result,
            atkToken,
            defToken,
            atkWeaponName,
            atkEffAML,
            atkAim,
            atkAspect,
            atkImpactMod,
        );
        return result;
    }
    return null;
}

/**
 * Resume the attack with the defender performing the "Dodge" defense.
 *
 * @param {*} atkTokenId Token representing the attacker
 * @param {*} defTokenId Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function dodgeResume(
    atkTokenId,
    defTokenId,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    const atkToken = canvas.tokens.get(atkTokenId);
    if (!atkToken) {
        ui.notifications.warn(`Attacker ${atkTokenId} could not be found on canvas.`);
        return null;
    }

    const defToken = canvas.tokens.get(defTokenId);
    if (!defToken) {
        ui.notifications.warn(`Defender ${defTokenId} could not be found on canvas.`);
        return null;
    }

    const hooksOk = Hooks.call(
        "hm3.preDodgeResume",
        atkToken,
        defToken,
        type,
        weaponName,
        effAML,
        aim,
        aspect,
        impactMod,
    );
    if (hooksOk) {
        const result = await combat.dodgeResume(
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        Hooks.call(
            "hm3.onDodgeResume",
            result,
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        return result;
    }
    return null;
}

/**
 * Resume the attack with the defender performing the "Block" defense.
 *
 * @param {*} atkTokenId Token representing the attacker
 * @param {*} defTokenId Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function blockResume(
    atkTokenId,
    defTokenId,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    const atkToken = canvas.tokens.get(atkTokenId);
    if (!atkToken) {
        ui.notifications.warn(`Attacker ${atkTokenId} could not be found on canvas.`);
        return null;
    }

    const defToken = canvas.tokens.get(defTokenId);
    if (!defToken) {
        ui.notifications.warn(`Defender ${defTokenId} could not be found on canvas.`);
        return null;
    }

    const hooksOk = Hooks.call(
        "hm3.preBlockResume",
        atkToken,
        defToken,
        type,
        weaponName,
        effAML,
        aim,
        aspect,
        impactMod,
    );
    if (hooksOk) {
        const result = await combat.blockResume(
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        Hooks.call(
            "hm3.onBlockResume",
            result,
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        return result;
    }
    return null;
}

/**
 * Resume the attack with the defender performing the "Ignore" defense.
 *
 * @param {*} atkTokenId Token representing the attacker
 * @param {*} defTokenId Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function ignoreResume(
    atkTokenId,
    defTokenId,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    const atkToken = canvas.tokens.get(atkTokenId);
    if (!atkToken) {
        ui.notifications.warn(`Attacker ${atkTokenId} could not be found on canvas.`);
        return null;
    }

    const defToken = canvas.tokens.get(defTokenId);
    if (!defToken) {
        ui.notifications.warn(`Defender ${defTokenId} could not be found on canvas.`);
        return null;
    }

    const hooksOk = Hooks.call(
        "hm3.preIgnoreResume",
        atkToken,
        defToken,
        type,
        weaponName,
        effAML,
        aim,
        aspect,
        impactMod,
    );
    if (hooksOk) {
        const result = await combat.ignoreResume(
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        Hooks.call(
            "hm3.onIgnoreResume",
            result,
            atkToken,
            defToken,
            type,
            weaponName,
            effAML,
            aim,
            aspect,
            impactMod,
        );
        return result;
    }
    return null;
}

/*--------------------------------------------------------------*/
/*        UTILITY FUNCTIONS                                     */
/*--------------------------------------------------------------*/

/**
 * Determines the identity of the current token/actor that is in combat. If token
 * is specified, tries to use token (and will allow it regardless if user is GM.),
 * otherwise returned token will be the combatant whose turn it currently is.
 *
 * @param {Token} token
 */
function getTokenInCombat(token = null, forceAllow = false) {
    if (token && (game.user.isGM || forceAllow)) {
        const result = { token: token, actor: token.actor };
        return result;
    }

    if (!game.combat || game.combat.combatants.length === 0) {
        ui.notifications.warn(`No active combatant.`);
        return null;
    }

    const combatant = game.combat.combatant;
    if (!combatant?.token) {
        warnMissingReference("token for the current combatant", combatant?.tokenId ?? "", {
            notify: true,
            once: false,
        });
        return null;
    }
    if (!combatant.actor) {
        warnMissingReference(`actor for ${combatant.token.name}`, combatant.actorId ?? "", {
            notify: true,
            once: false,
        });
        return null;
    }

    if (token && token.id !== combatant.token.id) {
        ui.notifications.warn(`${token.name} cannot perform that action at this time.`);
        return null;
    }

    if (!combatant.actor.isOwner) {
        ui.notifications.warn(`You do not have permissions to control ${combatant.token.name}.`);
        return null;
    }

    token = canvas.tokens.get(combatant.token.id);
    if (!token) {
        warnMissingReference("token on the canvas", combatant.token.name, {
            notify: true,
            once: false,
        });
        return null;
    }
    return { token: token, actor: combatant.actor };
}

function getSingleSelectedToken() {
    const numTargets = canvas.tokens?.controlled?.length;
    if (!numTargets) {
        ui.notifications.warn(`No selected tokens on the canvas.`);
        return null;
    }

    if (numTargets > 1) {
        ui.notifications.warn(
            `There are ${numTargets} selected tokens on the canvas, please select only one`,
        );
        return null;
    }

    return canvas.tokens.controlled[0];
}

function getUserTargetedToken(combatant) {
    const targets = game.user.targets;
    if (!targets?.size) {
        ui.notifications.warn(
            `No targets selected, you must select exactly one target, combat aborted.`,
        );
        return null;
    } else if (targets.size > 1) {
        ui.notifications.warn(
            `${targets} targets selected, you must select exactly one target, combat aborted.`,
        );
    }

    const targetToken = Array.from(game.user.targets)[0];

    if (combatant?.token && targetToken.id === combatant.token.id) {
        ui.notifications.warn(
            `You have targetted the combatant, they cannot attack themself, combat aborted.`,
        );
        return null;
    }

    return targetToken;
}

/**
 * Warn that a spell or invocation cannot be used because its skill is missing
 * or not assigned.
 *
 * @param {Item} item The spell or invocation
 * @param {string} skillName The convocation or deity the item names
 * @param {string} kind "convocation skill" or "ritual skill"
 * @param {Actor} actor The actor using the item
 */
function warnUnavailableSkill(item, skillName, kind, actor) {
    if (!skillName) {
        ui.notifications.warn(`${item.name} has no ${kind} assigned, so it cannot be used.`);
        return;
    }
    warnMissingReference(kind, skillName, {
        owner: actor,
        source: item,
        notify: true,
        once: false,
    });
}

/**
 * Resolve an actor argument that a macro passes as an Actor or as a UUID.
 *
 * @param {Actor|string|null} myActor
 * @returns {Promise<{actor: Actor|null} | null>} `null`, after one warning naming
 *   the UUID, when a UUID was given and does not resolve.
 */
async function resolveActorArgument(myActor) {
    if (!myActor || myActor instanceof Actor) return { actor: myActor ?? null };
    const actor = await fromUuid(myActor);
    if (!actor) {
        warnMissingReference("actor", myActor, { notify: true, once: false });
        return null;
    }
    return { actor };
}

/**
 * Whether an item that an action changes is of the expected type and belongs
 * to the expected actor. An item found by UUID can belong to any actor, so the
 * action checks the item itself before it writes. Warns once when it does not.
 *
 * @param {Item} item The item the action changes
 * @param {string} type The item type the action needs
 * @param {Actor|null} actor The actor the macro named, if any
 * @param {string} reference The name or UUID the macro gave for the item
 * @returns {boolean}
 */
function isActionTarget(item, type, actor, reference) {
    const label = HM3.ITEM_TYPE_LABEL[type]?.singular ?? type;
    if (item.type !== type) {
        ui.notifications.warn(`${item.name} is not a ${label}; nothing is changed.`);
        return false;
    }
    if (!item.actor) {
        warnMissingReference(`actor holding the ${label}`, reference, {
            notify: true,
            once: false,
        });
        return false;
    }
    if (actor && item.actor.uuid !== actor.uuid) {
        ui.notifications.warn(`${item.name} does not belong to ${actor.name}; nothing is changed.`);
        return false;
    }
    return true;
}

/**
 * Resolve the actor an action uses and the speaker for its chat message.
 *
 * Every path that returns `null` writes one warning first, so a caller only
 * returns.
 */
function getActor({ item, actor, speaker } = {}) {
    const result = { item, actor, speaker };
    if (item?.actor) {
        result.actor = item.actor;
        result.speaker = ChatMessage.getSpeaker({ actor: result.actor });
    } else {
        // If actor is an Actor, just return it
        if (result.actor instanceof Actor) {
            result.speaker ||= ChatMessage.getSpeaker({ actor: result.actor });
        } else {
            if (!result.actor) {
                // If actor was null, lets try to figure it out from the Speaker
                result.speaker = ChatMessage.getSpeaker();
                const tokenId = result.speaker?.token;
                const actorId = result.speaker?.actor;
                if (tokenId) {
                    // A speaking token acts for its own actor, never the base actor.
                    const scene = game.scenes?.get(result.speaker.scene);
                    result.actor = scene?.tokens?.get(tokenId)?.actor ?? null;
                    if (!result.actor) {
                        warnMissingReference("speaking token", tokenId, {
                            notify: true,
                            once: false,
                        });
                        return null;
                    }
                } else if (actorId) {
                    result.actor = game.actors.get(actorId) ?? null;
                    if (!result.actor) {
                        warnMissingReference("speaking actor", actorId, {
                            notify: true,
                            once: false,
                        });
                        return null;
                    }
                }
                if (!result.actor) {
                    ui.notifications.warn(`No actor selected, roll ignored.`);
                    return null;
                }
            } else {
                const actorUuid = result.actor;
                result.actor = fromUuidSync(actorUuid);
                if (!result.actor) {
                    warnMissingReference("actor", actorUuid, { notify: true, once: false });
                    return null;
                }
                result.speaker = ChatMessage.getSpeaker({ actor: result.actor });
            }

            if (!result.actor) {
                ui.notifications.warn(`No actor selected, roll ignored.`);
                return null;
            }
        }
    }

    if (!result.actor.isOwner) {
        ui.notifications.warn(`You do not have permissions to control ${result.actor.name}.`);
        return null;
    }

    return result;
}

export function callOnHooks(hook, actor, result, rollData, item = null) {
    const rollResult = {
        type: result.type,
        title: result.title,
        origTarget: result.origTarget,
        modifier: (result.plusMinus === "-" ? -1 : 1) * result.modifier,
        modifiedTarget: result.modifiedTarget,
        rollValue: result.rollValue,
        isSuccess: result.isSuccess,
        isCritical: result.isCritical,
        result:
            result.isSuccess ?
                result.isCritical ?
                    "CS"
                :   "MS"
            : result.isCritical ? "CF"
            : "MF",
        description: result.description,
        notes: result.notes,
    };

    const foundMacro = game.macros.getName(hook);

    if (foundMacro && !foundMacro.hasPlayerOwner) {
        const token = actor?.isToken ? actor.token : null;

        utility.executeMacroScript(foundMacro, {
            actor: actor,
            token: token,
            rollResult: rollResult,
            rollData: rollData,
            item: item,
        });
    }

    if (item) {
        return Hooks.call(hook, actor, rollResult, rollData, item);
    } else {
        return Hooks.call(hook, actor, rollResult, rollData);
    }
}
