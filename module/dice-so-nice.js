// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Shows an evaluated roll as Dice So Nice 3D dice on every connected client.
 *
 * Only rolls that have no chat message of their own come here, such as the
 * attack and defense tests of a combat exchange. A chat message carrying the
 * roll in `rolls` is animated by Dice So Nice itself, so passing that roll as
 * well shows the dice twice.
 *
 * The animation is decoration: when the module is inactive, its API is
 * missing, or the call throws or rejects, this resolves `false` and the
 * caller's roll goes on as if the module were absent.
 *
 * @param {Roll|null|undefined} roll An evaluated roll.
 * @param {object} [options]
 * @param {string} [options.colorset] A Dice So Nice colorset applied to every
 *   die of the roll, such as `"glitterparty"`.
 * @returns {Promise<boolean>} Whether Dice So Nice reports that it showed the dice.
 */
export async function showDice3d(roll, { colorset } = {}) {
    const dice3d = globalThis.game?.dice3d;
    if (!roll || typeof dice3d?.showForRoll !== "function") return false;
    try {
        if (colorset) {
            for (const die of roll.dice ?? []) {
                if (die?.options) die.options.colorset = colorset;
            }
        }
        return Boolean(await dice3d.showForRoll(roll, globalThis.game.user, true));
    } catch (err) {
        console.warn("HM3 | Dice So Nice could not show a roll:", err);
        return false;
    }
}
