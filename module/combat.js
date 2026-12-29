// This file is part of HeroicLands.
// Copyright (c) 2024-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { DiceHM3 } from "./dice-hm3.js";
import { weaponAspects } from "./dice-logic.js";
import { showDice3d } from "./dice-so-nice.js";
import { warnMissingReference } from "./missing-refs.js";
import {
    aimModifier,
    dodgeModifiedEml,
    dodgeTargetEml,
    highestImpactWeapon,
    isHighVelocityMissile,
    meleeCombatResult,
    missileCombatResult,
    missileHalvedEml,
    missileRangeBand,
    missileRangeModifier,
    outnumberedModifier,
    rollResultCode,
} from "./combat-logic.js";

export {
    dodgeModifiedEml,
    dodgeTargetEml,
    isHighVelocityMissile,
    meleeCombatResult,
    missileCombatResult,
} from "./combat-logic.js";

/**
 * Initiates a missile attack.
 *
 * Displays a missile attack dialog asking for attributes of the attack (aim location,
 * special modifiers, etc.) and generates a missile attack chat message that includes
 * buttons for selecting the appropriate defense.
 *
 * No die rolling occurs as a result of this function, only the declaration of the attack.
 *
 * @param attackToken {Token} Token representing attacker
 * @param defendToken {Token} Token representing defender
 * @param weaponItem {Item} Missile weapon used by attacker
 */
export async function missileAttack(attackToken, defendToken, missileItem) {
    if (!attackToken) {
        ui.notifications.warn(`No attacker token identified.`);
        return null;
    }

    if (!isValidToken(attackToken)) {
        ui.notifications.error(`Attack token not valid.`);
        console.error(`HM3 | missileAttack attackToken=${attackToken} is not valid.`);
        return null;
    }

    if (!defendToken) {
        ui.notifications.warn(`No defender token identified.`);
        return null;
    }

    if (!isValidToken(defendToken)) {
        ui.notifications.error(`Defender token not valid.`);
        console.error(`HM3 | missileAttack defendToken=${defendToken} is not valid.`);
        return null;
    }

    if (!attackToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${attackToken.name}`,
        );
        return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: attackToken.document });
    const measurement = measureTargetDistance(attackToken, defendToken);
    const range = measurement.distance;
    if (measurement.status === "units") {
        ui.notifications.warn(
            "The scene units are not recognized. Choose the missile range for this attack.",
        );
    } else if (measurement.status === "unavailable") {
        ui.notifications.warn(
            "The token distance is unavailable. Choose the missile range for this attack.",
        );
    }

    const options = {
        distance:
            typeof canvas !== "undefined" && canvas?.scene?.getFlag("hm3", "isTotm") ?
                undefined
            :   (range ?? undefined),
        type: "Attack",
        attackerName: attackToken.name,
        defenderName: defendToken.name,
    };

    // If a weapon was provided, don't ask for it.
    if (missileItem) {
        if (missileItem.system.isEquipped) {
            options["weapon"] = missileItem;
        } else {
            ui.notifications.warn(`${missileItem.name} is not equipped.`);
            return null;
        }
    } else {
        ui.notifications.warn(`You must specify a missile weapon to use.`);
        return null;
    }

    const dialogResult = await attackDialog(options);

    // If user cancelled the dialog, then return immediately
    if (!dialogResult) return null;

    if (!missileItem) {
        missileItem = dialogResult.weapon;
    }

    // The missile can be deleted while the dialog is open. Read an owned
    // missile again from the actor that holds it, and stop before posting if
    // it is gone.
    const missileOwner = missileItem.parent ?? null;
    const currentMissile =
        missileOwner ? (missileOwner.items?.get(missileItem.id) ?? null) : missileItem;
    if (!currentMissile) {
        warnMissingReference("missile", missileItem.uuid ?? missileItem.id, {
            notify: true,
            once: false,
        });
        return null;
    }

    if (game.settings.get("hm3", "missileTracking") && attackToken.actor) {
        if (currentMissile.system.quantity <= 0) {
            ui.notifications.warn(`No more ${currentMissile.name} left, attack denied.`);
            return null;
        }
        // Only the attacker's own ammunition is used up.
        if (!missileOwner || missileOwner.uuid !== attackToken.actor.uuid) {
            ui.notifications.warn(
                `${currentMissile.name} does not belong to ${attackToken.name}, attack denied.`,
            );
            return null;
        }

        currentMissile.update({ "system.quantity": currentMissile.system.quantity - 1 });
    }

    const effAML =
        dialogResult.weapon.system.attackMasteryLevel +
        dialogResult.addlModifier +
        dialogResult.rangeMod;

    // Prepare for Chat Message
    const chatTemplate = "systems/hm3/templates/chat/attack-card.html";

    const chatTemplateData = {
        title: `${missileItem.name} Missile Attack`,
        attacker: attackToken.name,
        atkTokenId: attackToken.id,
        defender: defendToken.name,
        defTokenId: defendToken.id,
        weaponType: "missile",
        weaponName: missileItem.name,
        rangeText: dialogResult.range,
        rangeExceedsExtreme: dialogResult.rangeExceedsExtreme,
        rangeModSign: dialogResult.rangeMod < 0 ? "-" : "+",
        rangeModifierAbs: Math.abs(dialogResult.rangeMod),
        rangeDist: range == null ? range : Math.round(range),
        hasRangeDistance: measurement.status === "measured",
        aim: dialogResult.aim,
        aspect: dialogResult.aspect,
        addlModifierAbs: Math.abs(dialogResult.addlModifier),
        addlModifierSign: dialogResult.addlModifier < 0 ? "-" : "+",
        origAML: missileItem.system.attackMasteryLevel,
        effAML: effAML,
        impactMod: dialogResult.impactMod,
        hasDodge: true,
        hasBlock: true,
        hasCounterstrike: false,
        hasIgnore: true,
        visibleActorId: defendToken.actor.id,
    };

    const html = await foundry.applications.handlebars.renderTemplate(
        chatTemplate,
        chatTemplateData,
    );

    const messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
        style: CONST.CHAT_MESSAGE_STYLES.OTHER,
    };

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);
    if (game.settings.get("hm3", "combatAudio")) {
        foundry.audio.AudioHelper.play(
            { src: "sounds/drums.wav", autoplay: true, loop: false },
            true,
        );
    }

    return chatTemplateData;
}

/**
 * Initiates a melee attack.
 *
 * Displays a melee attack dialog asking for attributes of the attack (aim location,
 * special modifiers, etc.) and generates a melee attack chat message that includes
 * buttons for selecting the appropriate defense.
 *
 * No die rolling occurs as a result of this function, only the declaration of the attack.
 *
 * @param attackToken {Token} Token representing attacker
 * @param defendToken {Token} Token representing defender
 * @param weaponItem {Item} Melee weapon used by attacker
 */
export async function meleeAttack(attackToken, defendToken, weaponItem = null) {
    if (!attackToken) {
        ui.notifications.warn(`No attacker token identified.`);
        return null;
    }

    if (!isValidToken(attackToken)) {
        console.error(`HM3 | meleeAttack attackToken=${attackToken} is not valid.`);
        return null;
    }

    if (!defendToken) {
        ui.notifications.warn(`No defender token identified.`);
        return null;
    }

    if (!isValidToken(defendToken)) {
        console.error(`HM3 | meleeAttack defendToken=${defendToken} is not valid.`);
        return null;
    }

    if (!attackToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${attackToken.name}`,
        );
        return null;
    }

    const measurement = measureMeleeReach(attackToken, defendToken);
    if (measurement.within !== true) {
        const message =
            measurement.within === null ?
                "The token distance is unavailable."
            :   "The target appears to be outside melee range.";
        const confirmed = await foundry.applications.api.DialogV2.confirm({
            window: { title: "Melee range" },
            content: `<p>${message} Is the target within ${measurement.gridded ? "one grid space" : "five feet"}?</p>`,
            rejectClose: false,
        });
        if (!confirmed) return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: attackToken.document });

    // display dialog, get aspect, aim, and addl damage
    const options = {
        type: "Attack",
        attackerName: attackToken.name,
        defenderName: defendToken.name,
    };

    // If a weapon was provided, don't ask for it.
    if (weaponItem) {
        if (weaponItem.system.isEquipped) {
            options["weapon"] = weaponItem;
        } else {
            ui.notifications.warn(`For ${attackToken.name} ${weaponItem.name} is not equipped.`);
            return null;
        }
    } else {
        const defWpns = defaultMeleeWeapon(attackToken);
        if (!defWpns.weapons || !defWpns.weapons.length) {
            ui.notifications.warn(`${attackToken.name} does not have any equipped melee weapons.`);
            return null;
        }
        options["weapons"] = defWpns.weapons;
        options["defaultWeapon"] = defWpns.defaultWeapon;
    }

    const dialogResult = await attackDialog(options);

    // If user cancelled the dialog, then return immediately
    if (!dialogResult) return null;

    if (!weaponItem) {
        weaponItem = dialogResult.weapon;
    }

    const effAML = dialogResult.weapon.system.attackMasteryLevel + dialogResult.addlModifier;

    // Prepare for Chat Message
    const chatTemplate = "systems/hm3/templates/chat/attack-card.html";

    const chatTemplateData = {
        title: `${weaponItem.name} Melee Attack`,
        attacker: attackToken.name,
        atkTokenId: attackToken.id,
        defender: defendToken.name,
        defTokenId: defendToken.id,
        weaponType: "melee",
        weaponName: weaponItem.name,
        aim: dialogResult.aim,
        aspect: dialogResult.aspect,
        addlModifierAbs: Math.abs(dialogResult.addlModifier),
        addlModifierSign: dialogResult.addlModifier < 0 ? "-" : "+",
        origAML: weaponItem.system.attackMasteryLevel,
        effAML: effAML,
        impactMod: dialogResult.impactMod,
        hasDodge: true,
        hasBlock: true,
        hasCounterstrike: true,
        hasIgnore: true,
        visibleActorId: defendToken.actor.id,
    };

    const html = await foundry.applications.handlebars.renderTemplate(
        chatTemplate,
        chatTemplateData,
    );

    const messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
        style: CONST.CHAT_MESSAGE_STYLES.OTHER,
    };

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);
    if (game.settings.get("hm3", "combatAudio")) {
        foundry.audio.AudioHelper.play(
            { src: "sounds/drums.wav", autoplay: true, loop: false },
            true,
        );
    }

    return chatTemplateData;
}

