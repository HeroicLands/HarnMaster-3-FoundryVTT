// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import Handlebars from "handlebars";
import { resetMissingReferenceWarnings } from "../module/missing-refs.js";

/**
 * A character in which every reference points at nothing: a skill base
 * formula reading an ability the actor lacks, weapons whose skills are absent,
 * a spell and an invocation whose skills are absent, gear in a container that
 * does not exist, item effects naming items that do not exist, a description
 * pointing at a journal page that does not exist, and images at paths that do
 * not exist. The actor still prepares its data and its sheets still build;
 * the only effect is one warning for each missing reference.
 */

const MISSING = [
    "@end",
    "Sword",
    "Bow",
    "Peleahn",
    "Larani",
    "gone-container",
    "Riding",
    "Longsword",
    "Mace",
];

let HarnMasterActor;
let HarnMasterItem;
let ActorSheet;
let ItemSheet;
let warn;

beforeAll(async () => {
    globalThis.Actor = class {
        prepareBaseData() {}
        prepareDerivedData() {}
    };
    globalThis.Item = class {};
    globalThis.Hooks = { call: vi.fn(), on: vi.fn(), once: vi.fn() };
    globalThis.foundry = {
        utils: {
            duplicate: (value) => structuredClone(value),
            deepClone: (value) => value,
            mergeObject: (a, b) => Object.assign(a, b),
            expandObject: (o) => o,
            getProperty: (object, key) => key.split(".").reduce((o, k) => o?.[k], object),
            setProperty: (object, key, value) => {
                const parts = key.split(".");
                const last = parts.pop();
                parts.reduce((o, k) => o[k], object)[last] = value;
            },
            getType: (value) => (typeof value === "number" ? "number" : typeof value),
        },
        applications: {
            api: { HandlebarsApplicationMixin: (base) => base },
            sheets: {
                ActorSheetV2: class {
                    async _prepareContext() {
                        return {};
                    }
                },
                ItemSheetV2: class {
                    get item() {
                        return this.document;
                    }
                    async _prepareContext() {
                        return { editable: true, document: this.document };
                    }
                },
            },
            ux: { TextEditor: { implementation: { enrichHTML: async (text) => text } } },
        },
    };
    globalThis.CONFIG = { HM3: {} };
    globalThis.CONST = {
        ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5, UPGRADE: 4, DOWNGRADE: 3 },
    };
    globalThis.game = {
        settings: { get: () => false },
        documentTypes: { Macro: [] },
        time: { worldTime: 0 },
        user: {},
    };
    globalThis.fromUuid = async () => null;
    Number.isNumeric ??= (n) => typeof n === "number" && Number.isFinite(n);

    ({ HarnMasterActor } = await import("../module/actor/actor.js"));
    ({ HarnMasterItem } = await import("../module/item/item.js"));
    ({ HarnMasterBaseActorSheet: ActorSheet } =
        await import("../module/actor/base-actor-sheet.js"));
    ({ HarnMasterItemSheet: ItemSheet } = await import("../module/item/item-sheet.js"));
});

afterAll(() => {
    for (const key of [
        "Actor",
        "Item",
        "Hooks",
        "foundry",
        "CONFIG",
        "CONST",
        "game",
        "fromUuid",
    ]) {
        delete globalThis[key];
    }
});

