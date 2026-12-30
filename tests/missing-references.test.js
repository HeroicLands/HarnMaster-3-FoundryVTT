// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
    choicesKeepingMissing,
    missingReferenceMessage,
    replaceMissingImages,
    resetMissingReferenceWarnings,
    warnMissingReference,
} from "../module/missing-refs.js";
import { calcSkillBase, executeMacroScript } from "../module/utility.js";

/**
 * A reference that does not resolve leaves out what depends on it and writes
 * one warning naming it. Nothing throws.
 */

let warn;

beforeEach(() => {
    resetMissingReferenceWarnings();
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
    warn.mockRestore();
    delete globalThis.ui;
});

/** The console warnings that name a reference. */
function warningsNaming(reference) {
    return warn.mock.calls.filter(([message]) => String(message).includes(`"${reference}"`));
}

describe("warnMissingReference", () => {
    it("names the reference and the document holding it", () => {
        expect(missingReferenceMessage("skill", "Sword", { name: "Aldric" })).toBe(
            'Missing skill "Sword" (referenced by Aldric); it is skipped.',
        );
    });

    it("warns once for each owner, kind and reference", () => {
        const owner = { uuid: "Actor.a1", name: "Aldric" };
        expect(warnMissingReference("skill", "Sword", { owner })).toBe(true);
        expect(warnMissingReference("skill", "Sword", { owner })).toBe(false);
        expect(warnMissingReference("skill", "Sword", { owner: { uuid: "Actor.a2" } })).toBe(true);
        expect(warningsNaming("Sword")).toHaveLength(2);
        expect(warn.mock.calls[0][0]).toMatch(/^HM3 \| Missing skill "Sword"/);
    });

    it("keys the warning on the referring document, so a rename does not repeat it", () => {
        const owner = { uuid: "Actor.a1", name: "Aldric" };
        const spear = { uuid: "Actor.a1.Item.w1", name: "Spear" };
        const pike = { uuid: "Actor.a1.Item.w2", name: "Pike" };
        expect(warnMissingReference("combat skill", "Spear", { owner, source: spear })).toBe(true);
        spear.name = "Boar Spear";
        expect(warnMissingReference("combat skill", "Spear", { owner, source: spear })).toBe(false);
        expect(warnMissingReference("combat skill", "Spear", { owner, source: pike })).toBe(true);
        expect(warn.mock.calls[0][0]).toContain("(referenced by Spear on Aldric)");
        expect(warningsNaming("Spear")).toHaveLength(2);
    });

    it("warns on every call for a user action", () => {
        warnMissingReference("item", "Actor.a1.Item.x", { once: false });
        warnMissingReference("item", "Actor.a1.Item.x", { once: false });
        expect(warningsNaming("Actor.a1.Item.x")).toHaveLength(2);
    });

    it("uses a notification, and only a notification, when asked to notify", () => {
        globalThis.ui = { notifications: { warn: vi.fn() } };
        warnMissingReference("item", "Lantern", { notify: true });
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(ui.notifications.warn.mock.calls[0][0]).toContain('"Lantern"');
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("choicesKeepingMissing", () => {
    it("keeps a stored value that matches no option, marked as missing", () => {
        const owner = { uuid: "Actor.a1", name: "Aldric" };
        const choices = choicesKeepingMissing(["None", "Dagger"], "Sword", {
            kind: "combat skill",
            owner,
        });
        expect(choices).toEqual({ None: "None", Dagger: "Dagger", Sword: "Sword (missing)" });
        expect(warningsNaming("Sword")).toHaveLength(1);
    });

    it("adds nothing and does not warn when the value matches or is empty", () => {
        expect(choicesKeepingMissing(["None"], "None", { kind: "combat skill" })).toEqual({
            None: "None",
        });
        expect(choicesKeepingMissing(["None"], "", { kind: "combat skill" })).toEqual({
            None: "None",
        });
        expect(warn).not.toHaveBeenCalled();
    });

    it("with ignoreCase, matches another case and keeps the stored value", () => {
        const choices = choicesKeepingMissing(["Peleahn", "Lyahvi"], "peleahn", {
            kind: "convocation skill",
            ignoreCase: true,
        });
        expect(choices).toEqual({ peleahn: "Peleahn", Lyahvi: "Lyahvi" });
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("replaceMissingImages", () => {
    /** An image element that records its listeners and attributes. */
    function image(src, { complete = false, decodes = true } = {}) {
        const listeners = {};
        const attrs = { src };
        return {
            complete,
            attrs,
            listeners,
            getAttribute: (name) => attrs[name] ?? null,
            setAttribute: (name, value) => (attrs[name] = value),
            addEventListener: (type, fn) => (listeners[type] = fn),
            decode: () => (decodes ? Promise.resolve() : Promise.reject(new Error("broken"))),
        };
    }

    function root(...images) {
        return { querySelectorAll: () => images };
    }

    it("shows the fallback and warns once naming the path when an image fails to load", () => {
        const owner = { uuid: "Item.w1", name: "Broadsword" };
        const img = image("art/broadsword.webp");
        replaceMissingImages(root(img), { owner, fallback: "icons/svg/item-bag.svg" });
        img.listeners.error();
        expect(img.attrs.src).toBe("icons/svg/item-bag.svg");
        expect(warningsNaming("art/broadsword.webp")).toHaveLength(1);

        const again = image("art/broadsword.webp");
        replaceMissingImages(root(again), { owner, fallback: "icons/svg/item-bag.svg" });
        again.listeners.error();
        expect(again.attrs.src).toBe("icons/svg/item-bag.svg");
        expect(warningsNaming("art/broadsword.webp")).toHaveLength(1);
    });

    it("replaces an image that has already failed and leaves a loaded one alone", async () => {
        const broken = image("art/gone.webp", { complete: true, decodes: false });
        const loaded = image("art/here.webp", { complete: true, decodes: true });
        replaceMissingImages(root(broken, loaded), { fallback: "icons/svg/mystery-man.svg" });
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(broken.attrs.src).toBe("icons/svg/mystery-man.svg");
        expect(loaded.attrs.src).toBe("art/here.webp");
        expect(warningsNaming("art/gone.webp")).toHaveLength(1);
        expect(warningsNaming("art/here.webp")).toHaveLength(0);
    });
});

describe("calcSkillBase with an ability the actor does not have", () => {
    function skill(formula) {
        const abilities = {};
        for (const name of ["strength", "stamina", "dexterity", "agility", "will"]) {
            abilities[name] = { base: 12, modified: 12 };
        }
        return {
            name: "Climbing",
            system: { skillBase: { formula, value: 9 } },
            actor: { uuid: "Actor.a1", name: "Aldric", system: { abilities, sunsign: "" } },
        };
    }

    it("marks the formula invalid, keeps the value and warns once", () => {
        const item = skill("@str, @end, @agl");
        expect(() => calcSkillBase(item)).not.toThrow();
        expect(item.system.skillBase.isFormulaValid).toBe(false);
        expect(item.system.skillBase.value).toBe(9);
        calcSkillBase(item);
        expect(warningsNaming("@end")).toHaveLength(1);
    });

    it("still evaluates a formula whose abilities all exist", () => {
        const item = skill("@str, @sta, @agl");
        calcSkillBase(item);
        expect(item.system.skillBase.isFormulaValid).toBe(true);
        expect(item.system.skillBase.value).toBe(12);
        expect(warn).not.toHaveBeenCalled();
    });

    it("treats an unknown code as an invalid formula, as before", () => {
        const item = skill("@str, @toString, @agl");
        calcSkillBase(item);
        expect(item.system.skillBase.isFormulaValid).toBe(false);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("executeMacroScript without a speaking actor", () => {
    afterEach(() => {
        delete globalThis.ChatMessage;
        delete globalThis.game;
    });

    it("runs nothing and warns once", () => {
        globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn() } };
        globalThis.ChatMessage = { getSpeaker: () => ({ actor: "gone" }) };
        globalThis.game = { actors: { get: () => undefined } };
        const macro = { name: "Hook", command: "return 1;" };
        expect(executeMacroScript(macro, {})).toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(ui.notifications.warn.mock.calls[0][0]).toContain('"gone"');
    });

    it("runs nothing and warns once when the given token has no actor", () => {
        globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn() } };
        const macro = { name: "Hook", command: "return 1;" };
        const token = { name: "Ghost", actor: null, document: { actorId: "a9" } };
        expect(executeMacroScript(macro, { token })).toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(ui.notifications.warn.mock.calls[0][0]).toContain('"a9"');
    });
});

describe("HarnMasterActor with missing references", () => {
    let HarnMasterActor;

    beforeAll(async () => {
        globalThis.Actor = class {};
        globalThis.foundry = {
            utils: {
                duplicate: (value) => structuredClone(value),
                mergeObject: (a, b) => Object.assign(a, b),
                expandObject: (o) => o,
            },
        };
        globalThis.Hooks = { call: vi.fn(), on: vi.fn(), once: vi.fn() };
        ({ HarnMasterActor } = await import("../module/actor/actor.js"));
    });

    function build(items, effects = []) {
        const actor = Object.create(HarnMasterActor.prototype);
        const collection = Object.assign([...items], {
            get: (id) => items.find((it) => it.id === id),
        });
        const itemTypes = new Proxy({}, { get: (_, type) => items.filter((i) => i.type === type) });
        Object.defineProperties(actor, {
            uuid: { value: "Actor.a1" },
            name: { value: "Aldric" },
            type: { value: "character" },
            system: { value: { eph: {} } },
            items: { value: collection },
            effects: { value: effects },
            itemTypes: { value: itemTypes },
        });
        return actor;
    }

    function effect(name, changes) {
        return { name, disabled: false, changes, apply: vi.fn() };
    }

    it("skips a skill effect that names no owned skill, warning once", () => {
        const fx = effect("Blessing", [
            { key: "system.eph.itemEMLMod", value: "Sword:10", mode: 2 },
        ]);
        const actor = build([{ id: "s1", name: "Dagger", type: "skill", system: {} }], [fx]);
        expect(() => actor._applySkillActiveEffects()).not.toThrow();
        actor._applySkillActiveEffects();
        expect(fx.apply).not.toHaveBeenCalled();
        expect(warningsNaming("Sword")).toHaveLength(1);
    });

    it("skips a weapon effect that names no owned weapon, warning once", () => {
        const fx = effect("Keen", [
            { key: "system.eph.itemAMLMod", value: "Longsword:5", mode: 2 },
        ]);
        const actor = build([], [fx]);
        expect(() => actor._applyWeaponActiveEffects()).not.toThrow();
        actor._applyWeaponActiveEffects();
        expect(fx.apply).not.toHaveBeenCalled();
        expect(warningsNaming("Longsword")).toHaveLength(1);
    });

    it("leaves a spell without its convocation at zero and warns once", () => {
        const spell = {
            id: "p1",
            name: "Fireball",
            type: "spell",
            system: { convocation: "Peleahn", level: 1 },
        };
        const actor = build([spell]);
        actor._refreshSpellsAndInvocations();
        actor._refreshSpellsAndInvocations();
        expect(spell.system.effectiveMasteryLevel).toBe(0);
        expect(warningsNaming("Peleahn")).toHaveLength(1);
    });

    it("leaves an invocation without its ritual skill at zero and warns once", () => {
        const invocation = {
            id: "i1",
            name: "Smite",
            type: "invocation",
            system: { deity: "Larani", circle: 1 },
        };
        const actor = build([invocation]);
        actor._refreshSpellsAndInvocations();
        expect(invocation.system.effectiveMasteryLevel).toBe(0);
        expect(warningsNaming("Larani")).toHaveLength(1);
    });

    it("marks a spell or invocation with no skill assigned unavailable, without a warning", () => {
        const spell = { id: "p2", name: "Spark", type: "spell", system: { convocation: "" } };
        const invocation = { id: "i2", name: "Ward", type: "invocation", system: { deity: "" } };
        const actor = build([spell, invocation]);
        actor._refreshSpellsAndInvocations();
        actor._setMinEML_AML_DML();
        expect(spell.system.skillMissing).toBe(true);
        expect(invocation.system.skillMissing).toBe(true);
        expect(spell.system.effectiveMasteryLevel).toBe(0);
        expect(warn).not.toHaveBeenCalled();
    });

    it("moves gear out of a missing container and warns once", () => {
        const lantern = {
            id: "g1",
            name: "Lantern",
            type: "miscgear",
            system: { container: "gone", isCarried: true, weight: 1, quantity: 1 },
        };
        const actor = build([lantern]);
        expect(() => actor._calcGearWeightTotals()).not.toThrow();
        expect(lantern.system.container).toBe("on-person");
        expect(warningsNaming("gone")).toHaveLength(1);
    });

    describe("addItemsFromPack", () => {
        afterEach(() => delete globalThis.game);

        it("skips a missing pack and warns about it and each item it would have held", async () => {
            globalThis.game = { packs: { get: () => undefined }, time: { worldTime: 0 } };
            const items = [];
            await expect(
                HarnMasterActor.addItemsFromPack(["Dodge"], ["hm3.items"], items),
            ).resolves.toBeUndefined();
            expect(items).toEqual([]);
            expect(warningsNaming("hm3.items")).toHaveLength(1);
            expect(warningsNaming("Dodge")).toHaveLength(1);
        });

        it("adds the items it finds and warns about the one it does not", async () => {
            const blessing = { name: "Blessing", changes: [] };
            const dodge = {
                name: "Dodge",
                toObject: () => ({ name: "Dodge", effects: [blessing], system: {} }),
            };
            globalThis.game = {
                packs: { get: () => ({ getDocuments: async () => [dodge] }) },
                time: { worldTime: 0 },
            };
            const items = [];
            await HarnMasterActor.addItemsFromPack(["Dodge", "Initiative"], ["hm3.items"], items);
            expect(items.map((i) => i.name)).toEqual(["Dodge"]);
            expect(items[0].effects).toEqual([blessing]);
            expect(warningsNaming("Initiative")).toHaveLength(1);
            expect(warningsNaming("Dodge")).toHaveLength(0);
        });
    });
});

describe("combatantInitiative", () => {
    let combatantInitiative;

    beforeAll(async () => {
        globalThis.Combat = class {};
        ({ combatantInitiative } = await import("../module/hm3-combat.js"));
    });

    it("takes the token actor's initiative", () => {
        const tokens = new Map([["t1", { name: "Aldric", actor: { system: { initiative: 62 } } }]]);
        expect(combatantInitiative({ tokenId: "t1" }, tokens)).toBe(62);
        expect(warn).not.toHaveBeenCalled();
    });

    it("leaves the initiative unset and warns once when the token is missing", () => {
        expect(combatantInitiative({ tokenId: "t9" }, new Map())).toBeUndefined();
        expect(warningsNaming("t9")).toHaveLength(1);
    });

    it("leaves the initiative unset and warns once when the token has no actor", () => {
        const tokens = new Map([
            ["t1", { name: "Ghost", actor: null, document: { actorId: "a9" } }],
        ]);
        expect(combatantInitiative({ tokenId: "t1" }, tokens)).toBeUndefined();
        expect(warningsNaming("a9")).toHaveLength(1);
    });
});

describe("onManageActiveEffect with a missing effect", () => {
    it("does nothing and warns once", async () => {
        globalThis.ui = { notifications: { warn: vi.fn() } };
        const { onManageActiveEffect } = await import("../module/effect.js");
        const control = {
            dataset: { action: "delete" },
            closest: () => ({ dataset: { effectId: "e9" } }),
        };
        const owner = { name: "Aldric", effects: new Map() };
        await expect(
            onManageActiveEffect({ preventDefault() {} }, owner, control),
        ).resolves.toBeNull();
        expect(ui.notifications.warn).toHaveBeenCalledTimes(1);
        expect(ui.notifications.warn.mock.calls[0][0]).toContain('"e9"');
    });
});
