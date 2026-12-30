// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import Handlebars from "handlebars";

vi.mock("../module/actor/base-actor-sheet.js", () => ({ HarnMasterBaseActorSheet: class {} }));
import { changeMovementMode } from "../module/actor/character-sheet.js";

function movement(context) {
    const source = fs.readFileSync("templates/actor/character-sheet.html", "utf8");
    const section = source.match(/<li class="attribute move flexcol">[\s\S]*?<\/li>/)[0];
    return Handlebars.compile(section)(context);
}

describe("character movement mode", () => {
    it("displays an unnamed computed base in automatic mode", () => {
        const html = movement({
            editable: true,
            moveAutomatic: true,
            automaticMove: 50,
            adata: { move: { effective: 45, base: null } },
        });
        expect(html).toContain('aria-label="Automatic base movement"');
        expect(html).toMatch(/value="50"\s+readonly/);
        expect(html).not.toContain('name="system.move.base"');
    });

    it("keeps zero as an editable manual value", () => {
        const html = movement({
            editable: true,
            moveAutomatic: false,
            adata: { move: { effective: 0, base: 0 } },
        });
        expect(html).toMatch(/name="system\.move\.base"\s+value="0"/);
        expect(html).toContain('aria-label="Manual base movement"');
    });

    it.each([
        ["automatic", null],
        ["manual", 50],
    ])("changes to %s without submitting other fields", async (mode, value) => {
        const target = { value: mode, disabled: false, matches: () => true };
        const event = { target, stopImmediatePropagation: vi.fn() };
        const actor = {
            system: {
                abilities: { agility: { base: 10 } },
                move: { base: mode === "automatic" ? 20 : null },
            },
            update: vi.fn(),
        };
        actor.update.mockImplementation(async (update) => {
            actor.system.move.base = update["system.move.base"];
        });
        await changeMovementMode(event, actor);
        expect(event.stopImmediatePropagation).toHaveBeenCalledOnce();
        expect(actor.update).toHaveBeenCalledWith({ "system.move.base": value });
        expect(target.disabled).toBe(false);
        expect(target.value).toBe(mode);
    });

    it.each([
        ["automatic", 0, "manual"],
        ["manual", null, "automatic"],
    ])("restores the stored mode when a %s update is cancelled", async (mode, base, storedMode) => {
        const target = { value: mode, disabled: false, matches: () => true };
        const actor = {
            system: { abilities: { agility: { base: 10 } }, move: { base } },
            update: vi.fn().mockResolvedValue(undefined),
        };
        await changeMovementMode({ target, stopImmediatePropagation: vi.fn() }, actor);
        expect(target.value).toBe(storedMode);
        expect(target.disabled).toBe(false);
    });

    it("restores the selection if updating fails", async () => {
        const target = { value: "automatic", disabled: false, matches: () => true };
        const actor = {
            system: { move: { base: 0 } },
            update: vi.fn().mockRejectedValue(new Error("failed")),
        };
        await expect(
            changeMovementMode({ target, stopImmediatePropagation: vi.fn() }, actor),
        ).rejects.toThrow("failed");
        expect(target.value).toBe("manual");
        expect(target.disabled).toBe(false);
    });
});