beforeEach(() => {
    resetMissingReferenceWarnings();
    warn?.mockRestore();
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

function item(actor, id, name, type, system) {
    const it = Object.create(HarnMasterItem.prototype);
    Object.defineProperties(it, {
        id: { value: id },
        uuid: { value: `Actor.a1.Item.${id}` },
        name: { value: name },
        type: { value: type },
        img: { value: `systems/hm3/icons/does-not-exist-${id}.svg` },
        system: { value: system },
        actor: { value: actor },
        parent: { value: actor },
        effects: { value: [] },
        isOwner: { value: true },
        getRollData: { value: () => ({}) },
    });
    return it;
}

function gear(extra) {
    return {
        isCarried: true,
        isEquipped: true,
        container: "on-person",
        weight: 1,
        quantity: 1,
        ...extra,
    };
}

function brokenCharacter() {
    const actor = Object.create(HarnMasterActor.prototype);
    const abilities = {};
    for (const name of [
        "strength",
        "stamina",
        "dexterity",
        "agility",
        "intelligence",
        "aura",
        "will",
        "eyesight",
        "hearing",
        "smell",
        "voice",
        "comeliness",
        "morality",
    ]) {
        abilities[name] = { base: 12 };
    }
    const system = {
        abilities,
        move: { base: 60 },
        fatigue: 0,
        loadRating: 0,
        sunsign: "",
        shockIndex: { value: 0, max: 100 },
        description: "",
        biography: "",
    };
    const items = [
        item(actor, "k1", "Climbing", "skill", {
            type: "Physical",
            masteryLevel: 40,
            skillBase: { formula: "@str, @end, @agl", value: 11 },
        }),
        item(actor, "w1", "Broadsword", "weapongear", {
            ...gear(),
            assocSkill: "Sword",
            attack: 15,
            defense: 10,
            attackModifier: 0,
        }),
        item(actor, "m1", "Shortbow", "missilegear", {
            ...gear(),
            assocSkill: "Bow",
            attackModifier: 0,
        }),
        item(actor, "p1", "Fireball", "spell", { convocation: "Peleahn", level: 2 }),
        item(actor, "i1", "Smite", "invocation", { deity: "Larani", circle: 1 }),
        item(actor, "g1", "Lantern", "miscgear", gear({ container: "gone-container" })),
    ];
    const collection = Object.assign([...items], {
        get: (id) => items.find((it) => it.id === id),
    });
    const effects = [
        {
            id: "e1",
            name: "Blessing",
            sourceName: "Unknown",
            disabled: false,
            duration: { seconds: 60, startTime: 0 },
            apply: vi.fn(),
            changes: [
                { key: "system.eph.itemEMLMod", value: "Riding:10", mode: 2 },
                { key: "system.eph.itemAMLMod", value: "Longsword:5", mode: 2 },
                { key: "system.eph.itemDMLMod", value: "Mace:5", mode: 2 },
            ],
        },
    ];
    Object.defineProperties(actor, {
        id: { value: "a1" },
        uuid: { value: "Actor.a1" },
        name: { value: "Aldric" },
        type: { value: "character" },
        system: { value: system },
        items: { value: collection },
        effects: { value: effects },
        overrides: { value: {} },
        itemTypes: {
            value: new Proxy({}, { get: (_, type) => items.filter((i) => i.type === type) }),
            configurable: true,
        },
        isOwner: { value: true },
        limited: { value: false },
        getRollData: { value: () => ({}) },
    });
    return { actor, items, effects };
}

function prepare(actor) {
    actor.prepareBaseData();
    actor.prepareDerivedData();
}

function warningsNaming(reference) {
    return warn.mock.calls.filter(([message]) => String(message).includes(`"${reference}"`));
}

describe("a character with no referential integrity", () => {
    it("prepares its data repeatedly, warning once for each missing reference", () => {
        const { actor } = brokenCharacter();
        expect(() => {
            prepare(actor);
            prepare(actor);
        }).not.toThrow();
        for (const reference of MISSING) {
            expect(warningsNaming(reference), reference).toHaveLength(1);
        }
        expect(warn).toHaveBeenCalledTimes(MISSING.length);
    });

    it("marks the spell and the invocation unavailable instead of giving them a mastery level", () => {
        const { actor, items } = brokenCharacter();
        prepare(actor);
        const spell = items.find((i) => i.type === "spell");
        const invocation = items.find((i) => i.type === "invocation");
        expect(spell.system.skillMissing).toBe(true);
        expect(spell.system.effectiveMasteryLevel).toBe(0);
        expect(invocation.system.skillMissing).toBe(true);
        expect(invocation.system.effectiveMasteryLevel).toBe(0);
    });

    it("leaves the skill base unevaluated and applies none of the dangling effects", () => {
        const { actor, items, effects } = brokenCharacter();
        prepare(actor);
        const climbing = items.find((i) => i.name === "Climbing");
        expect(climbing.system.skillBase.isFormulaValid).toBe(false);
        expect(climbing.system.skillBase.value).toBe(11);
        expect(effects[0].apply).not.toHaveBeenCalled();
    });

    it("gives weapons without their skills the unskilled mastery levels", () => {
        const { actor, items } = brokenCharacter();
        prepare(actor);
        const sword = items.find((i) => i.name === "Broadsword");
        const bow = items.find((i) => i.name === "Shortbow");
        expect(sword.system.attackMasteryLevel).toBe(5);
        expect(sword.system.defenseMasteryLevel).toBe(5);
        expect(bow.system.attackMasteryLevel).toBe(5);
    });

    it("puts the gear from the missing container back on the person", () => {
        const { actor, items } = brokenCharacter();
        prepare(actor);
        expect(items.find((i) => i.name === "Lantern").system.container).toBe("on-person");
    });

    it("keeps the stored container in the gear's item sheet, so a save does not move it", async () => {
        const { actor, items } = brokenCharacter();
        const lantern = items.find((i) => i.name === "Lantern");
        Object.defineProperty(lantern, "_source", {
            value: { system: { container: "gone-container" } },
        });
        prepare(actor);
        const before = warn.mock.calls.length;
        const sheet = new ItemSheet();
        Object.defineProperties(sheet, {
            document: { value: lantern },
            actor: { value: actor },
        });
        const context = await sheet._prepareContext({});
        expect(lantern.system.container).toBe("on-person");
        expect(context.containerSelected).toBe("gone-container");
        expect(context.containers["gone-container (missing)"]).toBe("gone-container");
        expect(warn.mock.calls.length).toBe(before);
    });

    it("builds its actor sheet without further warnings", async () => {
        const { actor } = brokenCharacter();
        prepare(actor);
        const before = warn.mock.calls.length;
        const sheet = { document: actor, actor, options: {}, isEditable: true, _filters: {} };
        const context = await ActorSheet.prototype._prepareContext.call(sheet, {});
        expect(context.items).toHaveLength(6);
        expect(Object.keys(context.containers)).toEqual(["on-person"]);
        expect(warn.mock.calls.length).toBe(before);
    });

    it("shows a dash, not a number, for a spell whose skill is missing", () => {
        const source = fs.readFileSync("templates/actor/character-sheet.html", "utf8");
        const cell = source.match(
            /<div class="item-detail spell-eml">\s*\{\{#if system\.skillMissing[\s\S]*?<\/div>/,
        )[0];
        const render = Handlebars.create();
        render.registerHelper("localize", (key) => key);
        const missing = render.compile(cell)({
            system: { skillMissing: true, effectiveMasteryLevel: 0 },
        });
        const present = render.compile(cell)({
            system: { skillMissing: false, effectiveMasteryLevel: 47 },
        });
        expect(missing).toContain("&mdash;");
        expect(missing).not.toContain(">0<");
        expect(present).toContain("47");
    });

    describe("the skill select of a spell or an invocation", () => {
        /**
         * Render the select of an item sheet's skill field, with a
         * `selectOptions` helper that marks the option whose value equals
         * the selected value, as Foundry's does.
         */
        function renderSelect(template, field, context) {
            const source = fs.readFileSync(template, "utf8");
            const select = source.match(
                new RegExp(`<select[^>]*name="system\\.${field}"[\\s\\S]*?</select>`),
            )[0];
            const render = Handlebars.create();
            render.registerHelper("toChoices", (list) => list);
            render.registerHelper("selectOptions", (choices, options) => {
                const selected = options.hash.selected ?? null;
                const html = Object.entries(choices)
                    .map(([value, label]) => {
                        const mark = value === selected ? " selected" : "";
                        return `<option value="${value}"${mark}>${label}</option>`;
                    })
                    .join("");
                return new render.SafeString(html);
            });
            return render.compile(select)(context);
        }

        /**
         * The value and label of each option, and which one the browser
         * shows as selected: the marked option, or the first when none is
         * marked.
         */
        function options(html) {
            const list = [
                ...html.matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g),
            ].map(([, value, selected, label]) => ({ value, label, selected: Boolean(selected) }));
            if (list.length > 0 && !list.some((o) => o.selected)) list[0].selected = true;
            return list;
        }

        async function sheetFor(type, system, skill) {
            const { actor } = brokenCharacter();
            const own = item(actor, "s1", "Fireball", type, system);
            const known = item(actor, "k9", skill.name, "skill", {
                type: skill.type,
                masteryLevel: 50,
            });
            Object.defineProperty(actor, "itemTypes", {
                value: new Proxy({}, { get: (_, t) => [own, known].filter((i) => i.type === t) }),
            });
            const sheet = new ItemSheet();
            Object.defineProperties(sheet, {
                document: { value: own },
                actor: { value: actor },
            });
            const context = await sheet._prepareContext({});
            return { context, idata: own.system };
        }

        const cases = [
            {
                type: "spell",
                template: "templates/item/spell-sheet.html",
                field: "convocation",
                choices: "convocations",
                skill: { name: "Lyahvi", type: "Magic" },
                gone: "Peleahn",
            },
            {
                type: "invocation",
                template: "templates/item/invocation-sheet.html",
                field: "deity",
                choices: "deities",
                skill: { name: "Halea", type: "Ritual" },
                gone: "Larani",
            },
        ];

        for (const c of cases) {
            async function rendered(value) {
                const { context, idata } = await sheetFor(c.type, { [c.field]: value }, c.skill);
                return options(renderSelect(c.template, c.field, { ...context, idata }));
            }

            it(`selects Unassigned for a ${c.type} with a blank skill, leaving the one skill selectable`, async () => {
                expect(await rendered("")).toEqual([
                    { value: "", label: "Unassigned", selected: true },
                    { value: c.skill.name, label: c.skill.name, selected: false },
                ]);
                expect(await rendered(undefined)).toEqual([
                    { value: "", label: "Unassigned", selected: true },
                    { value: c.skill.name, label: c.skill.name, selected: false },
                ]);
            });

            it(`selects the stored skill of a ${c.type} when that skill exists`, async () => {
                expect(await rendered(c.skill.name)).toEqual([
                    { value: c.skill.name, label: c.skill.name, selected: true },
                ]);
            });

            it(`keeps and selects the stored skill of a ${c.type} when that skill is missing`, async () => {
                expect(await rendered(c.gone)).toEqual([
                    { value: c.skill.name, label: c.skill.name, selected: false },
                    { value: c.gone, label: `${c.gone} (missing)`, selected: true },
                ]);
            });
        }
    });

    it("builds a weapon's item sheet, keeping the missing skill and the missing page", async () => {
        const { actor, items } = brokenCharacter();
        const sword = items.find((i) => i.name === "Broadsword");
        sword.system.description = "@UUID[JournalEntry.gone.JournalEntryPage.page]";
        const combat = item(actor, "k2", "Dagger", "skill", { type: "Combat", masteryLevel: 30 });
        Object.defineProperty(actor, "itemTypes", {
            value: new Proxy(
                {},
                {
                    get: (_, type) => [...items, combat].filter((i) => i.type === type),
                },
            ),
        });
        const sheet = new ItemSheet();
        Object.defineProperties(sheet, {
            document: { value: sword },
            actor: { value: actor },
        });
        const context = await sheet._prepareContext({});
        expect(context.combatSkills).toEqual({
            None: "None",
            Dagger: "Dagger",
            Sword: "Sword (missing)",
        });
        expect(context.descriptionPage.unavailable).toBe(true);
        expect(warningsNaming("Sword")).toHaveLength(1);
        expect(warningsNaming("JournalEntry.gone.JournalEntryPage.page")).toHaveLength(1);
    });
});
