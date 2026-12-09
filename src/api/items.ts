import { request } from './http'
import { seriesThumbUrl } from './images'
import { t } from '../i18n'

/** Die Felder eines Titels, die die App braucht (Auszug aus BaseItemDto). */
export interface Item {
  Id: string
  Name?: string
  Type?: string
  SeriesName?: string
  SeriesId?: string
  IndexNumber?: number
  ParentIndexNumber?: number
  Overview?: string
  ProductionYear?: number
  OfficialRating?: string
  RunTimeTicks?: number
  CommunityRating?: number
  Genres?: string[]
  ImageTags?: Record<string, string>
  BackdropImageTags?: string[]
  ParentBackdropItemId?: string
  ParentBackdropImageTags?: string[]
  ParentThumbItemId?: string
  ParentThumbImageTag?: string
  ParentLogoItemId?: string
  ParentLogoImageTag?: string
  SeriesThumbImageTag?: string
  SeriesPrimaryImageTag?: string
  LocalTrailerCount?: number
  /** Vorschaubilder beim Spulen je Quelle und Breite (Jellyfin Trickplay). */
  Trickplay?: Record<string, Record<string, import('../player/trickplay').TrickplayInfo>>
  Path?: string
  RemoteTrailers?: { Url?: string; Name?: string }[]
  UserData?: { PlayedPercentage?: number; PlaybackPositionTicks?: number; Played?: boolean; Likes?: boolean | null; IsFavorite?: boolean }
  Taglines?: string[]
  People?: Person[]
  PremiereDate?: string
  /** Personen: Rolle in einem Titel bzw. Geburtsdatum/-ort auf der Personenseite. */
  Role?: string
  ProductionLocations?: string[]
  ChildCount?: number
  // Live-TV: Sendungen und Sender
  ChannelId?: string
  ChannelName?: string
  ChannelNumber?: string
  ChannelPrimaryImageTag?: string
  Number?: string
  StartDate?: string
  EndDate?: string
  EpisodeTitle?: string
  IsMovie?: boolean
  IsSeries?: boolean
  IsNews?: boolean
  IsKids?: boolean
  IsSports?: boolean
  IsPremiere?: boolean
  IsLive?: boolean
  IsRepeat?: boolean
  CurrentProgram?: Item
  ProviderIds?: Record<string, string>
  Studios?: { Id?: string; Name: string }[]
  /** Nur in der App: fertige Bildadresse (z. B. TMDB-Plakat aus Jellyseerr) und Hinweis oben rechts. */
  ImageUrl?: string | null
  Badge?: { label: string; color: string }
  /** Welt: Titel fehlt in der Bibliothek (abgedunkelt, „Fehlt“, öffnet das Entdecken-Fenster). */
  Missing?: boolean
  /** Karte „Alle anzeigen (n weitere)“: klappt die wenig bekannten fehlenden Titel dieser Reihe auf. */
  ShowMore?: string
  /** Nur in der App: Eintrag aus Jellyseerr (Titel bzw. Person). */
  Seerr?: { type: 'movie' | 'tv' | 'person'; id: number; jellyfinId?: string }
  /** Nur in der App: Karte einer Welt (Startseite). */
  World?: import('./worlds').World
  /** Nur in der App: Karte einer Filmreihe (Plugin ab 12.45); das Item selbst ist der nächste Teil. */
  Series?: import('./sections').SeriesInfo
  /** Nur in der App: Untertitel unter der Karte (z. B. Begründung eines Moments). */
  Caption?: string
  /** Nur in der App: fertige Adresse des Hintergrundbilds (z. B. Film aus „Demnächst“). */
  BackdropUrl?: string
  /** Nur in der App: Film aus „Demnächst“ (noch nicht auf dem Server). */
  Upcoming?: boolean
  /** Nur in der App: kommende Folge aus „Demnächst“ (die Karte selbst ist die Serie). */
  UpcomingEpisode?: import('./sections').UpcomingEpisode
  /** Nur in der App: Folge ist heute erschienen (Serienseite, Plugin ab 12.52). */
  NewToday?: boolean
  /** Nur in der App: eigener Schlüssel der Karte, wenn derselbe Titel mehrfach in einer Reihe steht. */
  CardKey?: string
  /** Nur in der App: Hinweis-Kachel „Dein Kinojahr“ auf der Startseite (Kennzahlen und „Rückblick ansehen“). */
  YearReview?: { summary: string; action: string }
  /** Nur in der App: Entdecken-Karte (Kinostart bzw. Neuheit von TMDb, Plugin ab 12.54). */
  Discover?: import('./sections').DiscoverInfo
}

