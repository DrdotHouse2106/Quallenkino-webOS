import { HttpError } from './http'
import { utcOffsetMinutes } from './behavior'
import { get, type Api, type Item } from './items'
import { lang, type Lang } from '../i18n'

/**
 * „Dein Kinojahr“ – Jahresrückblick des angemeldeten Profils (Plugin Local Recommendations ab 12.66,
 * `GET /LocalRecs/YearInReview`). Aufbau, Wortlaut und Zahlenformate sind für alle Clients gleich festgelegt
 * (Plugin-Repo: docs/kinojahr.md, Abschnitt „Darstellung“) – deshalb stehen die Texte beider Sprachen hier
 * beisammen. Alle Felder außer `year` und `available` können fehlen; was fehlt, fällt ohne Platzhalter weg.
 */
export type Basis = 'lastPlayed' | 'mixed' | 'journal'

export interface Named { name: string; count: number }
export interface TopItem { id?: string; name: string; series: boolean; count: number; minutes: number }
/** Kalendertag ohne Uhrzeit (so kommt er vom Server – keine Zeitzonen-Rechnerei). */
export interface Day { year: number; month: number; day: number }

export interface Review {
  year: number
  available: boolean
  basis: Basis
  journalSince?: Day
  hours?: number
  movies: number
  episodes: number
  series: number
  topGenres: Named[]
  topItems: TopItem[]
  topPeople: Named[]
  busiestMonth?: number
  longestStreakDays?: number
  firstItem?: { id?: string; name: string; date?: Day }
}

// Tolerant lesen: Feldnamen auch groß geschrieben, Zahlen auch als Text, Unbrauchbares fällt weg
function object(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return Object.keys(value).reduce<Record<string, unknown>>((all, key) => ({ ...all, [key[0].toLowerCase() + key.slice(1)]: (value as Record<string, unknown>)[key] }), {})
}
/** Jellyfin-Kennung ohne Bindestriche; Unlesbares gilt als „gibt es nicht mehr“. */
const itemId = (value: unknown): string | undefined => {
  const id = (text(value) ?? '').replace(/-/g, '').toLowerCase()
  return /^[0-9a-f]{32}$/.test(id) ? id : undefined
}
const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value.trim() : undefined)
const number = (value: unknown): number | undefined => {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value.replace(',', '.')) : NaN
  return Number.isFinite(parsed) ? parsed : undefined
}
const int = (value: unknown): number | undefined => {
  const parsed = number(value)
  return parsed !== undefined && parsed >= 0 ? Math.round(parsed) : undefined
}
const list = (value: unknown) => (Array.isArray(value) ? value.map(object).filter((entry): entry is Record<string, unknown> => !!entry) : [])
function day(value: unknown): Day | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(value) ?? '')
  if (!match) return undefined
  const [year, month, dayOfMonth] = [Number(match[1]), Number(match[2]), Number(match[3])]
  return month >= 1 && month <= 12 && dayOfMonth >= 1 && dayOfMonth <= 31 ? { year, month, day: dayOfMonth } : undefined
}

/** Antwort von GET /LocalRecs/YearInReview lesen (testbar); null, wenn sie nicht zu gebrauchen ist. */
export function parseReview(data: unknown): Review | null {
  const source = object(data)
  const year = int(source?.year)
  if (!source || year === undefined || year < 2000 || year > 2999) return null
  const named = (value: unknown, limit: number, min = 1) =>
    list(value).map(entry => ({ name: text(entry.name), count: int(entry.count) })).filter((entry): entry is Named => !!entry.name && (entry.count ?? 0) >= min).slice(0, limit)
  const basis = text(source.basis)?.toLowerCase()
  const first = object(source.firstItem)
  const month = int(source.busiestMonth)
  const streak = int(source.longestStreakDays)
  const hours = number(source.hours)
  return {
    year,
    available: source.available === true || source.available === 'true',
    basis: basis === 'journal' ? 'journal' : basis === 'mixed' ? 'mixed' : 'lastPlayed',
    journalSince: day(source.journalSince),
    hours: hours !== undefined && hours > 0 ? hours : undefined,
    movies: int(source.movies) ?? 0,
    episodes: int(source.episodes) ?? 0,
    series: int(source.series) ?? 0,
    topGenres: named(source.topGenres, 5),
    topItems: list(source.topItems)
      .map(entry => ({ id: itemId(entry.id), name: text(entry.name) ?? '', series: text(entry.type)?.toLowerCase() === 'series', count: int(entry.count) ?? 0, minutes: int(entry.minutes) ?? 0 }))
      .filter(entry => entry.name)
      .slice(0, 10),
    topPeople: named(source.topPeople, 5, 2),
    busiestMonth: month !== undefined && month >= 1 && month <= 12 ? month : undefined,
    longestStreakDays: streak !== undefined && streak >= 2 ? streak : undefined,
    firstItem: first && text(first.name) ? { id: itemId(first.id), name: text(first.name)!, date: day(first.date) } : undefined,
  }
}

