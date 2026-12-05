# Contributing to the HârnMaster 3 system

This repository ships the `hm3` **Foundry VTT game system** — the code Foundry
loads, its Handlebars templates and styles, its localization, and four
compendium packs of game content.

It is an unofficial implementation of HârnMaster 3, a game by Columbia Games,
Inc. Game mechanics may be implemented; the creative expression used to describe
them in the published books is not ours to reproduce.

## Filing an issue

**This repository tracks its own work.** Every issue is classified on four
axes — **type**, **priority**, **labels**, **milestone** — defined in the
[Issue Reporting standard](.github/ISSUE_REPORTING.md).

- [Open an issue](https://github.com/HeroicLands/HarnMaster-3-FoundryVTT/issues/new)
- [Issue Reporting standard](.github/ISSUE_REPORTING.md)

Exploitable weaknesses go to a **private advisory**, never a public issue — see
[SECURITY.md](SECURITY.md).

## Making a change

`main` is protected: it takes no direct pushes, and merges are squash-only.
Every change lands through a pull request.

1. **Find or file the tracking issue.** Pure housekeeping (`chore/*`) may skip
   this; anything else gets an issue first, so you have its number for the
   branch.
2. **Branch off current `main`**, named `<type>/<issue_#>_<short-kebab-summary>`
   — e.g. `feat/308_automatic-blind-rolls`, `bug/327_active-effects-attack-ml`.
   Issue-free housekeeping is `chore/<slug>`.

   **Git refuses a commit on `main`, and a commit message that credits an
   assistant.** The POSIX-shell hooks in `.githooks/` run at `git commit`, and
   `npm ci` activates them (`git config core.hooksPath .githooks` does the
   same). To commit on `main` anyway, `git commit --no-verify`; to opt this
   checkout out, `git config hooks.allowCommitOnMain true`.

3. **Make the change**, keeping it small and focused.
4. **Declare the release.** Add a changeset — `npm run changeset` — saying
   whether this is a `patch`, `minor` or `major` and what changed. Write it for
   someone reading the release notes, not for the reviewer. A change that adds
   none ships nothing, because the release is versioned from changesets.
5. **Verify it.** `npm run build:local` must pass. It compiles the styles,
   stages the assets, builds the compendium packs and generates
   `system.json`, so a failure means the system would not load.
6. **Commit** in Conventional-Commits style, and **open a pull request** with
   `Closes #<n>` and a what/why description.

**No AI/assistant attribution** in commit messages, pull-request titles or
bodies, or issues — no `Co-Authored-By:` trailer naming an assistant, and no
"Generated with Claude Code"-style signature. A committed `commit-msg` hook
(activated by `npm ci`) rejects such commits locally, and the **No
Attribution** check fails any pull request carrying it.

## Working on the compendium packs

The packs are **committed JSON**, one file per document, under
`assets/packs/<name>/`. No compendium document in this repository is compiled
from Markdown — `assets/content/` holds one note, and it is not a pack document
(see [The package homepage](#the-package-homepage)).

The comfortable loop is to edit inside Foundry and extract the result.
`npm run build:unpackdb` does not read Foundry's data directory: it extracts the
LevelDB packs in `build/stage/packs/<name>/` and **replaces** the whole
`assets/packs/<name>/` directory with the result, deleting any file there that
the extraction does not write. Foundry's edits therefore have to be copied into
`build/stage/packs/` first.

```bash
npm run build:local      # build everything into build/stage/
npm run deploy:dev       # install the stage into $FOUNDRYVTT_DEV_DATA/Data/systems/hm3/
#   ... edit the compendium in Foundry, then close the world so Foundry
#   flushes the packs, and copy each edited installed pack over its staged copy:
cp -R "$FOUNDRYVTT_DEV_DATA/Data/systems/hm3/packs/items/." build/stage/packs/items/
cp -R "$FOUNDRYVTT_DEV_DATA/Data/systems/hm3/packs/system-help/." build/stage/packs/system-help/
npm run build:unpackdb   # extract build/stage/packs/<name>/ into assets/packs/<name>/
git diff                 # review what actually changed
```

The extraction covers every declared pack (`items` and `system-help`), so copy
both: a pack left as built extracts back to its committed JSON, and a pack
missing from `build/stage/packs/` stops the script with an error naming
`npm run build:compiledb`. Running `build:compiledb` (or any build) after the
copy overwrites it, so extract before rebuilding.

Round-tripping without editing produces no diff, so anything `git diff` shows is
a change you made. Editing the JSON by hand is equally valid for small fixes.

That promise is checked rather than merely stated. `npm run lint:roundtrip` —
part of `build:noci`, so CI and every local build run it — extracts the packs it
has just compiled into a scratch directory and compares them byte for byte with
`assets/packs/`. It fails on a file named something the extractor would not
choose, on bytes that differ, and on a document present on only one side; the
remedy for all three is `npm run build:unpackdb`, then commit the result. Hand
edits therefore have to match what the extractor writes, down to the filename
(`<name>_<id>.json`) and the trailing newline.

**Never commit the compiled packs.** The LevelDB directories Foundry actually
reads are build output: `build:compiledb` writes them into `build/stage/packs/`,
which is not tracked. Only the JSON under `assets/packs/<name>/` belongs in
git. `npm run lint:packs` enforces this and CI runs it, so a pull request adding
`.ldb` files fails — if you find yourself wanting to commit them, the build step
you are looking for is `npm run build:local`.

## The package homepage

`hm3` publishes one web page, at `https://www.heroiclands.org/hm3/`, and that
page is `assets/content/Homepage.md` — a `type: homepage` note, whose whole
frontmatter envelope is `type` and an optional `title`. It compiles to a page
rather than to a compendium document, so it appears in no pack.

```bash
npm run build:site       # renders it into build/site/hm3/
```

The site build selects the public `heroiclands.org` root. Its pages use
`https://www.heroiclands.org/hm3/` and its pictures use
`https://cdn.heroiclands.org`. The build writes local files; publishing the
site and uploading pictures to the CDN are separate operations.

It is **authored, not generated**: everything on it is a person's choice, so
keep it accurate against `README.md` and the manifest rather than letting it
drift into claims the system does not make. `build/site/` is a build artifact
— wiped on every run, and gitignored.

The authored content tree contains only the homepage, so the site publishes that page.

## Running the system locally

**The loadable system is `build/stage/`, not the repository root.** `system.json`
is generated, the styles are compiled, and the packs are built — none of those
exist in the checkout. Point Foundry at the stage, or use `npm run deploy:dev`,
which installs it into the data directory named by `FOUNDRYVTT_DEV_DATA`.

## Command reference

Every script is run as `npm run <name>`; arguments for the underlying command
go after `--`. Scripts that are one `package-build` command are described in
the [package-build command manual](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md),
which holds the options and exit codes. This table says what each script runs
and when to reach for it.

### Build

| Script               | Runs                                                                                                                     | Use it to                                                                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`              | `npm ci && npm run build:noci`                                                                                           | Build from a clean install of the locked dependencies, as CI does.                                                                                                                                                                  |
| `build:local`        | `npm i && npm run build:noci`                                                                                            | Build while you work; this is the check a pull request needs. See [Making a change](#making-a-change).                                                                                                                              |
| `build:noci`         | `run-s build:stage-reset build:assemble`                                                                                 | Rebuild `build/stage/` without touching `node_modules`. The steps are in the table below.                                                                                                                                           |
| `clean`              | [`package-build clean`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-clean)     | Remove build output. `npm run clean -- --distclean` also removes `node_modules`.                                                                                                                                                    |
| `build:site`         | `run-s build:deps && package-build site build --root heroiclands.org`                                                    | Render the public package homepage into `build/site/`. See [The package homepage](#the-package-homepage). Manual: [`site build`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-site-build). |
| `serve:site`         | `run-s build:deps && package-build site serve`                                                                           | Preview the package homepage in a browser. Manual: [`site serve`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-site-serve).                                                                |
| `watch:css`          | `sass --load-path=scss --watch scss/hm3.scss build/stage/css/hm3.css`                                                    | Recompile the stylesheet on every save.                                                                                                                                                                                             |
| `build:unpackdb`     | `node utils/unpack-packs.mjs`                                                                                            | Extract the packs in `build/stage/packs/<name>/` into `assets/packs/<name>/`, replacing that directory. Copy edited installed packs into the stage first; see [Working on the compendium packs](#working-on-the-compendium-packs).  |
| `build:pack-release` | [`package-build release`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-release) | Zip the built stage into the release archive. The release workflow runs it after `build`; run it by hand only to inspect the archive a release would publish.                                                                       |

The steps of `build:noci`, in order. Each runs on its own with
`npm run <name>`, which is how to diagnose one that fails.

| Step | Script                | Runs                                                                                             | Manual or tool                                                                                                              |
| ---- | --------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| 1    | `build:stage-reset`   | `package-build stage reset`                                                                      | [`stage reset`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-stage-reset)          |
| 2    | `build:assemble`      | The five scripts below, in parallel (`run-p`)                                                    |                                                                                                                             |
| 2a   | `build:css`           | `sass --load-path=scss scss/hm3.scss build/stage/css/hm3.css`                                    | [Sass](https://sass-lang.com/documentation/cli/dart-sass/)                                                                  |
| 2b   | `build:content-index` | `package-build content-index`                                                                    | [`content-index`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-content-index-root) |
| 2c   | `build:stage-assets`  | `build:schema`, then `build:assets` (`run-s`)                                                    |                                                                                                                             |
|      | `build:schema`        | `package-build schema`                                                                           | [`schema`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-schema)                    |
|      | `build:assets`        | `package-build assets`                                                                           | [`assets`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-assets)                    |
| 2d   | `build:stage-packs`   | `build:compiledb`, then `lint:roundtrip` (`run-s`)                                               |                                                                                                                             |
|      | `build:compiledb`     | `node utils/compile-packs.mjs`: compiles `assets/packs/<name>/` into `build/stage/packs/<name>/` | [Working on the compendium packs](#working-on-the-compendium-packs)                                                         |
|      | `lint:roundtrip`      | `node utils/check-pack-roundtrip.mjs`                                                            | [Working on the compendium packs](#working-on-the-compendium-packs)                                                         |
| 2e   | `build:system`        | `package-build manifest`                                                                         | [`manifest`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-manifest)                |

`build:deps` (`package-build deps fetch`) is not a step of `build:noci`. It
fills the caches a build resolves other packages through, and only `build:site`
and `serve:site` run it, first. Run it by itself to refresh those caches. Manual:
[`deps fetch`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-deps-fetch).

### Lint and format

| Script              | Runs                                                                                                                                   | Use it to                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `lint`              | In parallel: `lint:format`, `lint:markdown`, `lint:addresses`, `lint:content-links`, `lint:lang`, `lint:packs`                         | Run every lint check CI runs, in parallel. CI runs the `lint:*` steps separately; locally run `npm run lint` rather than the individual steps. |
| `format`            | [`package-build format --write`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-format-paths)   | Rewrite unformatted files in place with the shared Prettier configuration. Run it before committing. `lint:format` only reports.               |
| `lint:markdown:fix` | [`package-build markdown --fix`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-markdown-paths) | Apply the fixes markdownlint can make, then report what remains.                                                                               |
| `lint:roundtrip`    | `node utils/check-pack-roundtrip.mjs`                                                                                                  | Check that `assets/packs/` matches what the extractor writes. See [Working on the compendium packs](#working-on-the-compendium-packs).         |

### Test

| Script          | Runs                    | Use it to                                  |
| --------------- | ----------------------- | ------------------------------------------ |
| `test`          | `vitest run`            | Run the unit tests once.                   |
| `test:watch`    | `vitest`                | Rerun the affected unit tests as you edit. |
| `test:coverage` | `vitest run --coverage` | Run the unit tests and report coverage.    |

### End-to-end suite

The suite needs a Foundry container and a seeded world; the setup is in the
[end-to-end README](cypress/README.md).

| Script      | Runs                                                                                                                         | Use it to                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `e2e:seed`  | [`package-build e2e seed`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-e2e-action) | Write the disposable world.                                                                                                    |
| `e2e:full`  | `package-build e2e run`                                                                                                      | Deploy, reseed, recreate the container and run the whole suite.                                                                |
| `e2e:open`  | `package-build e2e open`                                                                                                     | Take the same from-scratch path as `e2e:full`, then open the interactive Cypress runner.                                       |
| `e2e:fast`  | `package-build e2e fast`                                                                                                     | Rebuild, deploy and rerun without tearing the world down.                                                                      |
| `e2e:sweep` | `package-build e2e sweep`                                                                                                    | Repeat the full run against a Foundry build the repository does not pin; the build is required: `npm run e2e:sweep -- 14.367`. |

### Containers

| Script           | Runs                                                                                                                                           | Use it to                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `container:test` | [`package-build container test`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-container-stage-action) | Control the `test` stage's Foundry container (`FOUNDRYVTT_TEST_DATA` names its data directory). Name the action after `--`: `npm run container:test -- status`, `start`, `stop`, `restart`, `recreate`, `rm`, `logs` or `pull`. |

### Deploy

| Script       | Runs                                                                                                                             | Use it to                                                                                                                                                                                                                                                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `push:dev`   | [`package-build deploy dev`](https://github.com/HeroicLands/package-build/blob/main/docs/commands.md#package-build-deploy-stage) | Install the already built stage into the Foundry data directory named by `FOUNDRYVTT_DEV_DATA`, a local path or a `user@host:/path` SFTP target. `.env.local` and `.env` are read first and an exported shell variable works equally. With the variable unset it exits 1 with `No destination configured for stage 'dev'. Set FOUNDRYVTT_DEV_DATA`. |
| `deploy:dev` | `build:local`, then `push:dev`                                                                                                   | Run `build:local`, then `push:dev`, in one step. See [Running the system locally](#running-the-system-locally).                                                                                                                                                                                                                                     |

### Changesets

| Script              | Runs                                                                                     | Use it to                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changeset`         | `changeset`                                                                              | Add the changeset a change declares. See [Making a change](#making-a-change).                                                                                    |
| `changeset:check`   | `changeset status --since=origin/main`                                                   | List the changesets your branch adds relative to `origin/main` and the version bump they produce.                                                                |
| `changeset:version` | `changeset version`, `package-build changelog group`, then a lockfile-only `npm install` | Apply the pending changesets to the version and changelog. The release workflow runs it in the Version Packages pull request; do not run it in a feature branch. |

`prepare` runs on `npm ci` and points git at `.githooks/`.

## Releasing

Nobody cuts a release by hand. Merging a pull request that carries a changeset
opens (or updates) a **Version Packages** pull request; merging _that_ builds
the system, tags `v<version>`, and publishes the GitHub Release with
`system.zip` and `system.json` attached.

## Pull request checks

A pull request whose title starts with `WIP:` runs the light checks. An existing
required check runs a short guard and fails, blocking merges while the expensive
steps stay skipped. Remove the prefix with `earl pr ready`; it starts fresh
required checks before scheduling a merge. Changing the title by hand does not
start those checks. Main, release and manual runs keep their existing checks.

Check the workflow gating locally with `node --test utils/wip-workflows.test.mjs`.