export interface Person {
  Id: string
  Name: string
  Role?: string
  Type?: string
  PrimaryImageTag?: string
}

interface QueryResult {
  Items: Item[]
  TotalRecordCount?: number
}

export interface Api {
  url: string
  token: string
  userId: string
}

/** Felder für Karten und Infobereich. */
const FIELDS = 'Overview,Genres,PrimaryImageAspectRatio,ProductionYear,OfficialRating,CommunityRating'
const IMAGES = 'EnableImageTypes=Primary,Backdrop,Thumb,Logo&ImageTypeLimit=1'

export function get<T>(api: Api, path: string): Promise<T> {
  return request<T>(api.url, path, { token: api.token })
}

export async function items(api: Api, path: string): Promise<Item[]> {
  const result = await get<QueryResult | Item[]>(api, path)
  return Array.isArray(result) ? result : result?.Items ?? []
}

export const resume = (api: Api, limit = 30) =>
  items(api, `/UserItems/Resume?userId=${api.userId}&limit=${limit}&MediaTypes=Video&Fields=${FIELDS}&${IMAGES}`)

export const nextUp = (api: Api, limit = 30) =>
  items(api, `/Shows/NextUp?userId=${api.userId}&limit=${limit}&enableResumable=false&Fields=${FIELDS}&${IMAGES}`)

/**
 * Kürzlich hinzugefügt: Serien mit mehreren neuen Folgen als Serie, eine einzelne neue Folge als Folge
 * (der Infobereich zeigt dann deren Beschreibung). Die Karte der Folge im Stil der Serie.
 */
export const latest = (api: Api, limit = 30) =>
  items(api, `/Users/${api.userId}/Items/Latest?limit=${limit}&IncludeItemTypes=Movie,Episode&GroupItems=true&Fields=${FIELDS}&${IMAGES}`)
    .then(list => list.map(i => (i.Type === 'Episode' ? { ...i, ImageUrl: seriesThumbUrl(api, i) ?? undefined } : i)))

/** Empfehlungen des Plugins Local Recommendations (ohne Plugin: leer). */
/**
 * Gleiche Anfragen kurz zusammenlegen (Banner, Reihen und Bildschirmschoner fragen beim Start dieselben
 * Empfehlungen bzw. Begründungen ab).
 */
const shared = new Map<string, { at: number; value: Promise<unknown> }>()
const SHARED_MS = 60_000

function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = shared.get(key)
  if (hit && Date.now() - hit.at < SHARED_MS) return hit.value as Promise<T>
  const value = load()
  shared.set(key, { at: Date.now(), value })
  return value
}

/** Empfehlungen des Plugins; immer 30 laden und kürzen, damit Banner und Reihe eine Anfrage teilen. */
export const recommendations = (api: Api, type: 'movies' | 'series', limit = 30) =>
  once(`recs|${api.url}|${api.userId}|${type}`, () => items(api, `/LocalRecs/Recommendations?type=${type}&limit=30&utcOffsetMinutes=${-new Date().getTimezoneOffset()}`).catch(() => [] as Item[]))
    .then(list => list.slice(0, limit))

/** Genres mit Filmen oder Serien (Namen, für die Genre-Zeilen). */
export const genres = (api: Api) =>
  items(api, `/Genres?userId=${api.userId}&IncludeItemTypes=Movie,Series&Recursive=true&EnableTotalRecordCount=false`)
    .then(list => list.map(g => g.Name ?? '').filter(Boolean))

/** Zufällige Filme und Serien eines Genres (Genre-Zeilen der Startseite). */
export const genreItems = (api: Api, genre: string, limit = 30) =>
  items(api, `/Users/${api.userId}/Items?Genres=${encodeURIComponent(genre)}&IncludeItemTypes=Movie,Series&Recursive=true&SortBy=Random&Limit=${limit}&EnableTotalRecordCount=false&Fields=${FIELDS}&${IMAGES}`)

