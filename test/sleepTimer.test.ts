import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelSleepTimer, consumeEndOfEpisode, END_OF_EPISODE, END_OF_EPISODE_MAX_MS, endOfEpisodeActive, onSleepTimer, remainingMinutes,
  setSleepTimer, SLEEP_MINUTES, sleepState, WARN_MS,
} from '../src/player/sleepTimer'

const MINUTE = 60_000

describe('Einschlaf-Timer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    cancelSleepTimer()
  })
  afterEach(() => vi.useRealTimers())

  it('hat dieselben Stufen wie die Fernseh-App', () => {
    expect(SLEEP_MINUTES).toEqual([15, 30, 45, 60, 90])
    expect(WARN_MS).toBe(MINUTE)
  })

  it('rundet die Restzeit auf („noch 1 Min.“ bis zur letzten Sekunde)', () => {
    expect(remainingMinutes(30 * MINUTE, 0)).toBe(30)
    expect(remainingMinutes(30 * MINUTE, 1)).toBe(30)
    expect(remainingMinutes(30 * MINUTE, 29 * MINUTE + 59_000)).toBe(1)
    expect(remainingMinutes(30 * MINUTE, 30 * MINUTE)).toBe(0)
    expect(remainingMinutes(30 * MINUTE, 31 * MINUTE)).toBe(0)
  })

  it('warnt eine Minute vorher und meldet den Ablauf, danach ist der Timer aus', () => {
    const events: string[] = []
    const off = onSleepTimer(event => events.push(event))
    setSleepTimer(15)
    expect(sleepState()).toMatchObject({ choice: 15 })
    vi.advanceTimersByTime(14 * MINUTE - 1)
    expect(events).toEqual([])
    vi.advanceTimersByTime(1)
    expect(events).toEqual(['warning'])
    vi.advanceTimersByTime(MINUTE)
    expect(events).toEqual(['warning', 'due'])
    expect(sleepState()).toBeNull()
    off()
  })

  it('„Weiterschauen“, „Aus“ und eine neue Wahl stellen den alten Timer ab', () => {
    const events: string[] = []
    const off = onSleepTimer(event => events.push(event))
    setSleepTimer(15)
    vi.advanceTimersByTime(14 * MINUTE)
    cancelSleepTimer()
    vi.advanceTimersByTime(10 * MINUTE)
    expect(events).toEqual(['warning'])
    setSleepTimer(30)
    setSleepTimer(0)
    expect(sleepState()).toBeNull()
    setSleepTimer(30)
    setSleepTimer(90)
    vi.advanceTimersByTime(60 * MINUTE)
    expect(events).toEqual(['warning'])
    off()
  })

  it('läuft ohne offenen Player einfach ab', () => {
    const events: string[] = []
    onSleepTimer(event => events.push(event))()
    setSleepTimer(15)
    vi.advanceTimersByTime(20 * MINUTE)
    expect(events).toEqual([])
    expect(sleepState()).toBeNull()
  })

  it('„Bis zum Ende der Folge“: nicht weiterspielen, gilt einmal und höchstens sechs Stunden', () => {
    const events: string[] = []
    const off = onSleepTimer(event => events.push(event))
    setSleepTimer(END_OF_EPISODE, 1_000)
    expect(endOfEpisodeActive(sleepState(), 1_000 + 50 * MINUTE)).toBe(true)
    expect(consumeEndOfEpisode(1_000 + 50 * MINUTE)).toBe(true)
    expect(sleepState()).toBeNull()
    expect(consumeEndOfEpisode(1_000 + 51 * MINUTE)).toBe(false)
    // Vergessener Timer vom Vorabend: gilt nicht mehr, ist danach aber weg
    setSleepTimer(END_OF_EPISODE, 1_000)
    expect(consumeEndOfEpisode(1_000 + END_OF_EPISODE_MAX_MS + 1)).toBe(false)
    expect(sleepState()).toBeNull()
    // Ein Minuten-Timer hält die nächste Folge nicht auf
    setSleepTimer(30)
    expect(consumeEndOfEpisode()).toBe(false)
    expect(sleepState()).toMatchObject({ choice: 30 })
    vi.advanceTimersByTime(24 * 60 * MINUTE)
    expect(events).toEqual(['warning', 'due'])
    off()
  })
})
