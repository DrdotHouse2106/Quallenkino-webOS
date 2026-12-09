import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  alsoLines, castLine, duration, footnote, homeCard, hoursNumber, hoursText, inSeason, itemLine, loadReview, parseReview, reviewOffered,
  stats, subline, summary, title, words, type Review,
} from '../src/api/yearInReview'
import { langOf } from '../src/i18n'

// Dieselben Beispiele wie in der Fernseh-App (YearReviewTests.kt) – beide Clients müssen gleich rechnen und schreiben
const de = words('de')
const en = words('en')
const FULL = {
  year: 2026, available: true, basis: 'mixed', journalSince: '2026-12-09', hours: 123.4, movies: 42, episodes: 1310, series: 12,
  topGenres: [{ name: 'Drama', count: 31 }, { name: 'Krimi', count: 20 }],
  topItems: [
    { id: '0123456789abcdef0123456789abcdef', name: 'Dark', type: 'Series', count: 18, minutes: 930 },
    { id: 'kaputt', name: 'Dune', type: 'Movie', count: 2, minutes: 310 },
    { name: 'Heat', type: 'Movie', count: 1, minutes: 45 },
  ],
  topPeople: [{ name: 'Louis Hofmann', count: 4 }, { name: 'Einmal', count: 1 }],
  busiestMonth: 3, longestStreakDays: 9, firstItem: { id: '0123456789abcdef0123456789abcdef', name: 'Dark', type: 'Series', date: '2026-01-02' },
}
const full = () => parseReview(FULL) as Review

