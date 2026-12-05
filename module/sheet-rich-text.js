const FIELDS = new Set(["system.description", "system.biography"]);
const baselines = new WeakMap();
const watched = new WeakSet();
const pending = new WeakMap();
const frozen = new WeakMap();
const sourceSelector = ":scope > .source-editor";

function allEditors(sheet) {
    return [...(sheet.element?.querySelectorAll("prose-mirror") ?? [])].filter((editor) =>
        FIELDS.has(editor.name),
    );
}

function currentField(sheet, editor) {
    return sheet.document.system[editor.name.slice("system.".length)] ?? "";
}

function conflict(sheet, editor, baseline) {
    const current = currentField(sheet, editor);
    return (
        current !== baseline.documentValue &&
        editor.value !== baseline.editorValue &&
        current !== editor.value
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
            baselines.set(editor, {
                editorValue: editor.value,
                documentValue: editor.dataset.originalValue ?? "",
            });
        });
        editor.addEventListener("save", (event) => {
            const baseline = baselines.get(editor);
            if (baseline && conflict(sheet, editor, baseline)) {
                event.preventDefault();
                warning();
            }
        });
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
            editor.addEventListener("change", (event) => event.stopPropagation(), { once: true });
        }
        return true;
    }
    const values = Object.fromEntries(dirty.map((editor) => [editor.name, editor.value]));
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
    const saving = Promise.resolve()
        .then(() => sheet.document.update(values))
        .then(() => {
            for (const [name, value] of Object.entries(values)) {
                if (sheet.document.system[name.slice("system.".length)] !== value) {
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

/** Wait for an in-flight draft save before closing the sheet. */
export async function waitForRichTextBeforeClose(sheet) {
    const saving = pending.get(sheet);
    if (saving) await saving;
    for (const editor of allEditors(sheet).filter((entry) => entry.open)) {
        const baseline = baselines.get(editor);
        if (
            editor.querySelector(sourceSelector) ||
            (baseline && conflict(sheet, editor, baseline))
        ) {
            warning();
            throw new Error("Copy the open text draft before closing the sheet.");
        }
    }
}

/** Restore any prior controls after a replacement succeeds or fails. */
export function finishRichTextReplacement(sheet) {
    thaw(sheet);
}
