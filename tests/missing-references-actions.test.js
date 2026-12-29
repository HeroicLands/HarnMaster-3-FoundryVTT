// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetMissingReferenceWarnings } from "../module/missing-refs.js";

/**
 * A roll, macro or sheet control whose reference does not resolve does
 * nothing, returns, and warns once naming the reference. Nothing throws.
 */

const d100StdRoll = vi.fn();
const missileDamageRoll = vi.fn();
vi.mock("../module/dice-hm3.js", () => ({
    DiceHM3: { d100StdRoll, d6Roll: vi.fn(), missileDamageRoll },
}));

let macros;
let actor;
let skill;

beforeAll(async () => {
    globalThis.Actor = class {};
    globalThis.foundry = {
        applications: {
            api: { HandlebarsApplicationMixin: (base) => base, DialogV2: { wait: vi.fn() } },
            sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
        },
    };
    macros = await import("../module/macros.js");
});

beforeEach(() => {
    resetMissingReferenceWarnings();
    skill = {
        id: "k1",
        name: "Climbing",
        type: "skill",
        system: { improveFlag: false },
        update: vi.fn(),
    };
    actor = Object.assign(Object.create(globalThis.Actor.prototype), {
        id: "a1",
        uuid: "Actor.a1",
        name: "Aldric",
        isOwner: true,
        isToken: false,
        system: { universalPenalty: 0, physicalPenalty: 0, eph: {} },
    });
    actor.items = [skill];
    skill.actor = actor;
    skill.parent = actor;
    globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn() } };
    globalThis.ChatMessage = { getSpeaker: vi.fn(() => ({ alias: "Aldric" })) };
    globalThis.Hooks = { call: vi.fn(() => true) };
    globalThis.game = {
        actors: { get: () => undefined },
        macros: { getName: () => null },
        user: { isGM: false, targets: new Set() },
    };
    globalThis.canvas = { tokens: { get: () => undefined } };
    globalThis.fromUuid = vi.fn(async () => null);
    globalThis.fromUuidSync = vi.fn(() => null);
});

afterEach(() => {
    for (const key of [
        "ui",
        "ChatMessage",
        "Hooks",
        "game",
        "canvas",
        "fromUuid",
        "fromUuidSync",
    ]) {
        delete globalThis[key];
    }
    vi.clearAllMocks();
});

/** The notifications that name a reference. */
function warningsNaming(reference) {
    return ui.notifications.warn.mock.calls.filter(([m]) => String(m).includes(reference));
}