describe('Dein Kinojahr', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('liest eine vollständige Antwort', () => {
    const review = full()
    expect(review.year).toBe(2026)
    expect(review.available).toBe(true)
    expect(review.basis).toBe('mixed')
    expect(review.journalSince).toEqual({ year: 2026, month: 12, day: 9 })
    expect(review.topGenres.map(g => g.name)).toEqual(['Drama', 'Krimi'])
    expect(review.topItems.map(i => i.name)).toEqual(['Dark', 'Dune', 'Heat'])
    expect(review.topItems[0]).toMatchObject({ id: '0123456789abcdef0123456789abcdef', series: true })
    // Unlesbare oder fehlende Kennung: Eintrag bleibt, nur ohne Sprung
    expect(review.topItems[1].id).toBeUndefined()
    expect(review.topItems[2].id).toBeUndefined()
    // Besetzung erst ab zwei Titeln
    expect(review.topPeople.map(p => p.name)).toEqual(['Louis Hofmann'])
    expect(review.busiestMonth).toBe(3)
    expect(review.firstItem?.date).toEqual({ year: 2026, month: 1, day: 2 })
  })

  it('verkraftet fehlende Felder, andere Schreibweise und Unbrauchbares', () => {
    const review = parseReview({ Year: '2025', Available: true, hours: 0, busiestMonth: 13, longestStreakDays: 1, topItems: 'x' }) as Review
    expect(review.year).toBe(2025)
    expect(review.basis).toBe('lastPlayed')
    expect(review.hours).toBeUndefined()
    expect(review.busiestMonth).toBeUndefined()
    expect(review.longestStreakDays).toBeUndefined()
    expect(review.topItems).toEqual([])
    expect(stats(review, de)).toEqual([])
    expect(alsoLines(review, de)).toEqual([])
    expect(parseReview({ year: 2026, available: false })?.available).toBe(false)
    expect(parseReview({ available: true })).toBeNull()
    expect(parseReview('<html>')).toBeNull()
    expect(parseReview([])).toBeNull()
  })

  it('zeigt den Hinweis auf der Startseite nur im Dezember und Januar', () => {
    expect(inSeason(new Date(2026, 10, 30))).toBe(false)
    expect(inSeason(new Date(2026, 11, 1))).toBe(true)
    expect(inSeason(new Date(2027, 0, 31))).toBe(true)
    expect(inSeason(new Date(2027, 1, 1))).toBe(false)
  })

  it('schreibt Stunden ab 10 gerundet, darunter mit einer Nachkommastelle, „rund“ nur ohne genaue Zählung', () => {
    expect(hoursNumber(123.4, de)).toBe('123')
    expect(hoursNumber(1234.5, de)).toBe('1.235')
    expect(hoursNumber(1234.5, en)).toBe('1,235')
    expect(hoursNumber(9.5, de)).toBe('9,5')
    expect(hoursNumber(9.5, en)).toBe('9.5')
    expect(hoursNumber(9, de)).toBe('9')
    const review = { ...full(), basis: 'lastPlayed' as const, hours: 1 }
    expect(hoursText(review, de)).toBe('rund 1 Stunde')
    expect(hoursText({ ...review, basis: 'journal', hours: 12 }, en)).toBe('12 hours')
  })

  it('baut Kachel der Startseite und Kennzahlen', () => {
    const review = full()
    expect(summary(review, de)).toBe('rund 123 Stunden · 42 Filme · 1.310 Folgen')
    expect(summary(review, en)).toBe('about 123 hours · 42 movies · 1,310 episodes')
    expect(summary({ ...review, movies: 0, episodes: 1 }, de)).toBe('rund 123 Stunden · 1 Folge')
    expect(stats(review, de).map(s => s.label)).toEqual(['Stunden', 'Filme', 'Folgen', 'Serien'])
    expect(stats(review, de)[0].prefix).toBe('rund')
    // Ohne Folgen auch keine Serien-Kachel
    expect(stats({ ...review, episodes: 0 }, de).map(s => s.label)).toEqual(['Stunden', 'Filme'])
    expect(stats({ ...review, basis: 'journal' }, de)[0].prefix).toBeUndefined()
    expect(homeCard(review, de)).toMatchObject({ Name: 'Dein Kinojahr 2026', YearReview: { summary: 'rund 123 Stunden · 42 Filme · 1.310 Folgen', action: 'Rückblick ansehen' } })
    expect(homeCard(review, en)).toMatchObject({ Name: 'Your year in film 2026', YearReview: { action: 'View review' } })
    expect(homeCard({ ...review, available: false }, de)).toBeNull()
  })

  it('schreibt Dauer und die Zeile unter den Top-Titeln', () => {
    expect(duration(45, de)).toBe('45 Min.')
    expect(duration(210, de)).toBe('3 Std. 30 Min.')
    expect(duration(180, de)).toBe('3 Std.')
    expect(duration(210, en)).toBe('3 h 30 min')
    const items = full().topItems
    expect(itemLine(items[0], de)).toBe('18 Folgen · 15 Std. 30 Min.')
    expect(itemLine(items[1], de)).toBe('2-mal gesehen · 5 Std. 10 Min.')
    expect(itemLine(items[2], de)).toBe('45 Min.')
    expect(itemLine({ ...items[0], count: 1 }, en)).toBe('1 episode · 15 h 30 min')
    expect(itemLine(items[1], en)).toBe('watched 2 times · 5 h 10 min')
  })

  it('schreibt Titel, Unterzeile, „Außerdem“ und Fußnote', () => {
    const review = full()
    expect(title(review, de, new Date(2026, 11, 9))).toBe('Dein Kinojahr 2026 – bisher')
    expect(title(review, de, new Date(2027, 0, 9))).toBe('Dein Kinojahr 2026')
    expect(title(review, en, new Date(2026, 11, 9))).toBe('Your year in film 2026 – so far')
    expect(subline(review, de)).toBe('Bis 09.12.2026 aus dem, was du zuletzt gesehen hast, seitdem genau mitgezählt.')
    expect(subline(review, en)).toBe('Until Dec 9, 2026 based on what you watched last, counted exactly since then.')
    expect(subline({ ...review, basis: 'journal' }, en)).toBe('Counted exactly.')
    expect(alsoLines(review, de)).toEqual([
      'Dein stärkster Monat: März',
      'Am längsten am Stück: mindestens 9 Tage hintereinander',
      'Dein erster Titel des Jahres: Dark (2. Januar)',
    ])
    expect(alsoLines({ ...review, basis: 'journal' }, en)).toEqual([
      'Your busiest month: March',
      'Longest streak: 9 days in a row',
      'Your first title of the year: Dark (January 2)',
    ])
    expect(castLine(review.topPeople[0], de)).toBe('Louis Hofmann · in 4 Titeln')
    expect(footnote(review, de)).toContain('Bis zum 09.12.2026 zählt jeder Titel einmal')
    expect(footnote({ ...review, basis: 'lastPlayed' }, de)).toMatch(/zuletzt gesehen hast\. Seit dem 09\.12\.2026 zählt Quallenkino genau mit\.$/)
    expect(footnote({ ...review, basis: 'lastPlayed', journalSince: undefined }, en)).toMatch(/^Jellyfin only remembers.*last watched it\.$/)
    expect(footnote({ ...review, basis: 'journal' }, de)).toBeNull()
  })

  it('unterscheidet beim Laden: Rückblick, altes Plugin (404), Fehler', async () => {
    const api = { url: 'http://server', token: 't', userId: 'u' }
    const answer = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })))
    answer(200, FULL)
    expect(await loadReview(api, 2026)).toMatchObject({ year: 2026, available: true })
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toMatch(/\/LocalRecs\/YearInReview\?utcOffsetMinutes=-?\d+&year=2026$/)
    answer(404, {})
    expect(await loadReview(api)).toBe('missing')
    answer(500, {})
    expect(await loadReview(api)).toBe('failed')
    answer(200, { irgendwas: 1 })
    expect(await loadReview(api)).toBe('failed')
  })

  it('bietet den Menüpunkt nur an, wenn der Server den Rückblick meldet', async () => {
    const answer = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })))
    answer(200, { YearInReview: true, Reminders: true })
    expect(await reviewOffered({ url: 'http://neu', token: 't', userId: 'u' })).toBe(true)
    answer(200, { Reminders: true })
    expect(await reviewOffered({ url: 'http://alt', token: 't', userId: 'u' })).toBe(false)
    answer(404, {})
    expect(await reviewOffered({ url: 'http://ohne', token: 't', userId: 'u' })).toBe(false)
  })
})

describe('Sprache', () => {
  it('richtet sich nach dem Gerät: Englisch nur bei englischer Einstellung, sonst Deutsch', () => {
    expect(langOf('en-US')).toBe('en')
    expect(langOf('en')).toBe('en')
    expect(langOf('de-DE')).toBe('de')
    expect(langOf('fr-FR')).toBe('de')
    expect(langOf(undefined)).toBe('de')
  })
})
