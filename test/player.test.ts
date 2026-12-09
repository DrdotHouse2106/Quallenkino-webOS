import { describe, expect, it, vi } from 'vitest'
import { audioTrackPosition, cueAt, directAudioPossible, fileDefaultAudio, parseVtt, pickAudio, pickSubtitle, versionLabel } from '../src/player/tracks'
import { canPlayAudio } from '../src/player/profile'
import { playbackInfo, playbackReporter, streamFor, subtitleUrl, type Report } from '../src/player/playback'
import { loadSettings, saveSettings } from '../src/settings'

const source = (streams: object[], extra: object = {}) => ({ Id: 'ms', MediaStreams: streams as never, ...extra })

describe('Tonspur und Untertitel', () => {
  it('Deutscher Ton → keine Untertitel, außer erzwungene', () => {
    const s = source([
      { Index: 1, Type: 'Audio', Language: 'ger', IsDefault: true },
      { Index: 2, Type: 'Audio', Language: 'eng' },
      { Index: 3, Type: 'Subtitle', Language: 'ger' },
      { Index: 4, Type: 'Subtitle', Language: 'ger', IsForced: true },
    ])
    expect(pickAudio(s)).toBe(1)
    expect(pickSubtitle(s, 1)).toBe(4)
  })

  it('Erzwungen am Namen erkannt („German Forced“ ohne Flag)', () => {
    const s = source([
      { Index: 1, Type: 'Audio', Language: 'ger', IsDefault: true },
      { Index: 2, Type: 'Audio', Language: 'eng' },
      { Index: 3, Type: 'Subtitle', Language: 'ger', Title: 'German Forced' },
      { Index: 4, Type: 'Subtitle', Language: 'ger' },
      { Index: 5, Type: 'Subtitle', Language: 'eng', Title: 'Englisch Full' },
    ])
    expect(pickSubtitle(s, 1)).toBe(3)
    expect(pickSubtitle(s, 2)).toBe(4)
  })

  it('Fremder Ton → deutsche Untertitel', () => {
    const s = source([
      { Index: 1, Type: 'Audio', Language: 'jpn' },
      { Index: 2, Type: 'Subtitle', Language: 'eng' },
      { Index: 3, Type: 'Subtitle', Language: 'ger' },
    ])
    expect(pickAudio(s)).toBe(1)
    expect(pickSubtitle(s, 1)).toBe(3)
  })

  it('Mehrere deutsche Spuren: die direkt abspielbare (AC3 vor DTS)', () => {
    const s = { ...source([
      { Index: 1, Type: 'Audio', Language: 'ger', Codec: 'dts', IsDefault: true },
      { Index: 2, Type: 'Audio', Language: 'ger', Codec: 'ac3' },
      { Index: 3, Type: 'Audio', Language: 'eng', Codec: 'dts' },
    ]), DefaultAudioStreamIndex: 1 }
    expect(pickAudio(s)).toBe(2)
  })

  it('Vorgabe des Servers vor anderer deutscher Spur', () => {
    const s = { ...source([
      { Index: 1, Type: 'Audio', Language: 'ger', Codec: 'ac3' },
      { Index: 2, Type: 'Audio', Language: 'ger', Codec: 'aac', Title: 'Kommentar' },
    ]), DefaultAudioStreamIndex: 1 }
    expect(pickAudio(s)).toBe(1)
  })

  it('Ohne passende Untertitel → aus', () => {
    expect(pickSubtitle(source([{ Index: 1, Type: 'Audio', Language: 'eng' }]), 1)).toBe(-1)
  })
})

