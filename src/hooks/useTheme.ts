import { useSyncExternalStore } from 'react'
import { storageGet, storageSet } from '@/lib/storage'

export type Theme = 'light' | 'dark'

interface ThemeState {
  /** Tema yang sedang tampil. */
  resolved: Theme
  /** true = pengguna pernah menekan tombol tema (pilihan tersimpan); false = default Terang. */
  explicit: boolean
}

/** Harus sama dengan script anti-flash di index.html dan config/theme.ts. */
const STORAGE_KEY = 'inapr-theme'

/**
 * DEFAULT TERANG pada kunjungan pertama, juga bila OS dalam mode gelap: prefers-color-scheme sengaja tidak dipakai
 * (keputusan R12). Gelap hanya lewat tombol tema (pilihan tersimpan).
 */
const DEFAULT_THEME: Theme = 'light'

/** Pilihan eksplisit tersimpan. Nilai lain (termasuk 'system' dari versi lama) = default Terang. */
function readSaved(): Theme | null {
  const saved = storageGet(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' ? saved : null
}

function initialState(): ThemeState {
  const saved = readSaved()
  return saved ? { resolved: saved, explicit: true } : { resolved: DEFAULT_THEME, explicit: false }
}

const IS_BROWSER = typeof document !== 'undefined'
/** Dipakai saat prerender (tanpa DOM). Ikon tombol tetap benar karena dipilih lewat CSS data-theme. */
const SERVER_STATE: ThemeState = { resolved: DEFAULT_THEME, explicit: false }

/** Sesi tanpa localStorage: pilihan tetap disimpan di memori, jadi tombol berfungsi sampai halaman dimuat ulang. */
let state: ThemeState = IS_BROWSER ? initialState() : SERVER_STATE
const listeners = new Set<() => void>()

/** Terapkan tema ke <html> dan samakan warna bilah browser (meta theme-color) dengan --bg. */
function applyDocument(resolved: Theme): void {
  const root = document.documentElement
  root.setAttribute('data-theme', resolved)
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  if (!bg) return
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = bg
  })
}

// Sinkronkan ulang kalau script di index.html gagal jalan.
if (IS_BROWSER) applyDocument(state.resolved)

/** Tema berganti seketika (tanpa transisi). */
function commit(next: ThemeState): void {
  state = next
  applyDocument(next.resolved)
  listeners.forEach((listener) => listener())
}

/** Tab lain mengganti tema → ikuti (event storage). */
function onStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY) return
  const saved = readSaved()
  commit(saved ? { resolved: saved, explicit: true } : { resolved: DEFAULT_THEME, explicit: false })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot(): ThemeState {
  return state
}

function getServerSnapshot(): ThemeState {
  return SERVER_STATE
}

/** Tombol tema: ganti Terang ↔ Gelap dari tema yang sedang tampil, lalu simpan sebagai pilihan eksplisit. */
export function toggleTheme(): void {
  const next: Theme = state.resolved === 'dark' ? 'light' : 'dark'
  storageSet(STORAGE_KEY, next)
  commit({ resolved: next, explicit: true })
}

/** Tema yang sedang tampil (`resolved`) dan apakah itu pilihan pengguna (`explicit`). */
export function useTheme() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return { ...current, toggle: toggleTheme }
}
