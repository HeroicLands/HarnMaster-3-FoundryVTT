// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { siteBuildConfig } from "@heroiclands/package-build/content-config";
import { siteSettings } from "@heroiclands/package-build/engine/site-config";
import { writeSite } from "@heroiclands/package-build/engine/site-render";

const packageJson = JSON.parse(
    fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
let fixture;
afterEach(() => {
    if (fixture) fs.rmSync(fixture, { recursive: true, force: true });
    fixture = undefined;
});

describe("public homepage build", () => {
    it("forwards arguments to the public site build after fetching dependencies", () => {
        fixture = fs.mkdtempSync(path.join(os.tmpdir(), "hm3-site-build-"));
        const bin = path.join(fixture, "node_modules", ".bin");
        fs.mkdirSync(bin, { recursive: true });
        fs.writeFileSync(
            path.join(fixture, "package.json"),
            JSON.stringify({
                private: true,
                scripts: { "build:site": packageJson.scripts["build:site"] },
            }),
        );
        const log = path.join(fixture, "commands.log");
        for (const name of ["run-s", "package-build"]) {
            fs.writeFileSync(
                path.join(bin, name),
                `#!/bin/sh\nprintf '%s\\n' '${name}' \"$@\" >> \"$HM3_SITE_TEST_LOG\"\n`,
                {
                    mode: 0o755,
                },
            );
        }
        execFileSync("npm", ["run", "build:site", "--", "--verbose"], {
            cwd: fixture,
            env: { ...process.env, HM3_SITE_TEST_LOG: log },
            stdio: "pipe",
        });
        expect(fs.readFileSync(log, "utf8").trim().split("\n")).toEqual([
            "run-s",
            "build:deps",
            "package-build",
            "site",
            "build",
            "--root",
            "heroiclands.org",
            "--verbose",
        ]);
    });

    it("renders the public homepage and CDN links with the package path", () => {
        fixture = fs.mkdtempSync(path.join(os.tmpdir(), "hm3-site-render-"));
        const configured = {
            contentPackage: "hm3",
            homepage: packageJson.homepage,
            site: {
                title: "HarnMaster 3",
                description: "The HarnMaster 3 system.",
                assets: "https://cdn.heroiclands.org",
                sitemaps: [],
            },
        };
        const resolved = siteBuildConfig(configured, { root: "heroiclands.org" });
        const settings = siteSettings({ config: resolved });
        writeSite({
            site: { ...settings, year: 2026 },
            pages: [
                {
                    kind: "home",
                    url: "/hm3/",
                    title: "HarnMaster 3",
                    params: { type: "homepage" },
                    content: "<p>A system for Foundry VTT.</p>",
                },
            ],
            out: fixture,
        });
        const sitemap = fs.readFileSync(path.join(fixture, "sitemap.xml"), "utf8");
        const homepage = fs.readFileSync(path.join(fixture, "index.html"), "utf8");
        expect(sitemap).toContain("https://www.heroiclands.org/hm3/");
        expect(homepage).toContain("https://cdn.heroiclands.org/images/brand/hl-dragon-white.svg");
        expect(sitemap + homepage).not.toContain("internal.heroiclands.org");
        expect(configured.site.assets).toBe("https://cdn.heroiclands.org");
    });
});
