// Tema landing: DEFAULT TERANG walau OS gelap; pilihan tersimpan dihormati; storage galat → terang.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { THEME_SCRIPT, withLightDefault } from '../config/theme.ts'

const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const indexScript = /<script>\s*(;\(function \(\) \{\s*var root = document\.documentElement[\s\S]*?\}\)\(\))\s*<\/script>/.exec(indexHtml)?.[1] ?? ''

/** Jalankan script anti-kilatan dengan DOM tiruan; OS selalu GELAP. */
function run(script: string, saved: string | null | Error): string | undefined {
  const attrs: Record<string, string> = {}
  const document = {
    documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
    querySelectorAll: () => [],
  }
  const localStorage = {
    getItem: (key: string) => {
      if (saved instanceof Error) throw saved
      return key === 'inapr-theme' ? saved : null
    },
  }
  const window = { matchMedia: () => ({ matches: true }) }
  new Function('document', 'localStorage', 'window', script)(document, localStorage, window)
  return attrs['data-theme']
}

describe('script tema sebelum render', () => {
  for (const [label, script] of [
    ['config/theme.ts (halaman selain beranda)', THEME_SCRIPT],
    ['index.html (beranda)', indexScript],
  ] as const) {
    test(label, () => {
      assert.ok(script.length > 50, 'script ditemukan')
      assert.doesNotMatch(script, /matchMedia|prefers-color-scheme/)
      assert.equal(run(script, null), 'light', 'kunjungan pertama, OS gelap → terang')
      assert.equal(run(script, 'system'), 'light')
      assert.equal(run(script, 'dark'), 'dark')
      assert.equal(run(script, 'light'), 'light')
      assert.equal(run(script, new Error('diblokir')), 'light')
    })
  }
})

describe('HTML', () => {
  test('withLightDefault: data-theme="light" di <html>, tidak menimpa yang ada', () => {
    assert.equal(withLightDefault('<!doctype html><html lang="id"><head>'), '<!doctype html><html lang="id" data-theme="light"><head>')
    assert.equal(withLightDefault('<html data-theme="dark">'), '<html data-theme="dark">')
  })
  test('index.html: data-theme light, color-scheme & theme-color terang, tanpa media prefers-color-scheme', () => {
    assert.match(indexHtml, /<html lang="id" data-theme="light">/)
    assert.match(indexHtml, /<meta name="color-scheme" content="light" \/>/)
    assert.doesNotMatch(indexHtml.replace(/<!--[\s\S]*?-->/g, ''), /prefers-color-scheme/)
  })
  test('useTheme tidak memakai prefers-color-scheme', () => {
    const hook = readFileSync(new URL('../src/hooks/useTheme.ts', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(hook, /matchMedia|prefers-color-scheme['"]/)
    assert.match(hook, /DEFAULT_THEME: Theme = 'light'/)
  })
})
