// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, describe, expect, it, vi } from "vitest";

describe("movement data schema", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("uses a nullable automatic character default and numeric creature default", async () => {
        class Field {
            constructor(options) {
                this.options = options;
            }
        }
        class SchemaField extends Field {
            constructor(fields) {
                super({});
                this.fields = fields;
            }
        }
        const fields = new Proxy({ SchemaField }, { get: (target, key) => target[key] ?? Field });
        vi.stubGlobal("foundry", { data: { fields }, abstract: { TypeDataModel: class {} } });
        const { CharacterModel, CreatureModel } = await import("../module/data/actor-models.js");
        expect(CharacterModel.defineSchema().move.fields.base.options).toMatchObject({
            nullable: true,
            initial: null,
        });
        expect(CreatureModel.defineSchema().move.fields.base.options).toMatchObject({
            nullable: false,
            initial: 0,
        });
    });
});
