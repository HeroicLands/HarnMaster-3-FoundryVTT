// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { readFileSync } from "node:fs";
import Handlebars from "handlebars";
import { afterEach, describe, expect, it, vi } from "vitest";
import { meleeAttack, missileAttack, rangeToTarget } from "../module/combat.js";
import { DiceHM3 } from "../module/dice-hm3.js";

const source = { id: "source" };
const target = { id: "target" };
const centers = new Map([
    [source.id, { center: { x: 100, y: 200 } }],
    [target.id, { center: { x: 200, y: 200 } }],
]);

afterEach(() => vi.unstubAllGlobals());

describe("v14 combat range", () => {
    function setCanvas({ distance, spaces, gridless = false, totm = false, units = "ft" } = {}) {
        const measurePath = vi.fn(() => ({ distance, spaces }));
        vi.stubGlobal("canvas", {
            scene: { grid: { units }, getFlag: () => totm },
            tokens: { get: (id) => centers.get(id) },
            grid: { measurePath, isGridless: gridless, distance: 5 },
        });
        return measurePath;
    }

    it("uses v14 scene distance in feet for combat", () => {
        const measurePath = setCanvas({ distance: 5, spaces: 1 });
        expect(rangeToTarget(source, target)).toBe(5);
        expect(measurePath).toHaveBeenCalledWith([
            centers.get("source").center,
            centers.get("target").center,
        ]);
    });

    it("retains zero and distinguishes farther gridded tokens", () => {
        setCanvas({ distance: 0, spaces: 0 });
        expect(rangeToTarget(source, target)).toBe(0);
        setCanvas({ distance: 10, spaces: 2 });
        expect(rangeToTarget(source, target)).toBe(10);
    });

    it("uses measured feet for gridless scenes", () => {
        setCanvas({ distance: 5, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target)).toBe(5);
        setCanvas({ distance: 7.4, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target)).toBe(7.4);
        setCanvas({ distance: 7.5, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target)).toBe(7.5);
    });

    it("accepts foot labels and refuses to treat other scene units as feet", () => {
        for (const units of ["ft", "FT.", "foot", "feet", "'", "′"]) {
            setCanvas({ distance: 5, spaces: 1, units });
            expect(rangeToTarget(source, target), units).toBe(5);
        }
        for (const units of ["", "hexes"]) {
            const measurePath = setCanvas({ distance: 5, spaces: 1, units });
            expect(rangeToTarget(source, target), units).toBeNull();
            expect(measurePath).not.toHaveBeenCalled();
        }
    });

    it("converts metric distance to feet", () => {
        setCanvas({ distance: 1.524, units: "m" });
        expect(rangeToTarget(source, target)).toBeCloseTo(5);
        setCanvas({ distance: 3.048, units: "meters" });
        expect(rangeToTarget(source, target)).toBeCloseTo(10);
    });

    it("recognizes full centimeter and kilometer labels", () => {
        for (const units of ["centimeter", "centimeters", "centimetre", "centimetres"]) {
            setCanvas({ distance: 152.4, units });
            expect(rangeToTarget(source, target), units).toBeCloseTo(5);
        }
        for (const units of ["kilometer", "kilometers", "kilometre", "kilometres"]) {
            setCanvas({ distance: 0.001524, units });
            expect(rangeToTarget(source, target), units).toBeCloseTo(5);
        }
    });

    it("honors theatre of the mind and refuses missing canvas tokens", () => {
        const measurePath = setCanvas({ totm: true });
        expect(rangeToTarget(source, target)).toBe(0);
        expect(measurePath).not.toHaveBeenCalled();
        setCanvas({ distance: 5, spaces: 1 });
        expect(rangeToTarget(source, { id: "missing" })).toBeNull();
        vi.stubGlobal("canvas", undefined);
        expect(rangeToTarget(source, target)).toBeNull();
    });
});

it("uses Foundry's v14 random generator for weighted injury locations", () => {
    const random = vi.fn(() => 0.75);
    vi.stubGlobal("foundry", { dice: { MersenneTwister: { random } } });
    const items = [
        { name: "Head", type: "armorlocation", system: { probWeight: { mid: 1 } } },
        { name: "Body", type: "armorlocation", system: { probWeight: { mid: 1 } } },
    ];
    expect(DiceHM3._calcLocation("Random", "Mid", items).name).toBe("Body");
    expect(random).toHaveBeenCalledOnce();
});