/**
 * Displays a dialog asking user to choose a weapon (and optionally a modifier).
 *
 * Options:
 * name (String): name of actor to select the weapon
 * weapons (Array<Item>) a list of items (weapongear or missilegear)
 * defaultWeapon (Item) the default item choice
 * modifierType (string) A word to put between "Additional ??? Modifier"
 * title (string) Window title; defaults to "<name> Select Weapon"
 *
 * With no weapons, only the modifier is asked for.
 *
 * @param {Object} options
 */
async function selectWeaponDialog(options) {
    let queryWeaponDialog = "systems/hm3/templates/dialog/query-weapon-dialog.html";

    const dialogOptions = {
        title: options.title ?? `${options.name} Select Weapon`,
    };
    dialogOptions.weapons = options.weapons.map((w) => w.name);
    dialogOptions.defaultWeapon = options.defaultWeapon;
    dialogOptions.defaultModifier = options.defaultModifier || 0;
    if (options.modifierType) {
        dialogOptions.modifierType = options.modifierType;
    }
    dialogOptions.prompt = options.prompt ? options.prompt : "Please select your weapon";

    const dlghtml = await foundry.applications.handlebars.renderTemplate(
        queryWeaponDialog,
        dialogOptions,
    );

    // Request weapon name
    return foundry.applications.api.DialogV2.prompt({
        window: { title: dialogOptions.title },
        content: dlghtml.trim(),
        ok: {
            label: "OK",
            callback: (event, button) => {
                const form = button.form;
                const formAddlModifier = form.addlModifier ? parseInt(form.addlModifier.value) : 0;
                const formWeapon = form.weapon ? form.weapon.value : null;

                return { weapon: formWeapon, addlModifier: formAddlModifier };
            },
        },
    });
}

/**
 * Queries for the weapon to use, and additional weapon parameters (aim, aspect, range).
 *
 * options should include:
 * attackerName (String): The name of the attacker
 * defenderName (String): The name of the defender
 * weapons (Array<Item>): a list of Items, available weapons to choose from
 * defaultWeapon (string): default choice (Item name) from weapon list
 * weapon (Item): if provided, this weapon Item will be used and no weapon query performed
 * type (string): either 'Block', 'Attack', or 'Counterstrike'
 * distance (number): the distance to the target
 *
 * The return value will be an object with the following keys:
 *  weapon (Item):      An Item representing the weapon (weapongear or missilegear)
 *  aspect (string):    The aspect (Blunt, Edged, Piercing)
 *  aim (string):       The aim location (High, Mid, Low)
 *  addlModifier (number): Modifier to the attack roll (AML)
 *  range (string):     The range to target (Short, Medium, Long, Extreme)
 *  rangeExceedsExtreme (boolean): Whether the distance to target exceeds its extreme range
 *  impactMod (number): Weapon impact modifier (based on weapon aspect or range)
 *
 * @param {Object} options
 */
