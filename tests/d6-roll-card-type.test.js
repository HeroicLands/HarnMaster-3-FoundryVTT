// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, it, expect, vi, beforeEach } from "vitest";

beforeEach(() => {
    globalThis.foundry = {
        utils: { mergeObject: (a, b) => ({ ...a, ...b }) },
        applications: {
            handlebars: { renderTemplate: vi.fn(async () => "<div></div>") },
        },
    };
    globalThis.Roll = class {
        constructor() {
            this.total = 3;
            this.dice = [{ values: [3] }];
        }
        async evaluate() {
            return this;
        }
    };
    globalThis.ChatMessage = {
        getSpeaker: () => ({ alias: "Tester" }),
        create: vi.fn(async () => {}),
    };
    globalThis.game = { user: { id: "u" }, settings: { get: () => "publicroll" } };
    globalThis.CONST = { CHAT_MESSAGE_STYLES: { ROLL: 5 } };
    globalThis.CONFIG = { sounds: { dice: "" } };
});

describe("d6 roll card type", () => {
    it("takes the card type from the roll result", async () => {
        const { DiceHM3 } = await import("../module/dice-hm3.js");
        const spy = vi.spyOn(DiceHM3, "rollTest").mockResolvedValue({
            type: "from-roll",
            target: 10,
            modifier: 0,
            isSuccess: true,
            description: "Marginal Success",
            rollObj: { total: 3, dice: [{ values: [3] }] },
        });

        const data = await DiceHM3.d6Roll({
            type: "from-data",
            label: "Test",
            target: 10,
            modifier: 0,
            numdice: 3,
            fastforward: true,
        });

        expect(data.type).toBe("from-roll");
        spy.mockRestore();
    });

    it("shows the requested type when the roll carries it through", async () => {
        const { DiceHM3 } = await import("../module/dice-hm3.js");
        const data = await DiceHM3.d6Roll({
            type: "strength-d6",
            label: "Test",
            target: 10,
            modifier: 0,
            numdice: 3,
            fastforward: true,
        });

        expect(data.type).toBe("strength-d6");
    });
});
