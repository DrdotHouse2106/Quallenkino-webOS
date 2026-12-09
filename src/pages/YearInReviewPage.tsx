import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { byIds, type Api, type Item } from '../api/items'
import { primaryUrl } from '../api/images'
import { alsoLines, castLine, count, footnote, itemLine, loadReview, stats, subline, title, words, type ReviewResult, type TopItem } from '../api/yearInReview'
import { t } from '../i18n'
import { focusSoon } from '../nav/focus'
import { useRouter } from '../nav/router'
import { Img } from '../ui/Img'
import { Page } from './Page'

/**
 * Seite „Dein Kinojahr“. Reihenfolge, Überschriften und Formate wie in der Fernseh-App und im Web
 * (siehe api/yearInReview): Titel, Herkunft der Zahlen, Kennzahlen, Top-Titel, Genres, Besetzung,
 * „Außerdem“, Fußnote. Jeder Abschnitt ist auswählbar, damit die Seite mit dem Steuerkreuz rollt.
 */
export function YearInReviewPage({ api }: { api: Api }) {
  const router = useRouter()
  const w = words()
  const [result, setResult] = useState<ReviewResult | null>(null)
  // Titel, die es auf dem Server noch gibt (für Bild und Sprung zur Detailseite)
  const [known, setKnown] = useState<Record<string, Item>>({})
  useEffect(() => {
    let active = true
    focusSoon('year-head')
    loadReview(api).then(async loaded => {
      const ids = typeof loaded === 'object' ? loaded.topItems.map(entry => entry.id).filter((id): id is string => !!id) : []
      const items = await byIds(api, ids).catch(() => [] as Item[])
      if (!active) return
      setKnown(items.reduce<Record<string, Item>>((all, item) => ({ ...all, [item.Id]: item }), {}))
      setResult(loaded)
    })
    return () => {
      active = false
    }
  }, [])

  const review = result && typeof result === 'object' ? result : null
  const shown = review?.available ? review : null
  const tiles = shown ? stats(shown, w) : []
  const also = shown ? alsoLines(shown, w) : []
  const note = shown ? footnote(shown, w) : null
  return (
    <Page focusKey="year" class="qk-settings-page qk-year-page">
      <div class="qk-page-main">
        <Block focusKey="year-head">
          <h1>{review ? title(review, w) : w.menu}</h1>
          <p class="qk-muted">{result === null ? t.loading : !review ? w.failed : !review.available ? w.unavailable(review.year) : subline(review, w)}</p>
          {tiles.length > 0 && (
            <div class="qk-year-stats">
              {tiles.map(tile => (
                <div key={tile.label} class="qk-year-stat">
                  <div>{tile.prefix && <span class="qk-muted">{tile.prefix} </span>}<strong>{tile.number}</strong></div>
                  <div class="qk-muted">{tile.label}</div>
                </div>
              ))}
            </div>
          )}
        </Block>

        {shown && shown.topItems.length > 0 && (
          <>
            <h2>{w.topTitles}</h2>
            <TopTitles>
              {shown.topItems.map((entry, index) => {
                const item = entry.id ? known[entry.id] : undefined
                // Gibt es den Titel auf dem Server nicht mehr: kein Bild, kein Sprung
                return <TopTitle key={index} api={api} entry={entry} item={item} rank={index + 1} line={itemLine(entry, w)} onOpen={() => item && router.push({ name: 'details', id: item.Id })} />
              })}
            </TopTitles>
          </>
        )}

        {shown && shown.topGenres.length > 0 && (
          <>
            <h2>{w.genres}</h2>
            <Block focusKey="year-genres">
              <div class="qk-settings-row">{shown.topGenres.map(genre => <span key={genre.name} class="qk-chip">{genre.name} · {count(genre.count, w)}</span>)}</div>
            </Block>
          </>
        )}

        {shown && shown.topPeople.length > 0 && (
          <>
            <h2>{w.cast}</h2>
            <Block focusKey="year-cast">{shown.topPeople.map(person => <p key={person.name}>{castLine(person, w)}</p>)}</Block>
          </>
        )}

        {(also.length > 0 || note) && (
          <>
            {also.length > 0 && <h2>{w.also}</h2>}
            <Block focusKey="year-also">
              {also.map(line => <p key={line}>{line}</p>)}
              {note && <p class="qk-muted qk-year-note">{note}</p>}
            </Block>
          </>
        )}
      </div>
    </Page>
  )
}

/** Auswählbarer Abschnitt ohne eigene Aktion – nur damit die Seite mit dem Steuerkreuz bis nach unten rollt. */
function Block({ focusKey, children }: { focusKey: string; children: ComponentChildren }) {
  const { ref, focused, focusSelf } = useFocusable({ focusKey, onFocus: layout => (layout.node as HTMLElement).scrollIntoView({ block: 'nearest' }) })
  return <div ref={ref} class={`qk-year-block ${focused ? 'focused' : ''}`} onMouseEnter={() => focusSelf()}>{children}</div>
}

function TopTitles({ children }: { children: ComponentChildren }) {
  const { ref, focusKey } = useFocusable({ focusKey: 'year-top', trackChildren: true, saveLastFocusedChild: true })
  return (
    <FocusContext.Provider value={focusKey}>
      <div ref={ref} class="qk-row-track qk-year-titles">{children}</div>
    </FocusContext.Provider>
  )
}

/** Top-Titel: Rangziffer und Plakat wie in „Top 10“, darunter Name und eine Zeile. */
function TopTitle({ api, entry, item, rank, line, onOpen }: { api: Api; entry: TopItem; item?: Item; rank: number; line: string; onOpen: () => void }) {
  const { ref, focused, focusSelf } = useFocusable({
    focusKey: `year-top-${rank}`,
    onEnterPress: onOpen,
    onFocus: layout => (layout.node as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' }),
  })
  return (
    <div ref={ref} class={`qk-year-title ${focused ? 'focused' : ''}`} onClick={onOpen} onMouseEnter={() => focusSelf()}>
      <div class={`qk-top10 ${focused ? 'focused' : ''}`}>
        <span class="qk-top10-rank">{rank}</span>
        <div class="qk-top10-poster"><Img src={item ? primaryUrl(api, item, 240) : null} fallback={<span>{entry.name}</span>} /></div>
      </div>
      <div class="qk-card-caption">{entry.name}</div>
      {line && <div class="qk-card-caption muted">{line}</div>}
    </div>
  )
}
