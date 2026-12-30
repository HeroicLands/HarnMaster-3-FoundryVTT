// This file is part of HeroicLands.
// Copyright (c) 2026-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

const FIELDS = new Set(["system.description", "system.biography"]);
const baselines = new WeakMap();
const watched = new WeakSet();
const discarding = new WeakSet();
const tearingDown = new WeakSet();
const pending = new WeakMap();
const frozen = new WeakMap();
const detachedChanges = new WeakMap();
const sourceBaselines = new WeakMap();
const sourceEntryValues = new WeakMap();
const sourceSelector = ":scope > .source-editor";

function allEditors(sheet) {
    return [...(sheet.element?.querySelectorAll("prose-mirror") ?? [])].filter((editor) =>
        FIELDS.has(editor.name),
    );
}

function currentField(sheet, editor) {
    return sheet.document.system[editor.name.slice("system.".length)] ?? "";
}

function cleanField(sheet, name, value) {
    return sheet.document.system.schema.getField(name.slice("system.".length)).clean(value);
}

function draftValue(editor) {
    return editor.querySelector(sourceSelector)?.value ?? editor.value;
}

function isDirty(editor, baseline) {
    const source = editor.querySelector(sourceSelector);
    if (source && !sourceBaselines.has(source)) {
        throw new Error("The HTML source editor is opening; try again.");
    }
    const sourceBaseline = source && sourceBaselines.get(source);
    return source ?
            sourceBaseline.editorValue !== baseline.editorValue ||
                source.value !== sourceBaseline.value
        :   editor.value !== baseline.editorValue;
}

function conflict(sheet, editor, baseline) {
    const current = currentField(sheet, editor);
    return (
        current !== baseline.documentValue &&
        isDirty(editor, baseline) &&
        current !== cleanField(sheet, editor.name, draftValue(editor))
    );
}

function warning() {
    ui.notifications.warn(
        "This text changed elsewhere. Copy your draft before closing the editor.",
    );
}

/** Record the raw document value that was rendered before the editor opened. */
export function watchRichText(sheet) {
    for (const editor of allEditors(sheet)) {
        if (watched.has(editor)) continue;
        watched.add(editor);
        editor.addEventListener("open", () => {
            tearingDown.delete(editor);
            discarding.delete(editor);
            const handler = detachedChanges.get(editor);
            if (handler) editor.removeEventListener("change", handler);
            detachedChanges.delete(editor);
            baselines.set(editor, {
                editorValue: editor.value,
                documentValue: editor.dataset.originalValue ?? "",
            });
        });
        const observeSource = () => {
            const source = editor.querySelector(sourceSelector);
            if (source && !sourceBaselines.has(source)) {
                sourceBaselines.set(source, {
                    value: source.value,
                    editorValue: sourceEntryValues.get(editor) ?? editor.value,
                });
            }
        };
        if (typeof MutationObserver !== "undefined") {
            new MutationObserver(observeSource).observe(editor, { childList: true });
        }
        const save = (event) => {
            if (discarding.has(editor) || tearingDown.has(editor)) {
                if (event.type === "save") tearingDown.delete(editor);
                return;
            }
            event.preventDefault();
            event.stopImmediatePropagation?.();
            void saveEditor(sheet, editor);
        };
        editor.addEventListener("save", save);
        editor.addEventListener(
            "click",
            (event) => {
                if (event.target.closest?.('button[data-action="source-code"]')) {
                    sourceEntryValues.set(editor, editor.value);
                }
                if (event.target.closest?.('button[data-action="save"]')) save(event);
            },
            true,
        );
        editor.addEventListener(
            "keydown",
            (event) => {
                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s")
                    save(event);
            },
            true,
        );
    }
}

async function saveEditor(sheet, editor) {
    if (pending.has(sheet)) return;
    const baseline = baselines.get(editor);
    if (!baseline) {
        ui.notifications.warn("The text editor is opening; try saving again.");
        return;
    }
    try {
        if (conflict(sheet, editor, baseline)) {
            warning();
            return;
        }
        const value = draftValue(editor);
        let saved = false;
        if (isDirty(editor, baseline)) {
            freeze(sheet, allEditors(sheet));
            const saving = Promise.resolve().then(() =>
                sheet.document.update({ [editor.name]: value }),
            );
            pending.set(sheet, saving);
            await saving;
            if (currentField(sheet, editor) !== cleanField(sheet, editor.name, value))
                throw new Error("Text update was cancelled.");
            saved = true;
        }
        const button = editor.querySelector('button[data-action="save"]');
        if (!button) throw new Error("The editor save control is unavailable.");
        stopDetachedChange(editor);
        thaw(sheet);
        button.click();
        editor.dataset.originalValue = saved ? currentField(sheet, editor) : baseline.documentValue;
        pending.delete(sheet);
        void sheet.render();
    } catch (error) {
        console.error(error);
        ui.notifications.error("Could not save the text; your draft is still open.");
    } finally {
        pending.delete(sheet);
        thaw(sheet);
    }
}

/** Restrict change submissions to their changed field and prevent stale full-form submissions. */
export function currentFormData(sheet, event, formData, fallback) {
    const name = event?.type === "change" ? event.target?.name : undefined;
    if (name && Object.hasOwn(formData.object, name)) {
        return foundry.utils.expandObject({ [name]: formData.object[name] });
    }
    if (
        allEditors(sheet)
            .filter((editor) => editor.open)
            .some((editor) => {
                const baseline = baselines.get(editor);
                return (
                    editor.querySelector(sourceSelector) ||
                    !baseline ||
                    editor.value !== baseline.editorValue
                );
            })
    )
        throw new Error("Save the open text editor before submitting this sheet.");
    return fallback();
}

