// Freemium gating — pure, testable.
// FREE  : fill any form, unlimited, with FR + US realistic profiles.
// PREMIUM: extra locales, domain presets (test cards / company / finance),
//          save & reuse custom profiles, export profile as JSON.

export const FREE_LOCALES = ['fr', 'us']

export const PREMIUM_LOCALES = ['de', 'es', 'it', 'uk']

export const PREMIUM_FEATURES = [
  { id: 'locales', label: 'DE / ES / IT / UK profiles' },
  { id: 'presets', label: 'Pro presets: test cards, company, finance' },
  { id: 'profiles', label: 'Save & reuse profiles' },
  { id: 'export', label: 'Export profile as JSON / CSV' },
]

export const DEFAULT_SETTINGS = { premium: false, locale: 'fr' }

export function availableLocales(settings) {
  return settings?.premium ? [...FREE_LOCALES, ...PREMIUM_LOCALES] : [...FREE_LOCALES]
}

export function canUseLocale(locale, settings) {
  return availableLocales(settings).includes(locale)
}

/**
 * Resolve the locale actually usable: keep the choice if allowed, else fall
 * back to the first free locale (so free users are never blocked from filling).
 */
export function effectiveLocale(locale, settings) {
  return canUseLocale(locale, settings) ? locale : FREE_LOCALES[0]
}

export function isPremiumFeature(id) {
  return PREMIUM_FEATURES.some((f) => f.id === id)
}