async function attackDialog(options) {
    if (options.weapons) {
        const equippedWeapons = options.weapons.filter((w) => w.system.isEquipped);
        options.weapons = equippedWeapons;
    }

    if (!options.weapon && options.weapons && options.weapons.length) {
        options.name = options.attackerName;
        const result = await selectWeaponDialog(options);

        if (result) options.weapon = options.weapons.find((w) => result.weapon === w.name);
    }

    if (!options.weapon) {
        ui.notifications.warn(
            `${options.attackerName} has no equipped weapons available for attack.`,
        );
        return null;
    }

    const dialogOptions = {
        weapon: options.weapon.name,
        aimLocations: ["Low", "Mid", "High"],
        defaultAim: "Mid",
        defaultModifier: options.defaultModifier || 0,
    };

    if (options.weapon.type === "weapongear") {
        dialogOptions.title = `Weapon ${options.type} with ${options.weapon.name}`;
        const weaponAspect = calcWeaponAspect(options.weapon);
        if (!weaponAspect.defaultAspect) return null; // no aspects available, shouldn't happen
        foundry.utils.mergeObject(dialogOptions, weaponAspect);
    } else if (options.weapon.type === "missilegear") {
        dialogOptions.title = `Missile ${options.type} with ${options.weapon.name}`;

        const weaponData = options.weapon.system;

        // Missiles only have a single weapon aspect
        dialogOptions.aspects = {};
        dialogOptions.aspects[weaponData.weaponAspect] = -1;
        dialogOptions.defaultAspect = weaponData.weaponAspect;

        const shortDesc = `Short (${weaponData.range.short})`;
        const mediumDesc = `Medium (${weaponData.range.medium})`;
        const longDesc = `Long (${weaponData.range.long})`;
        const extremeDesc = `Extreme (${weaponData.range.extreme})`;
        dialogOptions.ranges = {};
        dialogOptions.ranges[shortDesc] = weaponData.impact.short;
        dialogOptions.ranges[mediumDesc] = weaponData.impact.medium;
        dialogOptions.ranges[longDesc] = weaponData.impact.long;
        dialogOptions.ranges[extremeDesc] = weaponData.impact.extreme;
        dialogOptions.rangeExceedsExtreme = false;

        // Set range based on distance
        if (options.distance != null) {
            dialogOptions.distance = Math.round(options.distance);
            dialogOptions.hasDistance = true;
            const { band, exceedsExtreme } = missileRangeBand(options.distance, weaponData.range);
            dialogOptions.defaultRange = {
                short: shortDesc,
                medium: mediumDesc,
                long: longDesc,
                extreme: extremeDesc,
            }[band];
            dialogOptions.rangeExceedsExtreme = exceedsExtreme;
        } else {
            // Distance not specified, set it to extreme by default
            dialogOptions.defaultRange = extremeDesc;
        }
    } else {
        // Not a weapon!!
        return null;
    }

    dialogOptions.title = `${options.attackerName} vs. ${options.defenderName} ${options.type} with ${options.weapon.name}`;

    const attackDialogTemplate = "systems/hm3/templates/dialog/attack-dialog.html";
    const dlghtml = await foundry.applications.handlebars.renderTemplate(
        attackDialogTemplate,
        dialogOptions,
    );

    // Request weapon details
    return foundry.applications.api.DialogV2.prompt({
        window: { title: dialogOptions.title },
        content: dlghtml.trim(),
        ok: {
            label: options.type,
            callback: (event, button) => {
                const form = button.form;
                const formRange = form.range ? form.range.value : null;

                const addlModifier =
                    (form.addlModifier ? parseInt(form.addlModifier.value) : 0) +
                    aimModifier(form.aim?.value);
                const result = {
                    weapon: options.weapon,
                    aspect: form.weaponAspect ? form.weaponAspect.value : null,
                    aim: form.aim ? form.aim.value : null,
                    addlModifier,
                    range: formRange,
                    rangeExceedsExtreme: dialogOptions.rangeExceedsExtreme,
                    impactMod: 0,
                };

                if (formRange) {
                    // Grab range and impact mod (from selected range) for missile weapon
                    const { range, rangeMod } = missileRangeModifier(formRange);
                    result.range = range;
                    result.rangeMod = rangeMod;
                    result.impactMod = dialogOptions.ranges[formRange] || 0;
                } else {
                    // Grab impact mod (from selected aspect) for melee weapon
                    result.impactMod = dialogOptions.aspects[result.aspect] || 0;
                }
                return result;
            },
        },
    });
}

/**
 * Determine if the token is valid (must be either a 'creature' or 'character')
 *
 * @param {Token} token
 */
function isValidToken(token) {
    if (!token) {
        ui.notifications.warn("No token selected.");
        return false;
    }

    if (!token.actor) {
        ui.notifications.warn(`Token ${token.name} is not a valid actor.`);
        return false;
    }

    if (["character", "creature"].includes(token.actor.type)) {
        return true;
    } else {
        ui.notifications.warn(`Token ${token.name} is not a character or creature.`);
        return false;
    }
}

/**
 * Determine default melee weapon based on maximum impact.
 *
 * @param {Token} token
 */
function defaultMeleeWeapon(token) {
    if (!isValidToken(token)) return { weapons: [], defaultWeapon: null };

    const equippedWeapons = token.actor.itemTypes.weapongear.filter((w) => w.system.isEquipped);

    return {
        weapons: equippedWeapons,
        defaultWeapon: highestImpactWeapon(equippedWeapons),
    };
}

/**
 * Resume the attack with the defender performing the "Counterstrike" defense.
 * Note that this defense is only applicable to melee attacks.
 *
 * @param {*} atkToken Token representing the attacker
 * @param {*} defToken Token representing the defender
 * @param {*} atkWeaponName Name of the weapon the attacker is using
 * @param {*} atkEffAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} atkAim Attack aim ("High", "Mid", "Low")
 * @param {*} atkAspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} atkImpactMod Additional modifier to impact
 */
