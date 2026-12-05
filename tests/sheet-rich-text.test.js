import { beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import { canRefreshRichText } from "../module/sheet-rich-text.js";

vi.mock("../module/actor/actor.js", () => ({ HarnMasterActor: class {} }));
vi.mock("../module/utility.js", () => ({}));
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
                        async _prepareContext() {
                            return {};
                        }
                    },
                    ItemSheetV2: class {
                        get item() {
                            return this.document;
                        }
                        _canRender() {}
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
            effects: [],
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

    it("defers rerender while the editor contains unsaved text", () => {
        const warn = vi.fn();
        globalThis.ui = { notifications: { warn } };
        const editor = { isDirty: vi.fn(() => true) };
        const element = { querySelectorAll: () => [editor] };
        expect(canRefreshRichText(element)).toBe(false);
        expect(warn).toHaveBeenCalledWith("Save the open text editor to refresh this sheet.");
        expect(sheetClass.prototype._canRender.call({ element }, {})).toBe(false);
        editor.isDirty.mockReturnValue(false);
        expect(canRefreshRichText(element)).toBe(true);
        expect(sheetClass.prototype._canRender.call({ element }, {})).toBe(true);
        expect(canRefreshRichText(null)).toBe(true);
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
            const item = {
                type,
                uuid: `Actor.a.Item.${type}`,
                isOwner: true,
                system: { description: "Level [[@level]]" },
                effects: [],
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
            expect(enrichHTML).toHaveBeenCalledWith(item.system.description, {
                relativeTo: item,
                secrets: true,
                rollData: { level: 7 },
            });
            const handlebars = Handlebars.create();
            handlebars.registerHelper("localize", (key) => key);
            handlebars.registerHelper("selectOptions", () => "");
            handlebars.registerHelper("or", (a, b) => a || b);
            const html = handlebars.compile(source("item", `${type}-sheet.html`))(context);
            expect(html).toContain(`data-document-uuid="${item.uuid}"`);
            expect(html).toContain("enriched:Level [[@level]]");
            if (type === "spell") expect(context.convocations).toEqual(["A skill"]);
            if (type === "invocation") expect(context.deities).toEqual(["A skill"]);
        });
    }
});