/** Die Startseite zeigt den Hinweis nur vom 1. Dezember bis 31. Januar (Ortszeit des Geräts). */
export const inSeason = (today: Date = new Date()) => today.getMonth() === 11 || today.getMonth() === 0

/** Wörter und Satzmuster beider Sprachen – wörtlich aus docs/kinojahr.md. */
const WORDS = {
  de: {
    thousands: '.', decimal: ',',
    menu: 'Dein Kinojahr',
    title: (year: number) => `Dein Kinojahr ${year}`,
    titleSoFar: (year: number) => `Dein Kinojahr ${year} – bisher`,
    view: 'Rückblick ansehen',
    unavailable: (year: number) => `Für ${year} gibt es noch zu wenig Gesehenes für einen Rückblick.`,
    failed: 'Der Rückblick konnte nicht geladen werden.',
    hour: 'Stunde', hours: 'Stunden', movie: 'Film', movies: 'Filme', episode: 'Folge', episodes: 'Folgen', show: 'Serie', shows: 'Serien',
    about: 'rund',
    watchedTimes: (count: string) => `${count}-mal gesehen`,
    minutes: (minutes: string) => `${minutes} Min.`,
    hoursMinutes: (hours: string, minutes: string) => `${hours} Std. ${minutes} Min.`,
    hoursOnly: (hours: string) => `${hours} Std.`,
    topTitles: 'Deine Top-Titel', genres: 'Deine Genres', cast: 'Deine Besetzung des Jahres', also: 'Außerdem',
    castEntry: (name: string, count: string) => `${name} · in ${count} Titeln`,
    busiest: (month: string) => `Dein stärkster Monat: ${month}`,
    streak: (days: string) => `Am längsten am Stück: ${days} Tage hintereinander`,
    streakAtLeast: (days: string) => `Am längsten am Stück: mindestens ${days} Tage hintereinander`,
    first: (name: string, date: string) => `Dein erster Titel des Jahres: ${name} (${date})`,
    firstNoDate: (name: string) => `Dein erster Titel des Jahres: ${name}`,
    subLastPlayed: 'Aus dem, was du zuletzt gesehen hast.',
    subMixed: (since: string) => `Bis ${since} aus dem, was du zuletzt gesehen hast, seitdem genau mitgezählt.`,
    subJournal: 'Genau mitgezählt.',
    footLastPlayed: 'Jellyfin merkt sich je Titel nur, wann du ihn zuletzt gesehen hast. Deshalb zählt jeder Titel einmal mit seiner vollen Laufzeit – in dem Jahr, in dem du ihn zuletzt gesehen hast.',
    footSince: (since: string) => `Seit dem ${since} zählt Quallenkino genau mit.`,
    footMixed: (since: string) => `Bis zum ${since} zählt jeder Titel einmal mit seiner vollen Laufzeit (Jellyfin merkt sich nur, wann du einen Titel zuletzt gesehen hast). Seitdem zählt Quallenkino genau mit.`,
    months: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    dayAndMonth: (date: Day, month: string) => `${date.day}. ${month}`,
    shortDate: (date: Day) => `${String(date.day).padStart(2, '0')}.${String(date.month).padStart(2, '0')}.${date.year}`,
  },
  en: {
    thousands: ',', decimal: '.',
    menu: 'Your year in film',
    title: (year: number) => `Your year in film ${year}`,
    titleSoFar: (year: number) => `Your year in film ${year} – so far`,
    view: 'View review',
    unavailable: (year: number) => `There is not enough watched in ${year} for a review yet.`,
    failed: 'The review could not be loaded.',
    hour: 'hour', hours: 'hours', movie: 'movie', movies: 'movies', episode: 'episode', episodes: 'episodes', show: 'show', shows: 'shows',
    about: 'about',
    watchedTimes: (count: string) => `watched ${count} times`,
    minutes: (minutes: string) => `${minutes} min`,
    hoursMinutes: (hours: string, minutes: string) => `${hours} h ${minutes} min`,
    hoursOnly: (hours: string) => `${hours} h`,
    topTitles: 'Your top titles', genres: 'Your genres', cast: 'Your cast of the year', also: 'Also',
    castEntry: (name: string, count: string) => `${name} · in ${count} titles`,
    busiest: (month: string) => `Your busiest month: ${month}`,
    streak: (days: string) => `Longest streak: ${days} days in a row`,
    streakAtLeast: (days: string) => `Longest streak: at least ${days} days in a row`,
    first: (name: string, date: string) => `Your first title of the year: ${name} (${date})`,
    firstNoDate: (name: string) => `Your first title of the year: ${name}`,
    subLastPlayed: 'Based on what you watched last.',
    subMixed: (since: string) => `Until ${since} based on what you watched last, counted exactly since then.`,
    subJournal: 'Counted exactly.',
    footLastPlayed: 'Jellyfin only remembers when you last watched a title. So every title counts once with its full runtime – in the year you last watched it.',
    footSince: (since: string) => `Since ${since} Quallenkino counts exactly.`,
    footMixed: (since: string) => `Until ${since} every title counts once with its full runtime (Jellyfin only remembers when you last watched a title). Since then Quallenkino counts exactly.`,
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dayAndMonth: (date: Day, month: string) => `${month} ${date.day}`,
    shortDate: (date: Day) => `${WORDS.en.months[date.month - 1].slice(0, 3)} ${date.day}, ${date.year}`,
  },
}
export type Words = typeof WORDS.de
export const words = (language: Lang = lang): Words => WORDS[language]

