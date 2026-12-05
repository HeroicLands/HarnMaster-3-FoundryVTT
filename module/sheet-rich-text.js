/**
 * Keep an open editor's unsaved text when a sheet would replace its form.
 * @param {HTMLElement | null} element The current sheet element.
 * @returns {boolean} Whether the sheet can safely refresh.
 */
export function canRefreshRichText(element) {
    const editors = element?.querySelectorAll("prose-mirror") ?? [];
    if (![...editors].some((editor) => editor.isDirty?.())) return true;
    ui.notifications.warn("Save the open text editor to refresh this sheet.");
    return false;
}
