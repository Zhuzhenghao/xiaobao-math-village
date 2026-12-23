import { MESSAGES, type Locale, type MessageDict } from './messages';

export type { Locale, MessageDict };

export function normalizeLocale(raw: unknown): Locale {
  return raw === 'en-US' ? 'en-US' : 'zh-CN';
}

export function t(locale: Locale, key: keyof MessageDict): string {
  return MESSAGES[locale]?.[key] ?? MESSAGES['zh-CN'][key];
}