describe('Abspiel-Adresse', () => {
  const api = { url: 'http://srv:8096/', token: 'tok', userId: 'u' }
  it('Direkt abspielen mit Container und Token', () => {
    const stream = streamFor(api, 'item', { PlaySessionId: 'ps', MediaSources: [{ Id: 'ms', Container: 'mkv', SupportsDirectPlay: true }] })
    expect(stream?.method).toBe('DirectPlay')
    expect(stream?.url).toMatch(/^http:\/\/srv:8096\/Videos\/item\/stream\.mkv\?Static=true&mediaSourceId=ms/)
    expect(stream?.url).toContain('ApiKey=tok')
  })

  it('Umrechnung: Adresse des Servers, Token ergänzt', () => {
    const stream = streamFor(api, 'item', { PlaySessionId: 'ps', MediaSources: [{ Id: 'ms', TranscodingUrl: '/videos/item/master.m3u8?x=1' }] })
    expect(stream?.method).toBe('Transcode')
    expect(stream?.url).toBe('http://srv:8096/videos/item/master.m3u8?x=1&ApiKey=tok')
  })
})

describe('WebVTT', () => {
  it('liest Zeiten und Text, ohne Formatierung', () => {
    const cues = parseVtt('WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.500 align:start\n<i>Hallo</i>\nWelt\n\n00:01:00,000 --> 00:01:02,000\nZwei')
    expect(cues).toHaveLength(2)
    expect(cueAt(cues, 2)).toBe('Hallo\nWelt')
    expect(cueAt(cues, 61)).toBe('Zwei')
    expect(cueAt(cues, 10)).toBeNull()
  })
})

describe('Zeitanzeige', async () => {
  const { formatTime } = await import('../src/player/PlayerPage')
  it('Minuten und Stunden', () => {
    expect(formatTime(65)).toBe('1:05')
    expect(formatTime(3725)).toBe('1:02:05')
  })
})

describe('Tonspur wechseln', () => {
  const source = {
    Id: 'm',
    MediaStreams: [
      { Index: 0, Type: 'Video' },
      { Index: 1, Type: 'Audio', Codec: 'ac3', Language: 'eng' },
      { Index: 2, Type: 'Audio', Codec: 'dts', Language: 'ger', IsDefault: true },
      { Index: 3, Type: 'Subtitle', Codec: 'subrip' },
      { Index: 4, Type: 'Audio', Codec: 'aac', IsExternal: true },
    ],
  }

  it('Stelle in audioTracks zählt nur Spuren der Datei', () => {
    expect(audioTrackPosition(source, 1)).toBe(0)
    expect(audioTrackPosition(source, 2)).toBe(1)
    expect(audioTrackPosition(source, 4)).toBe(-1)
  })

  it('Standard der Datei ist die markierte Spur', () => {
    expect(fileDefaultAudio(source)).toBe(2)
  })

  it('Deutsch an 4. Stelle, Englisch Standard der Datei: ohne audioTracks umrechnen', () => {
    const deadpool = {
      Id: 'd',
      MediaStreams: [
        { Index: 0, Type: 'Video' },
        { Index: 1, Type: 'Audio', Codec: 'eac3', Language: 'eng', IsDefault: true },
        { Index: 2, Type: 'Audio', Codec: 'eac3', Language: 'fra' },
        { Index: 3, Type: 'Audio', Codec: 'eac3', Language: 'spa' },
        { Index: 4, Type: 'Audio', Codec: 'eac3', Language: 'deu', Title: 'German 5.1' },
        { Index: 5, Type: 'Audio', Codec: 'opus', Language: 'eng', Title: 'Commentary' },
        { Index: 9, Type: 'Subtitle', Codec: 'subrip', Language: 'deu', IsForced: true },
      ],
    }
    expect(pickAudio(deadpool)).toBe(4)
    expect(directAudioPossible(deadpool, 4, false)).toBe(false)
    expect(directAudioPossible(deadpool, 4, true)).toBe(true)
    expect(directAudioPossible(deadpool, 1, false)).toBe(true)
  })

  it('Zwei Standardspuren mit DTS: umrechnen', () => {
    const logan = {
      Id: 'l',
      MediaStreams: [
        { Index: 0, Type: 'Video' },
        { Index: 1, Type: 'Audio', Codec: 'dts', Language: 'deu', IsDefault: true },
        { Index: 2, Type: 'Audio', Codec: 'eac3', Language: 'eng', IsDefault: true },
      ],
    }
    expect(directAudioPossible(logan, 1, true)).toBe(false)
  })

  it('DTS und TrueHD kann der Fernseher nicht selbst', () => {
    expect(canPlayAudio('dts')).toBe(false)
    expect(canPlayAudio('truehd')).toBe(false)
    expect(canPlayAudio('EAC3')).toBe(true)
  })
})

