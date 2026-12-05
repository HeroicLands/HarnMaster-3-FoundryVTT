import { beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";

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
                        async _prepareContext() {
                            return {};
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
        });
        expect(enrichHTML).toHaveBeenCalledWith(actor.system.biography, {
            relativeTo: actor,
            secrets: false,
        });
    });
});