/** Ganze Zahl mit Tausendertrennung der Sprache (1.234 bzw. 1,234). */
export const count = (value: number, w: Words) => String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, w.thousands)

/** Stunden: ab 10 gerundet, darunter eine Nachkommastelle ohne „,0“. */
export function hoursNumber(hours: number, w: Words): string {
  if (hours >= 10) return count(hours, w)
  const tenths = Math.round(hours * 10)
  return tenths % 10 === 0 ? String(tenths / 10) : `${Math.floor(tenths / 10)}${w.decimal}${tenths % 10}`
}
const plural = (value: string, one: string, many: string) => `${value} ${value === '1' ? one : many}`
const counted = (value: number, one: string, many: string, w: Words) => plural(count(value, w), one, many)

/** „rund 123 Stunden“ bzw. „1 Stunde“; „rund“ nur, solange nicht genau mitgezählt wird. */
export function hoursText(review: Review, w: Words): string | null {
  if (review.hours === undefined) return null
  const value = plural(hoursNumber(review.hours, w), w.hour, w.hours)
  return review.basis === 'journal' ? value : `${w.about} ${value}`
}

/** Kennzahl mit Wort darunter; `prefix`: „rund“ über der Stundenzahl. */
export interface Stat { number: string; label: string; prefix?: string }

/** Die vier Kacheln in fester Reihenfolge; Werte mit 0 fallen weg (Serien auch, wenn es keine Folgen gibt). */
export function stats(review: Review, w: Words): Stat[] {
  const tile = (value: number, one: string, many: string): Stat | null => (value > 0 ? { number: count(value, w), label: value === 1 ? one : many } : null)
  const hours = review.hours === undefined ? null : hoursNumber(review.hours, w)
  return [
    hours === null ? null : { number: hours, label: hours === '1' ? w.hour : w.hours, prefix: review.basis === 'journal' ? undefined : w.about },
    tile(review.movies, w.movie, w.movies),
    tile(review.episodes, w.episode, w.episodes),
    review.episodes > 0 ? tile(review.series, w.show, w.shows) : null,
  ].filter((stat): stat is Stat => !!stat)
}

/** Text der Startseiten-Kachel: „rund 123 Stunden · 42 Filme · 310 Folgen“. */
export const summary = (review: Review, w: Words) =>
  [hoursText(review, w), review.movies > 0 ? counted(review.movies, w.movie, w.movies, w) : null, review.episodes > 0 ? counted(review.episodes, w.episode, w.episodes, w) : null].filter(Boolean).join(' · ')