describe('Untertitel laden', () => {
  it('immer die ganze Datei als WebVTT, nicht die DeliveryUrl', () => {
    const url = subtitleUrl({ url: 'http://srv/', token: 't', userId: 'u' }, 'i', { Id: 'ms' }, { Index: 3, Type: 'Subtitle', DeliveryUrl: '/Videos/i/ms/Subtitles/3/930000000/Stream.subrip' })
    expect(url).toBe('http://srv/Videos/i/ms/Subtitles/3/0/Stream.vtt')
  })

  it('SRT-Zeiten mit Komma werden gelesen', () => {
    const cues = parseVtt('1\n00:01:33,120 --> 00:01:35,000\nHallo\n\n2\n00:01:36,000 --> 00:01:38,500\nWelt')
    expect(cues).toEqual([{ start: 93.12, end: 95, text: 'Hallo' }, { start: 96, end: 98.5, text: 'Welt' }])
  })
})

describe('Meldungen an den Server', () => {
  const api = { url: 'http://srv:8096/', token: 'tok', userId: 'u' }
  const body = (session: string): Report => ({ ItemId: 'item', MediaSourceId: 'ms', PlaySessionId: session, PositionTicks: 0, PlayMethod: 'DirectPlay', CanSeek: true })
  const recorder = () => {
    const sent: string[] = []
    const note = (kind: string) => (_: unknown, report: Report) => sent.push(`${kind} ${report.PlaySessionId}`)
    return { sent, reports: playbackReporter(api, { start: note('start'), progress: note('progress'), stop: note('stop') }) }
  }

  it('„gestartet“ nur einmal je Stream, Fortschritt erst danach', () => {
    const { sent, reports } = recorder()
    reports.progress(body('a'))
    reports.playing(body('a'))
    reports.playing(body('a'))
    reports.progress(body('a'))
    expect(sent).toEqual(['start a', 'progress a'])
  })

  it('nach dem Stream-Wechsel (Tonspur, eingebrannte Untertitel, Umrechnung) wieder „gestartet“', () => {
    const { sent, reports } = recorder()
    reports.playing(body('a'))
    expect(reports.stop(body('a'))).toBe(true)
    // Das alte Video meldet beim Schließen noch „pause“ – das darf nicht mehr rausgehen
    reports.progress(body('a'))
    reports.playing(body('b'))
    reports.progress(body('b'))
    expect(sent).toEqual(['start a', 'stop a', 'start b', 'progress b'])
  })

  it('nie angelaufen: kein „gestoppt“', () => {
    const { sent, reports } = recorder()
    expect(reports.stop(body('a'))).toBe(false)
    expect(reports.stop(null)).toBe(false)
    expect(sent).toEqual([])
  })
})

