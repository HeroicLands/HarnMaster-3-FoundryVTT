// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import Handlebars from "handlebars";

function template(path) {
    return fs.readFileSync(path, "utf8");
}

describe("distance labels", () => {
    for (const name of ["character-sheet", "creature-sheet", "creature-limited"]) {
        it(`${name} labels both movement values in feet and keeps the base editable`, () => {
            const source = template(`templates/actor/${name}.html`);
            const movement = source.match(/<li class="attribute move flexcol">[\s\S]*?<\/li>/)[0];
            const rendered = Handlebars.compile(movement)({
                adata: { move: { effective: 25, base: 30 } },
            });
            expect(rendered).toContain("Move (ft)");
            expect(rendered).toMatch(/class="move-eff"[^>]*>\s*25\s*<\/span\s*>/);
            expect(rendered).toMatch(/name="system\.move\.base"\s+value="30"/);
        });
    }

    it("labels missile range values without changing their editable field names", () => {
        const source = template("templates/item/missilegear-sheet.html");
        const ranges = source.match(
            /<li class="flexrow" id="missilegear-range-values">[\s\S]*?<\/li>/,
        )[0];
        const rendered = Handlebars.compile(ranges)({
            idata: { range: { short: 10, medium: 20, long: 30, extreme: 40 } },
        });
        expect(rendered).toContain("Range (ft)");
        for (const [band, value] of Object.entries({
            short: 10,
            medium: 20,
            long: 30,
            extreme: 40,
        })) {
            expect(rendered).toContain(`name="system.range.${band}"`);
            expect(rendered).toContain(`value="${value}"`);
        }
    });

    it("identifies range and impact in both actor missile lists", () => {
        for (const name of ["character-sheet", "creature-sheet"]) {
            const source = template(`templates/actor/${name}.html`);
            expect(source).toContain("Missile Weapons (ft / impact)");
            expect(source).toContain("{{system.range.short}}/{{system.impact.short}}");
        }
    });

    it("labels the displayed attack distance and range choices in feet", () => {
        const source = template("templates/dialog/attack-dialog.html");
        expect(source).toContain("Distance (ft):");
        expect(source).toContain("<span>{{distance}}</span>");
        expect(source).toContain("Range (Max Distance in ft):");
        expect(source).toContain('<select name="range">');
        expect(source).toContain('value="{{key}}"');
    });
});