export async function meleeCounterstrikeResume(
    atkToken,
    defToken,
    atkWeaponName,
    atkEffAML,
    atkAim,
    atkAspect,
    atkImpactMod,
) {
    if (!isValidToken(atkToken) || !isValidToken(defToken)) return null;
    if (!defToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${defToken.name}`,
        );
        return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: atkToken.document });

    // Get weapon with maximum impact
    const options = defaultMeleeWeapon(defToken);

    if (!options.weapons) {
        ui.notifications.warn(
            `${defToken.name} has no equipped weapons, counterstrike defense refused.`,
        );
        return null;
    }

    options.type = "Counterstrike";
    options.attackerName = defToken.name;
    options.defenderName = atkToken.name;

    options.defaultModifier = outnumberedModifier(defToken.actor?.system?.eph?.outnumbered);

    const csDialogResult = await attackDialog(options);
    if (!csDialogResult) return null;

    // Roll Attacker's Attack
    const atkRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: 0,
        target: atkEffAML,
    });

    const csEffEML = csDialogResult.weapon.system.attackMasteryLevel;

    // Roll Counterstrike Attack
    const csRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: csDialogResult.addlModifier,
        target: csEffEML,
    });

    await showDice3d(atkRoll.rollObj, { colorset: "glitterparty" });
    await showDice3d(csRoll.rollObj, { colorset: "bloodmoon" });

    const atkResult = rollResultCode(atkRoll);
    const defResult = rollResultCode(csRoll);
    const combatResult = meleeCombatResult(
        atkResult,
        defResult,
        "counterstrike",
        atkImpactMod,
        csDialogResult.impactMod,
    );

    // We now know the results of the attack, roll applicable damage
    let atkImpactRoll = null;
    if (combatResult.outcome.atkDice) {
        atkImpactRoll = await new Roll(`${combatResult.outcome.atkDice}d6`).evaluate();
    }

    let csImpactRoll = null;
    if (combatResult.outcome.defDice) {
        csImpactRoll = await new Roll(`${combatResult.outcome.defDice}d6`).evaluate();
    }

    const atkChatData = {
        title: `Attack Result`,
        attacker: atkToken.name,
        atkTokenId: atkToken.id,
        defender: defToken.name,
        defTokenId: defToken.id,
        attackWeapon: atkWeaponName,
        mlType: "AML",
        defense: "Counterstrike",
        effAML: atkEffAML,
        effDML: 0,
        attackRoll: atkRoll.rollObj.total,
        atkRollResult: atkRoll.description,
        defenseRoll: 0,
        defRollResult: "",
        resultDesc: combatResult.desc,
        hasAttackHit: combatResult.outcome.atkDice,
        addlWeaponImpact: 0, // in future, maybe ask this in dialog?
        weaponImpact: atkImpactMod,
        impactRoll: atkImpactRoll ? atkImpactRoll.dice[0].values.join(" + ") : null,
        totalImpact: atkImpactRoll ? atkImpactRoll.total + parseInt(atkImpactMod) : 0,
        atkAim: atkAim,
        atkAspect: atkAspect,
        isAtkStumbleRoll: combatResult.outcome.atkStumble,
        isAtkFumbleRoll: combatResult.outcome.atkFumble,
        isDefStumbleRoll: null,
        isDefFumbleRoll: null,
        visibleAtkActorId: atkToken.actor.id,
        visibleDefActorId: defToken.actor.id,
    };

    const csChatData = {
        title: `Counterstrike Result`,
        attacker: defToken.name,
        atkTokenId: defToken.id,
        defender: atkToken.name,
        defTokenId: atkToken.id,
        outnumbered:
            defToken.actor?.system?.eph?.outnumbered > 1 ?
                defToken.actor.system.eph.outnumbered
            :   0,
        attackWeapon: csDialogResult.weapon.name,
        mlType: "AML",
        addlModifierAbs: Math.abs(csDialogResult.addlModifier),
        addlModifierSign: csDialogResult.addlModifier < 0 ? "-" : "+",
        origEML: csEffEML,
        effEML: csEffEML + csDialogResult.addlModifier,
        effAML: csEffEML + csDialogResult.addlModifier,
        effDML: 0,
        attackRoll: csRoll.rollObj.total,
        atkRollResult: csRoll.description,
        defenseRoll: 0,
        defRollResult: "",
        resultDesc: combatResult.csDesc,
        hasAttackHit: combatResult.outcome.defDice,
        addlWeaponImpact: 0, // in future, maybe ask this in dialog?
        weaponImpact: csDialogResult.impactMod,
        impactRoll: csImpactRoll ? csImpactRoll.dice[0].values.join(" + ") : null,
        totalImpact: csImpactRoll ? csImpactRoll.total + parseInt(csDialogResult.impactMod) : 0,
        atkAim: csDialogResult.aim,
        atkAspect: csDialogResult.aspect,
        dta: combatResult.outcome.dta,
        isAtkStumbleRoll: combatResult.outcome.defStumble,
        isAtkFumbleRoll: combatResult.outcome.defFumble,
        isDefStumbleRoll: null,
        isDefFumbleRoll: null,
        visibleAtkActorId: defToken.actor.id,
        visibleDefActorId: atkToken.actor.id,
    };

    let chatTemplate = "systems/hm3/templates/chat/attack-result-card.html";

    /*-----------------------------------------------------
     *    Attack Chat
     *----------------------------------------------------*/
    let html = await foundry.applications.handlebars.renderTemplate(chatTemplate, atkChatData);

    let messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
    };
    if (combatResult.outcome.atkDice) {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.ROLL;
        messageData.sound = CONFIG.sounds.dice;
        messageData.rolls = [atkImpactRoll];
    } else {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    }

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);

    /*-----------------------------------------------------
     *    Counterstrike Chat
     *----------------------------------------------------*/
    html = await foundry.applications.handlebars.renderTemplate(chatTemplate, csChatData);

    messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
    };
    if (combatResult.outcome.defDice) {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.ROLL;
        messageData.sound = CONFIG.sounds.dice;
        messageData.rolls = [csImpactRoll];
    } else {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    }

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);

    return { atk: atkChatData, cs: csChatData };
}

/**
 * Resume the attack with the defender performing the "Dodge" defense.
 *
 * @param {*} atkToken Token representing the attacker
 * @param {*} defToken Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function dodgeResume(
    atkToken,
    defToken,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    if (!isValidToken(atkToken) || !isValidToken(defToken)) return null;
    if (!defToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${defToken.name}`,
        );
        return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: atkToken.document });

    const atkRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: 0,
        target: effAML,
    });

    const effDML = dodgeTargetEml(defToken.actor.system.dodge, type, weaponName);

    // The outnumbered penalty pre-fills the dialog's modifier, as for Block.
    const outnumberedMod = outnumberedModifier(defToken.actor?.system?.eph?.outnumbered);

    const dialogResult = await selectWeaponDialog({
        name: defToken.name,
        title: `${defToken.name} Dodge`,
        prompt: `${defToken.name} dodges ${weaponName}.`,
        weapons: [],
        defaultModifier: outnumberedMod,
        modifierType: "Defense",
    });

    if (!dialogResult) return null;

    const effModifiedDML = dodgeModifiedEml(
        defToken.actor.system.dodge,
        type,
        weaponName,
        dialogResult.addlModifier,
    );

    const defRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: dialogResult.addlModifier,
        target: effDML,
    });

    await showDice3d(atkRoll.rollObj, { colorset: "glitterparty" });
    await showDice3d(defRoll.rollObj, { colorset: "bloodmoon" });

    const atkResult = rollResultCode(atkRoll);
    const defResult = rollResultCode(defRoll);
    let combatResult = null;
    if (type === "melee") {
        combatResult = meleeCombatResult(atkResult, defResult, "dodge", impactMod);
    } else {
        combatResult = missileCombatResult(atkResult, defResult, "dodge", impactMod);
    }

    let atkImpactRoll = null;
    if (combatResult.outcome.atkDice) {
        atkImpactRoll = await new Roll(`${combatResult.outcome.atkDice}d6`).evaluate();
    }

    const chatData = {
        title: `Attack Result`,
        attacker: atkToken.name,
        atkTokenId: atkToken.id,
        defender: defToken.name,
        defTokenId: defToken.id,
        attackWeapon: weaponName,
        outnumbered:
            defToken.actor?.system?.eph?.outnumbered > 1 ?
                defToken.actor.system.eph.outnumbered
            :   null,
        effAML: effAML,
        defense: "Dodge",
        mlType: "DML",
        effDML: effModifiedDML,
        addlModifierAbs: Math.abs(dialogResult.addlModifier),
        addlModifierSign: dialogResult.addlModifier < 0 ? "-" : "+",
        origEML: effDML,
        effEML: effModifiedDML,
        attackRoll: atkRoll.rollObj.total,
        atkRollResult: atkRoll.description,
        defenseRoll: defRoll.rollObj.total,
        defRollResult: defRoll.description,
        resultDesc: combatResult.desc,
        hasAttackHit: combatResult.outcome.atkDice,
        addlWeaponImpact: 0, // in future, maybe ask this in dialog?
        weaponImpact: impactMod,
        impactRoll: atkImpactRoll ? atkImpactRoll.dice[0].values.join(" + ") : null,
        totalImpact: atkImpactRoll ? atkImpactRoll.total + parseInt(impactMod) : 0,
        atkAim: aim,
        atkAspect: aspect,
        dta: combatResult.outcome.dta,
        isAtkStumbleRoll: combatResult.outcome.atkStumble,
        isAtkFumbleRoll: combatResult.outcome.atkFumble,
        isDefStumbleRoll: combatResult.outcome.defStumble,
        isDefFumbleRoll: combatResult.outcome.defFumble,
        visibleAtkActorId: atkToken.actor.id,
        visibleDefActorId: defToken.actor.id,
    };

    let chatTemplate = "systems/hm3/templates/chat/attack-result-card.html";

    const html = await foundry.applications.handlebars.renderTemplate(chatTemplate, chatData);

    let messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
    };
    if (combatResult.outcome.atkDice) {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.ROLL;
        messageData.sound = CONFIG.sounds.dice;
        messageData.rolls = [atkImpactRoll];
    } else {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    }

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);
    if (!combatResult.outcome.atkDice && game.settings.get("hm3", "combatAudio")) {
        foundry.audio.AudioHelper.play(
            { src: "systems/hm3/audio/swoosh1.ogg", autoplay: true, loop: false },
            true,
        );
    }

    return chatData;
}

