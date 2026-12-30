// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../module/dice-hm3.js", () => ({ DiceHM3: {} }));
vi.mock("../module/combat.js", () => ({}));
vi.mock("../module/utility.js", () => ({}));
vi.mock("../module/config.js", () => ({ HM3: {} }));

describe("item drops on the hotbar", () => {
    let createHM3Macro;
    let item;
    let macros;

    beforeEach(async () => {
        item = {
            uuid: "Actor.actor1.Item.sword1",
            name: "Broadsword",
            type: "weapongear",
            img: "icons/sword.svg",
            actor: { name: "Aldric" },
            system: {},
        };
        macros = new Map();
        globalThis.game = {
            macros,
            user: { assignHotbarMacro: vi.fn() },
        };
        globalThis.Macro = {
            create: vi.fn(async (data) => ({ ...data, id: "new-macro" })),
        };
        globalThis.fromUuid = vi.fn(async () => item);
        globalThis.fromUuidSync = vi.fn(() => item);
        globalThis.ui = { notifications: { warn: vi.fn() } };
        globalThis.foundry = {
            applications: { api: { DialogV2: { wait: vi.fn(async () => {}) } } },
        };
        ({ createHM3Macro } = await import("../module/macros.js"));
    });

    afterEach(() => {
        for (const key of ["game", "Macro", "fromUuid", "fromUuidSync", "ui", "foundry"]) {
            delete globalThis[key];
        }
        vi.clearAllMocks();
    });

    it("opens a weapon choice for an embedded item UUID and creates its selected macro", async () => {
        expect(createHM3Macro({ type: "Item", uuid: item.uuid }, 3)).toBe(false);

        await vi.waitFor(() => expect(foundry.applications.api.DialogV2.wait).toHaveBeenCalled());
        expect(fromUuid).toHaveBeenCalledWith(item.uuid);
        const dialog = foundry.applications.api.DialogV2.wait.mock.calls[0][0];
        await dialog.buttons.find((button) => button.action === "attackButton").callback();

        expect(Macro.create).toHaveBeenCalledWith(
            expect.objectContaining({
                name: "Aldric's Broadsword Attack Roll",
                type: "script",
                img: item.img,
                command: 'await game.hm3.macros.weaponAttackRoll("Actor.actor1.Item.sword1");',
            }),
        );
        expect(game.user.assignHotbarMacro).toHaveBeenCalledWith(
            expect.objectContaining({ id: "new-macro" }),
            3,
        );
    });

    it("reuses an existing matching item macro instead of creating a duplicate", async () => {
        item = { ...item, type: "skill", name: "Sword" };
        const existing = {
            name: "Aldric's Sword",
            command: 'await game.hm3.macros.skillRoll("Actor.actor1.Item.sword1");',
            type: "script",
            canExecute: true,
        };
        macros.set("private", { ...existing, canExecute: false });
        macros.set("chat", { ...existing, type: "chat" });
        macros.set("existing", existing);

        expect(createHM3Macro({ type: "Item", uuid: item.uuid }, 4)).toBe(false);
        await vi.waitFor(() =>
            expect(game.user.assignHotbarMacro).toHaveBeenCalledWith(existing, 4),
        );
        expect(Macro.create).not.toHaveBeenCalled();
    });

    it("creates a macro when the only match belongs to an inaccessible user", async () => {
        item = { ...item, type: "skill", name: "Sword" };
        macros.set("private", {
            name: "Aldric's Sword",
            command: 'await game.hm3.macros.skillRoll("Actor.actor1.Item.sword1");',
            type: "script",
            canExecute: false,
        });

        expect(createHM3Macro({ type: "Item", uuid: item.uuid }, 4)).toBe(false);
        await vi.waitFor(() => expect(game.user.assignHotbarMacro).toHaveBeenCalled());
        expect(Macro.create).toHaveBeenCalledOnce();
        expect(game.user.assignHotbarMacro).toHaveBeenCalledWith(
            expect.objectContaining({ id: "new-macro" }),
            4,
        );
    });

    it("leaves existing macros and other document drops to Foundry", () => {
        expect(createHM3Macro({ type: "Macro", uuid: "Macro.manual" }, 2)).toBe(true);
        expect(fromUuid).not.toHaveBeenCalled();
        expect(Macro.create).not.toHaveBeenCalled();
        expect(game.user.assignHotbarMacro).not.toHaveBeenCalled();
    });

    it("warns when the dropped item cannot be resolved", async () => {
        fromUuid.mockResolvedValue(null);
        expect(createHM3Macro({ type: "Item", uuid: "Actor.missing.Item.missing" }, 5)).toBe(false);
        await vi.waitFor(() => expect(ui.notifications.warn).toHaveBeenCalled());
        expect(Macro.create).not.toHaveBeenCalled();
    });
});
