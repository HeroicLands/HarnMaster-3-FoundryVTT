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
        expect(html).toContain('value="50" readonly');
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
            system: { abilities: { agility: { base: 10 } } },
            update: vi.fn().mockResolvedValue(undefined),
        };
        await changeMovementMode(event, actor);
        expect(event.stopImmediatePropagation).toHaveBeenCalledOnce();
        expect(actor.update).toHaveBeenCalledWith({ "system.move.base": value });
        expect(target.disabled).toBe(false);
    });

    it("restores the selection if updating fails", async () => {
        const target = { value: "automatic", disabled: false, matches: () => true };
        const actor = { update: vi.fn().mockRejectedValue(new Error("failed")) };
        await expect(
            changeMovementMode({ target, stopImmediatePropagation: vi.fn() }, actor),
        ).rejects.toThrow("failed");
        expect(target.value).toBe("manual");
        expect(target.disabled).toBe(false);
    });
});