/**
 * Resume the attack with the defender performing the "Block" defense.
 *
 * @param {*} atkToken Token representing the attacker
 * @param {*} defToken Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function blockResume(
    atkToken,
    defToken,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    if (!isValidToken(atkToken) || !isValidToken(defToken)) return null;
    if (!defToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${defToken.name}`,
        );
        return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: atkToken.document });

    const atkRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: 0,
        target: effAML,
    });

    let prompt = null;

    // setup defensive available weapons.  This is all equipped melee weapons initially,
    // but later we may limit it to only shields.
    let defAvailWeapons = defToken.actor.itemTypes.weapongear;
    const shields = defAvailWeapons.filter(
        (w) => w.system.isEquipped && /shield|\bbuckler\b/i.test(w.name),
    );

    let atkWeapon = null;
    // Missile Pre-processing.  If attacker is using a high-velocity weapon, then defender
    // can only block with a shield.  If attacker is using a low-velocity weapon, then defender
    // can either block with a shield (at full DML) or with a melee weapon (at 1/2 DML).
    if (type === "missile") {
        atkWeapon = atkToken.actor.itemTypes.missilegear.find((w) => w.name === weaponName);
        const highVelocityMissile = isHighVelocityMissile(weaponName);

        if (highVelocityMissile) {
            if (!shields.length) {
                ui.notifications.warn(
                    `${weaponName} is a high-velocity missile that can only be blocked with a shield, and you don't have a shield equipped. Block defense refused.`,
                );
                return null;
            } else {
                defAvailWeapons = shields;
                prompt = `${weaponName} is a high-velocity missile, and can only be blocked with a shield. Choose which shield to use.`;
            }
        } else {
            prompt = `${weaponName} is a low-velocity missile, and can be blocked either by a shield (at full DML) or by a melee weapon (at &#189; DML). Choose wisely.`;
        }
    } else {
        atkWeapon = atkToken.actor.itemTypes.weapongear.find((w) => w.name === weaponName);
    }

    // pop up dialog asking for which weapon to use for blocking
    // Only melee weapons can be used for blocking
    // Default weapon is one with highest DML
    let weapons = [];
    let defaultWeapon = null;
    let maxDML = -9999;
    defAvailWeapons.forEach((w) => {
        if (w.system.isEquipped) {
            if (w.system.defenseMasteryLevel > maxDML) {
                defaultWeapon = w;
            }
            weapons.push(w);
        }
    });

    if (weapons.length === 0) {
        return ui.notifications.warn(
            `${defToken.name} has no weapons that can be used for blocking, block defense refused.`,
        );
    }

    const outnumberedMod = outnumberedModifier(defToken.actor?.system?.eph?.outnumbered);

    const options = {
        name: defToken.name,
        prompt: prompt,
        weapons: weapons,
        defaultWeapon: defaultWeapon,
        defaultModifier: outnumberedMod,
        modifierType: "Defense",
    };
    const dialogResult = await selectWeaponDialog(options);

    if (!dialogResult) return null;

    let effDML;
    const defWeapon = defToken.actor.itemTypes.weapongear.find(
        (w) => w.name === dialogResult.weapon,
    );
    if (defWeapon) {
        effDML = defWeapon.system.defenseMasteryLevel;
    } else {
        effDML = 5;
    }

    // If attacking weapon is a missile and defending weapon is not
    // a sheild, then it will defend at 1/2 DML.
    if (type === "missile") {
        if (!shields.some((s) => s.name === dialogResult.weapon.name)) {
            effDML = missileHalvedEml(effDML);
        }
    }

    const defRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: dialogResult.addlModifier,
        target: effDML,
    });

    await showDice3d(atkRoll.rollObj, { colorset: "glitterparty" });
    await showDice3d(defRoll.rollObj, { colorset: "bloodmoon" });

    const atkResult = rollResultCode(atkRoll);
    const defResult = rollResultCode(defRoll);

    let combatResult;
    if (type === "melee") {
        combatResult = meleeCombatResult(atkResult, defResult, "block", impactMod);
    } else {
        combatResult = missileCombatResult(atkResult, defResult, "block", impactMod);
    }

    let atkImpactRoll = null;
    if (combatResult.outcome.atkDice) {
        atkImpactRoll = await new Roll(`${combatResult.outcome.atkDice}d6`).evaluate();
    }

    // If there was a block, check whether a weapon broke
    let weaponBroke = { attackWeaponBroke: false, defendWeaponBroke: false };
    if (game.settings.get("hm3", "weaponDamage") && combatResult.outcome.block) {
        weaponBroke = await checkWeaponBreak(atkWeapon, defWeapon);

        // If either of the weapons has broken, then mark the appropriate
        // weapon as "unequipped"

        if (weaponBroke.attackWeaponBroke) {
            const item = atkToken.actor.items.get(atkWeapon.id);
            await item.update({ "system.isEquipped": false });
        }

        if (weaponBroke.defendWeaponBroke) {
            const item = defToken.actor.items.get(defWeapon.id);
            await item.update({ "system.isEquipped": false });
        }
    }

    const chatData = {
        title: `Attack Result`,
        attacker: atkToken.name,
        atkTokenId: atkToken.id,
        defender: defToken.name,
        defTokenId: defToken.id,
        outnumbered:
            defToken.actor?.system?.eph?.outnumbered > 1 ?
                defToken.actor.system.eph.outnumbered
            :   null,
        mlType: "DML",
        attackWeapon: weaponName,
        defendWeapon: defWeapon ? defWeapon.name : "",
        effAML: effAML,
        effDML: effDML + dialogResult.addlModifier,
        defense: `Block w/ ${dialogResult.weapon}`,
        addlModifierAbs: Math.abs(dialogResult.addlModifier),
        addlModifierSign: dialogResult.addlModifier < 0 ? "-" : "+",
        origEML: effDML,
        effEML: effDML + dialogResult.addlModifier,
        attackRoll: atkRoll.rollObj.total,
        atkIsCritical: atkRoll.isCritical,
        atkIsSuccess: atkRoll.isSuccess,
        atkRollResult: atkRoll.description,
        defenseRoll: defRoll.rollObj.total,
        defIsCritical: defRoll.isCritical,
        defIsSuccess: defRoll.isSuccess,
        defRollResult: defRoll.description,
        resultDesc: combatResult.desc,
        hasAttackHit: combatResult.outcome.atkDice,
        addlWeaponImpact: 0, // in future, maybe ask this in dialog?
        weaponImpact: impactMod,
        impactRoll: atkImpactRoll ? atkImpactRoll.dice[0].values.join(" + ") : null,
        totalImpact: atkImpactRoll ? atkImpactRoll.total + parseInt(impactMod) : 0,
        atkAim: aim,
        atkAspect: aspect,
        dta: combatResult.outcome.dta,
        atkWeaponBroke: weaponBroke.attackWeaponBroke,
        defWeaponBroke: weaponBroke.defendWeaponBroke,
        isAtkStumbleRoll: combatResult.outcome.atkStumble,
        isAtkFumbleRoll: combatResult.outcome.atkFumble,
        isDefStumbleRoll: combatResult.outcome.defStumble,
        isDefFumbleRoll: combatResult.outcome.defFumble,
        visibleAtkActorId: atkToken.actor.id,
        visibleDefActorId: defToken.actor.id,
    };

    let chatTemplate = "systems/hm3/templates/chat/attack-result-card.html";

    const html = await foundry.applications.handlebars.renderTemplate(chatTemplate, chatData);

    let messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
    };
    if (combatResult.outcome.atkDice) {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.ROLL;
        messageData.sound = CONFIG.sounds.dice;
        messageData.rolls = [atkImpactRoll];
    } else {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    }

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);
    if (!combatResult.outcome.atkDice && game.settings.get("hm3", "combatAudio")) {
        foundry.audio.AudioHelper.play(
            { src: "systems/hm3/audio/shield-bash.ogg", autoplay: true, loop: false },
            true,
        );
    }

    return chatData;
}

/**
 * Logs one debug line for a weapon break roll: whether the Weapon Damage rule is
 * enabled, the formula, the dice results and the outcome.
 *
 * @param {boolean} ruleEnabled Whether the Weapon Damage setting is on
 * @param {string} weaponName Name of the weapon checked
 * @param {Roll} roll Evaluated break roll
 * @param {number} weaponQuality Quality of the weapon checked
 * @param {boolean} broke Whether the weapon broke
 */
