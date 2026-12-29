// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Reports a reference that does not resolve at run time.
 *
 * Content is built by people over time, so a skill, item, actor, pack or page
 * that one document names may not exist in the world. The code that follows
 * such a reference skips whatever depends on it and calls this function, which
 * writes one warning naming the missing reference. The warning never makes a
 * game decision: it reports what the system leaves out, and the user can still
 * act by hand.
 */

const warned = new Set();

/**
 * The text that identifies a document in a warning and in the de-duplication
 * key.
 * @param {object|undefined|null} owner
 * @returns {string}
 */
function ownerKey(owner) {
    return owner?.uuid ?? owner?.id ?? owner?.name ?? "";
}

/**
 * The sentence a warning carries.
 * @param {string} kind What the reference names, such as "skill" or "compendium pack".
 * @param {string} reference The name, code, id or UUID that did not resolve.
 * @param {object|undefined|null} owner The document holding the reference.
 * @param {object|undefined|null} [source] The item or effect inside `owner` that holds it.
 * @returns {string}
 */
export function missingReferenceMessage(kind, reference, owner, source = null) {
    const names = [source?.name, owner?.name].filter(Boolean);
    const where = names.length ? ` (referenced by ${names.join(" on ")})` : "";
    return `Missing ${kind} "${reference}"${where}; it is skipped.`;
}

/**
 * Warn about a reference that does not resolve.
 *
 * With `notify`, the warning is a user notification, which Foundry also writes
 * to the console; otherwise it is a console warning. With `once`, which is the
 * default, a reference warns a single time for each owner document while the
 * world is loaded, so data preparation, which runs many times, warns once. A
 * user action passes `once: false` so that each attempt reports why it did
 * nothing.
 *
 * The de-duplication key is the identity of the referring document, the kind
 * and the reference. The referring document is `source` when given, such as
 * the item or effect inside an actor, and `owner` otherwise. Names appear only
 * in the message, so renaming a document neither repeats a warning nor hides
 * another document's warning.
 *
 * @param {string} kind What the reference names, as a fixed phrase.
 * @param {string} reference The name, code, id or UUID that did not resolve.
 * @param {{owner?: object|null, source?: object|null, notify?: boolean, once?: boolean}} [options]
 * @returns {boolean} Whether a warning was written.
 */
export function warnMissingReference(
    kind,
    reference,
    { owner = null, source = null, notify = false, once = true } = {},
) {
    if (once) {
        const key = `${ownerKey(source ?? owner)}\u0000${kind}\u0000${reference}`;
        if (warned.has(key)) return false;
        warned.add(key);
    }
    const message = missingReferenceMessage(kind, reference, owner, source);
    const notifications = globalThis.ui?.notifications;
    if (notify && typeof notifications?.warn === "function") {
        notifications.warn(message);
    } else {
        console.warn(`HM3 | ${message}`);
    }
    return true;
}

/**
 * Forget which references have already warned, so each warns again.
 */
export function resetMissingReferenceWarnings() {
    warned.clear();
}

/**
 * The options for a select that names another document, keeping a value that
 * no longer matches any option.
 *
 * A select whose stored value is not among its options shows the first option
 * instead, and the sheet's next save writes that option over the stored value.
 * Keeping the missing value as its own, marked option leaves the reference
 * unchanged until the user picks another.
 *
 * With `ignoreCase`, a stored value that matches a name in another case
 * counts as found, as it does when the actor prepares its data. Its option
 * keeps the stored value, so a save does not rewrite it.
 *
 * With `blankLabel`, a blank stored value gets an empty option with that
 * label, placed first. The select then shows the reference as unassigned
 * instead of showing the first real option, and every real option stays
 * selectable.
 *
 * @param {string[]} names The names of the documents that exist.
 * @param {string|undefined|null} current The stored value.
 * @param {{kind: string, owner?: object|null, source?: object|null, ignoreCase?: boolean, blankLabel?: string|null}} options
 *   What the value names and who holds it, for the warning, and the label of
 *   the empty option for a blank value.
 * @returns {Record<string, string>} Option values mapped to their labels.
 */
export function choicesKeepingMissing(
    names,
    current,
    { kind, owner = null, source = null, ignoreCase = false, blankLabel = null },
) {
    const choices = Object.fromEntries(names.map((name) => [name, name]));
    const blank = current === undefined || current === null || current === "";
    if (blank && blankLabel !== null && !("" in choices)) {
        return { "": blankLabel, ...choices };
    }
    if (typeof current !== "string" || current === "" || current in choices) return choices;
    const match = ignoreCase ? names.find((n) => n.toLowerCase() === current.toLowerCase()) : null;
    if (match !== undefined && match !== null) {
        delete choices[match];
        choices[current] = match;
        return choices;
    }
    choices[current] = `${current} (missing)`;
    warnMissingReference(kind, current, { owner, source });
    return choices;
}

/**
 * Show a fallback image in place of each editable document image that does
 * not load, and warn once naming the original path.
 *
 * Only the displayed `src` changes. The document keeps the stored path, so the
 * image comes back when the file is restored, and the image picker still opens
 * on the stored path.
 *
 * @param {ParentNode|null|undefined} root The rendered sheet.
 * @param {{owner?: object|null, fallback: string}} options
 */
export function replaceMissingImages(root, { owner = null, fallback }) {
    for (const img of root?.querySelectorAll?.("img[data-edit]") ?? []) {
        const original = img.getAttribute("src") ?? "";
        if (original === "" || original === fallback) continue;
        const replace = () => {
            if (img.getAttribute("src") !== original) return;
            warnMissingReference("image", original, { owner });
            img.setAttribute("src", fallback);
        };
        if (img.complete && typeof img.decode === "function") {
            // An image that has already finished loading reports a failed
            // load only through decode().
            img.decode().catch(replace);
        } else {
            img.addEventListener("error", replace, { once: true });
        }
    }
}
