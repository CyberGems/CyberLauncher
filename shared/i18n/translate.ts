import { translations, type TranslationKey } from './catalogs';
import { DEFAULT_LANGUAGE, resolveLanguage } from './languages';

/** Interpolate plain text once; parameter values cannot become new placeholders. */
export function translate(language: unknown, key: TranslationKey, params: Record<string, string | number> = {}): string {
  const catalog = translations[resolveLanguage(language)] as Record<string, string>;
  const fallback = translations[DEFAULT_LANGUAGE] as Record<string, string>;
  const template = catalog[key] ?? fallback[key] ?? String(key);
  return template.replace(/\{(\w+)\}/g, (token, name) => Object.hasOwn(params, name) ? String(params[name]) : token);
}
