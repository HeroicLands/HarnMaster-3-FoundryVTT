// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import {
    currentFormData,
    finishRichTextReplacement,
    prepareRichTextReplacement,
    waitForRichTextBeforeClose,
    watchRichText,
} from "../module/sheet-rich-text.js";

vi.mock("../module/actor/actor.js", () => ({ HarnMasterActor: class {} }));
vi.mock("../module/utility.js", async (importOriginal) => ({
    ...(await importOriginal()),
    aeDuration: vi.fn(() => "duration"),
}));
vi.mock("../module/macros.js", () => ({}));
vi.mock("../module/effect.js", () => ({ onManageActiveEffect: vi.fn() }));

const actorTemplates = [
    "character-sheet.html",
    "character-limited.html",
    "creature-sheet.html",
    "creature-limited.html",
    "container-sheet.html",
    "container-limited.html",
];
const itemTemplates = [
    "armorlocation-sheet.html",
    "armorgear-sheet.html",
    "containergear-sheet.html",
    "injury-sheet.html",
    "invocation-sheet.html",
    "item-sheet.html",
    "miscgear-sheet.html",
    "missilegear-sheet.html",
    "psionic-sheet.html",
    "skill-sheet.html",
    "spell-sheet.html",
    "trait-sheet.html",
    "weapongear-sheet.html",
];

function source(folder, name) {
    return fs.readFileSync(path.join("templates", folder, name), "utf8");
}