export function logWeaponBreakRoll(ruleEnabled, weaponName, roll, weaponQuality, broke) {
    const dice = roll.dice[0].values.join(" + ");
    console.debug(
        `HM3 | Weapon Damage rule enabled: ${ruleEnabled}; ${weaponName}: formula ${roll.formula}, ` +
            `dice ${dice} = ${roll.total} against quality ${weaponQuality}, weapon broke: ${broke}`,
    );
}

export async function checkWeaponBreak(atkWeapon, defWeapon) {
    const atkToken = atkWeapon?.parent?.token;
    const defToken = defWeapon?.parent?.token;

    if (!atkWeapon || !atkToken) {
        console.error(`Attack weapon was not specified`);
        return { attackWeaponBroke: false, defendWeaponBroke: false };
    }

    if (!defWeapon || !defToken) {
        console.error(`Defend weapon was not specified`);
        return { attackWeaponBroke: false, defendWeaponBroke: false };
    }

    // Weapon Break Check
    let atkWeaponBroke = false;
    let defWeaponBroke = false;

    const atkWeaponQuality = atkWeapon.system.weaponQuality;
    const defWeaponQuality = defWeapon.system.weaponQuality;

    const atkBreakRoll = await new Roll("3d6").evaluate();
    const defBreakRoll = await new Roll("3d6").evaluate();

    if (atkWeaponQuality <= defWeaponQuality) {
        // Check attacker first, then defender
        atkWeaponBroke = atkBreakRoll.total > atkWeaponQuality;
        defWeaponBroke = !atkWeaponBroke && defBreakRoll.total > defWeaponQuality;
    } else {
        // Check defender first, then attacker
        defWeaponBroke = defBreakRoll.total > defWeaponQuality;
        atkWeaponBroke = !defWeaponBroke && atkBreakRoll.total > atkWeaponQuality;
    }

    const ruleEnabled = game.settings.get("hm3", "weaponDamage");
    logWeaponBreakRoll(ruleEnabled, atkWeapon.name, atkBreakRoll, atkWeaponQuality, atkWeaponBroke);
    logWeaponBreakRoll(ruleEnabled, defWeapon.name, defBreakRoll, defWeaponQuality, defWeaponBroke);

    const chatData = {};

    const messageData = {
        author: game.user.id,
        style: CONST.CHAT_MESSAGE_STYLES.ROLL,
        sound: CONFIG.sounds.dice,
    };

    const chatTemplate = "systems/hm3/templates/chat/weapon-break-card.html";

    // Prepare and generate Attack Weapon Break chat message

    chatData.tokenName = atkToken.name;
    chatData.weaponName = atkWeapon.name;
    chatData.weaponQuality = atkWeapon.system.weaponQuality;
    chatData.weaponBroke = atkWeaponBroke;
    chatData.rollValue = atkBreakRoll.total;
    chatData.actorId = atkWeapon.parent;
    chatData.title = "Attack Weapon Break Check";

    let html = await foundry.applications.handlebars.renderTemplate(chatTemplate, chatData);

    messageData.content = html.trim();
    messageData.speaker = ChatMessage.getSpeaker({ token: defToken.document });
    messageData.rolls = [atkBreakRoll];

    const messageOptions = {};

    await ChatMessage.create(messageData, messageOptions);

    // Prepare and generate Defend Weapon Break chat message

    chatData.tokenName = defToken.name;
    chatData.weaponName = defWeapon.name;
    chatData.weaponQuality = defWeapon.system.weaponQuality;
    chatData.weaponBroke = defWeaponBroke;
    chatData.rollValue = defBreakRoll.total;
    chatData.actorId = defWeapon.parent;
    chatData.title = "Defend Weapon Break Check";

    html = await foundry.applications.handlebars.renderTemplate(chatTemplate, chatData);

    messageData.content = html.trim();
    messageData.speaker = ChatMessage.getSpeaker({ token: defToken.document });
    messageData.rolls = [defBreakRoll];

    await ChatMessage.create(messageData, messageOptions);

    return { attackWeaponBroke: atkWeaponBroke, defendWeaponBroke: defWeaponBroke };
}