describe('Abspiel-Infos anfragen', () => {
  const api = { url: 'http://srv:8096/', token: 'tok', userId: 'u' }
  const sentBitrates = async () => {
    let body: { MaxStreamingBitrate: number; DeviceProfile: { MaxStreamingBitrate: number; MaxStaticBitrate: number } } | undefined
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      body = JSON.parse(init.body)
      return { ok: true, text: async () => '{"MediaSources":[],"PlaySessionId":"ps"}' }
    })
    try {
      await playbackInfo(api, 'item')
    } finally {
      vi.unstubAllGlobals()
    }
    return [body!.MaxStreamingBitrate, body!.DeviceProfile.MaxStreamingBitrate, body!.DeviceProfile.MaxStaticBitrate]
  }

  it('gewählte Spuren gehen zusammen mit der Datei an den Server (ohne MediaSourceId übergeht er sie)', async () => {
    let body: Record<string, unknown> = {}
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      body = JSON.parse(init.body)
      return { ok: true, text: async () => '{"MediaSources":[],"PlaySessionId":"ps"}' }
    })
    try {
      await playbackInfo(api, 'item', { audio: 2, subtitle: 4, mediaSourceId: 'ms', transcode: true })
    } finally {
      vi.unstubAllGlobals()
    }
    expect(body).toMatchObject({ MediaSourceId: 'ms', AudioStreamIndex: 2, SubtitleStreamIndex: 4, EnableDirectPlay: false })
  })

  it('ab Werk 120 Mbit/s, sonst die gewählte Datenrate – auch für direktes Abspielen', async () => {
    const before = loadSettings()
    expect(await sentBitrates()).toEqual([120_000_000, 120_000_000, 120_000_000])
    saveSettings({ ...before, maxBitrate: 20 })
    try {
      expect(await sentBitrates()).toEqual([20_000_000, 20_000_000, 20_000_000])
    } finally {
      saveSettings(before)
    }
  })
})

describe('Fassungen', () => {
  it('Name vom Server, sonst die Bildspur', () => {
    expect(versionLabel({ Id: 'a', Name: '1080p', MediaStreams: [{ Index: 0, Type: 'Video', DisplayTitle: '1080p H264 SDR' }] })).toBe('1080p')
    expect(versionLabel({ Id: 'b', MediaStreams: [{ Index: 0, Type: 'Video', DisplayTitle: '4K HEVC HDR' }] })).toBe('4K HEVC HDR')
    expect(versionLabel({ Id: 'c', Container: 'mkv' })).toBe('mkv')
  })
})

describe('Hänger-Erkennung', async () => {
  const { stallWatch, STALL_MS, BUFFER_STALL_MS } = await import('../src/player/stall')

  it('laufende Wiedergabe: nichts', () => {
    const watch = stallWatch()
    for (let s = 0; s < 60; s++) expect(watch.check(s * 1000, s, s + 30, false)).toBeNull()
  })

  it('Stelle steht 8 s: einmal neu ansetzen, beim zweiten Mal nur noch melden', () => {
    const watch = stallWatch()
    expect(watch.check(0, 100, 130, false)).toBeNull()
    expect(watch.check(STALL_MS - 1, 100, 130, false)).toBeNull()
    expect(watch.check(STALL_MS, 100, 130, false)).toBe('recover')
    // neu angesetzt (neues Video)
    watch.reset()
    expect(watch.check(20_000, 100, 130, false)).toBeNull()
    expect(watch.check(20_000 + STALL_MS, 100, 130, false)).toBe('stalled')
    // gemeldet wird je Hänger nur einmal
    expect(watch.check(40_000, 100, 130, false)).toBeNull()
    // läuft wieder: Hinweis weg
    expect(watch.check(41_000, 101, 131, false)).toBe('moving')
    expect(watch.check(42_000, 102, 132, false)).toBeNull()
  })

  it('Puffern: Geduld, solange der Puffer wächst; ohne Fortschritt nach 20 s ein Hänger', () => {
    const watch = stallWatch()
    // 30 s lang kommt jede Sekunde etwas dazu (langsamer Start einer Umrechnung)
    for (let s = 0; s <= 30; s++) expect(watch.check(s * 1000, 0, s, true)).toBeNull()
    expect(watch.check(30_000 + BUFFER_STALL_MS - 1, 0, 30, true)).toBeNull()
    expect(watch.check(30_000 + BUFFER_STALL_MS, 0, 30, true)).toBe('recover')
  })

  it('Pause setzt die Messung zurück', () => {
    const watch = stallWatch()
    watch.check(0, 100, 130, false)
    watch.reset()
    expect(watch.check(60_000, 100, 130, false)).toBeNull()
    expect(watch.check(60_000 + STALL_MS - 1, 100, 130, false)).toBeNull()
  })
})