describe("rolls", () => {
    it("a skill roll from a hotbar macro whose item is gone warns once and rolls nothing", async () => {
        await expect(macros.skillRoll("Actor.a1.Item.gone")).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.a1.Item.gone")).toHaveLength(1);
        expect(d100StdRoll).not.toHaveBeenCalled();
    });

    it("a skill roll by a name the actor lacks warns once and rolls nothing", async () => {
        await expect(macros.skillRoll("Riding", false, actor)).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Riding")).toHaveLength(1);
        expect(d100StdRoll).not.toHaveBeenCalled();
    });

    it("a spell whose convocation is missing is not cast and warns once", async () => {
        const spell = {
            name: "Fireball",
            type: "spell",
            actor,
            system: { convocation: "Peleahn", skillMissing: true },
        };
        fromUuid.mockResolvedValue(spell);
        await expect(macros.castSpellRoll("Actor.a1.Item.p1")).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Peleahn")).toHaveLength(1);
        expect(d100StdRoll).not.toHaveBeenCalled();
    });

    it("an ability roll whose speaking token is gone warns once and rolls nothing", async () => {
        ChatMessage.getSpeaker.mockReturnValue({ scene: "s1", token: "t9" });
        await expect(macros.testAbilityD6Roll("strength")).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming('"t9"')).toHaveLength(1);
    });

    /** An actor with ability scores whose d6 rolls are recorded. */
    async function abilityActor(id, name) {
        const { DiceHM3 } = await import("../module/dice-hm3.js");
        DiceHM3.d6Roll.mockResolvedValue(null);
        const rolled = Object.assign(Object.create(globalThis.Actor.prototype), {
            id,
            uuid: `Actor.${id}`,
            name,
            isOwner: true,
            isToken: false,
            runCustomMacro: vi.fn(),
            system: { abilities: { strength: { effective: 12 } } },
        });
        return { rolled, d6Roll: DiceHM3.d6Roll };
    }

    it("an ability roll whose speaking token is gone does not fall back to the base actor", async () => {
        const { rolled: base, d6Roll } = await abilityActor("a2", "Brin");
        ChatMessage.getSpeaker.mockReturnValue({ scene: "s1", token: "t9", actor: "a2" });
        game.actors.get = (id) => (id === "a2" ? base : undefined);
        game.scenes = { get: () => ({ tokens: new Map() }) };
        await expect(macros.testAbilityD6Roll("strength")).resolves.toBeNull();
        expect(d6Roll).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming('"t9"')).toHaveLength(1);
    });

    it("an ability roll uses the speaking token's actor from the token's scene", async () => {
        const { rolled: tokenActor, d6Roll } = await abilityActor("a3", "Brin's token");
        ChatMessage.getSpeaker.mockReturnValue({ scene: "s1", token: "t1", actor: "a2" });
        game.scenes = {
            get: (id) =>
                id === "s1" ? { tokens: new Map([["t1", { actor: tokenActor }]]) } : null,
        };
        await macros.testAbilityD6Roll("strength");
        expect(d6Roll).toHaveBeenCalledWith(expect.objectContaining({ actor: "a3" }));
        expect(ui.notifications.warn).not.toHaveBeenCalled();
    });

    it("an ability roll naming an ability the actor lacks warns once, naming it", async () => {
        const { rolled, d6Roll } = await abilityActor("a2", "Brin");
        await expect(macros.testAbilityD6Roll("luck", false, rolled)).resolves.toBeNull();
        await expect(macros.testAbilityD100Roll("luck", false, rolled)).resolves.toBeNull();
        expect(d6Roll).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(2);
        expect(warningsNaming('"luck"')).toHaveLength(2);
    });

    it("a roll for an actor UUID that is gone warns once and does not use the item's actor", async () => {
        fromUuid.mockImplementation(async (uuid) => (uuid === "Actor.a1.Item.k1" ? skill : null));
        await expect(macros.skillRoll("Actor.a1.Item.k1", false, "Actor.gone")).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.gone")).toHaveLength(1);
        expect(d100StdRoll).not.toHaveBeenCalled();
    });

    it("a missile damage roll for an actor UUID that is gone does not use the missile's actor", async () => {
        const missile = {
            id: "m1",
            name: "Arrow",
            type: "missilegear",
            actor,
            parent: actor,
            system: { weaponAspect: "Point", impact: {}, notes: "" },
        };
        actor.items = [skill, missile];
        fromUuid.mockImplementation(async (uuid) => (uuid === "Actor.a1.Item.m1" ? missile : null));
        await expect(
            macros.missileDamageRoll("Actor.a1.Item.m1", null, "Actor.gone"),
        ).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.gone")).toHaveLength(1);
        expect(Hooks.call).not.toHaveBeenCalled();
        expect(missileDamageRoll).not.toHaveBeenCalled();
    });

    it("a standalone item UUID that is gone is not looked up as a name", async () => {
        const named = { name: "Item.gone", type: "skill", actor, system: {} };
        actor.items = [named];
        await expect(macros.skillRoll("Item.gone", false, actor)).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Item.gone")).toHaveLength(1);
        expect(d100StdRoll).not.toHaveBeenCalled();
    });
});

describe("skill and missile macros", () => {
    it("sets the development flag on a skill the actor has", async () => {
        await expect(macros.setSkillDevelopmentFlag("Climbing", actor)).resolves.toBe(true);
        expect(skill.update).toHaveBeenCalledWith({ "system.improveFlag": true });
    });

    it("warns once when the skill is missing", async () => {
        await expect(macros.setSkillDevelopmentFlag("Riding", actor)).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Riding")).toHaveLength(1);
    });

    it("changes the quantity of a missile the actor has", async () => {
        const arrows = {
            id: "m1",
            name: "Arrows",
            type: "missilegear",
            system: { quantity: 5 },
            update: vi.fn(),
        };
        arrows.parent = actor;
        arrows.actor = actor;
        actor.items = [arrows];
        await expect(macros.changeMissileQuanity("Arrows", "-1", actor)).resolves.toBe(true);
        expect(arrows.update).toHaveBeenCalledWith({ "system.quantity": 4 });
    });

    it("does not change a missile found by UUID on another actor", async () => {
        const other = { uuid: "Actor.a2", name: "Brin", isOwner: true };
        const arrows = {
            id: "m1",
            name: "Arrows",
            type: "missilegear",
            actor: other,
            parent: other,
            system: { quantity: 5 },
            update: vi.fn(),
        };
        fromUuid.mockImplementation(async (uuid) => (uuid === "Actor.a2.Item.m1" ? arrows : null));
        await expect(
            macros.changeMissileQuanity("Actor.a2.Item.m1", "-1", actor),
        ).resolves.toBeNull();
        expect(arrows.update).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
    });

    it("does not change an item of another type found by UUID", async () => {
        fromUuid.mockImplementation(async (uuid) => (uuid === "Actor.a1.Item.k1" ? skill : null));
        await expect(
            macros.changeMissileQuanity("Actor.a1.Item.k1", "-1", actor),
        ).resolves.toBeNull();
        expect(skill.update).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
    });

    it("does not set the flag for an actor UUID that is gone, even when the skill resolves", async () => {
        fromUuid.mockImplementation(async (uuid) => (uuid === "Actor.a1.Item.k1" ? skill : null));
        await expect(
            macros.setSkillDevelopmentFlag("Actor.a1.Item.k1", "Actor.gone"),
        ).resolves.toBeNull();
        expect(skill.update).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.gone")).toHaveLength(1);
    });

    it("warns once when the missile is missing", async () => {
        await expect(macros.changeMissileQuanity("Bolts", "-1", actor)).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Bolts")).toHaveLength(1);
    });
});

