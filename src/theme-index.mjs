/** What the site must know about the six themes before any content is loaded.
 *  Everything is read from content/themes.json, the only place where themes are described. */
import fs from 'node:fs';

const { themes } = JSON.parse(fs.readFileSync(new URL('../content/themes.json', import.meta.url), 'utf8'));

export const themeIds = themes.map(theme => theme.id);
/** Page of a theme -> name of its formula set in the cascade. */
export const themeContexts = Object.fromEntries(themes.map(theme => [theme.id + '.html', theme.context]));
/** 3D object -> theme that lends it a colour. */
export const objectThemes = Object.fromEntries(themes.flatMap(theme => theme.objects.map(key => [key, theme.id])));
