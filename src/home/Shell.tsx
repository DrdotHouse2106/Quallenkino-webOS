import { getCurrentFocusKey } from '@noriginmedia/norigin-spatial-navigation'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { reasons as loadReasons, type Api } from '../api/items'
import type { ServerInfo } from '../api/server'
import type { Session } from '../api/users'
import { RouterContext, type Page } from '../nav/router'
import { focusSoon } from '../nav/focus'
import { openItem } from '../nav/open'
import { loadSettings } from '../settings'
import { Screensaver } from './Screensaver'
import { videoActive } from '../platform/videoHold'
import { DetailsPage } from '../pages/DetailsPage'
import { PersonPage } from '../pages/PersonPage'
import { SearchPage } from '../pages/SearchPage'
import { SettingsPage } from '../pages/SettingsPage'
import { TrailerPage } from '../pages/TrailerPage'
import { YouTubePage } from '../pages/YouTubePage'
import { PlayerPage } from '../player/PlayerPage'
import { GuidePage } from '../livetv/GuidePage'
import { ProgramPage } from '../livetv/ProgramPage'
import { WorldPage } from '../pages/WorldPage'
import { AllTitlesPage } from '../pages/AllTitlesPage'
import { MovieSeriesPage } from '../pages/MovieSeriesPage'
import { UpcomingPage } from '../pages/UpcomingPage'
import { DiscoverPage } from '../discover/DiscoverPage'
import { RequestPage } from '../discover/RequestPage'
import { SeerrPersonPage } from '../discover/SeerrPersonPage'
import { YearInReviewPage } from '../pages/YearInReviewPage'
import { HomeScreen } from './HomeScreen'

/** Seitenstapel begrenzen, damit auf schwachen Fernsehern nicht beliebig viele Seiten im Speicher bleiben. */
const MAX_DEPTH = 6

interface Entry {
  id: number
  page: Page
}

let nextEntryId = 0
const entry = (page: Page): Entry => ({ id: nextEntryId++, page })

interface Props {
  server: ServerInfo
  session: Session
  onSwitchProfile: () => void
  onSignOut: () => void
  onChangeServer: () => void
}

/**
 * Angemeldeter Bereich: Startseite unten, darüber gestapelte Seiten (Details, Person, Suche, Trailer).
 * „Zurück“ schließt die oberste Seite und setzt den Fokus dorthin, wo er vorher war.
 */