/**
 * Resume the attack with the defender performing the "Ignore" defense.
 *
 * @param {*} atkToken Token representing the attacker
 * @param {*} defToken Token representing the defender
 * @param {*} type Type of attack: "melee" or "missile"
 * @param {*} weaponName Name of the weapon the attacker is using
 * @param {*} effAML The effective AML (Attack Mastery Level) of the attacker after modifiers applied
 * @param {*} aim Attack aim ("High", "Mid", "Low")
 * @param {*} aspect Weapon aspect ("Blunt", "Edged", "Piercing")
 * @param {*} impactMod Additional modifier to impact
 */
export async function ignoreResume(
    atkToken,
    defToken,
    type,
    weaponName,
    effAML,
    aim,
    aspect,
    impactMod,
) {
    if (!isValidToken(atkToken) || !isValidToken(defToken)) return null;
    if (!defToken.isOwner) {
        ui.notifications.warn(
            `You do not have permissions to perform this operation on ${defToken.name}`,
        );
        return null;
    }

    const speaker = ChatMessage.getSpeaker({ token: atkToken.document });

    const atkRoll = await DiceHM3.rollTest({
        data: {},
        diceSides: 100,
        diceNum: 1,
        modifier: 0,
        target: effAML,
    });

    const effDML = 0;

    await showDice3d(atkRoll.rollObj, { colorset: "glitterparty" });

    const atkResult = rollResultCode(atkRoll);
    let combatResult;
    if (type === "melee") {
        combatResult = meleeCombatResult(atkResult, null, "ignore", impactMod);
    } else {
        combatResult = missileCombatResult(atkResult, null, "ignore", impactMod);
    }

    let atkImpactRoll = null;
    if (combatResult.outcome.atkDice) {
        atkImpactRoll = await new Roll(`${combatResult.outcome.atkDice}d6`).evaluate();
    }

    const chatData = {
        title: `Attack Result`,
        attacker: atkToken.name,
        atkTokenId: atkToken.id,
        defender: defToken.name,
        defTokenId: defToken.id,
        mlType: "AML",
        attackWeapon: weaponName,
        effAML: effAML,
        defense: "Ignore",
        effDML: 0,
        attackRoll: atkRoll.rollObj.total,
        atkRollResult: atkRoll.description,
        defenseRoll: 0,
        defRollResult: "",
        resultDesc: combatResult.desc,
        hasAttackHit: combatResult.outcome.atkDice,
        addlWeaponImpact: 0, // in future, maybe ask this in dialog?
        weaponImpact: impactMod,
        impactRoll: atkImpactRoll ? atkImpactRoll.dice[0].values.join(" + ") : null,
        totalImpact: atkImpactRoll ? atkImpactRoll.total + parseInt(impactMod) : 0,
        atkAim: aim,
        atkAspect: aspect,
        dta: combatResult.outcome.dta,
        isAtkStumbleRoll: combatResult.outcome.atkStumble,
        isAtkFumbleRoll: combatResult.outcome.atkFumble,
        isDefStumbleRoll: combatResult.outcome.defStumble,
        isDefFumbleRoll: combatResult.outcome.defFumble,
        visibleAtkActorId: atkToken.actor.id,
        visibleDefActorId: defToken.actor.id,
    };

    let chatTemplate = "systems/hm3/templates/chat/attack-result-card.html";

    const html = await foundry.applications.handlebars.renderTemplate(chatTemplate, chatData);

    let messageData = {
        author: game.user.id,
        speaker: speaker,
        content: html.trim(),
    };
    if (combatResult.outcome.atkDice) {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.ROLL;
        messageData.sound = CONFIG.sounds.dice;
        messageData.rolls = [atkImpactRoll];
    } else {
        messageData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    }

    const messageOptions = {};

    // Create a chat message
    await ChatMessage.create(messageData, messageOptions);

    return chatData;
}

/**
 * Returns a structure specifying the default aspect for a weapon, as well as the
 * impact values for all other aspects.  The default aspect is always the aspect
 * with the greatest impact.
 *
 * @param {*} weapon Name of weapon
 * @param {*} items List of items containing 'weapongear' items.
 */
function calcWeaponAspect(weapon) {
    return weaponAspects(weapon.system);
}

/**
 * Matches a string that is a document UUID rather than an item name.
 */
const DOCUMENT_UUID = /^(?:Actor|Item|Scene|Compendium)\.\S+/;

/**
 * Finds an Item by name or UUID. If name is provided, searches within the specified actor.
 *
 * @param {*} itemName Either an Item or a string formatted as a UUID
 * @param {*} type The type of Item (e.g., "missilegear")
 * @param {*} actor The actor containing the items to search
 */
