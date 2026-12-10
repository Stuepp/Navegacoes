import type { EntityTranslations } from "@/types/api";
import type { Locale } from "@/lib/i18n";

export const SUPPORTED_LOCALES: readonly Locale[] = ["pt-BR", "en", "es"] as const;

export const LOCALE_DISPLAY_LABELS: Record<Locale, string> = {
  "pt-BR": "Português (PT-BR)",
  en: "English (EN)",
  es: "Español (ES)",
};

export interface TranslatableLike {
  source_locale?: string | null;
  translations?: EntityTranslations | null;
}

/**
 * Resolve a localized text field on an entity, falling back cleanly to the
 * entity's primary source field if no translation exists for `locale`.
 */
export function getLocalizedText<T extends TranslatableLike>(
  entity: T | null | undefined,
  field: keyof T & string,
  locale: Locale | string
): string {
  if (!entity) return "";
  const translated = entity.translations?.[locale]?.[field];
  if (typeof translated === "string" && translated.trim().length > 0) {
    return translated;
  }
  const baseValue = entity[field];
  return typeof baseValue === "string" ? baseValue : "";
}
