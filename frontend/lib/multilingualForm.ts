import type { EntityTranslations } from "../types/api";
import type { Locale } from "./i18n";
import { SUPPORTED_LOCALES, type TranslatableLike } from "./localizeEntity";

export type LocaleFieldValues = Record<string, string>;
export type ValuesByLocale = Record<Locale, LocaleFieldValues>;

function createEmptyLocaleMap(fields: readonly string[]): LocaleFieldValues {
  const map: LocaleFieldValues = {};
  for (const field of fields) {
    map[field] = "";
  }
  return map;
}

export function createEmptyValuesByLocale(fields: readonly string[]): ValuesByLocale {
  return {
    "pt-BR": createEmptyLocaleMap(fields),
    en: createEmptyLocaleMap(fields),
    es: createEmptyLocaleMap(fields),
  };
}

/**
 * Normalize an existing entity's root fields + `source_locale` + `translations`
 * into a unified `ValuesByLocale` map for PT-BR, EN, and ES.
 */
export function initMultilingualValues<T extends object>(
  entity: (T & TranslatableLike) | null | undefined,
  fields: readonly string[],
  fallbackLocale: Locale = "pt-BR"
): ValuesByLocale {
  const result = createEmptyValuesByLocale(fields);
  if (!entity) return result;

  const rawSource = entity.source_locale;
  const sourceLocale: Locale = SUPPORTED_LOCALES.includes(rawSource as Locale)
    ? (rawSource as Locale)
    : fallbackLocale;

  const entityRecord = entity as unknown as Record<string, unknown>;

  for (const field of fields) {
    const rootVal = entityRecord[field];
    if (typeof rootVal === "string" && rootVal.trim().length > 0) {
      result[sourceLocale][field] = rootVal;
    }

    for (const loc of SUPPORTED_LOCALES) {
      const translated = entity.translations?.[loc]?.[field];
      if (typeof translated === "string" && translated.trim().length > 0) {
        result[loc][field] = translated;
      }
    }
  }

  return result;
}

/**
 * Returns true when every field in `requiredFields` is non-empty for a locale.
 */
export function isLocaleComplete(
  values: LocaleFieldValues | undefined,
  requiredFields: readonly string[]
): boolean {
  if (!values || requiredFields.length === 0) return false;
  return requiredFields.every((field) => (values[field] ?? "").trim().length > 0);
}

/**
 * Returns true if at least one field in `fields` has non-whitespace content.
 */
export function hasAnyLocaleContent(
  values: LocaleFieldValues | undefined,
  fields: readonly string[]
): boolean {
  if (!values) return false;
  return fields.some((field) => (values[field] ?? "").trim().length > 0);
}

/**
 * Returns the list of supported locales (`pt-BR`, `en`, `es`) whose required fields
 * are not completely filled.
 */
export function getMissingLocales(
  valuesByLocale: ValuesByLocale,
  requiredFields: readonly string[]
): Locale[] {
  return SUPPORTED_LOCALES.filter(
    (loc) => !isLocaleComplete(valuesByLocale[loc], requiredFields)
  );
}

/**
 * Returns locales that have at least one filled field among `fields`.
 */
export function getFilledLocales(
  valuesByLocale: ValuesByLocale,
  fields: readonly string[]
): Locale[] {
  return SUPPORTED_LOCALES.filter((loc) => hasAnyLocaleContent(valuesByLocale[loc], fields));
}

/**
 * Builds the API payload with root columns populated from the primary filled locale,
 * `source_locale`, and `translations` for all locales that have content.
 */
export function buildMultilingualPayload<F extends string>(
  valuesByLocale: ValuesByLocale,
  fields: readonly F[],
  preferredPrimaryLocale: Locale = "pt-BR",
  requiredFields?: readonly F[]
): Record<F, string> & {
  source_locale: Locale;
  translations: EntityTranslations;
} {
  const req = requiredFields && requiredFields.length > 0 ? requiredFields : fields;
  const candidateOrder: Locale[] = [
    preferredPrimaryLocale,
    ...SUPPORTED_LOCALES.filter((l) => l !== preferredPrimaryLocale),
  ];

  const primaryLocale: Locale =
    candidateOrder.find((loc) => isLocaleComplete(valuesByLocale[loc], req)) ??
    candidateOrder.find((loc) => hasAnyLocaleContent(valuesByLocale[loc], fields)) ??
    preferredPrimaryLocale;

  const rootFields = {} as Record<F, string>;
  for (const field of fields) {
    rootFields[field] = (valuesByLocale[primaryLocale]?.[field] ?? "").trim();
  }

  const translations: EntityTranslations = {};
  for (const loc of SUPPORTED_LOCALES) {
    const locObj: Record<string, string> = {};
    for (const field of fields) {
      const val = (valuesByLocale[loc]?.[field] ?? "").trim();
      if (val.length > 0) {
        locObj[field] = val;
      }
    }
    if (Object.keys(locObj).length > 0) {
      translations[loc] = locObj;
    }
  }

  return {
    ...rootFields,
    source_locale: primaryLocale,
    translations,
  };
}