function editorBlocks(text) {
    return [
        ...text.matchAll(
            /\{\{#if editable\}\}\s*(<prose-mirror[\s\S]*?<\/prose-mirror\s*>)\s*\{\{else\}\}\s*(<div class="editor">[\s\S]*?<\/div>\s*<\/div>)\s*\{\{\/if\}\}/g,
        ),
    ];
}

describe("sheet rich text", () => {
    for (const [folder, files] of [
        ["actor", actorTemplates],
        ["item", itemTemplates],
    ]) {
        for (const name of files) {
            it(`${folder}/${name} renders editable and read-only text without the legacy editor`, () => {
                const text = source(folder, name);
                expect(text).not.toMatch(/\{\{editor\b/);
                const blocks = editorBlocks(text);
                expect(blocks.length).toBeGreaterThan(0);
                for (const match of blocks) {
                    const template = Handlebars.compile(match[0]);
                    const context = {
                        document: { uuid: "Actor.a.Item.b" },
                        adata: {
                            description: '<p title="quoted">Raw & text</p>',
                            biography: "<p>Bio</p>",
                        },
                        idata: { description: '<p title="quoted">Raw & text</p>' },
                        enrichedDescription: "<p><a data-link>Visible link</a></p>",
                        enrichedBiography: "<p>Visible bio</p>",
                    };
                    const editable = template({ ...context, editable: true }).replace(/\s+/g, " ");
                    expect(editable).toContain('<prose-mirror name="system.');
                    expect(editable).toContain('data-document-uuid="Actor.a.Item.b"');
                    expect(editable).toMatch(/data-original-value="[^"\n]*&lt;p/);
                    expect(editable).toMatch(/value="[^"\n]*&lt;p/);
                    expect(editable).toMatch(/ toggled relative\s*>/);
                    const readonly = template({ ...context, editable: false });
                    expect(readonly).not.toContain("<prose-mirror");
                    expect(readonly).not.toContain("Raw &amp; text");
                    expect(readonly).toMatch(/Visible (link|bio)/);
                }
            });
        }
    }
});

describe("esoteric edit controls", () => {
    let sheetClass;
    beforeAll(async () => {
        globalThis.foundry = {
            applications: {
                api: { HandlebarsApplicationMixin: (base) => base },
                sheets: {
                    ActorSheetV2: class {
                        _canRender() {}
                        async _preRender() {}
                        async _prepareContext() {
                            return {};
                        }
                    },
                    ItemSheetV2: class {
                        get item() {
                            return this.document;
                        }
                        _canRender() {}
                        async _preRender() {}
                        async _prepareContext() {
                            return { editable: true, document: this.document };
                        }
                    },
                },
            },
        };
        ({ HarnMasterBaseActorSheet: sheetClass } =
            await import("../module/actor/base-actor-sheet.js"));
    });

    for (const type of ["spell", "invocation", "psionic"]) {
        it(`opens the embedded ${type} sheet selected by its rendered row`, () => {
            const template = source("actor", "character-sheet.html");
            const start = template.indexOf(`{{#if (eq item.type "${type}")}}`);
            expect(start).toBeGreaterThanOrEqual(0);
            const row = template.slice(start, template.indexOf("</li>", start));
            expect(row).toMatch(/class="item [^"]+"/);
            expect(row).toContain('data-item-id="{{item.id}}"');
            expect(row).toContain("item-control item-edit");
            const render = vi.fn();
            const items = new Map([[`${type}-1`, { sheet: { render } }]]);
            const handlers = sheetClass.prototype._clickHandlers.call({ actor: { items } });
            const control = {
                closest: (selector) =>
                    selector === ".item" ? { dataset: { itemId: `${type}-1` } } : null,
            };
            handlers[".item-edit"]({}, control);
            expect(render).toHaveBeenCalledWith(true);
            expect(render).toHaveBeenCalledTimes(1);
        });
    }

    it("enriches descriptions relative to the actor and limits secrets to owners", async () => {
        const enrichHTML = vi.fn(async (text) => `enriched:${text}`);
        foundry.applications.ux = { TextEditor: { implementation: { enrichHTML } } };
        foundry.utils = { deepClone: (value) => value };
        globalThis.CONFIG = { HM3: {} };
        globalThis.game = {
            settings: { get: () => false },
            documentTypes: { Macro: [] },
        };
        globalThis.CONST = {
            ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5, UPGRADE: 4, DOWNGRADE: 3 },
        };
        const effect = {
            id: "effect-1",
            name: "Effect",
            sourceName: "Source",
            disabled: false,
            changes: [{ key: "system.eph.meleeAMLMod", mode: 2, value: 5 }],
        };
        const actor = {
            type: "container",
            isOwner: false,
            limited: true,
            system: {
                description: "A @UUID[Item.example] link",
                biography: "<section class='secret'>hidden</section>",
                capacity: { max: 1, value: 0 },
            },
            items: [],
            effects: [effect],
            getRollData: () => ({ level: 7 }),
        };
        const result = await sheetClass.prototype._prepareContext.call(
            {
                document: actor,
                actor,
                options: {},
                isEditable: false,
            },
            {},
        );
        expect(result.effects[effect.id]).toEqual({
            id: effect.id,
            label: "Effect",
            sourceName: "Source",
            duration: "duration",
            source: effect,
            changes: "Melee Attacks + 5",
            disabled: false,
        });
        expect(result.enrichedDescription).toBe("enriched:A @UUID[Item.example] link");
        expect(enrichHTML).toHaveBeenCalledWith(actor.system.description, {
            relativeTo: actor,
            secrets: false,
            rollData: { level: 7 },
        });
        expect(enrichHTML).toHaveBeenCalledWith(actor.system.biography, {
            relativeTo: actor,
            secrets: false,
            rollData: { level: 7 },
        });
    });

    function makeEditor(name, initial) {
        const listeners = new Map();
        const editor = {
            open: true,
            name,
            value: initial,
            dataset: { originalValue: initial },
            disabled: false,
            inert: false,
            isDirty: () => true,
            source: null,
            querySelector: (selector) =>
                selector === ":scope > .source-editor" ? editor.source : editor.saveButton,
            addEventListener: vi.fn((type, callback) => listeners.set(type, callback)),
            removeEventListener: vi.fn((type, callback) => {
                if (listeners.get(type) === callback) listeners.delete(type);
            }),
        };
        let source = null;
        Object.defineProperty(editor, "source", {
            get: () => source,
            set: (value) => {
                source = value;
                editor.sourceChanged?.();
            },
            configurable: true,
        });
        return { editor, listeners };
    }

    function editorFixture() {
        const field = makeEditor("system.description", "old");
        const document = {
            name: "Original name",
            system: {
                description: "old",
                biography: "bio",
                schema: { getField: () => ({ clean: (value) => value.trim() }) },
            },
            update: vi.fn(async (changes) => {
                document.system.description = changes["system.description"];
            }),
        };
        const editors = [field.editor];
        const sheet = {
            element: { querySelectorAll: () => editors },
            document,
            render: vi.fn(() => new Promise(() => {})),
        };
        globalThis.MutationObserver = class {
            constructor(callback) {
                this.callback = callback;
            }
            observe(editor) {
                editor.sourceChanged = this.callback;
            }
        };
        watchRichText(sheet);
        field.listeners.get("open")();
        return { sheet, document, editors, ...field };
    }

    it("saves only the edited field and queues a fresh render after an unrelated change", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.value = "draft";
        document.name = "GM's new name";
        expect(prepareRichTextReplacement(sheet)).toBe(false);
        expect(editor.disabled).toBe(true);
        expect(editor.inert).toBe(true);
        await vi.waitFor(() => expect(sheet.render).toHaveBeenCalled());
        expect(document.update).toHaveBeenCalledWith({ "system.description": "draft" });
        expect(document.name).toBe("GM's new name");
        expect(prepareRichTextReplacement(sheet)).toBe(true);
        const stopPropagation = vi.fn();
        listeners.get("change")({ stopPropagation });
        expect(stopPropagation).toHaveBeenCalledOnce();
        finishRichTextReplacement(sheet);
    });

    it("ignores closed editors and selection-only transactions", () => {
        const { sheet, document, editor } = editorFixture();
        expect(prepareRichTextReplacement(sheet)).toBe(true);
        editor.open = false;
        editor.value = "draft";
        expect(prepareRichTextReplacement(sheet)).toBe(true);
        expect(document.update).not.toHaveBeenCalled();
    });

    it("detects a remote change that arrives while an editor is opening", () => {
        const { sheet, document, editor, listeners } = editorFixture();
        globalThis.ui = { notifications: { warn: vi.fn() } };
        document.system.description = "GM's revised text";
        // The editor opened with the original rendered value despite the newer document.
        listeners.get("open")();
        editor.value = "my draft";
        expect(prepareRichTextReplacement(sheet)).toBe(false);
        expect(document.update).not.toHaveBeenCalled();
        expect(editor.value).toBe("my draft");
        const event = { preventDefault: vi.fn() };
        listeners.get("save")(event);
        expect(event.preventDefault).toHaveBeenCalledOnce();
        expect(ui.notifications.warn).toHaveBeenCalled();
    });

    it("keeps every editor inert while a targeted save is pending", async () => {
        const { sheet, document, editor, editors } = editorFixture();
        const second = makeEditor("system.biography", "bio");
        editors.push(second.editor);
        watchRichText(sheet);
        second.listeners.get("open")();
        editor.value = "draft";
        let finishUpdate;
        document.update.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    finishUpdate = () => {
                        document.system.description = "draft";
                        resolve();
                    };
                }),
        );
        expect(prepareRichTextReplacement(sheet)).toBe(false);
        expect(editor.inert).toBe(true);
        expect(second.editor.inert).toBe(true);
        await vi.waitFor(() => expect(finishUpdate).toBeTypeOf("function"));
        let closed = false;
        const closing = waitForRichTextBeforeClose(sheet).then(() => {
            closed = true;
        });
        await Promise.resolve();
        expect(closed).toBe(false);
        // An inert control cannot accept a user's second edit during the save.
        if (!second.editor.inert) second.editor.value = "would be lost";
        expect(second.editor.value).toBe("bio");
        finishUpdate();
        await closing;
        expect(closed).toBe(true);
        await vi.waitFor(() => expect(sheet.render).toHaveBeenCalled());
        expect(second.editor.inert).toBe(true);
        expect(prepareRichTextReplacement(sheet)).toBe(true);
        finishRichTextReplacement(sheet);
        expect(second.editor.inert).toBe(false);
    });

    it("refuses refresh in HTML source mode and limits other change submissions to their field", () => {
        const { sheet, document, editor } = editorFixture();
        globalThis.ui = { notifications: { warn: vi.fn() } };
        editor.source = { value: "source-only edit" };
        editor.value = editor.source.value;
        editor.isDirty = () => false;
        expect(prepareRichTextReplacement(sheet)).toBe(false);
        expect(document.update).not.toHaveBeenCalled();
        expect(editor.source.value).toBe("source-only edit");
        foundry.utils = { expandObject: (object) => object };
        const data = { object: { "system.level": 2, name: "stale" } };
        expect(
            currentFormData(
                sheet,
                { type: "change", target: { name: "system.level" } },
                data,
                () => data.object,
            ),
        ).toEqual({ "system.level": 2 });
        expect(() => currentFormData(sheet, { type: "submit" }, data, () => data.object)).toThrow(
            /Save the open text editor/,
        );
    });

    it("keeps live drafts editable if a targeted update is cancelled", async () => {
        const { sheet, document, editor } = editorFixture();
        globalThis.ui = { notifications: { error: vi.fn() } };
        editor.value = "draft";
        document.update = vi.fn(async () => {});
        expect(prepareRichTextReplacement(sheet)).toBe(false);
        await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalled());
        expect(editor.disabled).toBe(false);
        expect(editor.inert).toBe(false);
        expect(editor.value).toBe("draft");
    });

    it("waits for a normal open draft to save before allowing close", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.value = "draft";
        let finishUpdate;
        document.update.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    finishUpdate = () => {
                        document.system.description = "draft";
                        resolve();
                    };
                }),
        );
        let closed = false;
        const closing = waitForRichTextBeforeClose(sheet).then(() => {
            closed = true;
        });
        await vi.waitFor(() => expect(finishUpdate).toBeTypeOf("function"));
        expect(closed).toBe(false);
        expect(editor.inert).toBe(true);
        expect(document.update).toHaveBeenCalledWith({ "system.description": "draft" });
        finishUpdate();
        await closing;
        expect(closed).toBe(true);
        const stopPropagation = vi.fn();
        listeners.get("change")({ stopPropagation });
        expect(stopPropagation).toHaveBeenCalledOnce();
    });

    it("saves an open HTML source draft before close", async () => {
        const { sheet, document, editor } = editorFixture();
        editor.source = { value: "old" };
        editor.source.value = "source draft";
        editor.isDirty = () => false;
        await waitForRichTextBeforeClose(sheet);
        expect(document.update).toHaveBeenCalledWith({ "system.description": "source draft" });
        expect(document.system.description).toBe("source draft");
    });

    it("does not overwrite remote text when an unchanged source editor is open", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        listeners.get("click")({
            target: { closest: (selector) => selector.includes("source-code") },
        });
        editor.value = "formatted old";
        editor.source = { value: "formatted old" };
        document.system.description = "remote edit";
        await waitForRichTextBeforeClose(sheet);
        expect(document.update).not.toHaveBeenCalled();
        expect(document.system.description).toBe("remote edit");
    });

    it.each(["cancelled", "rejected"])(
        "keeps a source draft open when an explicit save is %s",
        async (result) => {
            const { document, editor, listeners } = editorFixture();
            globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } };
            editor.source = { value: "old" };
            editor.source.value = "source draft";
            document.update =
                result === "cancelled" ?
                    vi.fn(async () => {})
                :   vi.fn(async () => {
                        throw new Error("failed");
                    });
            const event = {
                target: { closest: (selector) => selector.includes("save") },
                preventDefault: vi.fn(),
                stopImmediatePropagation: vi.fn(),
            };
            listeners.get("click")(event);
            expect(event.preventDefault).toHaveBeenCalledOnce();
            await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalled());
            expect(editor.source.value).toBe("source draft");
            expect(editor.open).toBe(true);
            expect(editor.inert).toBe(false);
        },
    );

    it("allows native teardown after a successful explicit save", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.value = "draft";
        const nativeSave = { preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
        editor.saveButton = {
            click: vi.fn(() => {
                listeners.get("save")({ ...nativeSave, type: "save" });
                editor.open = false;
            }),
        };
        listeners.get("click")({
            target: { closest: (selector) => selector.includes("save") },
            preventDefault: vi.fn(),
            stopImmediatePropagation: vi.fn(),
        });
        await vi.waitFor(() => expect(editor.saveButton.click).toHaveBeenCalledOnce());
        expect(document.system.description).toBe("draft");
        expect(nativeSave.preventDefault).not.toHaveBeenCalled();
        expect(editor.open).toBe(false);
        expect(sheet.render).toHaveBeenCalled();
    });

    it("guards a reopened editor after an earlier save", async () => {
        const { document, editor, listeners } = editorFixture();
        globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn() } };
        editor.value = "first draft";
        editor.saveButton = {
            click: vi.fn(() => {
                listeners.get("save")({ type: "save", preventDefault: vi.fn() });
                editor.open = false;
            }),
        };
        const saveClick = () => ({
            target: { closest: (selector) => selector.includes("save") },
            preventDefault: vi.fn(),
            stopImmediatePropagation: vi.fn(),
        });
        listeners.get("click")(saveClick());
        await vi.waitFor(() => expect(editor.saveButton.click).toHaveBeenCalledOnce());
        editor.open = true;
        listeners.get("open")();
        editor.value = "second draft";
        document.update = vi.fn().mockRejectedValue(new Error("cancelled"));
        const event = saveClick();
        listeners.get("click")(event);
        expect(event.preventDefault).toHaveBeenCalledOnce();
        await vi.waitFor(() => expect(ui.notifications.error).toHaveBeenCalled());
        expect(editor.open).toBe(true);
        expect(editor.value).toBe("second draft");
        expect(editor.saveButton.click).toHaveBeenCalledOnce();
    });

    it("retains the rendered baseline when an unchanged editor closes after a remote edit", async () => {
        const { sheet, document, editor, editors, listeners } = editorFixture();
        globalThis.ui = { notifications: { warn: vi.fn(), error: vi.fn() } };
        const biography = makeEditor("system.biography", "bio");
        editors.push(biography.editor);
        watchRichText(sheet);
        biography.listeners.get("open")();
        biography.editor.source = { value: "bio" };
        document.system.description = "remote text";
        editor.saveButton = {
            click: vi.fn(() => {
                listeners.get("save")({ type: "save", preventDefault: vi.fn() });
                editor.open = false;
            }),
        };
        const saveClick = () => ({
            target: { closest: (selector) => selector.includes("save") },
            preventDefault: vi.fn(),
            stopImmediatePropagation: vi.fn(),
        });
        listeners.get("click")(saveClick());
        await vi.waitFor(() => expect(editor.saveButton.click).toHaveBeenCalledOnce());
        expect(document.update).not.toHaveBeenCalled();
        expect(editor.dataset.originalValue).toBe("old");
        editor.open = true;
        listeners.get("open")();
        editor.value = "old plus edits";
        listeners.get("click")(saveClick());
        expect(ui.notifications.warn).toHaveBeenCalled();
        expect(document.update).not.toHaveBeenCalled();
        expect(document.system.description).toBe("remote text");
        expect(editor.open).toBe(true);
    });

    it("accepts the field-cleaned source value when saving and closing", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.source = { value: "old" };
        editor.source.value = "source draft\n";
        document.update.mockImplementation(async (changes) => {
            document.system.description = changes["system.description"].trim();
        });
        await waitForRichTextBeforeClose(sheet);
        expect(document.system.description).toBe("source draft");
        expect(listeners.has("change")).toBe(true);
    });

    it("accepts the field-cleaned source value for explicit save", async () => {
        const { document, editor, listeners } = editorFixture();
        editor.source = { value: "old" };
        editor.source.value = "source draft\n";
        document.update.mockImplementation(async (changes) => {
            document.system.description = changes["system.description"].trim();
        });
        editor.saveButton = {
            click: vi.fn(() => listeners.get("save")({ type: "save", preventDefault: vi.fn() })),
        };
        listeners.get("click")({
            target: { closest: (selector) => selector.includes("save") },
            preventDefault: vi.fn(),
            stopImmediatePropagation: vi.fn(),
        });
        await vi.waitFor(() => expect(editor.saveButton.click).toHaveBeenCalledOnce());
        expect(document.system.description).toBe("source draft");
    });

    it("permits native editor teardown after a clean sheet refresh", () => {
        const { sheet, listeners } = editorFixture();
        expect(prepareRichTextReplacement(sheet)).toBe(true);
        const nativeSave = { preventDefault: vi.fn() };
        listeners.get("save")({ ...nativeSave, type: "save" });
        expect(nativeSave.preventDefault).not.toHaveBeenCalled();
    });

    it("keeps the draft and editor available when its close-time save is cancelled", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.value = "draft";
        document.update = vi.fn(async () => {});
        await expect(waitForRichTextBeforeClose(sheet)).rejects.toThrow(/Unable to save/);
        expect(editor.inert).toBe(false);
        expect(editor.disabled).toBe(false);
        expect(editor.value).toBe("draft");
        expect(listeners.has("change")).toBe(false);
    });

    it("leaves a conflicting draft open unless discarding it is explicitly chosen", async () => {
        const { sheet, document, editor, listeners } = editorFixture();
        editor.value = "my draft";
        document.system.description = "GM's text";
        const confirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        foundry.applications.api.DialogV2 = { confirm };
        await expect(waitForRichTextBeforeClose(sheet)).rejects.toThrow(/remains open/);
        expect(editor.inert).toBe(false);
        expect(editor.value).toBe("my draft");
        expect(document.update).not.toHaveBeenCalled();
        await waitForRichTextBeforeClose(sheet);
        expect(document.system.description).toBe("GM's text");
        expect(document.update).not.toHaveBeenCalled();
        const saveEvent = { preventDefault: vi.fn() };
        listeners.get("save")(saveEvent);
        expect(saveEvent.preventDefault).not.toHaveBeenCalled();
        const changeEvent = { stopPropagation: vi.fn() };
        listeners.get("change")(changeEvent);
        expect(changeEvent.stopPropagation).toHaveBeenCalledOnce();
        expect(confirm.mock.calls[0][0].no.default).toBe(true);
    });

    for (const type of ["spell", "invocation", "psionic"]) {
        it(`prepares and renders the ${type} item sheet without reading legacy data`, async () => {
            const enrichHTML = vi.fn(async (text) => `enriched:${text}`);
            foundry.applications.ux = { TextEditor: { implementation: { enrichHTML } } };
            foundry.utils = { deepClone: (value) => value };
            globalThis.CONFIG = { HM3: {} };
            globalThis.game = { documentTypes: { Macro: [] } };
            const skill = {
                name: "A skill",
                system: { type: type === "invocation" ? "Ritual" : "Magic" },
            };
            Object.defineProperty(skill, "data", {
                get() {
                    throw new Error("legacy skill.data");
                },
            });
            const effect = { id: "effect-1", sourceName: "Source" };
            const item = {
                type,
                uuid: `Actor.a.Item.${type}`,
                isOwner: true,
                system: { description: "Level [[@level]]" },
                effects: [effect],
                getRollData: () => ({ level: 7 }),
            };
            Object.defineProperty(item, "data", {
                get() {
                    throw new Error("legacy item.data");
                },
            });
            const { HarnMasterItemSheet } = await import("../module/item/item-sheet.js");
            const sheet = new HarnMasterItemSheet();
            sheet.document = item;
            sheet.actor = { items: [], itemTypes: { skill: [skill] } };
            const context = await sheet._prepareContext({});
            expect(context.effects[effect.id]).toEqual({
                source: "Source",
                duration: "duration",
                data: effect,
                changes: "No Changes",
            });
            expect(enrichHTML).toHaveBeenCalledWith(item.system.description, {
                relativeTo: item,
                secrets: true,
                rollData: { level: 7 },
            });
            const handlebars = Handlebars.create();
            handlebars.registerHelper("localize", (key) => key);
            handlebars.registerHelper("selectOptions", () => "");
            handlebars.registerHelper("toChoices", (values) => values);
            handlebars.registerHelper("or", (a, b) => a || b);
            const html = handlebars.compile(source("item", `${type}-sheet.html`))(context);
            expect(html).toContain(`data-document-uuid="${item.uuid}"`);
            expect(html).toContain("enriched:Level [[@level]]");
            if (type === "spell")
                expect(context.convocations).toEqual({ "": "Unassigned", "A skill": "A skill" });
            if (type === "invocation")
                expect(context.deities).toEqual({ "": "Unassigned", "A skill": "A skill" });
        });
    }

    it("uses the linked journal page's permission when enriching its secrets", async () => {
        const enrichHTML = vi.fn(async (text) => `enriched:${text}`);
        foundry.applications.ux = { TextEditor: { implementation: { enrichHTML } } };
        foundry.utils = { deepClone: (value) => value };
        globalThis.CONFIG = { HM3: {} };
        globalThis.game = { user: { id: "user-1" }, documentTypes: { Macro: [] } };
        const page = {
            isOwner: false,
            name: "Rules",
            text: { content: "Private page" },
            testUserPermission: vi.fn(() => true),
        };
        globalThis.fromUuid = vi.fn(async () => page);
        const item = {
            type: "psionic",
            uuid: "Actor.a.Item.b",
            isOwner: true,
            system: {
                description:
                    "@UUID[Compendium.hm3.journals.JournalEntry.abc123.JournalEntryPage.def456]",
            },
            effects: [],
            getRollData: () => ({ level: 7 }),
        };
        const { HarnMasterItemSheet } = await import("../module/item/item-sheet.js");
        const sheet = new HarnMasterItemSheet();
        sheet.document = item;
        sheet.actor = { items: [], itemTypes: { skill: [] } };
        const context = await sheet._prepareContext({});
        expect(page.testUserPermission).toHaveBeenCalledWith(game.user, "OBSERVER");
        expect(context.descriptionPage.html).toBe("enriched:Private page");
        expect(enrichHTML).toHaveBeenCalledWith(page.text.content, {
            relativeTo: item,
            secrets: false,
            rollData: { level: 7 },
        });
    });

    it("does not read a linked page the user cannot observe", async () => {
        const enrichHTML = vi.fn(async (text) => `enriched:${text}`);
        foundry.applications.ux = { TextEditor: { implementation: { enrichHTML } } };
        foundry.utils = { deepClone: (value) => value };
        globalThis.CONFIG = { HM3: {} };
        globalThis.game = { user: { id: "user-1" }, documentTypes: { Macro: [] } };
        const page = {
            isOwner: false,
            testUserPermission: vi.fn(() => false),
            get text() {
                throw new Error("private page text read");
            },
        };
        globalThis.fromUuid = vi.fn(async () => page);
        const item = {
            type: "psionic",
            uuid: "Actor.a.Item.b",
            isOwner: true,
            system: {
                description:
                    "@UUID[Compendium.hm3.journals.JournalEntry.abc123.JournalEntryPage.def456]",
            },
            effects: [],
            getRollData: () => ({ level: 7 }),
        };
        const { HarnMasterItemSheet } = await import("../module/item/item-sheet.js");
        const sheet = new HarnMasterItemSheet();
        sheet.document = item;
        sheet.actor = { items: [], itemTypes: { skill: [] } };
        const context = await sheet._prepareContext({});
        expect(page.testUserPermission).toHaveBeenCalledWith(game.user, "OBSERVER");
        expect(context.descriptionPage.unavailable).toBe(true);
        expect(enrichHTML).toHaveBeenCalledWith(
            item.system.description,
            expect.objectContaining({ relativeTo: item }),
        );
    });
});
