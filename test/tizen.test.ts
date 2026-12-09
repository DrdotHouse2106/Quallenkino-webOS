import { afterEach, describe, expect, it, vi } from 'vitest'
import { deviceProfile, tizenVideoCodecs, webosVideoCodecs } from '../src/player/profile'

describe('Samsung (Tizen)', () => {
  it('meldet nur Codecs, die der Fernseher abspielen kann', () => {
    expect(tizenVideoCodecs(type => (type.includes('hvc1') ? 'probably' : ''))).toBe('h264,hevc')
    expect(tizenVideoCodecs(type => (type.includes('av01') || type.includes('hvc1') ? 'maybe' : ''))).toBe('h264,hevc,av1')
    // Ohne Antwort: H.264 und HEVC (alle Modelle ab 2020)
    expect(tizenVideoCodecs(() => '')).toBe('h264,hevc')
  })

  it('Profil: eigener Name, kein DTS', () => {
    const profile = deviceProfile(undefined, 'tizen')
    expect(profile.Name).toBe('Quallenkino Tizen')
    expect(profile.DirectPlayProfiles.some(p => (p.AudioCodec ?? '').includes('dts'))).toBe(false)
    expect(deviceProfile(undefined, 'webos').Name).toBe('Quallenkino webOS')
  })
})

describe('LG (webOS): Codecs im Geräteprofil', () => {
  afterEach(() => vi.unstubAllGlobals())
  /** Fernseher nachstellen: `canPlayType` bestätigt die Typen, die eines der Stichwörter enthalten. */
  const tv = (...known: string[]) => vi.stubGlobal('document', { createElement: () => ({ canPlayType: (type: string) => (known.some(word => type.includes(word)) ? 'probably' : '') }) })

  it('nimmt VP9 nur, wenn der Fernseher es bestätigt; H.264, HEVC und AV1 gelten wie im Web-Client als vorhanden', () => {
    expect(webosVideoCodecs(type => (type.includes('avc1') || type.includes('vp9') ? 'probably' : ''))).toBe('h264,hevc,vp9,av1')
    expect(webosVideoCodecs(type => (type.includes('avc1') ? 'probably' : ''))).toBe('h264,hevc,av1')
    // Keine brauchbare Antwort (nicht einmal H.264): wie bisher die volle Liste
    expect(webosVideoCodecs(() => '')).toBe('h264,hevc,vp9,av1')
  })

  it('trägt das Ergebnis in alle Abspielprofile ein, auch für WebM', () => {
    const webm = (platform: 'webos' | 'tizen') => deviceProfile(undefined, platform).DirectPlayProfiles.find(p => p.Container === 'webm')
    tv('avc1')
    const profile = deviceProfile(undefined, 'webos')
    expect(profile.DirectPlayProfiles.find(p => p.Container === 'mkv')?.VideoCodec).toBe('h264,hevc,av1')
    expect(webm('webos')?.VideoCodec).toBe('av1')
    tv('avc1', 'vp9')
    expect(webm('webos')?.VideoCodec).toBe('vp9,av1')
    // Samsung ohne VP9 und AV1: kein WebM
    tv('hvc1')
    expect(webm('tizen')).toBeUndefined()
    // Ohne Fernseher (Test, Entwicklung): wie bisher
    vi.unstubAllGlobals()
    expect(webm('webos')?.VideoCodec).toBe('vp9,av1')
  })
})

describe('Samsung (Tizen): Flexbox-Abstände ohne gap', () => {
  it('rechnet gap in Ränder der Kinder um', async () => {
    const { flexGapFallback } = await import('../src/platform/flexGap')
    const css = flexGapFallback('.a { display: flex; gap: 20px; }\n.b { display: flex; flex-direction: column; gap: 12px; }\n.c { display: flex; flex-wrap: wrap; gap: 16px; }\n.d { display: grid; gap: 8px; }')
    expect(css).not.toMatch(/\.a \{[^}]*gap/)
    expect(css).toContain('.a > * + * { margin-left: 20px; }')
    expect(css).toContain('.b > * + * { margin-top: 12px; }')
    expect(css).toContain('.c > * { margin: 0 16px 16px 0; }')
    // Grid behält gap (kennt auch das alte Chromium)
    expect(css).toMatch(/\.d \{[^}]*gap: 8px/)
  })
})