export type AllTitlesType = 'Movie,Series' | 'Movie' | 'Series'
export type AllTitlesSort = 'SortName' | 'DateCreated' | 'ProductionYear' | 'CommunityRating'

/** Seite „Alle Titel“: Filme und/oder Serien in Seiten zu `limit` Titeln, mit Gesamtzahl. */
export async function allTitles(api: Api, type: AllTitlesType, sort: AllTitlesSort, start: number, limit: number): Promise<{ items: Item[]; total: number }> {
  const order = sort === 'SortName' ? 'Ascending' : 'Descending'
  const result = await get<QueryResult>(api, `/Users/${api.userId}/Items?IncludeItemTypes=${type}&Recursive=true&SortBy=${sort},SortName&SortOrder=${order}&StartIndex=${start}&Limit=${limit}&Fields=${FIELDS}&${IMAGES}`)
  return { items: result?.Items ?? [], total: result?.TotalRecordCount ?? 0 }
}

/** Top 10 aller Benutzer der letzten 180 Tage (Plugin). */
export const top10 = (api: Api) =>
  items(api, '/LocalRecs/Top10?type=all&days=180&limit=10').catch(() => [] as Item[])

/** Titel in der angegebenen Reihenfolge mit allen Feldern laden. */
export async function byIds(api: Api, ids: string[]): Promise<Item[]> {
  if (ids.length === 0) return []
  const loaded = await items(api, `/Users/${api.userId}/Items?Ids=${ids.join(',')}&Fields=${FIELDS}&${IMAGES}`)
  const byId = new Map(loaded.map(item => [item.Id, item]))
  return ids.map(id => byId.get(id)).filter((item): item is Item => !!item)
}

export const item = (api: Api, id: string) => get<Item>(api, `/Users/${api.userId}/Items/${id}`)

/** Vollständiger Titel für die Detailseite (mit Besetzung, Taglines, Bewertung). */
export const fullItem = (api: Api, id: string) =>
  get<Item>(api, `/Users/${api.userId}/Items/${id}?Fields=${FIELDS},People,Taglines,ProductionLocations,ChildCount,RemoteTrailers,Trickplay`)

/** Ähnliche Titel („Das könnte dir auch gefallen“). */
export const similar = (api: Api, id: string, limit = 20) =>
  items(api, `/Items/${id}/Similar?userId=${api.userId}&limit=${limit}&Fields=${FIELDS}&${IMAGES}`).catch(() => [] as Item[])

export const seasons = (api: Api, seriesId: string) =>
  items(api, `/Shows/${seriesId}/Seasons?userId=${api.userId}&${IMAGES}`).catch(() => [] as Item[])

export const episodes = (api: Api, seriesId: string, seasonId: string) =>
  items(api, `/Shows/${seriesId}/Episodes?userId=${api.userId}&seasonId=${seasonId}&limit=500&Fields=${FIELDS}&${IMAGES}`).catch(() => [] as Item[])

/** Filme bzw. Serien mit dieser Person, neueste zuerst. */
export const personItems = (api: Api, personId: string, type: 'Movie' | 'Series') =>
  items(api, `/Users/${api.userId}/Items?PersonIds=${personId}&IncludeItemTypes=${type}&Recursive=true&SortBy=PremiereDate,ProductionYear,SortName&SortOrder=Descending&limit=60&Fields=${FIELDS}&${IMAGES}`).catch(() => [] as Item[])

/** Suche in Filmen und Serien. */
export const searchItems = (api: Api, term: string, type: 'Movie' | 'Series') =>
  items(api, `/Users/${api.userId}/Items?searchTerm=${encodeURIComponent(term)}&IncludeItemTypes=${type}&Recursive=true&limit=40&Fields=${FIELDS}&${IMAGES}`)

/** Personen suchen (Schauspieler, Regie). */
export const searchPeople = (api: Api, term: string) =>
  items(api, `/Persons?userId=${api.userId}&searchTerm=${encodeURIComponent(term)}&limit=20&${IMAGES}`).catch(() => [] as Item[])

/**
 * Daumen hoch/runter: true = gefällt mir, false = nichts für mich, null = entfernen.
 * Folgen werden über ihre Serie bewertet (fließt so in die Empfehlungen ein).
 */