/** Hinweis-Kachel der Startseite (Reihe „Dein Kinojahr 2026“); null, wenn es keinen Rückblick gibt. */
export function homeCard(review: Review, w: Words = words()): Item | null {
  if (!review.available) return null
  const text = summary(review, w)
  return { Id: 'year-in-review', Name: w.title(review.year), Overview: text, YearReview: { summary: text, action: w.view } }
}

/** „45 Min.“, „3 Std. 30 Min.“, „3 Std.“ */
export const duration = (minutes: number, w: Words) =>
  minutes < 60 ? w.minutes(String(minutes)) : minutes % 60 === 0 ? w.hoursOnly(count(minutes / 60, w)) : w.hoursMinutes(count(Math.floor(minutes / 60), w), String(minutes % 60))

/** Zeile unter einem Top-Titel. */
export const itemLine = (item: TopItem, w: Words) =>
  [
    item.series && item.count > 0 ? counted(item.count, w.episode, w.episodes, w) : !item.series && item.count > 1 ? w.watchedTimes(count(item.count, w)) : null,
    item.minutes > 0 ? duration(item.minutes, w) : null,
  ].filter(Boolean).join(' · ')

export const castLine = (person: Named, w: Words) => w.castEntry(person.name, count(person.count, w))

/** Titel der Seite; läuft das Jahr noch, mit „– bisher“. */
export const title = (review: Review, w: Words, today: Date = new Date()) => (review.available && review.year === today.getFullYear() ? w.titleSoFar(review.year) : w.title(review.year))

/** Unterzeile unter dem Titel, je nach Herkunft der Zahlen. */
export const subline = (review: Review, w: Words) =>
  review.basis === 'journal' ? w.subJournal : review.basis === 'mixed' && review.journalSince ? w.subMixed(w.shortDate(review.journalSince)) : w.subLastPlayed

/** Bis zu drei Zeilen unter „Außerdem“. */
export function alsoLines(review: Review, w: Words): string[] {
  const first = review.firstItem
  return [
    review.busiestMonth ? w.busiest(w.months[review.busiestMonth - 1]) : null,
    review.longestStreakDays ? (review.basis === 'journal' ? w.streak : w.streakAtLeast)(count(review.longestStreakDays, w)) : null,
    first ? (first.date ? w.first(first.name, w.dayAndMonth(first.date, w.months[first.date.month - 1])) : w.firstNoDate(first.name)) : null,
  ].filter((line): line is string => !!line)
}

/** Fußnote zur Genauigkeit; null, wenn genau mitgezählt wurde. */
export function footnote(review: Review, w: Words): string | null {
  if (review.basis === 'journal') return null
  if (review.basis === 'mixed' && review.journalSince) return w.footMixed(w.shortDate(review.journalSince))
  return w.footLastPlayed + (review.journalSince ? ` ${w.footSince(w.shortDate(review.journalSince))}` : '')
}

/** Geladener Rückblick, `missing` (Plugin fehlt oder ist zu alt – nichts anzeigen) oder `failed`. */
export type ReviewResult = Review | 'missing' | 'failed'

/** Rückblick laden; ohne `year` nimmt der Server das laufende Jahr, im Januar das Vorjahr. */
export async function loadReview(api: Api, year?: number): Promise<ReviewResult> {
  try {
    return parseReview(await get(api, `/LocalRecs/YearInReview?utcOffsetMinutes=${utcOffsetMinutes()}${year ? `&year=${year}` : ''}`)) ?? 'failed'
  } catch (cause) {
    return cause instanceof HttpError && cause.status === 404 ? 'missing' : 'failed'
  }
}

const offered = new Map<string, Promise<boolean>>()

/** Kennt der Server den Rückblick? (GET /LocalRecs/Web/Config → „YearInReview“: true) – für den Menüpunkt. */
export function reviewOffered(api: Api): Promise<boolean> {
  let cached = offered.get(api.url)
  if (!cached) {
    cached = get<{ YearInReview?: boolean }>(api, '/LocalRecs/Web/Config')
      .then(config => config?.YearInReview === true)
      // Nur eine echte Antwort merken (auch 404 = Plugin fehlt); nach einem Aussetzer beim nächsten Mal neu fragen
      .catch((error: { status?: number }) => {
        if (error?.status !== 404) offered.delete(api.url)
        return false
      })
    offered.set(api.url, cached)
  }
  return cached
}