export function Shell({ server, session, onSwitchProfile, onSignOut, onChangeServer }: Props) {
  const api: Api = useMemo(() => ({ url: server.url, token: session.token, userId: session.userId }), [server.url, session])
  const [stack, setStack] = useState<Entry[]>([])
  const focusMemory = useRef<string[]>([])
  /** Bereich (z. B. Entdecken), aus dem es per „Links“ in die Navigation ging – „Rechts“ führt zurück. */
  const railReturn = useRef<Page | null>(null)
  const [reasons, setReasons] = useState<Record<string, string>>({})

  useEffect(() => {
    loadReasons(api).then(setReasons)
  }, [api])

  // Bildschirmschoner nach einiger Zeit ohne Tastendruck – nicht während der Wiedergabe
  const [idle, setIdle] = useState(false)
  const top = stack[stack.length - 1]?.page.name
  const playing = top === 'player' || top === 'trailer' || top === 'youtube'
  useEffect(() => {
    if (playing) return
    let timer: ReturnType<typeof setTimeout>
    const restart = () => {
      clearTimeout(timer)
      const minutes = loadSettings().screensaver
      // Läuft gerade ein Video (Banner-Trailer, YouTube-Vorschau …), wird nur neu gewartet
      if (minutes > 0) timer = setTimeout(() => (videoActive() ? restart() : setIdle(true)), minutes * 60_000)
    }
    restart()
    window.addEventListener('keydown', restart, true)
    window.addEventListener('mousemove', restart)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', restart, true)
      window.removeEventListener('mousemove', restart)
    }
  }, [playing])

  const router = useMemo(() => ({
    push: (page: Page) => {
      railReturn.current = null
      focusMemory.current.push(getCurrentFocusKey())
      // Höchstens MAX_DEPTH Seiten im DOM: die älteste fällt heraus („Zurück“ führt dann früher zur Startseite)
      if (focusMemory.current.length > MAX_DEPTH) focusMemory.current.shift()
      setStack(s => [...s, entry(page)].slice(-MAX_DEPTH))
    },
    pop: () => {
      setStack(s => s.slice(0, -1))
      const previous = focusMemory.current.pop()
      if (previous) focusSoon(previous)
    },
    toRail: (label: string) => {
      setStack(s => {
        railReturn.current = s[0]?.page ?? null
        return []
      })
      focusMemory.current = []
      focusSoon(`rail-${label}`)
    },
    replace: (page: Page) => setStack(s => [...s.slice(0, -1), entry(page)]),
    resume: () => {
      const page = railReturn.current
      if (!page) return false
      railReturn.current = null
      focusMemory.current.push(getCurrentFocusKey())
      setStack([entry(page)])
      return true
    },
    forget: () => {
      railReturn.current = null
    },
  }), [])

  return (
    <RouterContext.Provider value={router}>
      <div class={stack.length ? 'qk-covered' : ''}>
        <HomeScreen api={api} session={session} covered={stack.length > 0 || idle} onSwitchProfile={onSwitchProfile} onSignOut={onSignOut} />
      </div>
      {stack.map(({ id: entryId, page }, index) => {
        // Verdeckt: eine Seite liegt darüber oder der Bildschirmschoner läuft (dann keine Trailer)
        const covered = index < stack.length - 1 || idle
        // Nur die oberste Seite ist sichtbar; die darunter bleiben erhalten (Fokus, Daten)
        return (
          <div key={entryId} class={`qk-layer ${covered ? 'hidden' : ''}`}>
            {page.name === 'details' && <DetailsPage api={api} id={page.id} season={page.season} reasons={reasons} covered={covered} />}
            {page.name === 'person' && <PersonPage api={api} id={page.id} />}
            {page.name === 'search' && <SearchPage api={api} />}
            {page.name === 'trailer' && <TrailerPage url={page.url} />}
            {page.name === 'youtube' && <YouTubePage videoKey={page.key} subtitles={page.subtitles} />}
            {page.name === 'settings' && <SettingsPage api={api} server={server} session={session} onSwitchProfile={onSwitchProfile} onSignOut={onSignOut} onChangeServer={onChangeServer} />}
            {page.name === 'guide' && <GuidePage api={api} />}
            {page.name === 'program' && <ProgramPage api={api} id={page.id} />}
            {page.name === 'world' && <WorldPage api={api} id={page.id} />}
            {page.name === 'movieSeries' && <MovieSeriesPage api={api} id={page.id} />}
            {page.name === 'upcoming' && <UpcomingPage api={api} item={page.item} />}
            {page.name === 'discover' && <DiscoverPage api={api} />}
            {page.name === 'allTitles' && <AllTitlesPage api={api} />}
            {page.name === 'request' && <RequestPage api={api} type={page.type} id={page.id} covered={covered} />}
            {page.name === 'seerrPerson' && <SeerrPersonPage api={api} id={page.id} />}
            {page.name === 'yearInReview' && <YearInReviewPage api={api} />}
            {page.name === 'player' && <PlayerPage key={page.id} api={api} id={page.id} startTicks={page.startTicks} />}
          </div>
        )
      })}
      {idle && !playing && (
        <Screensaver
          api={api}
          onClose={() => setIdle(false)}
          onOpen={item => {
            setIdle(false)
            openItem(router, item)
          }}
        />
      )}
    </RouterContext.Provider>
  )
}
