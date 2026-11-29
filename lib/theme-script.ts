/** Where the visitor's light / dark choice is remembered (lib/theme.ts reads and writes it). */
export const THEME_KEY = "silvia-theme";
/** Where the visitor's "Reduce motion" choice is remembered (lib/motion.ts reads and writes it). */
export const MOTION_KEY = "silvia-motion";

/**
 * Runs in <head> before anything paints (app/layout.tsx).
 * - Dark is the default (the team's choice, 2026-11-28): only a remembered "light" sets
 *   html[data-theme="light"], and then the browser bar's colour (meta theme-color) once parsed.
 * - Animations are on by default: only a remembered "reduce" sets html[data-motion="reduce"];
 *   otherwise html[data-motion="full"].
 * A plain module, not a client one, so the server layout can inline the string.
 */
export const THEME_SCRIPT = `try{var d=document.documentElement;d.dataset.theme=localStorage.getItem('${THEME_KEY}')==='light'?'light':'dark';d.dataset.motion=localStorage.getItem('${MOTION_KEY}')==='reduce'?'reduce':'full';if(d.dataset.theme==='light')document.addEventListener('DOMContentLoaded',function(){var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content','#ffffff')})}catch(e){}`;
