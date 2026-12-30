// This file is part of HeroicLands.
// Copyright (c) 2024-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { HarnMasterBaseActorSheet } from "./base-actor-sheet.js";

/** Set movement to automatic or to base Agility multiplied by five. */
export async function changeMovementMode(event, actor) {
    const select = event.target;
    if (!select.matches("select.move-mode")) return;
    event.stopImmediatePropagation();
    const automatic = select.value === "automatic";
    select.disabled = true;
    try {
        await actor.update({
            "system.move.base":
                automatic ? null : Number(actor.system.abilities.agility.base ?? 0) * 5,
        });
    } finally {
        select.value = actor.system.move.base == null ? "automatic" : "manual";
        select.disabled = false;
    }
}

/** Character sheet extending the base actor sheet. */
export class HarnMasterCharacterSheet extends HarnMasterBaseActorSheet {
    /**
     * ApplicationV2 merges DEFAULT_OPTIONS up the prototype chain, so this only
     * contributes what it adds to the base sheet's.
     * @override
     */
    static DEFAULT_OPTIONS = {
        classes: ["character"],
        position: { width: 780, height: 640 },
    };

    /**
     * The base sheet's `_configureRenderParts` chooses between these according
     * to whether the viewer only has limited permission.
     * @override
     */
    static TEMPLATES = {
        full: "systems/hm3/templates/actor/character-sheet.html",
        limited: "systems/hm3/templates/actor/character-limited.html",
    };

    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        context.moveAutomatic = this.actor.system.move.base == null;
        context.automaticMove = Number(this.actor.system.abilities.agility.base ?? 0) * 5;
        return context;
    }

    async _onRender(context, options) {
        await super._onRender(context, options);
        if (!this.isEditable) return;
        this.element.removeEventListener("change", this.#onMovementMode, true);
        this.element.addEventListener("change", this.#onMovementMode, true);
    }

    #onMovementMode = (event) => {
        void changeMovementMode(event, this.actor).catch((error) => {
            ui.notifications.error(error.message);
        });
    };
}
