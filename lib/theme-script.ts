/** Where the visitor's light / dark choice is remembered (lib/theme.ts reads and writes it). */
export const THEME_KEY = "silvia-theme";

/**
 * Runs in <head> before anything paints (app/layout.tsx): a remembered light
 * choice applies at once, so a light-mode visitor never sees a dark flash.
 * A plain module, not a client one, so the server layout can inline the string.
 */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='light')document.documentElement.dataset.theme='light'}catch(e){}`;
