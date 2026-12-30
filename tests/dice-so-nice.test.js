// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

import { showDice3d } from "../module/dice-so-nice.js";

const user = { id: "user1" };

function d100Roll() {
    return { total: 42, dice: [{ faces: 100, options: {} }] };
}

beforeEach(() => {
    globalThis.game = { user };
});

afterEach(() => {
    delete globalThis.game;
    vi.restoreAllMocks();
});

describe("showDice3d", () => {
    it("resolves false and touches nothing when Dice So Nice is inactive", async () => {
        const roll = d100Roll();
        await expect(showDice3d(roll, { colorset: "bloodmoon" })).resolves.toBe(false);
        expect(roll.dice[0].options).toEqual({});
    });

    it("resolves false when the module exposes no showForRoll", async () => {
        globalThis.game.dice3d = {};
        await expect(showDice3d(d100Roll())).resolves.toBe(false);
    });

    it("resolves false for a missing roll without calling the module", async () => {
        const showForRoll = vi.fn();
        globalThis.game.dice3d = { showForRoll };
        await expect(showDice3d(null)).resolves.toBe(false);
        expect(showForRoll).not.toHaveBeenCalled();
    });

    it("shows the roll for the current user, synchronized to every client", async () => {
        const showForRoll = vi.fn().mockResolvedValue(true);
        globalThis.game.dice3d = { showForRoll };
        const roll = d100Roll();

        await expect(showDice3d(roll)).resolves.toBe(true);
        expect(showForRoll).toHaveBeenCalledWith(roll, user, true);
    });

    it("waits for the animation before resolving", async () => {
        let finish;
        const showForRoll = vi.fn(() => new Promise((resolve) => (finish = resolve)));
        globalThis.game.dice3d = { showForRoll };

        let settled = false;
        const shown = showDice3d(d100Roll()).then(() => (settled = true));
        await Promise.resolve();
        expect(settled).toBe(false);

        finish(true);
        await shown;
        expect(settled).toBe(true);
    });

    it("applies the colorset to every die before showing it", async () => {
        const showForRoll = vi.fn((roll) => {
            expect(roll.dice.map((die) => die.options.colorset)).toEqual([
                "glitterparty",
                "glitterparty",
            ]);
            return Promise.resolve(true);
        });
        globalThis.game.dice3d = { showForRoll };
        const roll = { dice: [{ options: {} }, { options: {} }] };

        await showDice3d(roll, { colorset: "glitterparty" });
        expect(showForRoll).toHaveBeenCalledOnce();
    });

    it("resolves false when Dice So Nice reports it showed nothing", async () => {
        globalThis.game.dice3d = { showForRoll: vi.fn().mockResolvedValue(false) };
        await expect(showDice3d(d100Roll())).resolves.toBe(false);
    });

    it("keeps the roll going when showForRoll rejects", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        globalThis.game.dice3d = {
            showForRoll: vi.fn().mockRejectedValue(new Error("canvas unavailable")),
        };

        await expect(showDice3d(d100Roll())).resolves.toBe(false);
        expect(warn).toHaveBeenCalledOnce();
    });

    it("keeps the roll going when showForRoll throws synchronously", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        globalThis.game.dice3d = {
            showForRoll: vi.fn(() => {
                throw new TypeError("dice3d not ready");
            }),
        };

        await expect(showDice3d(d100Roll())).resolves.toBe(false);
        expect(warn).toHaveBeenCalledOnce();
    });
});

describe("Dice So Nice call sites", () => {
    const moduleDir = path.resolve(__dirname, "../module");
    const sources = fs
        .readdirSync(moduleDir, { recursive: true })
        .filter((file) => file.endsWith(".js"))
        .map((file) => ({
            file,
            text: fs.readFileSync(path.join(moduleDir, file), "utf8"),
        }));

    it("reaches game.dice3d only through showDice3d", () => {
        const direct = sources
            .filter(({ file }) => file !== "dice-so-nice.js")
            .filter(({ text }) => /\bdice3d\b/.test(text))
            .map(({ file }) => file);
        expect(direct).toEqual([]);
    });

    it("evaluates rolls without the async option Foundry rejects", () => {
        const offenders = sources
            .filter(({ text }) => /\.evaluate\(\s*\{[^}]*\basync\s*:/.test(text))
            .map(({ file }) => file);
        expect(offenders).toEqual([]);
    });
});
