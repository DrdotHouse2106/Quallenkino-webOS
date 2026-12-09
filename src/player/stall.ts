/**
 * Hänger erkennen: Das Video soll laufen, aber die Stelle steht – ohne Fehlermeldung des Fernsehers
 * (eingefrorenes Bild, Puffern ohne Ende). Wie in der Android-App: beim ersten Hänger je Titel einmal neu
 * ansetzen, danach nur noch melden.
 */

/** So lange darf die Stelle bei laufender Wiedergabe stehen (wie Android). */
export const STALL_MS = 8_000
/** Fehlen dem Video Daten (Start, Sprung in einer Umrechnung), darf es länger dauern – solange der Puffer wächst. */
export const BUFFER_STALL_MS = 20_000

/** recover = einmal neu ansetzen, stalled = hängt weiter (Hinweis zeigen), moving = läuft wieder. */
export type StallAction = 'recover' | 'stalled' | 'moving' | null

export function stallWatch() {
  let position = -1
  let buffered = -1
  let since = -1
  let recovered = false
  let reported = false
  return {
    /** Pause, Sprung von Hand, neues Video: von vorn zählen. */
    reset() {
      since = -1
      reported = false
    },
    /** Regelmäßig aufrufen, solange das Video spielen soll. `buffering`: dem Video fehlen Daten. */
    check(now: number, at: number, bufferedTo: number, buffering: boolean): StallAction {
      if (since < 0 || at !== position || (buffering && bufferedTo !== buffered)) {
        const wasStalled = reported
        position = at
        buffered = bufferedTo
        since = now
        reported = false
        return wasStalled ? 'moving' : null
      }
      if (reported || now - since < (buffering ? BUFFER_STALL_MS : STALL_MS)) return null
      reported = true
      if (recovered) return 'stalled'
      recovered = true
      return 'recover'
    },
  }
}
