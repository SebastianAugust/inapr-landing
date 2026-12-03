/**
 * Tema landing sebelum render (murni; dipakai config/seo-plugin.ts dan diuji di tests/theme.test.ts).
 * DEFAULT TERANG pada kunjungan pertama, juga bila OS dalam mode gelap; hanya pilihan tersimpan (tombol tema,
 * localStorage 'inapr-theme') yang bisa membuat Gelap. index.html memuat salinan script yang sama (dijaga tes).
 */

/**
 * Script anti-flash tema + bahasa untuk halaman selain index.html (index.html memuat salinannya sendiri).
 * Kunci localStorage harus sama dengan src/hooks/useTheme.ts dan src/i18n/useI18n.ts.
 */
export const THEME_SCRIPT = `;(function () {
  var root = document.documentElement
  var pref = null
  var lang = null
  try {
    pref = localStorage.getItem('inapr-theme')
    lang = localStorage.getItem('inapr-lang')
  } catch (e) {}
  // DEFAULT TERANG: hanya pilihan tersimpan yang dipakai; mode gelap OS tidak menentukan default.
  var theme = pref === 'dark' ? 'dark' : 'light'
  root.setAttribute('data-theme', theme)
  root.setAttribute('lang', lang === 'en' ? 'en' : 'id')
  var bar = theme === 'dark' ? '#250001' : '#f1e9e4'
  var metas = document.querySelectorAll('meta[name="theme-color"]')
  for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', bar)
})()`

/** <html …> tanpa data-theme → tambahkan data-theme="light" (default tema). Sudah ada → dibiarkan. */
export function withLightDefault(html: string): string {
  return html.replace(/<html\b([^>]*)>/i, (tag, attrs: string) =>
    /\sdata-theme=/i.test(attrs) ? tag : `<html${attrs} data-theme="light">`,
  )
}