describe("missile attack range defaults", () => {
    const attack = { ...source, name: "Attacker", isOwner: true, actor: { type: "character" } };
    const defend = { ...target, name: "Defender", actor: { type: "character" } };
    const bow = {
        name: "Bow",
        type: "missilegear",
        system: {
            isEquipped: true,
            weaponAspect: "Piercing",
            range: { short: 10, medium: 20, long: 30, extreme: 40 },
            impact: { short: 3, medium: 2, long: 1, extreme: 0 },
        },
    };

    async function dialogFor({ totm, units = "ft" }) {
        const renderTemplate = vi.fn(async () => "<form></form>");
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate },
                api: { DialogV2: { prompt: vi.fn(async () => null) } },
            },
        });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("ui", { notifications: { warn: vi.fn() } });
        vi.stubGlobal("canvas", {
            scene: { grid: { units }, getFlag: () => totm },
            tokens: { get: (id) => centers.get(id) },
            grid: { measurePath: () => ({ distance: 0, spaces: 0 }), isGridless: false },
        });
        await missileAttack(attack, defend, bow);
        return renderTemplate.mock.calls[0][1];
    }

    it("warns when the selected missile weapon is unequipped", async () => {
        const warn = vi.fn();
        vi.stubGlobal("ui", { notifications: { warn } });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("canvas", { scene: { grid: { units: "ft" }, getFlag: () => true } });
        await missileAttack(attack, defend, {
            ...bow,
            system: { ...bow.system, isEquipped: false },
        });
        expect(warn).toHaveBeenCalledWith("Bow is not equipped.");
    });

    it("warns when tracked ammunition is exhausted", async () => {
        const warn = vi.fn();
        const emptyBow = { ...bow, system: { ...bow.system, quantity: 0 } };
        vi.stubGlobal("ui", { notifications: { warn } });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("canvas", { scene: { grid: { units: "ft" }, getFlag: () => true } });
        vi.stubGlobal("game", { settings: { get: () => true } });
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate: vi.fn(async () => "<form></form>") },
                api: { DialogV2: { prompt: vi.fn(async () => ({ weapon: emptyBow })) } },
            },
        });
        await missileAttack(attack, defend, emptyBow);
        expect(warn).toHaveBeenCalledWith("No more Bow left, attack denied.");
    });

    it("stops before posting when the missile is deleted while the dialog is open", async () => {
        const warn = vi.fn();
        const owner = { uuid: "Actor.a1", type: "character", items: new Map() };
        const arrows = { ...bow, id: "m1", uuid: "Actor.a1.Item.m1", parent: owner };
        const prompt = vi.fn(async () => ({ weapon: arrows }));
        const renderTemplate = vi.fn(async () => "<form></form>");
        vi.stubGlobal("ui", { notifications: { warn } });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("canvas", { scene: { grid: { units: "ft" }, getFlag: () => true } });
        vi.stubGlobal("game", { settings: { get: () => true } });
        vi.stubGlobal("foundry", {
            applications: { handlebars: { renderTemplate }, api: { DialogV2: { prompt } } },
        });
        await expect(
            missileAttack({ ...attack, actor: owner }, defend, arrows),
        ).resolves.toBeNull();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain("Actor.a1.Item.m1");
        expect(renderTemplate).toHaveBeenCalledTimes(1);
    });

    it("uses short range for a measured zero distance", async () => {
        const dialog = await dialogFor({ totm: false });
        expect(dialog.distance).toBe(0);
        expect(dialog.defaultRange).toBe("Short (10)");
    });

    it("lets theatre-of-the-mind players choose range from the unspecified default", async () => {
        const dialog = await dialogFor({ totm: true });
        expect(dialog.distance).toBeUndefined();
        expect(dialog.defaultRange).toBe("Extreme (40)");
    });

    it("lets players choose range when scene units are not feet", async () => {
        const dialog = await dialogFor({ totm: false, units: "hexes" });
        expect(dialog.distance).toBeUndefined();
        expect(dialog.defaultRange).toBe("Extreme (40)");
        expect(ui.notifications.warn).toHaveBeenCalledWith(
            expect.stringContaining("units are not recognized"),
        );
    });

    it("asks for melee reach when scene units cannot be measured", async () => {
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", { applications: { api: { DialogV2: { confirm } } } });
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "hexes" }, getFlag: () => false },
        });
        expect(await meleeAttack(attack, defend)).toBeNull();
        expect(confirm).toHaveBeenCalledWith(
            expect.objectContaining({
                content: expect.stringContaining("within five feet"),
            }),
        );
    });

    it("rejects a measured ten-foot distance in a metric scene", async () => {
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", { applications: { api: { DialogV2: { confirm } } } });
        const tokens = new Map([
            ["source", { center: { x: 0, y: 0 }, document: { width: 1, height: 1 } }],
            ["target", { center: { x: 200, y: 0 }, document: { width: 1, height: 1 } }],
        ]);
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "m", distance: 1.524 }, getFlag: () => false },
            tokens: { get: (id) => tokens.get(id) },
            grid: { size: 100, isGridless: true, measurePath: () => ({ distance: 4.572 }) },
        });
        expect(await meleeAttack(attack, defend)).toBeNull();
        expect(confirm).toHaveBeenCalledWith(
            expect.objectContaining({ content: expect.stringContaining("outside melee range") }),
        );
    });

    it("allows melee at one grid space even when that space is ten feet", async () => {
        const renderTemplate = vi.fn(async () => "<form></form>");
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate },
                api: { DialogV2: { prompt: vi.fn(async () => null) } },
            },
        });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("ui", { notifications: { warn: vi.fn() } });
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "ft" }, getFlag: () => false },
            tokens: {
                get: () => ({ document: { getOccupiedGridSpaceOffsets: () => [{ i: 0, j: 0 }] } }),
            },
            grid: {
                getCenterPoint: (offset) => offset,
                measurePath: () => ({ distance: 10, spaces: 1 }),
                isGridless: false,
            },
        });
        await meleeAttack(attack, defend, bow);
        expect(renderTemplate).toHaveBeenCalled();
        expect(ui.notifications.warn).not.toHaveBeenCalled();
    });

    it("measures the nearest occupied cells of a large token", async () => {
        const renderTemplate = vi.fn(async () => "<form></form>");
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate },
                api: { DialogV2: { confirm, prompt: vi.fn(async () => null) } },
            },
        });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("ui", { notifications: { warn: vi.fn() } });
        const tokens = new Map([
            [
                "source",
                {
                    document: {
                        _source: {},
                        getOccupiedGridSpaceOffsets: () => [
                            { i: 0, j: 0 },
                            { i: 0, j: 1 },
                        ],
                    },
                },
            ],
            [
                "target",
                { document: { _source: {}, getOccupiedGridSpaceOffsets: () => [{ i: 0, j: 2 }] } },
            ],
        ]);
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "ft" }, getFlag: () => false },
            tokens: { get: (id) => tokens.get(id) },
            grid: {
                isGridless: false,
                getCenterPoint: (offset) => offset,
                measurePath: ([a, b]) => ({ spaces: Math.abs(a.j - b.j) }),
            },
        });
        await meleeAttack(attack, defend, bow);
        expect(confirm).not.toHaveBeenCalled();
        expect(renderTemplate).toHaveBeenCalled();
    });

    it.each([
        { label: "diagonal contact", x: 100, y: 100, width: 1, distance: Math.sqrt(50) },
        { label: "large token contact", x: 150, y: 0, width: 2, distance: 7.5 },
    ])("allows gridless $label", async ({ x, y, width, distance }) => {
        const renderTemplate = vi.fn(async () => "<form></form>");
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate },
                api: { DialogV2: { confirm, prompt: vi.fn(async () => null) } },
            },
        });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("ui", { notifications: { warn: vi.fn() } });
        const tokens = new Map([
            ["source", { center: { x: 0, y: 0 }, document: { width, height: 1 } }],
            ["target", { center: { x, y }, document: { width: 1, height: 1 } }],
        ]);
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "ft", distance: 5 }, getFlag: () => false },
            tokens: { get: (id) => tokens.get(id) },
            grid: { isGridless: true, size: 100, measurePath: () => ({ distance }) },
        });
        await meleeAttack(attack, defend, bow);
        expect(confirm).not.toHaveBeenCalled();
        expect(renderTemplate).toHaveBeenCalled();
    });

    it.each([
        {
            label: "wide token separated vertically",
            width: 3,
            height: 1,
            x: 0,
            y: 250,
            nearby: false,
        },
        {
            label: "tall token separated horizontally",
            width: 1,
            height: 3,
            x: 250,
            y: 0,
            nearby: false,
        },
        {
            label: "wide token touching horizontally",
            width: 3,
            height: 1,
            x: 200,
            y: 0,
            nearby: true,
        },
        {
            label: "tall token touching vertically",
            width: 1,
            height: 3,
            x: 0,
            y: 200,
            nearby: true,
        },
        { label: "diagonal corners in reach", width: 3, height: 1, x: 250, y: 150, nearby: true },
        {
            label: "diagonal corners out of reach",
            width: 3,
            height: 1,
            x: 280,
            y: 180,
            nearby: false,
        },
    ])("measures gridless $label", async ({ width, height, x, y, nearby }) => {
        const renderTemplate = vi.fn(async () => "<form></form>");
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", {
            applications: {
                handlebars: { renderTemplate },
                api: { DialogV2: { confirm, prompt: vi.fn(async () => null) } },
            },
        });
        vi.stubGlobal("ChatMessage", { getSpeaker: () => ({}) });
        vi.stubGlobal("ui", { notifications: { warn: vi.fn() } });
        const tokens = new Map([
            ["source", { center: { x: 0, y: 0 }, document: { width, height } }],
            ["target", { center: { x, y }, document: { width: 1, height: 1 } }],
        ]);
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "ft", distance: 5 }, getFlag: () => false },
            tokens: { get: (id) => tokens.get(id) },
            grid: {
                isGridless: true,
                size: 100,
                measurePath: () => ({ distance: Math.hypot(x, y) / 20 }),
            },
        });
        await meleeAttack(attack, defend, bow);
        expect(confirm).toHaveBeenCalledTimes(nearby ? 0 : 1);
        expect(renderTemplate).toHaveBeenCalledTimes(nearby ? 1 : 0);
    });

    it("rejects melee beyond one grid space", async () => {
        const confirm = vi.fn(async () => false);
        vi.stubGlobal("foundry", { applications: { api: { DialogV2: { confirm } } } });
        vi.stubGlobal("canvas", {
            scene: { grid: { units: "ft" }, getFlag: () => false },
            tokens: {
                get: () => ({ document: { getOccupiedGridSpaceOffsets: () => [{ i: 0, j: 0 }] } }),
            },
            grid: {
                getCenterPoint: (offset) => offset,
                measurePath: () => ({ distance: 20, spaces: 2 }),
                isGridless: false,
            },
        });
        expect(await meleeAttack(attack, defend)).toBeNull();
        expect(confirm).toHaveBeenCalledWith(
            expect.objectContaining({ content: expect.stringContaining("outside melee range") }),
        );
    });
});

describe("missile attack chat card", () => {
    const handlebars = Handlebars.create();
    handlebars.registerHelper("or", (a, b) => a || b);
    handlebars.registerHelper("gt", (a, b) => a > b);
    const template = handlebars.compile(
        readFileSync(new URL("../templates/chat/attack-card.html", import.meta.url), "utf8"),
    );
    const data = {
        rangeText: "Long",
        rangeModSign: "-",
        rangeModifierAbs: 40,
        origAML: 80,
        effAML: 40,
    };

    it("shows the selected band and penalty without a measured distance", () => {
        const html = template(data);
        expect(html).toContain("Long/-40");
        expect(html).toMatch(/80\s+-\s+40\s+=/);
    });

    it("shows a measured zero distance and its range", () => {
        const html = template({ ...data, hasRangeDistance: true, rangeDist: 0 });
        expect(html).toMatch(/0\s*\(Long\/-40\)/);
        expect(html).toMatch(/80\s+-\s+40\s+=/);
    });
});
