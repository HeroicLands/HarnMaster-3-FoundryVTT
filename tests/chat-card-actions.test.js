// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../module/macros.js", () => ({ injuryRoll: vi.fn(), dodgeResume: vi.fn() }));

describe("chat card actions", () => {
    let HarnMasterActor;
    let injuryRoll;
    let dodgeResume;
    let token;

    beforeAll(async () => {
        globalThis.Actor = class {};
        globalThis.foundry = { utils: {} };
        globalThis.Hooks = { on: vi.fn(), once: vi.fn(), call: vi.fn() };
        ({ HarnMasterActor } = await import("../module/actor/actor.js"));
        ({ injuryRoll, dodgeResume } = await import("../module/macros.js"));
    });

    beforeEach(() => {
        vi.clearAllMocks();
        token = { id: "token-1", name: "Defender", actor: { items: [] } };
        globalThis.game = { actors: { get: vi.fn() } };
        globalThis.canvas = { tokens: { get: vi.fn((id) => (id === token.id ? token : null)) } };
        globalThis.ui = { notifications: { error: vi.fn() } };
    });

    function root() {
        const callbacks = new Set();
        return {
            addEventListener: (type, callback) => {
                if (type === "click") callbacks.add(callback);
            },
            dispatch: (event) => {
                for (const callback of callbacks) callback(event);
            },
        };
    }

    function click(data = { action: "injury", tokenId: "token-1" }, ours = true) {
        const button = { dataset: data, disabled: false };
        const event = {
            target: {
                closest: (selector) =>
                    ours && selector === ".hm3.chat-card .card-buttons button" ? button : null,
            },
            preventDefault: vi.fn(),
        };
        return { button, event };
    }

    it("handles a transient message and deduplicates the same click in the chat log", async () => {
        const message = root();
        const log = root();
        HarnMasterActor.chatListeners(message);
        HarnMasterActor.chatListeners(message);
        HarnMasterActor.chatListeners(log);
        const { event } = click();
        message.dispatch(event);
        log.dispatch(event);
        await vi.waitFor(() => expect(injuryRoll).toHaveBeenCalledTimes(1));
        expect(injuryRoll).toHaveBeenCalledTimes(1);
        expect(injuryRoll).toHaveBeenCalledWith(
            token.actor,
            expect.objectContaining({ tokenId: token.id }),
        );
    });

    it("keeps the button disabled while injury is pending and restores it after rejection", async () => {
        let reject;
        injuryRoll.mockReturnValueOnce(new Promise((_, fail) => (reject = fail)));
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click();
        const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
        message.dispatch(event);
        expect(button.disabled).toBe(true);
        reject(new Error("roll failed"));
        await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalledOnce());
        expect(errorLog).toHaveBeenCalledWith("HM3 | Chat card action failed", expect.any(Error));
        expect(button.disabled).toBe(false);
        errorLog.mockRestore();
    });

    it("keeps a defense disabled until its promise rejects and reports the error", async () => {
        let reject;
        dodgeResume.mockReturnValueOnce(new Promise((_, fail) => (reject = fail)));
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({
            action: "dodge",
            atkTokenId: "token-1",
            defTokenId: "token-1",
        });
        const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
        message.dispatch(event);
        expect(dodgeResume).toHaveBeenCalledOnce();
        expect(button.disabled).toBe(true);
        reject(new Error("defense failed"));
        await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalledOnce());
        expect(button.disabled).toBe(false);
        expect(errorLog).toHaveBeenCalledWith("HM3 | Chat card action failed", expect.any(Error));
        errorLog.mockRestore();
    });

    it("ignores an injury action whose token is unavailable", async () => {
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({ action: "injury", tokenId: "missing" });
        message.dispatch(event);
        expect(injuryRoll).not.toHaveBeenCalled();
        expect(button.disabled).toBe(false);
    });

    it("ignores an injury action without a token or active canvas", async () => {
        globalThis.canvas = undefined;
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({ action: "injury" });
        message.dispatch(event);
        expect(injuryRoll).not.toHaveBeenCalled();
        expect(button.disabled).toBe(false);
    });

    it("rolls injury for the defender when the attacker token has disappeared", async () => {
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { event } = click({
            action: "injury",
            visibleActorId: "defender",
            tokenId: "token-1",
            atkTokenId: "deleted-attacker",
            attackWeapon: "Sword",
            aim: "high",
            aspect: "edged",
            impact: "10",
        });
        message.dispatch(event);
        await vi.waitFor(() => expect(injuryRoll).toHaveBeenCalledOnce());
        expect(injuryRoll).toHaveBeenCalledWith(
            token.actor,
            expect.objectContaining({ attackerId: "deleted-attacker", attackWeapon: "Sword" }),
        );
        expect(canvas.tokens.get).not.toHaveBeenCalledWith("deleted-attacker");
    });

    it("leaves another system's card buttons alone", () => {
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({ action: "injury", tokenId: "token-1" }, false);
        message.dispatch(event);
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(button.disabled).toBe(false);
        expect(injuryRoll).not.toHaveBeenCalled();
    });
});
