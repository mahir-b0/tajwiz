// Theme state lives on <html data-theme>. index.html sets it before first paint
// (same rules as resolveTheme below); this module keeps it in sync afterwards.

export const THEME_KEY = 'tajwiz-theme'
const SWITCH_MS = 250 // a little longer than --transition (0.2s) in index.css

// Stored choice wins; otherwise follow the OS; otherwise dark (the old default).
export function resolveTheme(stored, prefersLight) {
  if (stored === 'light' || stored === 'dark') return stored
  return prefersLight ? 'light' : 'dark'
}

export function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}

let switchTimer
export function applyTheme(theme) {
  const root = document.documentElement
  // .theme-switching gives every element the same colour transition, so the
  // navbar and the page body fade together instead of one snapping first.
  root.classList.add('theme-switching')
  root.setAttribute('data-theme', theme)
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Private mode or storage disabled: theme still switches, just isn't remembered.
  }
  clearTimeout(switchTimer)
  switchTimer = setTimeout(() => root.classList.remove('theme-switching'), SWITCH_MS)
}
