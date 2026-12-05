// SPDX-License-Identifier: GPL-3.0-or-later
import { afterEach, describe, expect, it, vi } from "vitest";
import { rangeToTarget } from "../module/combat.js";
import { DiceHM3 } from "../module/dice-hm3.js";

const source = { id: "source" };
const target = { id: "target" };
const centers = new Map([
    [source.id, { center: { x: 100, y: 200 } }],
    [target.id, { center: { x: 200, y: 200 } }],
]);

afterEach(() => vi.unstubAllGlobals());

describe("v14 combat range", () => {
    function setCanvas({ distance, spaces, gridless = false, totm = false } = {}) {
        const measurePath = vi.fn(() => ({ distance, spaces }));
        vi.stubGlobal("canvas", {
            scene: { grid: {}, getFlag: () => totm },
            tokens: { get: (id) => centers.get(id) },
            grid: { measurePath, isGridless: gridless, distance: 5 },
        });
        return measurePath;
    }

    it("uses v14 scene distance for ranged attacks and spaces for adjacent melee", () => {
        const measurePath = setCanvas({ distance: 5, spaces: 1 });
        expect(rangeToTarget(source, target)).toBe(5);
        expect(rangeToTarget(source, target, true)).toBe(1);
        expect(measurePath).toHaveBeenCalledWith([
            centers.get("source").center,
            centers.get("target").center,
        ]);
    });

    it("retains zero for one space and distinguishes farther gridded tokens", () => {
        setCanvas({ distance: 0, spaces: 0 });
        expect(rangeToTarget(source, target, true)).toBe(0);
        setCanvas({ distance: 10, spaces: 2 });
        expect(rangeToTarget(source, target, true)).toBe(2);
    });

    it("uses distance divided by the scene grid distance for gridless melee", () => {
        setCanvas({ distance: 5, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target, true)).toBe(1);
        setCanvas({ distance: 7.4, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target)).toBe(7.4);
        expect(rangeToTarget(source, target, true)).toBe(1);
        setCanvas({ distance: 7.5, spaces: 0, gridless: true });
        expect(rangeToTarget(source, target, true)).toBe(2);
    });

    it("honors theatre of the mind and refuses missing canvas tokens", () => {
        const measurePath = setCanvas({ totm: true });
        expect(rangeToTarget(source, target, true)).toBe(0);
        expect(measurePath).not.toHaveBeenCalled();
        setCanvas({ distance: 5, spaces: 1 });
        expect(rangeToTarget(source, { id: "missing" })).toBe(9999);
        vi.stubGlobal("canvas", undefined);
        expect(rangeToTarget(source, target)).toBe(9999);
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
