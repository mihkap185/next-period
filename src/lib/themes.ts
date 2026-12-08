import type { Appearance, Density, FontId, ThemeColors } from './types'

export interface Preset extends ThemeColors {
  id: string
  name: string
}

export const PRESETS: Preset[] = [
  { id: 'midnight', name: 'Midnight', bg: '#070a10', text: '#e6e9ee', accent: '#f5d547' },
  { id: 'light', name: 'Light', bg: '#ffffff', text: '#0f110f', accent: '#f2cf3d' },
  { id: 'ocean', name: 'Ocean', bg: '#06141a', text: '#dceef0', accent: '#5fd4c8' },
  { id: 'forest', name: 'Forest', bg: '#0a110c', text: '#e1ebe0', accent: '#9bd67f' },
  { id: 'sunset', name: 'Sunset', bg: '#140b0c', text: '#f1e4e0', accent: '#ff8f5e' },
  { id: 'mono', name: 'Mono', bg: '#0a0a0a', text: '#ededed', accent: '#ededed' },
]

export const FONTS: { id: FontId; name: string; stack: string; google?: string }[] = [
  { id: 'schibsted', name: 'Schibsted Grotesk', stack: "'Schibsted Grotesk', ui-sans-serif, system-ui, sans-serif", google: 'Schibsted+Grotesk:wght@400;500;600' },
  { id: 'inter', name: 'Inter', stack: "'Inter', ui-sans-serif, system-ui, sans-serif", google: 'Inter:wght@400;500;600' },
  { id: 'plex', name: 'IBM Plex Sans', stack: "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif", google: 'IBM+Plex+Sans:wght@400;500;600' },
  { id: 'space', name: 'Space Grotesk', stack: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif", google: 'Space+Grotesk:wght@400;500;600' },
  { id: 'system', name: 'System', stack: 'ui-sans-serif, system-ui, -apple-system, sans-serif' },
]

export function themeColors(a: Appearance): ThemeColors {
  if (a.theme === 'custom') return a.custom
  return PRESETS.find((p) => p.id === a.theme) ?? PRESETS[0]
}

/** WCAG relative luminance of a #rrggbb color. */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s)

/** CSS variables for a theme. Everything else (lines, greys, surfaces) is mixed from these three in CSS. */
export function themeVars(c: ThemeColors, density: Density = 'comfortable'): Record<string, string> {
  const ink = contrast(c.accent, '#0b0c0e') >= contrast(c.accent, '#ffffff') ? '#0b0c0e' : '#ffffff'
  return {
    '--t-bg': c.bg,
    '--t-text': c.text,
    '--t-accent': c.accent,
    '--t-accent-ink': ink,
    '--t-scheme': luminance(c.bg) > 0.4 ? 'light' : 'dark',
    '--acc-mix': luminance(c.bg) > 0.4 ? '48%' : '72%',
    '--danger-mix': luminance(c.bg) > 0.4 ? '60%' : '80%',
    '--row-y': density === 'compact' ? '6px' : '10px',
    '--base': density === 'compact' ? '13px' : '14px',
  }
}

const loaded = new Set<string>(['schibsted'])

export function ensureFont(id: FontId) {
  const f = FONTS.find((x) => x.id === id)
  if (!f?.google || loaded.has(id)) return
  loaded.add(id)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`
  document.head.appendChild(link)
}

export function applyAppearance(a: Appearance, el: HTMLElement = document.documentElement) {
  const vars = themeVars(themeColors(a), a.density)
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v)
  el.style.colorScheme = vars['--t-scheme']
  const f = FONTS.find((x) => x.id === a.font) ?? FONTS[0]
  el.style.setProperty('--font-ui', f.stack)
  ensureFont(a.font)
  if (el === document.documentElement) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors(a).bg)
  }
}
