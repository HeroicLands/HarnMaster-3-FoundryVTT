// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ICONS = path.join(ROOT, "assets/icons");
const SOURCE = "https://github.com/game-icons/icons/blob/";
const ART_SOURCE = "https://github.com/HeroicLands/art/blob/";

function metadata(file) {
    const values = {};
    for (const line of fs.readFileSync(file, "utf8").trim().split("\n")) {
        const match = /^([a-z]+): (.*)$/.exec(line);
        if (match) values[match[1]] = match[2].startsWith('"') ? JSON.parse(match[2]) : match[2];
    }
    return values;
}

describe("Game-Icons attribution", () => {
    it("keeps the shipped credits and per-icon provenance in agreement", () => {
        const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
        const section = readme
            .split("## Game-Icons artwork\n")[1]
            ?.split("\nLakise and Runic Fonts")[0];
        expect(section).toBeTruthy();
        expect(section).toContain("https://creativecommons.org/licenses/by/3.0/");
        const credits = new Map();
        for (const line of section.split("\n")) {
            const match = /^\|\s*`([^`]+)`\s*\|\s*\[[^\]]+\]\(([^)]+)\)\s*\|\s*([^|]+?)\s*\|$/.exec(
                line,
            );
            if (!match) continue;
            expect(credits.has(match[1]), match[1]).toBe(false);
            credits.set(match[1], { source: match[2], author: match[3].trim() });
        }
        expect(credits.size).toBeGreaterThan(0);

        const documented = new Set();
        for (const sidecar of fs.readdirSync(ICONS).filter((name) => name.endsWith(".svg.yaml"))) {
            const record = metadata(path.join(ICONS, sidecar));
            if (!record.source?.startsWith(SOURCE)) continue;
            const icon = sidecar.slice(0, -".yaml".length);
            expect(fs.existsSync(path.join(ICONS, icon)), icon).toBe(true);
            expect(record.license, icon).toBe("CC-BY-3.0");
            expect(record.ai, icon).toBe("false");
            expect(record.notes, icon).toBeTruthy();
            expect(credits.get(icon), icon).toEqual({
                source: record.source,
                author: record.attribution,
            });
            documented.add(icon);
        }
        expect([...documented].sort()).toEqual([...credits.keys()].sort());
    });
});

describe.each([
    [
        "Font Awesome artwork",
        "Game-Icons artwork",
        "https://raw.githubusercontent.com/FortAwesome/Font-Awesome/",
        "CC-BY-4.0",
    ],
])("%s attribution", (heading, nextHeading, sourcePrefix, license) => {
    it("keeps shipped credits and per-icon provenance in agreement", () => {
        const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
        const section = readme.split(`## ${heading}\n`)[1]?.split(`\n## ${nextHeading}\n`)[0];
        expect(section).toBeTruthy();
        const credits = new Map();
        for (const line of section.split("\n")) {
            const match = /^\|\s*`([^`]+)`\s*\|\s*\[[^\]]+\]\(([^)]+)\)\s*\|\s*([^|]+?)\s*\|$/.exec(
                line,
            );
            if (!match) continue;
            expect(credits.has(match[1]), match[1]).toBe(false);
            credits.set(match[1], { source: match[2], author: match[3].trim() });
        }
        expect(credits.size).toBeGreaterThan(0);
        const documented = new Set();
        for (const sidecar of fs.readdirSync(ICONS).filter((name) => name.endsWith(".svg.yaml"))) {
            const record = metadata(path.join(ICONS, sidecar));
            if (!record.source?.startsWith(sourcePrefix)) continue;
            const icon = sidecar.slice(0, -".yaml".length);
            expect(fs.existsSync(path.join(ICONS, icon)), icon).toBe(true);
            expect(record.license, icon).toBe(license);
            expect(record.ai, icon).toBe("false");
            expect(record.notes, icon).toBeTruthy();
            expect(credits.get(icon), icon).toEqual({
                source: record.source,
                author: record.attribution,
            });
            documented.add(icon);
        }
        expect([...documented].sort()).toEqual([...credits.keys()].sort());
    });
});

describe("Heroic Lands artwork attribution", () => {
    it("keeps shipped credits and per-icon provenance in agreement", () => {
        const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
        const section = readme
            .split("## Heroic Lands artwork\n")[1]
            ?.split("\n## Font Awesome artwork\n")[0];
        expect(section).toBeTruthy();
        const credits = new Map();
        for (const line of section.split("\n")) {
            const match = /^\|\s*`([^`]+)`\s*\|\s*\[[^\]]+\]\(([^)]+)\)\s*\|$/.exec(line);
            if (!match) continue;
            expect(credits.has(match[1]), match[1]).toBe(false);
            credits.set(match[1], match[2]);
        }
        expect(credits.size).toBeGreaterThan(0);
        const documented = new Set();
        for (const sidecar of fs.readdirSync(ICONS).filter((name) => name.endsWith(".svg.yaml"))) {
            const record = metadata(path.join(ICONS, sidecar));
            if (!record.source?.startsWith(ART_SOURCE)) continue;
            const icon = sidecar.slice(0, -".yaml".length);
            expect(fs.existsSync(path.join(ICONS, icon)), icon).toBe(true);
            expect(record.license, icon).toBe("CC-BY-SA-4.0");
            expect(record.attribution, icon).toBe("Tom Rodriguez");
            expect(record.ai, icon).toBe("false");
            expect(credits.get(icon), icon).toBe(record.source);
            documented.add(icon);
        }
        expect([...documented].sort()).toEqual([...credits.keys()].sort());
    });
});
