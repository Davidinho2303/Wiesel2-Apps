import de from './de.js';
import en from './en.js';

const dicts = { de, en };
let lang = 'de';

export function setLang(l) { if (dicts[l]) lang = l; }
export function getLang() { return lang; }
export function t(key) { return dicts[lang][key] ?? dicts.de[key] ?? key; }
