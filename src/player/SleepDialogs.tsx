import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import { t } from '../i18n'
import { OsdButton } from './OsdButton'
import { END_OF_EPISODE, remainingMinutes, SLEEP_MINUTES, sleepState } from './sleepTimer'

/** Beschriftung einer Stufe: „Aus“, „30 Min.“, „Bis zum Ende der Folge“. */
export const sleepLabel = (choice: number) => (choice === END_OF_EPISODE ? t.sleepEndOfEpisode : choice > 0 ? t.minutes(choice) : t.off)

/** Auswahl „Einschlaf-Timer“ im Player; beim laufenden Timer steht die Restzeit dabei. */
export function SleepChoice({ live, onChoose }: { live: boolean; onChoose: (choice: number) => void }) {
  const current = sleepState()
  const chosen = current?.choice ?? 0
  const { ref, focusKey } = useFocusable({ focusKey: 'sleep', trackChildren: true, isFocusBoundary: true, preferredChildFocusKey: `sleep-${chosen}` })
  // Bei Live-TV gibt es keine „Folge“, die enden könnte
  const choices = [0, ...SLEEP_MINUTES, ...(live ? [] : [END_OF_EPISODE])]
  return (
    <FocusContext.Provider value={focusKey}>
      <div ref={ref} class="qk-tracks narrow">
        <div class="qk-tracks-column">
          <div class="qk-tracks-title">{t.sleepTimer}</div>
          {choices.map(choice => (
            <OsdButton key={choice} focusKey={`sleep-${choice}`} selected={choice === chosen} onPress={() => onChoose(choice)}
              label={sleepLabel(choice) + (current && choice === chosen && choice > 0 ? ` (${t.sleepRemaining(remainingMinutes(current.endsAt, Date.now()))})` : '')} />
          ))}
        </div>
      </div>
    </FocusContext.Provider>
  )
}

/** Hinweis eine Minute vor dem Anhalten: „Weiterschauen“ stellt den Timer ab. */
export function SleepWarning({ onContinue, onPause }: { onContinue: () => void; onPause: () => void }) {
  const { ref, focusKey } = useFocusable({ focusKey: 'sleep', trackChildren: true, isFocusBoundary: true, preferredChildFocusKey: 'sleep-continue' })
  return (
    <FocusContext.Provider value={focusKey}>
      <div ref={ref} class="qk-tracks narrow">
        <div class="qk-tracks-column">
          <div class="qk-tracks-title">{t.sleepTimer}</div>
          <p class="qk-muted">{t.sleepWarning}</p>
          <OsdButton focusKey="sleep-continue" label={t.sleepContinue} onPress={onContinue} />
          <OsdButton focusKey="sleep-pause" label={t.sleepPauseNow} onPress={onPause} />
        </div>
      </div>
    </FocusContext.Provider>
  )
}
