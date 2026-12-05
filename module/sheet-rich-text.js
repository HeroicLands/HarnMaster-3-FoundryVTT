const FIELDS = new Set(["system.description", "system.biography"]);
const baselines = new WeakMap();
const watched = new WeakSet();
const sourceSelector = ":scope > .source-editor";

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

/** Record what an editor started with so another user's text is never overwritten silently. */
export function watchRichText(sheet) {
    for (const editor of sheet.element?.querySelectorAll("prose-mirror") ?? []) {
        if (!FIELDS.has(editor.name) || watched.has(editor)) continue;
        watched.add(editor);
        editor.addEventListener("open", () => {
            baselines.set(editor, {
                editorValue: editor.value,
                documentValue: currentField(sheet, editor),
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

function pendingEditors(sheet) {
    return [...(sheet.element?.querySelectorAll("prose-mirror") ?? [])].filter(
        (editor) => editor.open && FIELDS.has(editor.name),
    );
}

/** Restrict change submissions to their changed field and prevent stale full-form submissions. */
export function currentFormData(sheet, event, formData, fallback) {
    const name = event?.type === "change" ? event.target?.name : undefined;
    if (name && Object.hasOwn(formData.object, name)) {
        return foundry.utils.expandObject({ [name]: formData.object[name] });
    }
    if (
        pendingEditors(sheet).some((editor) => {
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

/** Save only open, changed prose fields before a sheet replaces its form. */
export async function saveOpenRichText(sheet) {
    const editors = pendingEditors(sheet);
    const dirty = [];
    for (const editor of editors) {
        const baseline = baselines.get(editor);
        if (editor.querySelector(sourceSelector)) {
            ui.notifications.warn(
                "Close the HTML source editor to refresh this sheet; your draft is still open.",
            );
            throw new Error("The HTML source editor is open.");
        }
        if (!baseline) throw new Error("The text editor is not ready to refresh.");
        if (conflict(sheet, editor, baseline)) {
            warning();
            throw new Error("The text changed elsewhere while the editor was open.");
        }
        if (editor.value !== baseline.editorValue) dirty.push(editor);
    }
    if (!dirty.length) return false;
    const values = Object.fromEntries(dirty.map((editor) => [editor.name, editor.value]));
    const prior = dirty.map((editor) => ({ disabled: editor.disabled, inert: editor.inert }));
    dirty.forEach((editor) => {
        editor.disabled = true;
        editor.inert = true;
    });
    try {
        await sheet.document.update(values);
        for (const [name, value] of Object.entries(values)) {
            if (sheet.document.system[name.slice("system.".length)] !== value) {
                throw new Error(`Unable to save ${name} before refreshing the sheet.`);
            }
        }
        // A detached old editor must not submit stale form fields on disconnect.
        for (const editor of dirty) {
            editor.addEventListener("change", (event) => event.stopPropagation(), { once: true });
        }
    } catch (error) {
        dirty.forEach((editor, index) => {
            editor.disabled = prior[index].disabled;
            editor.inert = prior[index].inert;
        });
        throw error;
    }
    return true;
}