export async function getItem(itemName, type, actor) {
    if (!itemName) {
        ui.notifications.warn("No item name was specified. You must specify an item name.");
        return null;
    }

    let item = await fromUuid(itemName);

    if (!item && DOCUMENT_UUID.test(itemName)) {
        warnMissingReference(type, itemName, { notify: true, once: false });
        return null;
    }

    if (!item) {
        if (!actor || typeof actor !== "object") {
            ui.notifications.warn("No actor was selected. You must select an actor.");
            return null;
        }

        const lcItemName = itemName.toLowerCase();
        const items =
            actor ?
                actor.items.filter((i) => i.type === type && i.name.toLowerCase() === lcItemName)
            :   [];
        if (items.length > 1) {
            ui.notifications.warn(
                `Your controlled Actor ${actor.name} has more than one ${type} with name ${itemName}. The first matched ${type} will be chosen.`,
            );
        } else if (items.length === 0) {
            ui.notifications.warn(
                `Your controlled Actor does not have a ${type} named ${itemName}`,
            );
            return null;
        }
        item = items[0];
    }

    if (!item) {
        ui.notifications.warn(`The item ${itemName} was not found`);
        return null;
    }

    return item;
}

function measureMeleeReach(sourceToken, targetToken) {
    const gridded = typeof canvas !== "undefined" && canvas?.grid?.isGridless === false;
    if (typeof canvas !== "undefined" && canvas?.scene?.getFlag("hm3", "isTotm"))
        return { gridded, within: true };
    const source = canvas?.tokens?.get?.(sourceToken.id);
    const target = canvas?.tokens?.get?.(targetToken.id);
    if (gridded) {
        const sourceOffsets = source?.document?.getOccupiedGridSpaceOffsets?.(
            source.document._source,
        );
        const targetOffsets = target?.document?.getOccupiedGridSpaceOffsets?.(
            target.document._source,
        );
        if (
            !sourceOffsets?.length ||
            !targetOffsets?.length ||
            !canvas.grid.getCenterPoint ||
            !canvas.grid.measurePath
        )
            return { gridded, within: null };
        let minimum = Infinity;
        for (const sourceOffset of sourceOffsets) {
            for (const targetOffset of targetOffsets) {
                const spaces = canvas.grid.measurePath([
                    canvas.grid.getCenterPoint(sourceOffset),
                    canvas.grid.getCenterPoint(targetOffset),
                ])?.spaces;
                if (Number.isFinite(spaces) && spaces >= 0) minimum = Math.min(minimum, spaces);
            }
        }
        return { gridded, within: Number.isFinite(minimum) ? minimum <= 1 : null };
    }
    const distance = measureTargetDistance(sourceToken, targetToken).distance;
    const size = canvas?.grid?.size;
    const sceneDistance = canvas?.scene?.grid?.distance;
    const sourceWidth = source?.document?.width;
    const sourceHeight = source?.document?.height;
    const targetWidth = target?.document?.width;
    const targetHeight = target?.document?.height;
    if (
        distance === null ||
        !Number.isFinite(size) ||
        size <= 0 ||
        !Number.isFinite(sceneDistance) ||
        sceneDistance <= 0 ||
        ![sourceWidth, sourceHeight, targetWidth, targetHeight].every(
            (dimension) => Number.isFinite(dimension) && dimension > 0,
        )
    )
        return { gridded, within: null };
    const dx = Math.abs(source.center.x - target.center.x);
    const dy = Math.abs(source.center.y - target.center.y);
    const centerPixels = Math.hypot(dx, dy);
    const gapX = Math.max(0, dx - ((sourceWidth + targetWidth) * size) / 2);
    const gapY = Math.max(0, dy - ((sourceHeight + targetHeight) * size) / 2);
    const edgeDistance = centerPixels > 0 ? (Math.hypot(gapX, gapY) * distance) / centerPixels : 0;
    return { gridded, within: edgeDistance <= 5 + 1e-9 };
}

/** Calculate the distance in feet, or return null when it cannot be measured. */
export function rangeToTarget(sourceToken, targetToken) {
    return measureTargetDistance(sourceToken, targetToken).distance;
}

function measureTargetDistance(sourceToken, targetToken) {
    const unavailable = { status: "unavailable", distance: null };
    if (typeof canvas === "undefined" || !canvas?.scene) return unavailable;
    if (canvas.scene.getFlag("hm3", "isTotm")) return { status: "totm", distance: 0 };
    if (!sourceToken || !targetToken || !canvas.scene.grid) return unavailable;

    const units = String(canvas.scene.grid.units ?? "")
        .trim()
        .toLowerCase();
    const factors = {
        ft: 1,
        "ft.": 1,
        foot: 1,
        feet: 1,
        "'": 1,
        "′": 1,
        m: 1 / 0.3048,
        meter: 1 / 0.3048,
        meters: 1 / 0.3048,
        metre: 1 / 0.3048,
        metres: 1 / 0.3048,
        cm: 1 / 30.48,
        centimeter: 1 / 30.48,
        centimeters: 1 / 30.48,
        centimetre: 1 / 30.48,
        centimetres: 1 / 30.48,
        km: 1000 / 0.3048,
        kilometer: 1000 / 0.3048,
        kilometers: 1000 / 0.3048,
        kilometre: 1000 / 0.3048,
        kilometres: 1000 / 0.3048,
        yd: 3,
        yard: 3,
        yards: 3,
        mi: 5280,
        mile: 5280,
        miles: 5280,
    };
    const factor = Object.hasOwn(factors, units) ? factors[units] : undefined;
    if (factor === undefined) return { status: "units", distance: null };
    const source = canvas.tokens?.get?.(sourceToken.id);
    const target = canvas.tokens?.get?.(targetToken.id);
    if (!source?.center || !target?.center || !canvas.grid?.measurePath) return unavailable;
    const distance = canvas.grid.measurePath([source.center, target.center])?.distance;
    return Number.isFinite(distance) && distance >= 0 ?
            { status: "measured", distance: distance * factor }
        :   unavailable;
}

/**
 * Optionally hide the display of chat card action buttons which cannot be performed by the user
 */
export const displayChatActionButtons = function (message, html, data) {
    // `html` is an HTMLElement: the renderChatMessageHTML hook replaced the
    // jQuery-passing renderChatMessage in v13.
    const chatCard = html.querySelector(".hm3.chat-card");
    if (!chatCard) return;

    // If the user is the GM, proceed
    if (game.user.isGM) return;

    // Otherwise conceal action buttons
    for (const btn of chatCard.querySelectorAll("button[data-action]")) {
        const actor =
            btn.dataset.visibleActorId ? game.actors.get(btn.dataset.visibleActorId) : null;
        if (!actor || !actor.isOwner) {
            btn.style.display = "none";
        }
    }
};