export async function setRating(api: Api, id: string, likes: boolean | null): Promise<boolean | null> {
  const path = `/UserItems/${id}/Rating?userId=${api.userId}`
  const result = likes === null
    ? await request<{ Likes?: boolean | null }>(api.url, path, { method: 'DELETE', token: api.token })
    : await request<{ Likes?: boolean | null }>(api.url, `${path}&likes=${likes}`, { method: 'POST', token: api.token })
  return result?.Likes ?? null
}

/** Was bewertet wird: bei Folgen die Serie, sonst der Titel. */
export function ratingTarget(target: Item): string | null {
  if (target.Type === 'Episode' || target.Type === 'Season') return target.SeriesId ?? null
  if (target.Type === 'Movie' || target.Type === 'Series') return target.Id
  return null
}

/** Personen der Besetzung als Karten (Schauspieler zuerst, dann Regie, Drehbuch). */
export function castOf(target: Item, limit = 30): Item[] {
  const order: Record<string, number> = { Actor: 0, GuestStar: 1, Director: 2, Writer: 3 }
  return (target.People ?? [])
    .filter(p => p.Type === undefined || p.Type in order)
    .sort((a, b) => (order[a.Type ?? 'Actor'] ?? 9) - (order[b.Type ?? 'Actor'] ?? 9))
    .slice(0, limit)
    .map(p => ({ Id: p.Id, Name: p.Name, Type: 'Person', Role: p.Role || (p.Type === 'Director' ? t.director : p.Type === 'Writer' ? t.roleWriter : undefined), ImageTags: p.PrimaryImageTag ? { Primary: p.PrimaryImageTag } : undefined }))
}

/** Neueste Filme und Serien mit Hintergrundbild (für das Banner ohne Plugin). */
export const newestWithBackdrop = (api: Api, limit = 8) =>
  items(api, `/Users/${api.userId}/Items?IncludeItemTypes=Movie,Series&Recursive=true&SortBy=DateCreated&SortOrder=Descending&ImageTypes=Backdrop&limit=${limit}&Fields=${FIELDS}&${IMAGES}`)

/** Begründungen der Empfehlungen: Id ohne Bindestriche (klein) → Text. */
export function reasons(api: Api): Promise<Record<string, string>> {
  return once(`reasons|${api.url}|${api.userId}`, () => loadReasons(api))
}

async function loadReasons(api: Api): Promise<Record<string, string>> {
  try {
    const result = await get<Record<string, unknown>>(api, '/LocalRecs/Recommendations/Reasons')
    const map: Record<string, string> = {}
    for (const [key, value] of Object.entries(result ?? {})) {
      if (typeof value === 'string' && value.trim()) map[key.replace(/-/g, '').toLowerCase()] = value.trim()
    }
    return map
  } catch {
    return {}
  }
}

export const reasonKey = (id: string) => id.replace(/-/g, '').toLowerCase()

/** Adresse des ersten lokalen Trailers (vom Server, nicht YouTube) – oder null. */
export async function localTrailerUrl(api: Api, target: Item): Promise<string | null> {
  // Ohne Angabe (manche Reihen liefern das Feld nicht) trotzdem nachsehen
  if (target.LocalTrailerCount === 0) return null
  try {
    const trailers = await get<Item[]>(api, `/Users/${api.userId}/Items/${target.Id}/LocalTrailers`)
    const trailer = pickTrailer(trailers ?? [])
    if (!trailer) return null
    return `${api.url.replace(/\/+$/, '')}/Videos/${trailer.Id}/stream?static=true&ApiKey=${encodeURIComponent(api.token)}`
  } catch {
    return null
  }
}

/** Trailer auswählen wie Android (testbar): nichts unter 15 s, „Trailer“ im Namen vor „Teaser“, sonst der längste. */
export function pickTrailer(videos: Item[]): Item | null {
  const MIN_TICKS = 15 * 10_000_000
  const named = (v: Item) => /trailer/i.test(v.Name ?? '') && !/teaser/i.test(v.Name ?? '')
  const usable = videos.filter(v => v.RunTimeTicks == null || v.RunTimeTicks >= MIN_TICKS)
  usable.sort((a, b) => Number(named(b)) - Number(named(a)) || (b.RunTimeTicks ?? 0) - (a.RunTimeTicks ?? 0))
  return usable[0] ?? null
}
