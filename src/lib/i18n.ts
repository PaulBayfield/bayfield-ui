// English / French: the shell's strings (strings.ts), merged with each app's own, and the shared
// date, size and number formats (apps add or replace some with createSettings({ formats })).

import { UI_STRINGS, type UiStringKey } from "./strings.ts";

export type Lang = "en" | "fr";
export type Vars = Record<string, string | number>;
export type Translate<K extends string = string> = (key: K, vars?: Vars) => string;

export interface Strings<K extends string> {
  en: Record<K, string>;
  fr: Record<K, string>;
}

export function resolveLang(setting: "auto" | Lang): Lang {
  if (setting !== "auto") return setting;
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

/** `t("key", { name })`: the app's strings first, then the shell's. "{name}" placeholders are filled in, "{n|one|many}" by the number. */
export function makeT<K extends string>(lang: Lang, app?: Strings<K>): Translate<K | UiStringKey> {
  const strings: Record<string, string> = { ...UI_STRINGS[lang], ...app?.[lang] };
  // "{n|recipe|recipes}": the singular or the plural by the number (in French, 0 and 1 are singular).
  const one = (n: number) => (lang === "fr" ? Math.abs(n) < 2 : n === 1);
  return (key, vars) =>
    (strings[key] ?? key)
      .replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, name: string, singular: string, plural: string) => (one(Number(vars?.[name])) ? singular : plural))
      .replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? `{${name}}`));
}

export type Formats = ReturnType<typeof makeFormats>;

export function makeFormats(lang: Lang) {
  const locale = lang === "fr" ? "fr-FR" : navigator.language.toLowerCase().startsWith("en") ? navigator.language : "en-GB";
  const mediumDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const dateTime = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const number = new Intl.NumberFormat(locale);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const units = lang === "fr" ? ["o", "Ko", "Mo", "Go", "To"] : ["B", "KB", "MB", "GB", "TB"];
  const tr = makeT(lang);

  return {
    locale,
    number: (n: number) => number.format(n),
    /** "1.2M". */
    compact: (n: number) => compact.format(n),
    /** One decimal at most: "3.4". */
    decimal: (n: number) => oneDecimal.format(n),
    /** 0.123 → "12.3%". */
    percent: (n: number) => percent.format(n),
    /** "14:30". */
    time: (t: string | Date | number) => time.format(new Date(t)),
    mediumDate: (t: string | Date | number) => mediumDate.format(new Date(t)),
    /** "21 Nov, 14:30". */
    dateTime: (t: string | Date | number) => dateTime.format(new Date(t)),
    /** "12 KB", "3.4 MB". */
    bytes(n: number): string {
      let i = 0;
      while (n >= 1024 && i < units.length - 1) {
        n /= 1024;
        i++;
      }
      return `${i === 0 ? number.format(n) : oneDecimal.format(n)} ${units[i]}`;
    },
    /** "in 3 hours", "tomorrow", "in 6 days". */
    until(t: string | Date): string {
      const s = (new Date(t).getTime() - Date.now()) / 1000;
      if (s < 3600) return rtf.format(Math.max(1, Math.round(s / 60)), "minute");
      if (s < 86_400) return rtf.format(Math.round(s / 3600), "hour");
      return rtf.format(Math.round(s / 86_400), "day");
    },
    /** "45m", "3h", "6d". */
    untilShort(t: string | Date): string {
      const s = (new Date(t).getTime() - Date.now()) / 1000;
      if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
      if (s < 86_400) return `${Math.round(s / 3600)}h`;
      return `${Math.round(s / 86_400)}${lang === "fr" ? "j" : "d"}`;
    },
    /** "5 min ago", "3 days ago", then the date. A number is a timestamp (ms). */
    relative(t: string | Date | number): string {
      const diff = (Date.now() - new Date(t).getTime()) / 1000;
      if (diff < 60) return tr("justNow");
      if (diff < 3600) return tr("minutesAgo", { n: Math.floor(diff / 60) });
      if (diff < 86400) return tr("hoursAgo", { n: Math.floor(diff / 3600) });
      if (diff < 30 * 86400) return tr("daysAgo", { n: Math.floor(diff / 86400) });
      return mediumDate.format(new Date(t));
    },
  };
}
