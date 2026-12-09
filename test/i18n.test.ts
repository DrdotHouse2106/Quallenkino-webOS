import { describe, expect, it } from 'vitest'
import { langOf, t, texts } from '../src/i18n'

describe('Sprache', () => {
  it('richtet sich nach dem Gerät: Englisch nur bei englischer Einstellung, sonst Deutsch', () => {
    expect(langOf('en-US')).toBe('en')
    expect(langOf('en')).toBe('en')
    expect(langOf('de-DE')).toBe('de')
    expect(langOf('fr-FR')).toBe('de')
    expect(langOf(undefined)).toBe('de')
    // Ohne Fenster (hier im Test) gilt Deutsch
    expect(t).toBe(texts.de)
  })

  it('hat jeden Text in beiden Sprachen, und keiner ist leer', () => {
    const { de, en } = texts
    expect(Object.keys(en).sort()).toEqual(Object.keys(de).sort())
    for (const key of Object.keys(de) as Array<keyof typeof de>) {
      expect(typeof en[key], key).toBe(typeof de[key])
      if (typeof de[key] === 'string') expect((en[key] as string).trim() && (de[key] as string).trim(), key).not.toBe('')
    }
  })

  it('schreibt Zeiten, Daten und Zähltexte je Sprache', () => {
    const { de, en } = texts
    const day = new Date(2026, 9, 24)
    expect(de.dateLong(day)).toBe('Samstag, 24.10.2026')
    expect(en.dateLong(day)).toBe('Saturday, Oct 24, 2026')
    expect(de.dateShort(3, 7, 1970)).toBe('3.7.1970')
    expect(en.dateShort(3, 7, 1970)).toBe('Jul 3, 1970')
    expect(de.clockTime('21:00')).toBe('21:00 Uhr')
    expect(de.clockTime('15:30 Uhr MEZ')).toBe('15:30 Uhr MEZ')
    expect(en.clockTime('21:00')).toBe('21:00')
    expect([de.relativeIn(1, true), de.relativeIn(20, false), de.relativeAgo(5, false)]).toEqual(['in 1 Stunde', 'in 20 Minuten', 'vor 5 Minuten'])
    expect([en.relativeIn(1, true), en.relativeIn(20, false), en.relativeAgo(5, false)]).toEqual(['in 1 hour', 'in 20 minutes', '5 minutes ago'])
    expect([de.runtime(2, 5), de.runtime(0, 45)]).toEqual(['2 Std. 5 Min.', '45 Min.'])
    expect([en.runtime(2, 5), en.runtime(0, 45)]).toEqual(['2 h 5 min', '45 min'])
    expect([de.episodeCode(1, 3), en.episodeCode(1, 3)]).toEqual(['S1:F3', 'S1:E3'])
    expect([de.season('1–2'), en.season(3)]).toEqual(['Staffel 1–2', 'Season 3'])
    expect(en.seriesProgress(2, 4, 3)).toBe('2 of 4 watched · Continue with part 3')
    expect([en.allTitlesCount(1), en.allTitlesCount(5), en.worldMissingCount(1)]).toEqual(['1 title', '5 titles', '1 missing'])
    expect([de.minutesLeft(12), en.minutesLeft(12)]).toEqual(['noch 12 Min.', '12 min left'])
  })
})