function thaw(sheet) {
    const prior = frozen.get(sheet);
    if (!prior) return;
    for (const { editor, disabled, inert } of prior) {
        editor.disabled = disabled;
        editor.inert = inert;
    }
    frozen.delete(sheet);
}

function freeze(sheet, editors) {
    if (!frozen.has(sheet)) {
        frozen.set(
            sheet,
            editors.map((editor) => ({ editor, disabled: editor.disabled, inert: editor.inert })),
        );
    }
    for (const editor of editors) {
        editor.disabled = true;
        editor.inert = true;
    }
}

function stopDetachedChange(editor) {
    tearingDown.add(editor);
    const previous = detachedChanges.get(editor);
    if (previous) editor.removeEventListener("change", previous);
    const handler = (event) => {
        event.stopPropagation();
        detachedChanges.delete(editor);
    };
    detachedChanges.set(editor, handler);
    editor.addEventListener("change", handler, { once: true });
}

/**
 * Check drafts at the moment a sheet would replace its HTML. A targeted save
 * queues a fresh render; until then the old form stays visible and editors are
 * frozen so no second draft can be lost during the update.
 */
export function prepareRichTextReplacement(sheet) {
    if (pending.has(sheet)) return false;
    const editors = allEditors(sheet);
    const dirty = [];
    for (const editor of editors.filter((entry) => entry.open)) {
        const baseline = baselines.get(editor);
        if (editor.querySelector(sourceSelector)) {
            ui.notifications.warn(
                "Close the HTML source editor to refresh this sheet; your draft is still open.",
            );
            return false;
        }
        if (!baseline) {
            ui.notifications.warn("The text editor is opening; try refreshing the sheet again.");
            return false;
        }
        if (conflict(sheet, editor, baseline)) {
            warning();
            return false;
        }
        if (editor.value !== baseline.editorValue) dirty.push(editor);
    }
    if (!dirty.length) {
        // A detached old editor must not submit stale form fields on disconnect.
        for (const editor of editors.filter((entry) => entry.open)) {
            stopDetachedChange(editor);
        }
        return true;
    }
    const values = Object.fromEntries(dirty.map((editor) => [editor.name, editor.value]));
    freeze(sheet, editors);
    const saving = Promise.resolve()
        .then(() => sheet.document.update(values))
        .then(() => {
            for (const [name, value] of Object.entries(values)) {
                if (
                    sheet.document.system[name.slice("system.".length)] !==
                    cleanField(sheet, name, value)
                ) {
                    throw new Error(`Unable to save ${name} before refreshing the sheet.`);
                }
            }
            for (const editor of dirty) {
                baselines.set(editor, {
                    editorValue: editor.value,
                    documentValue: currentField(sheet, editor),
                });
            }
        });
    pending.set(sheet, saving);
    saving
        .then(() => {
            pending.delete(sheet);
            return sheet.render();
        })
        .then(() => {
            thaw(sheet);
        })
        .catch((error) => {
            pending.delete(sheet);
            thaw(sheet);
            console.error(error);
            ui.notifications.error(
                "Could not save the open text editor; your draft is still open.",
            );
        });
    return false;
}

/** Save open drafts before closing, or let the user discard a conflicting draft. */
export async function waitForRichTextBeforeClose(sheet) {
    const saving = pending.get(sheet);
    if (saving) await saving;
    const editors = allEditors(sheet);
    const open = editors.filter((entry) => entry.open);
    if (!open.length) return;
    freeze(sheet, editors);
    try {
        let conflicting = false;
        const dirty = [];
        for (const editor of open) {
            const baseline = baselines.get(editor);
            if (!baseline)
                throw new Error("The text editor is opening; try closing the sheet again.");
            if (conflict(sheet, editor, baseline)) conflicting = true;
            if (isDirty(editor, baseline)) dirty.push(editor);
        }
        if (conflicting) {
            const discard = await foundry.applications.api.DialogV2.confirm({
                window: { title: "Text changed elsewhere" },
                content:
                    "<p>Another user changed this text. Close without saving your drafts? The saved text remains unchanged.</p>",
                yes: { label: "Discard drafts and close" },
                no: { label: "Keep editing", default: true },
            });
            if (discard !== true) throw new Error("The sheet remains open with your drafts.");
            for (const editor of open) discarding.add(editor);
        } else if (dirty.length) {
            const values = Object.fromEntries(
                dirty.map((editor) => [editor.name, draftValue(editor)]),
            );
            await sheet.document.update(values);
            for (const [name, value] of Object.entries(values)) {
                if (
                    sheet.document.system[name.slice("system.".length)] !==
                    cleanField(sheet, name, value)
                ) {
                    throw new Error(`Unable to save ${name} before closing the sheet.`);
                }
            }
        }
        for (const editor of open) stopDetachedChange(editor);
    } catch (error) {
        thaw(sheet);
        if (error.message !== "The sheet remains open with your drafts.") {
            ui.notifications.warn(error.message);
        }
        throw error;
    }
}

/** Restore any prior controls after a replacement succeeds or fails. */
export function finishRichTextReplacement(sheet) {
    thaw(sheet);
}
