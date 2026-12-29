// This file is part of HeroicLands.
// Copyright (c) 2024-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { warnMissingReference } from "./missing-refs.js";

export class HarnMasterCombat extends Combat {
    /**
     * HarnMaster requires that we re-determine initiative each round, since penalties affecting
     * initiative may change during the course of combat.
     *
     * @override
     */
    async nextRound() {
        const combatantIds = this.combatants.map((c) => c.id);
        await this.rollInitiative(combatantIds);
        return super.nextRound();
    }
}

/**
 * The initiative a new combatant starts with: its token's actor's Initiative
 * mastery level. HM3 rolls no die for initiative.
 *
 * @param {{tokenId: string}} combatant The combatant's creation data
 * @param {{get: (id: string) => object|undefined}} tokens The canvas tokens
 * @returns {number|undefined} `undefined`, after a warning, when the token or
 *   its actor cannot be found; Foundry then leaves the initiative unset.
 */
export function combatantInitiative(combatant, tokens) {
    const token = tokens?.get(combatant.tokenId);
    if (!token) {
        warnMissingReference("token for a new combatant", combatant.tokenId ?? "", { once: false });
        return undefined;
    }
    if (!token.actor) {
        warnMissingReference(`actor for ${token.name}`, token.document?.actorId ?? "", {
            once: false,
        });
        return undefined;
    }
    return token.actor.system?.initiative;
}
