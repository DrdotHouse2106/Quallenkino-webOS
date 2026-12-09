/**
 * Einschlaf-Timer (Stufen, Wortlaut und Ablauf wie in der Fernseh-App): Nach der gewählten Zeit hält der Player
 * die Wiedergabe an; eine Minute vorher erscheint ein Hinweis mit „Weiterschauen“. „Bis zum Ende der Folge“
 * spielt die laufende Folge zu Ende und startet keine weitere. Der Timer gilt über Folgen hinweg (die
 * Player-Seite wird je Folge neu aufgebaut) – deshalb liegt er hier. Läuft beim Ablauf nichts, ist er einfach vorbei.
 */

/** Stufen in Minuten. */
export const SLEEP_MINUTES = [15, 30, 45, 60, 90]

/** Auswahl „Bis zum Ende der Folge“ (statt einer Minutenzahl). */
export const END_OF_EPISODE = -1

/** So lange vor dem Anhalten erscheint der Hinweis. */
export const WARN_MS = 60_000

/** „Bis zum Ende der Folge“ gilt höchstens so lange – ein vergessener Timer beendet nicht den nächsten Abend. */
export const END_OF_EPISODE_MAX_MS = 6 * 60 * 60 * 1000

/** Laufender Timer. `choice`: Minuten oder END_OF_EPISODE; Zeiten in Millisekunden (Date.now). */
export interface SleepState { choice: number; setAt: number; endsAt: number }

/** Verbleibende Minuten, aufgerundet („noch 1 Min.“ bis zur letzten Sekunde). */
export const remainingMinutes = (endsAt: number, now: number) => Math.floor((Math.max(0, endsAt - now) + 59_999) / 60_000)

/** Gilt „Bis zum Ende der Folge“ noch? */
export const endOfEpisodeActive = (state: SleepState | null, now: number) =>
  !!state && state.choice === END_OF_EPISODE && now - state.setAt >= 0 && now - state.setAt <= END_OF_EPISODE_MAX_MS

type Listener = (event: 'warning' | 'due') => void
let state: SleepState | null = null
let timers: ReturnType<typeof setTimeout>[] = []
let listener: Listener | null = null

export const sleepState = () => state

/** Der offene Player hört zu: „warning“ eine Minute vorher, „due“ am Ende. Die Rückgabe meldet ihn wieder ab. */
export function onSleepTimer(handler: Listener): () => void {
  listener = handler
  return () => {
    if (listener === handler) listener = null
  }
}

/** Timer stellen: Minuten, END_OF_EPISODE oder 0 für „Aus“. */
export function setSleepTimer(choice: number, now = Date.now()) {
  cancelSleepTimer()
  if (choice === END_OF_EPISODE) state = { choice, setAt: now, endsAt: 0 }
  if (choice <= 0) return
  state = { choice, setAt: now, endsAt: now + choice * 60_000 }
  timers = [
    setTimeout(() => listener?.('warning'), choice * 60_000 - WARN_MS),
    setTimeout(() => {
      cancelSleepTimer()
      listener?.('due')
    }, choice * 60_000),
  ]
}

export function cancelSleepTimer() {
  timers.forEach(clearTimeout)
  timers = []
  state = null
}

/** Am Ende eines Titels: true = „Bis zum Ende der Folge“ war gestellt – nicht weiterspielen. Der Timer ist danach aus. */
export function consumeEndOfEpisode(now = Date.now()): boolean {
  const active = endOfEpisodeActive(state, now)
  if (state?.choice === END_OF_EPISODE) cancelSleepTimer()
  return active
}