describe("hotbar weapon macros", () => {
    it("asks nothing and warns once when the weapon is gone", async () => {
        fromUuid.mockResolvedValue({
            uuid: "Actor.a1.Item.w1",
            name: "Broadsword",
            type: "weapongear",
            system: {},
        });
        expect(macros.createHM3Macro({ type: "Item", uuid: "Actor.a1.Item.w1" }, 1)).toBe(false);
        await vi.waitFor(() => expect(ui.notifications.warn).toHaveBeenCalledTimes(1));
        expect(warningsNaming("Actor.a1.Item.w1")).toHaveLength(1);
        expect(foundry.applications.api.DialogV2.wait).not.toHaveBeenCalled();
    });
});

describe("hotbar item macros", () => {
    it("warns once naming the UUID when the dropped item is gone", async () => {
        expect(macros.createHM3Macro({ type: "Item", uuid: "Actor.a1.Item.gone" }, 1)).toBe(false);
        await vi.waitFor(() => expect(ui.notifications.warn).toHaveBeenCalledTimes(1));
        expect(warningsNaming("Actor.a1.Item.gone")).toHaveLength(1);
    });
});

describe("automated combat", () => {
    /** A combatant the user may act for, with one target selected. */
    function combatReady() {
        const token = { id: "t1", name: "Aldric", actor };
        game.user.targets = new Set([{ id: "t2", name: "Brin" }]);
        return token;
    }

    it("stops a melee attack whose named weapon is gone, warning once", async () => {
        const token = combatReady();
        await expect(
            macros.weaponAttack("Actor.a1.Item.gone", false, token, true),
        ).resolves.toBeNull();
        expect(Hooks.call).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.a1.Item.gone")).toHaveLength(1);
    });

    it("stops a missile attack whose named missile is gone, warning once", async () => {
        const token = combatReady();
        await expect(
            macros.missileAttack("Actor.a1.Item.gone", false, token, true),
        ).resolves.toBeNull();
        expect(Hooks.call).not.toHaveBeenCalled();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("Actor.a1.Item.gone")).toHaveLength(1);
    });

    it("refuses an attack whose combatant token is gone, warning once", async () => {
        game.combat = { combatants: [{}], combatant: { tokenId: "t9", token: null, actor: null } };
        await expect(macros.weaponAttack()).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming('"t9"')).toHaveLength(1);
    });

    it("refuses an attack whose combatant actor is gone, warning once", async () => {
        game.combat = {
            combatants: [{}],
            combatant: { actorId: "a9", token: { id: "t1", name: "Ghost" }, actor: null },
        };
        await expect(macros.weaponAttack()).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming('"a9"')).toHaveLength(1);
    });
});

describe("actor sheet controls", () => {
    let Sheet;

    beforeAll(async () => {
        ({ HarnMasterBaseActorSheet: Sheet } = await import("../module/actor/base-actor-sheet.js"));
    });

    function control(itemId) {
        return { dataset: { journalEntry: "Combat" }, closest: () => ({ dataset: { itemId } }) };
    }

    it("a toggle on a row whose item is gone does nothing and warns once", () => {
        const sheet = Object.assign(Object.create(Sheet.prototype), {
            actor: { name: "Aldric", items: new Map() },
        });
        for (const handler of ["_onToggleCarry", "_onToggleEquip", "_onToggleImprove"]) {
            ui.notifications.warn.mockClear();
            expect(sheet[handler]({ preventDefault() {} }, control("gone"))).toBeNull();
            expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
            expect(warningsNaming('"gone"')).toHaveLength(1);
        }
    });

    it("a roll or edit control on a row whose item is gone does nothing and warns once", () => {
        const sheet = Object.assign(Object.create(Sheet.prototype), {
            actor: { name: "Aldric", items: new Map() },
        });
        const handlers = sheet._clickHandlers();
        for (const selector of [".item-edit", ".skill-roll", ".melee-weapon-attack"]) {
            ui.notifications.warn.mockClear();
            handlers[selector]({ shiftKey: false }, control("gone"));
            expect(ui.notifications.warn, selector).toHaveBeenCalledTimes(1);
            expect(warningsNaming('"gone"'), selector).toHaveLength(1);
        }
        expect(d100StdRoll).not.toHaveBeenCalled();
    });

    it("the help link warns once when the help pack is missing", async () => {
        game.packs = { get: () => undefined };
        await expect(
            Sheet.prototype._onMoreInfo({ preventDefault() {} }, control()),
        ).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming("hm3.system-help")).toHaveLength(1);
    });

    it("the help link warns once when the help entry is missing", async () => {
        game.packs = { get: () => ({ getDocuments: async () => [{ name: "Other" }] }) };
        await expect(
            Sheet.prototype._onMoreInfo({ preventDefault() {} }, control()),
        ).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(warningsNaming('"Combat"')).toHaveLength(1);
    });
});
