import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../module/macros.js", () => ({ injuryRoll: vi.fn() }));

describe("chat card actions", () => {
    let HarnMasterActor;
    let injuryRoll;
    let token;

    beforeAll(async () => {
        globalThis.Actor = class {};
        globalThis.foundry = { utils: {} };
        globalThis.Hooks = { on: vi.fn(), once: vi.fn(), call: vi.fn() };
        ({ HarnMasterActor } = await import("../module/actor/actor.js"));
        ({ injuryRoll } = await import("../module/macros.js"));
    });

    beforeEach(() => {
        vi.clearAllMocks();
        token = { id: "token-1", name: "Defender", actor: { items: [] } };
        globalThis.game = { actors: { get: vi.fn() } };
        globalThis.canvas = { tokens: { get: vi.fn((id) => (id === token.id ? token : null)) } };
    });

    function root() {
        const callbacks = new Set();
        return {
            addEventListener: (type, callback) => {
                if (type === "click") callbacks.add(callback);
            },
            dispatch: (event) => [...callbacks].map((callback) => callback(event)),
        };
    }

    function click(data = { action: "injury", tokenId: "token-1" }) {
        const button = { dataset: data, disabled: false };
        const event = {
            target: { closest: () => button },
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
        const calls = [...message.dispatch(event), ...log.dispatch(event)];
        await Promise.all(calls);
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
        const [action] = message.dispatch(event);
        expect(button.disabled).toBe(true);
        reject(new Error("roll failed"));
        await expect(action).rejects.toThrow("roll failed");
        expect(button.disabled).toBe(false);
    });

    it("ignores an injury action whose token is unavailable", async () => {
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({ action: "injury", tokenId: "missing" });
        await Promise.all(message.dispatch(event));
        expect(injuryRoll).not.toHaveBeenCalled();
        expect(button.disabled).toBe(false);
    });

    it("ignores an injury action without a token or active canvas", async () => {
        globalThis.canvas = undefined;
        const message = root();
        HarnMasterActor.chatListeners(message);
        const { button, event } = click({ action: "injury" });
        await Promise.all(message.dispatch(event));
        expect(injuryRoll).not.toHaveBeenCalled();
        expect(button.disabled).toBe(false);
    });
});
