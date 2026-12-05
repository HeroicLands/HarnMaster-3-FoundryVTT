/**
 * Save only open, changed prose fields before a sheet replaces its form.
 * @param {object} sheet The document sheet being refreshed.
 * @returns {Promise<boolean>} Whether a draft was saved.
 */
export async function saveOpenRichText(sheet) {
    const editors = [...(sheet.element?.querySelectorAll("prose-mirror") ?? [])].filter(
        (editor) =>
            editor.open &&
            editor.isDirty?.() &&
            ["system.description", "system.biography"].includes(editor.name),
    );
    if (!editors.length) return false;
    const values = Object.fromEntries(editors.map((editor) => [editor.name, editor.value]));
    const disabled = editors.map((editor) => editor.disabled);
    editors.forEach((editor) => {
        editor.disabled = true;
    });
    try {
        await sheet.document.update(values);
        for (const [name, value] of Object.entries(values)) {
            if (sheet.document.system[name.slice("system.".length)] !== value) {
                throw new Error(`Unable to save ${name} before refreshing the sheet.`);
            }
        }
        // The detached old form must not submit its stale fields when the
        // custom element saves as it disconnects.
        for (const editor of editors) {
            editor.addEventListener("change", (event) => event.stopPropagation(), { once: true });
        }
    } catch (error) {
        editors.forEach((editor, index) => {
            editor.disabled = disabled[index];
        });
        throw error;
    }
    return true;
}
